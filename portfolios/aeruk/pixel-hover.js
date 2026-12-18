/* ==========================================================================
   Aeruk — Pixel-Distorted Hover Image Engine
   Single shared WebGL2 (WebGL1 fallback) fragment shader with crisp square
   grid displacement and automatic Canvas 2D fallback for restricted origins.
   ========================================================================== */

(() => {
  "use strict";

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  /* ------------------------------------------------------------------------
     Shared WebGL2 / WebGL1 Pixel-Displacement Renderer (1 GPU context total)
     ------------------------------------------------------------------------ */
  const VERT_SRC_GL2 = `#version 300 es
    precision highp float;
    const vec2 POS[4] = vec2[4](
      vec2(-1.0, -1.0),
      vec2( 1.0, -1.0),
      vec2(-1.0,  1.0),
      vec2( 1.0,  1.0)
    );
    out vec2 vUv;
    void main() {
      vec2 p = POS[gl_VertexID];
      vUv = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5);
      gl_Position = vec4(p, 0.0, 1.0);
    }
  `;

  const FRAG_SRC_GL2 = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uMediaTex;
    uniform sampler2D uGridTex;
    uniform vec2 uGridSize;
    uniform vec2 uCoverScale;
    uniform vec2 uCoverOffset;
    uniform float uDistortScale;
    uniform float uMosaicStrength;
    out vec4 fragColor;

    void main() {
      vec4 cell = texture(uGridTex, vUv);
      vec2 disp = (cell.rg - 0.5) * 2.0;
      float energy = cell.b;

      // Snap UV subtly toward discrete cell center in high-energy zones
      // for crisp painterly mosaic blocks with sharp stair-stepped edges
      vec2 cellCenter = (floor(vUv * uGridSize) + 0.5) / uGridSize;
      float mosaic = smoothstep(0.06, 0.85, energy) * uMosaicStrength;
      vec2 baseUv = mix(vUv, cellCenter, mosaic);

      // Displace UV along the cell's velocity vector
      vec2 shiftedUv = baseUv - disp * uDistortScale;

      // Apply object-fit: cover + object-position alignment
      vec2 mediaUv = shiftedUv * uCoverScale + uCoverOffset;
      mediaUv = clamp(mediaUv, vec2(0.001), vec2(0.999));

      fragColor = texture(uMediaTex, mediaUv);
    }
  `;

  const VERT_SRC_GL1 = `
    attribute vec2 aPos;
    varying vec2 vUv;
    void main() {
      vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
      gl_Position = vec4(aPos, 0.0, 1.0);
    }
  `;

  const FRAG_SRC_GL1 = `
    precision highp float;
    varying vec2 vUv;
    uniform sampler2D uMediaTex;
    uniform sampler2D uGridTex;
    uniform vec2 uGridSize;
    uniform vec2 uCoverScale;
    uniform vec2 uCoverOffset;
    uniform float uDistortScale;
    uniform float uMosaicStrength;

    void main() {
      vec4 cell = texture2D(uGridTex, vUv);
      vec2 disp = (cell.rg - 0.5) * 2.0;
      float energy = cell.b;

      vec2 cellCenter = (floor(vUv * uGridSize) + 0.5) / uGridSize;
      float mosaic = smoothstep(0.06, 0.85, energy) * uMosaicStrength;
      vec2 baseUv = mix(vUv, cellCenter, mosaic);

      vec2 shiftedUv = baseUv - disp * uDistortScale;
      vec2 mediaUv = shiftedUv * uCoverScale + uCoverOffset;
      mediaUv = clamp(mediaUv, vec2(0.001), vec2(0.999));

      gl_FragColor = texture2D(uMediaTex, mediaUv);
    }
  `;

  class SharedWebGLRenderer {
    constructor() {
      this.canvas = document.createElement("canvas");
      this.gl = null;
      this.isWebGL2 = false;
      this.program = null;
      this.vao = null;
      this.vbo = null;
      this.mediaTex = null;
      this.gridTex = null;
      this.uniforms = null;
      this.lost = false;
      this.disabled = false;
      this.lastMedia = null;
      this.lastMediaStamp = 0;

      this.initContext();
      this.bindContextEvents();
    }

    initContext() {
      const attrs = {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: "high-performance",
        preserveDrawingBuffer: false,
      };

      let gl = this.canvas.getContext("webgl2", attrs);
      if (gl) {
        this.isWebGL2 = true;
      } else {
        gl = this.canvas.getContext("webgl", attrs) || this.canvas.getContext("experimental-webgl", attrs);
        this.isWebGL2 = false;
      }

      if (!gl) {
        this.disabled = true;
        return;
      }

      this.gl = gl;

      const vertSrc = this.isWebGL2 ? VERT_SRC_GL2 : VERT_SRC_GL1;
      const fragSrc = this.isWebGL2 ? FRAG_SRC_GL2 : FRAG_SRC_GL1;

      const vs = this.compileShader(gl.VERTEX_SHADER, vertSrc);
      const fs = this.compileShader(gl.FRAGMENT_SHADER, fragSrc);
      if (!vs || !fs) {
        this.disabled = true;
        return;
      }

      const program = gl.createProgram();
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);

      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        console.warn("[AerukPixelHover] WebGL program link failed:", gl.getProgramInfoLog(program));
        gl.deleteShader(vs);
        gl.deleteShader(fs);
        gl.deleteProgram(program);
        this.disabled = true;
        return;
      }

      gl.deleteShader(vs);
      gl.deleteShader(fs);
      this.program = program;

      if (this.isWebGL2) {
        this.vao = gl.createVertexArray();
      } else {
        this.vbo = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
        gl.bufferData(
          gl.ARRAY_BUFFER,
          new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
          gl.STATIC_DRAW
        );
      }

      this.mediaTex = this.createTexture(gl.LINEAR);
      this.gridTex = this.createTexture(gl.NEAREST);

      this.uniforms = {
        uMediaTex: gl.getUniformLocation(program, "uMediaTex"),
        uGridTex: gl.getUniformLocation(program, "uGridTex"),
        uGridSize: gl.getUniformLocation(program, "uGridSize"),
        uCoverScale: gl.getUniformLocation(program, "uCoverScale"),
        uCoverOffset: gl.getUniformLocation(program, "uCoverOffset"),
        uDistortScale: gl.getUniformLocation(program, "uDistortScale"),
        uMosaicStrength: gl.getUniformLocation(program, "uMosaicStrength"),
      };
    }

    compileShader(type, source) {
      const gl = this.gl;
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.warn("[AerukPixelHover] WebGL shader compile failed:", gl.getShaderInfoLog(shader));
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    }

    createTexture(filter) {
      const gl = this.gl;
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      return tex;
    }

    bindContextEvents() {
      this.canvas.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
        this.lost = true;
      });
      this.canvas.addEventListener("webglcontextrestored", () => {
        this.lost = false;
        this.disabled = false;
        this.lastMedia = null;
        this.initContext();
      });
    }

    renderCard(card, media, mediaW, mediaH, coverScale, coverOffset) {
      if (this.disabled || this.lost || !this.gl || !this.program) return false;

      const gl = this.gl;
      const w = card.pixelWidth;
      const h = card.pixelHeight;
      if (w < 2 || h < 2) return false;

      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }

      gl.viewport(0, 0, w, h);
      gl.useProgram(this.program);

      // Upload source image or current video frame
      const isVideo = media.tagName === "VIDEO";
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.mediaTex);
      if (isVideo || this.lastMedia !== media) {
        try {
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, media);
          this.lastMedia = isVideo ? null : media;
        } catch (err) {
          // SecurityError on strict file:// origins -> gracefully fall back to Canvas 2D
          this.disabled = true;
          return false;
        }
      }

      // Upload grid displacement data texture (NEAREST filtered for sharp pixel blocks)
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.gridTex);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        card.cols,
        card.rows,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        card.gridBytes
      );

      gl.uniform1i(this.uniforms.uMediaTex, 0);
      gl.uniform1i(this.uniforms.uGridTex, 1);
      gl.uniform2f(this.uniforms.uGridSize, card.cols, card.rows);
      gl.uniform2f(this.uniforms.uCoverScale, coverScale[0], coverScale[1]);
      gl.uniform2f(this.uniforms.uCoverOffset, coverOffset[0], coverOffset[1]);
      gl.uniform1f(this.uniforms.uDistortScale, 0.145);
      gl.uniform1f(this.uniforms.uMosaicStrength, 0.52);

      if (this.isWebGL2) {
        gl.bindVertexArray(this.vao);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      } else {
        const loc = gl.getAttribLocation(this.program, "aPos");
        gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }

      // Blit GPU output onto the card's lightweight 2D canvas
      card.ctx.drawImage(this.canvas, 0, 0, w, h);
      return true;
    }

    destroy() {
      const gl = this.gl;
      if (!gl) return;
      if (this.mediaTex) gl.deleteTexture(this.mediaTex);
      if (this.gridTex) gl.deleteTexture(this.gridTex);
      if (this.vbo) gl.deleteBuffer(this.vbo);
      if (this.vao && this.isWebGL2) gl.deleteVertexArray(this.vao);
      if (this.program) gl.deleteProgram(this.program);
      this.gl = null;
      this.program = null;
      this.disabled = true;
    }
  }

  /* ------------------------------------------------------------------------
     Canvas 2D Pixel-Block Displacement Fallback (works even over file://)
     ------------------------------------------------------------------------ */
  function renderCardFallback2D(card, media, mediaW, mediaH, coverScale, coverOffset) {
    const ctx = card.ctx;
    const w = card.pixelWidth;
    const h = card.pixelHeight;
    const cols = card.cols;
    const rows = card.rows;
    const cellW = w / cols;
    const cellH = h / rows;

    const srcBaseX = coverOffset[0] * mediaW;
    const srcBaseY = coverOffset[1] * mediaH;
    const srcViewW = coverScale[0] * mediaW;
    const srcViewH = coverScale[1] * mediaH;

    // Crisp base frame first
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(media, srcBaseX, srcBaseY, srcViewW, srcViewH, 0, 0, w, h);

    // Draw displaced square tiles for active cells only
    const distortScale = 0.145;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        const vx = card.vx[idx];
        const vy = card.vy[idx];
        const mag = Math.hypot(vx, vy);
        if (mag < 0.008) continue;

        const u0 = c / cols - vx * distortScale;
        const v0 = r / rows - vy * distortScale;
        const sw = srcViewW / cols;
        const sh = srcViewH / rows;
        const sx = clamp(srcBaseX + u0 * srcViewW, 0, Math.max(0, mediaW - sw));
        const sy = clamp(srcBaseY + v0 * srcViewH, 0, Math.max(0, mediaH - sh));

        const dx = Math.floor(c * cellW);
        const dy = Math.floor(r * cellH);
        const dw = Math.ceil((c + 1) * cellW) - dx;
        const dh = Math.ceil((r + 1) * cellH) - dy;

        // Mosaic quantization on high-energy cells
        if (mag > 0.28) {
          const shrink = clamp(mag * 0.55, 0.12, 0.55);
          const qx = sx + sw * shrink * 0.5;
          const qy = sy + sh * shrink * 0.5;
          const qw = Math.max(1, sw * (1 - shrink));
          const qh = Math.max(1, sh * (1 - shrink));
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(media, qx, qy, qw, qh, dx, dy, dw, dh);
        } else {
          ctx.imageSmoothingEnabled = true;
          ctx.drawImage(media, sx, sy, sw, sh, dx, dy, dw, dh);
        }
      }
    }
  }

  /* ------------------------------------------------------------------------
     Helper: Compute object-fit: cover + object-position UV transform
     ------------------------------------------------------------------------ */
  const objPosCache = new WeakMap();

  function getCachedObjectPosition(mediaEl) {
    if (!mediaEl) return [0.5, 0.5];
    const cached = objPosCache.get(mediaEl);
    if (cached) return cached;
    let posX = 0.5;
    let posY = 0.5;
    const objPos = getComputedStyle(mediaEl).objectPosition;
    if (objPos) {
      const parts = objPos.trim().split(/\s+/);
      if (parts[0]) posX = parsePosKeyword(parts[0], 0.5);
      if (parts[1]) posY = parsePosKeyword(parts[1], 0.5);
    }
    const pair = [posX, posY];
    objPosCache.set(mediaEl, pair);
    return pair;
  }

  function computeCoverUV(canvasW, canvasH, mediaW, mediaH, mediaEl) {
    const canvasAspect = canvasW / Math.max(1, canvasH);
    const mediaAspect = mediaW / Math.max(1, mediaH);

    let scaleX = 1;
    let scaleY = 1;
    if (mediaAspect > canvasAspect) {
      scaleX = canvasAspect / mediaAspect;
    } else {
      scaleY = mediaAspect / canvasAspect;
    }

    const [posX, posY] = getCachedObjectPosition(mediaEl);

    return {
      scale: [scaleX, scaleY],
      offset: [(1 - scaleX) * posX, (1 - scaleY) * posY],
    };
  }

  function parsePosKeyword(token, fallback) {
    if (token === "left" || token === "top") return 0;
    if (token === "center") return 0.5;
    if (token === "right" || token === "bottom") return 1;
    if (token.endsWith("%")) {
      const pct = Number.parseFloat(token);
      if (Number.isFinite(pct)) return clamp(pct / 100, 0, 1);
    }
    return fallback;
  }

  function getActiveMedia(container) {
    // Approach preview card has multiple .expertise-frame layers
    const activeFrame = container.querySelector(".expertise-frame.active");
    if (activeFrame) {
      return activeFrame.querySelector("img, video");
    }
    return container.querySelector(".image-fallback img, .image-fallback video");
  }

  function getMediaDimensions(media) {
    if (!media) return null;
    if (media.tagName === "VIDEO") {
      if (media.readyState < 2 || !media.videoWidth || !media.videoHeight) return null;
      return { w: media.videoWidth, h: media.videoHeight };
    }
    if (!media.complete || !media.naturalWidth || !media.naturalHeight) return null;
    return { w: media.naturalWidth, h: media.naturalHeight };
  }

  /* ------------------------------------------------------------------------
     Per-Card Distortion State & Controller
     ------------------------------------------------------------------------ */
  class PixelHoverCard {
    constructor(container, manager) {
      this.container = container;
      this.manager = manager;

      this.canvas = document.createElement("canvas");
      this.canvas.className = "pixel-hover-canvas";
      this.canvas.setAttribute("aria-hidden", "true");
      this.ctx = this.canvas.getContext("2d", { alpha: false });

      // Insert right after .image-fallback (or after .expertise-frame list),
      // keeping .image-action, .project-tags, and .video-controls cleanly above
      const actionEl = container.querySelector(".image-action");
      if (actionEl) {
        container.insertBefore(this.canvas, actionEl);
      } else {
        container.appendChild(this.canvas);
      }

      this.pixelWidth = 0;
      this.pixelHeight = 0;
      this.cols = 24;
      this.rows = 24;
      this.vx = new Float32Array(this.cols * this.rows);
      this.vy = new Float32Array(this.cols * this.rows);
      this.gridBytes = new Uint8Array(this.cols * this.rows * 4);
      this.cellSeeds = new Float32Array(this.cols * this.rows);

      this.hovered = false;
      this.hasPrev = false;
      this.prevU = 0.5;
      this.prevV = 0.5;
      this.energy = 0;
      this.active = false;
      this.visible = false;
      this.rect = null;

      this.seedGrid();
      this.bindEvents();
    }

    seedGrid() {
      const total = this.cols * this.rows;
      for (let i = 0; i < total; i++) {
        // Deterministic pseudo-random per cell for organic stepped mosaic feel
        const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
        this.cellSeeds[i] = (s - Math.floor(s)) * 2 - 1;
      }
      for (let i = 0; i < total; i++) {
        const o = i * 4;
        this.gridBytes[o] = 128;
        this.gridBytes[o + 1] = 128;
        this.gridBytes[o + 2] = 0;
        this.gridBytes[o + 3] = 255;
      }
    }

    measure() {
      const rect = this.container.getBoundingClientRect();
      this.rect = rect;
      const cssW = Math.max(1, rect.width);
      const cssH = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

      const nextW = Math.max(2, Math.round(cssW * dpr));
      const nextH = Math.max(2, Math.round(cssH * dpr));

      // Square-proportioned pixel blocks regardless of 1:1, 16:9, or 4:5 aspect ratio
      const targetCellPx = clamp(Math.min(cssW, cssH) / 22, 18, 30);
      const nextCols = clamp(Math.round(cssW / targetCellPx), 16, 40);
      const nextRows = clamp(Math.round(cssH / targetCellPx), 12, 34);

      if (this.pixelWidth !== nextW || this.pixelHeight !== nextH) {
        this.pixelWidth = nextW;
        this.pixelHeight = nextH;
        this.canvas.width = nextW;
        this.canvas.height = nextH;
      }

      if (nextCols !== this.cols || nextRows !== this.rows) {
        this.cols = nextCols;
        this.rows = nextRows;
        const total = this.cols * this.rows;
        this.vx = new Float32Array(total);
        this.vy = new Float32Array(total);
        this.gridBytes = new Uint8Array(total * 4);
        this.cellSeeds = new Float32Array(total);
        this.seedGrid();
      }
    }

    bindEvents() {
      this.onPointerEnter = (e) => {
        if (reducedMotionQuery.matches || !finePointerQuery.matches || e.pointerType !== "mouse") return;
        this.hovered = true;
        this.measure();
        const uv = this.pointerToUV(e);
        this.prevU = uv.u;
        this.prevV = uv.v;
        this.hasPrev = true;
        // Subtle entry ripple so hovering immediately feels alive
        this.injectImpulse(uv.u, uv.v, 0.018, 0.014, 0.55);
        this.activate();
      };

      this.onPointerMove = (e) => {
        if (reducedMotionQuery.matches || !finePointerQuery.matches || e.pointerType !== "mouse") return;
        if (!this.hovered) {
          this.onPointerEnter(e);
          return;
        }
        const uv = this.pointerToUV(e);
        if (!this.hasPrev) {
          this.prevU = uv.u;
          this.prevV = uv.v;
          this.hasPrev = true;
          return;
        }

        const du = clamp(uv.u - this.prevU, -0.14, 0.14);
        const dv = clamp(uv.v - this.prevV, -0.14, 0.14);
        this.prevU = uv.u;
        this.prevV = uv.v;

        const speed = Math.hypot(du, dv);
        if (speed > 0.0004) {
          this.injectImpulse(uv.u, uv.v, du, dv, 1.0);
          this.activate();
        }
      };

      this.onPointerLeave = () => {
        this.hovered = false;
        this.hasPrev = false;
        this.rect = null;
      };

      this.container.addEventListener("pointerenter", this.onPointerEnter, { passive: true });
      this.container.addEventListener("pointermove", this.onPointerMove, { passive: true });
      this.container.addEventListener("pointerleave", this.onPointerLeave, { passive: true });
    }

    pointerToUV(e) {
      if (!this.rect) {
        this.rect = this.container.getBoundingClientRect();
      }
      const rect = this.rect;
      return {
        u: clamp((e.clientX - rect.left) / Math.max(1, rect.width), 0, 1),
        v: clamp((e.clientY - rect.top) / Math.max(1, rect.height), 0, 1),
      };
    }

    injectImpulse(u, v, du, dv, boost) {
      const cols = this.cols;
      const rows = this.rows;
      const radiusCells = 4.35;
      const strength = 22 * boost;
      const speed = Math.hypot(du, dv);

      const centerCol = u * cols;
      const centerRow = v * rows;
      const minC = Math.max(0, Math.floor(centerCol - radiusCells));
      const maxC = Math.min(cols - 1, Math.ceil(centerCol + radiusCells));
      const minR = Math.max(0, Math.floor(centerRow - radiusCells));
      const maxR = Math.min(rows - 1, Math.ceil(centerRow + radiusCells));

      for (let r = minR; r <= maxR; r++) {
        const dy = r + 0.5 - centerRow;
        for (let c = minC; c <= maxC; c++) {
          const dx = c + 0.5 - centerCol;
          const dist = Math.hypot(dx, dy);
          if (dist >= radiusCells) continue;

          const falloff = Math.pow(1 - dist / radiusCells, 1.85);
          const idx = r * cols + c;
          const seed = this.cellSeeds[idx];

          // Slight per-cell jitter creates crisp stair-stepped mosaic blocks
          const jitterX = seed * speed * 5.2 * falloff;
          const jitterY = -seed * speed * 3.8 * falloff;

          this.vx[idx] = clamp(this.vx[idx] + (du * strength * falloff) + jitterX, -1, 1);
          this.vy[idx] = clamp(this.vy[idx] + (dv * strength * falloff) + jitterY, -1, 1);
        }
      }
    }

    activate() {
      this.active = true;
      if (!this.visible) {
        this.visible = true;
        this.canvas.classList.add("is-active");
      }
      this.manager.requestTick();
    }

    reset() {
      this.vx.fill(0);
      this.vy.fill(0);
      this.energy = 0;
      this.active = false;
      this.hovered = false;
      this.hasPrev = false;
      if (this.visible) {
        this.visible = false;
        this.canvas.classList.remove("is-active");
      }
    }

    stepAndRender(dt, renderer) {
      if (!this.active) return false;

      // Exponential relaxation back to crisp image
      const decay = Math.exp(-3.45 * dt);
      const total = this.cols * this.rows;
      let maxMag = 0;

      for (let i = 0; i < total; i++) {
        let vx = this.vx[i] * decay;
        let vy = this.vy[i] * decay;

        if (Math.abs(vx) < 0.0012) vx = 0;
        if (Math.abs(vy) < 0.0012) vy = 0;

        this.vx[i] = vx;
        this.vy[i] = vy;

        const mag = Math.hypot(vx, vy);
        if (mag > maxMag) maxMag = mag;

        const o = i * 4;
        this.gridBytes[o] = clamp(Math.round(128 + vx * 127), 0, 255);
        this.gridBytes[o + 1] = clamp(Math.round(128 + vy * 127), 0, 255);
        this.gridBytes[o + 2] = clamp(Math.round(clamp(mag * 1.45, 0, 1) * 255), 0, 255);
        this.gridBytes[o + 3] = 255;
      }

      this.energy = maxMag;

      const media = getActiveMedia(this.container);
      const dims = getMediaDimensions(media);
      if (dims && this.pixelWidth > 1 && this.pixelHeight > 1) {
        const { scale, offset } = computeCoverUV(
          this.pixelWidth,
          this.pixelHeight,
          dims.w,
          dims.h,
          media
        );

        const usedWebGL = renderer.renderCard(this, media, dims.w, dims.h, scale, offset);
        if (!usedWebGL) {
          renderCardFallback2D(this, media, dims.w, dims.h, scale, offset);
        }
      }

      const isVideoPlaying = media && media.tagName === "VIDEO" && !media.paused;
      if (maxMag < 0.002 && !this.hovered) {
        this.active = false;
        if (this.visible) {
          this.visible = false;
          this.canvas.classList.remove("is-active");
        }
        return false;
      }

      // If hovered but energy settled and not a playing video, keep idle until pointer moves
      if (maxMag < 0.002 && this.hovered && !isVideoPlaying) {
        this.active = false;
        if (this.visible) {
          this.visible = false;
          this.canvas.classList.remove("is-active");
        }
        return false;
      }

      return true;
    }

    destroy() {
      this.container.removeEventListener("pointerenter", this.onPointerEnter);
      this.container.removeEventListener("pointermove", this.onPointerMove);
      this.container.removeEventListener("pointerleave", this.onPointerLeave);
      this.canvas.remove();
    }
  }

  /* ------------------------------------------------------------------------
     Manager Singleton
     ------------------------------------------------------------------------ */
  const manager = {
    cards: [],
    renderer: null,
    rafId: 0,
    lastTime: 0,
    initialized: false,

    init() {
      if (this.initialized) return;
      this.initialized = true;

      this.renderer = new SharedWebGLRenderer();
      const containers = Array.from(document.querySelectorAll(".curved-image[data-pointer-card]"));
      this.cards = containers.map((el) => new PixelHoverCard(el, this));

      this.onScroll = () => {
        for (let i = 0; i < this.cards.length; i++) {
          this.cards[i].rect = null;
        }
      };

      this.onResize = () => {
        this.cards.forEach((c) => {
          c.rect = null;
          if (c.active || c.hovered) c.measure();
        });
      };

      this.onVisibilityChange = () => {
        if (document.hidden && this.rafId) {
          window.cancelAnimationFrame(this.rafId);
          this.rafId = 0;
          this.lastTime = 0;
        } else if (!document.hidden && this.cards.some((c) => c.active)) {
          this.requestTick();
        }
      };

      this.onReducedMotionChange = () => {
        if (reducedMotionQuery.matches) {
          this.cards.forEach((c) => c.reset());
        }
      };

      this.onPageHide = () => {
        if (this.rafId) {
          window.cancelAnimationFrame(this.rafId);
          this.rafId = 0;
        }
        this.renderer?.destroy();
      };

      window.addEventListener("scroll", this.onScroll, { passive: true });
      window.addEventListener("resize", this.onResize, { passive: true });
      document.addEventListener("visibilitychange", this.onVisibilityChange);
      reducedMotionQuery.addEventListener("change", this.onReducedMotionChange);
      window.addEventListener("pagehide", this.onPageHide);
    },

    resetContainer(container) {
      const card = this.cards.find((c) => c.container === container);
      if (card) card.reset();
    },

    requestTick() {
      if (!this.rafId && !document.hidden && !reducedMotionQuery.matches) {
        if (!this.lastTime) this.lastTime = performance.now();
        this.rafId = window.requestAnimationFrame((now) => this.tick(now));
      }
    },

    tick(now) {
      this.rafId = 0;
      if (document.hidden || reducedMotionQuery.matches) {
        this.lastTime = 0;
        return;
      }

      const rawDt = this.lastTime ? (now - this.lastTime) / 1000 : 1 / 60;
      const dt = rawDt > 0 ? clamp(rawDt, 0.001, 0.033) : 1 / 120;
      this.lastTime = now;

      let anyActive = false;
      for (let i = 0; i < this.cards.length; i++) {
        if (this.cards[i].stepAndRender(dt, this.renderer)) {
          anyActive = true;
        }
      }

      if (anyActive) {
        this.requestTick();
      } else {
        this.lastTime = 0;
      }
    },
  };

  window.AerukPixelHover = manager;
})();

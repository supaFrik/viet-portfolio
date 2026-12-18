/* ==========================================================================
   Aeruk — Interactive Portfolio Behaviors
   Scroll choreography, chrome orbit, pointer badges, approach tabs,
   testimonials carousel, mobile band menu, cookie panel, and demo drawers.
   ========================================================================== */

(() => {
  "use strict";

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const mobileQuery = window.matchMedia("(max-width: 800px)");
  const finePointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");

  /* ------------------------------------------------------------------------
     1. Observed Portfolio & Section Data (grounded in https://aerukart.com/)
     ------------------------------------------------------------------------ */
  const PROJECTS = {
    bandy: {
      slug: "bandy",
      title: "Bandy",
      year: "2024",
      tags: ["3D Design", "Art Direction", "Motion Design", "UX/UI Design"],
      mediaType: "video",
      mediaSrc: "./assets/projects/bandy-hero.webm",
      poster: "./assets/projects/bandy-poster.webp",
      summary:
        "Animated brand mark, 3D visual exploration, art direction, and UX/UI design created for Bandy. Combines sculptural motion and sharp architectural interface framing.",
      liveUrl: "https://aerukart.com/work/bandy",
    },
    "annais-paris": {
      slug: "annais-paris",
      title: "Annaïs Paris",
      year: "2026",
      tags: ["UX/UI Design"],
      mediaType: "image",
      mediaSrc: "./assets/projects/annais-paris-cover.webp",
      summary:
        "Skincare e-commerce UX/UI redesign focused on mobile-first shopping journeys, editorial product presentation, and interactive Figma prototypes prepared for development.",
      liveUrl: "https://aerukart.com/work/annais-paris",
    },
    junita: {
      slug: "junita",
      title: "Junita",
      year: "2025",
      tags: ["Art Direction"],
      mediaType: "image",
      mediaSrc: "./assets/projects/junita-cover.webp",
      summary:
        "Complete rebranding and art direction for Junita’s canned wine range—covering logotype exploration, colour direction, packaging system, and brand usage documentation.",
      liveUrl: "https://aerukart.com/work/junita",
    },
    "aeruk-playing-card": {
      slug: "aeruk-playing-card",
      title: "Aeruk Playing Card",
      year: "2023",
      tags: ["Art Direction"],
      mediaType: "video",
      mediaSrc: "./assets/projects/aeruk-playing-card.webm",
      poster: "./assets/projects/aeruk-playing-card-poster.webp",
      summary:
        "Personal art direction piece presenting a custom deck of black playing cards featuring stark red and white geometric suits and tactile print-inspired motion.",
      liveUrl: "https://aerukart.com/work/aeruk-playing-card",
    },
    "crm-tech-o": {
      slug: "crm-tech-o",
      title: "CRM TECH-O",
      year: "2025",
      tags: ["UX/UI Design"],
      mediaType: "image",
      mediaSrc: "./assets/projects/crm-tech-o-cover.webp",
      summary:
        "High-fidelity Figma prototype for TECH-O’s CRM interface—one of Doomin’s first freelance commissions under the Aeruk name, structuring dense operational workflows with clarity.",
      liveUrl: "https://aerukart.com/work/crm-tech-o",
    },
    "les-biscuits-de-delphine": {
      slug: "les-biscuits-de-delphine",
      title: "Les Biscuits de Delphine",
      year: "2026",
      tags: ["UX/UI Design", "WordPress"],
      mediaType: "video",
      mediaSrc: "./assets/projects/biscuits-delphine.mp4",
      poster: "",
      summary:
        "Custom e-commerce website designed in Figma and implemented in WordPress for artisan biscuit maker Delphine Baurain Le Bret, translating her artisanal universe to desktop and mobile.",
      liveUrl: "https://aerukart.com/work/les-biscuits-de-delphine",
    },
    "aeruk-site-2025": {
      slug: "aeruk-site-2025",
      title: "Aeruk Portfolio 2025",
      year: "2025",
      tags: ["UX/UI Design", "WordPress", "Art Direction"],
      mediaType: "image",
      mediaSrc: "./assets/projects/aeruk-site-2025-cover.webp",
      summary:
        "2025 edition of the Aeruk portfolio—recognized with an Awwwards Honorable Mention—pairing obsidian atmospheric lighting, bold typographic contrasts, and bespoke web implementation.",
      liveUrl: "https://aerukart.com/work/aeruk-site-2025",
    },
    "academy-rivals": {
      slug: "academy-rivals",
      title: "Academy Rivals",
      year: "2024",
      tags: ["Art Direction"],
      mediaType: "image",
      mediaSrc: "./assets/projects/academy-rivals-cover.webp",
      summary:
        "Competitive esports visual identity and art direction for Academy Rivals, anchored by a dark metallic trophy emblem and high-contrast tournament broadcast visuals.",
      liveUrl: "https://aerukart.com/work/academy-rivals",
    },
  };

  const EXPERTISE_TABS = [
    {
      id: "ux-ui",
      slug: "annais-paris",
      title: "Annaïs Paris",
      year: "2026",
      tags: ["UX/UI Design"],
      text: "I organise content and user journeys, then design the screens in Figma. Interactive prototypes show how navigation, content and actions fit together before development begins.",
    },
    {
      id: "creation-digitale",
      slug: "junita",
      title: "Junita",
      year: "2025",
      tags: ["Art Direction"],
      text: "I explore visual directions through logo sketches, type and colour studies. Once a direction is chosen, I develop the identity and document how to use it on screen and in print.",
    },
    {
      id: "wordpress",
      slug: "aeruk-site-2025",
      title: "Aeruk Portfolio 2025",
      year: "2025",
      tags: ["UX/UI Design", "WordPress", "Art Direction"],
      text: "I build websites with WordPress or custom code. I implement the layouts and interactions, adapt them to mobile, and prepare the site for launch and day-to-day content updates.",
    },
  ];

  const TESTIMONIALS = [
    { author: "Thibaut-Maëns RABIER" },
    { author: "Delphine Baurain Le Bret" },
  ];

  /* ------------------------------------------------------------------------
     2. Kinetic RollText Hydration
     ------------------------------------------------------------------------ */
  function hydrateRollText() {
    document.querySelectorAll(".roll-text[data-roll]").forEach((el) => {
      if (el.querySelector(".roll-track")) return;
      const text = el.getAttribute("data-roll") || el.textContent || "";
      const offset = Number.parseInt(el.getAttribute("data-roll-offset") || "0", 10);
      const track = document.createElement("span");
      track.className = "roll-track";
      track.setAttribute("aria-hidden", "true");

      Array.from(text).forEach((char, i) => {
        const span = document.createElement("span");
        span.className = "roll-letter";
        span.setAttribute("data-letter", char);
        span.style.setProperty("--roll-delay", `${18 * Math.min(i + offset, 16)}ms`);
        span.textContent = char;
        track.appendChild(span);
      });
      el.appendChild(track);
    });
  }

  /* ------------------------------------------------------------------------
     3. Toast Helper
     ------------------------------------------------------------------------ */
  const toastEl = document.getElementById("site-toast");
  let toastTimer = null;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastEl.classList.remove("is-visible");
    }, 3200);
  }

  /* ------------------------------------------------------------------------
     4. Scroll Reveal & 6x4 Project Card Mask Tiles
     ------------------------------------------------------------------------ */
  function initScrollReveals() {
    document.querySelectorAll(".image-mask").forEach((mask) => {
      const frag = document.createDocumentFragment();
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 6; col++) {
          const tile = document.createElement("span");
          const delay = ((row * 35 + col * 28 + ((row * 7 + col * 13) % 5) * 24) % 260);
          tile.style.setProperty("--tile-delay", `${delay}ms`);
          frag.appendChild(tile);
        }
      }
      mask.appendChild(frag);
    });

    const revealItems = Array.from(document.querySelectorAll("[data-reveal]"));
    if (reducedMotionQuery.matches || !("IntersectionObserver" in window)) {
      revealItems.forEach((el) => el.classList.add("is-revealed"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );

    revealItems.forEach((el) => observer.observe(el));
  }

  /* ------------------------------------------------------------------------
     5. Hero Pinned Scroll Choreography & Interactive Chrome Orbit
     ------------------------------------------------------------------------ */
  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  function storyPhase(progress, start, end) {
    const t = clamp((progress - start) / (end - start), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function damp(current, target, dt, lambda = 8) {
    const next = current + (target - current) * (1 - Math.exp(-lambda * clamp(dt, 0, 0.064)));
    return Math.abs(next - target) < 5e-5 ? target : next;
  }

  const CHROME_KEYFRAMES = [
    { at: 0, x: 0.5, y: 0.64, stacked: 0 },
    { at: 0.08, x: 0.5, y: 0.64, stacked: 0 },
    { at: 0.24, x: 0.5, y: 0.64, stacked: 0 },
    { at: 0.34, x: 0.5, y: 0.64, stacked: 0 },
    { at: 0.46, x: 0.2, y: 0.44, chapter: 0 },
    { at: 0.57, x: 0.2, y: 0.44, chapter: 0 },
    { at: 0.69, x: 0.8, y: 0.44, chapter: 1 },
    { at: 0.8, x: 0.8, y: 0.44, chapter: 1 },
    { at: 0.9, x: 0.5, y: 0.34, stacked: 1 },
    { at: 1, x: 0.5, y: 0.34, stacked: 1 },
  ];

  const CHAPTER_RANGES = [
    [0.14, 0.23, 0.32, 0.4],
    [0.38, 0.46, 0.56, 0.64],
    [0.62, 0.7, 0.79, 0.86],
    [0.84, 0.91, 0.97, 1],
  ];

  function chapterPose(progress, idx) {
    const [inStart, inEnd, outStart, outEnd] = CHAPTER_RANGES[idx];
    const enter = storyPhase(progress, inStart, inEnd);
    const exit = idx === CHAPTER_RANGES.length - 1 ? 0 : storyPhase(progress, outStart, outEnd);
    return {
      opacity: enter * (1 - exit),
      y: (1 - enter) * 64 - 80 * exit,
      scale: 0.94 + 0.06 * enter - 0.04 * exit,
      blur: (1 - enter + exit) * 6,
    };
  }

  function chromePose(progress, isMobile, chapterY, stackedY) {
    const p = clamp(progress, 0, 1);
    const nextIdx = Math.max(1, CHROME_KEYFRAMES.findIndex((k) => k.at >= p));
    const prev = CHROME_KEYFRAMES[nextIdx - 1];
    const next = CHROME_KEYFRAMES[nextIdx];
    const localT = storyPhase(p, prev.at, next.at);

    const resolveAxis = (kf, axis) => {
      if (axis === "y") {
        if (kf.chapter !== undefined) return chapterY[kf.chapter];
        if (kf.stacked !== undefined) return stackedY[kf.stacked];
      }
      return kf[axis];
    };

    const lerp = (axis) => resolveAxis(prev, axis) + (resolveAxis(next, axis) - resolveAxis(prev, axis)) * localT;
    const appear = storyPhase(p, 0, 0.22);
    const anchorX = isMobile ? 0.5 : lerp("x");
    const anchorY = isMobile ? 0.68 - 0.34 * storyPhase(p, 0.8, 0.9) : lerp("y");

    return {
      anchorX: 0.5 + (anchorX - 0.5) * appear,
      anchorY: 0.5 + (anchorY - 0.5) * appear,
      scale: 0.04 + 0.96 * appear,
      opacity: appear,
    };
  }

  function initHeroChoreography() {
    const hero = document.querySelector(".hero");
    const stage = hero?.querySelector(".hero-stage");
    const storyGrid = hero?.querySelector(".story-grid");
    const chromeWrap = hero?.querySelector("[data-hero-chrome]");
    const chromeObject = hero?.querySelector("[data-hero-object]");
    const chromeCrop = hero?.querySelector(".chrome-crop");
    const chromeInner = document.getElementById("chrome-stage-inner");
    const chromeCanvas = document.getElementById("chrome-canvas");
    const orbitBtn = document.getElementById("chrome-orbit-control");
    const heroCopy = hero?.querySelector("[data-hero-copy]");
    const heroClients = hero?.querySelector("[data-hero-clients]");
    const heroScrollCue = document.getElementById("hero-scroll-cue");
    const chapters = Array.from(hero?.querySelectorAll("[data-story-chapter]") || []);
    const homeGlow = hero?.querySelector(".home-glow");
    const storyLight = hero?.querySelector(".story-light");
    const expertiseGlow = document.querySelector(".expertise-glow");

    if (!hero || !stage || !chromeWrap || !chromeCrop || !chromeInner || !orbitBtn) return;

    let webglReady = false;
    const chromeRenderer =
      chromeCanvas && window.AerukChromeWebGL
        ? window.AerukChromeWebGL.create({
            canvas: chromeCanvas,
            modelUrl: "./assets/aeruk-chrome.glb",
            onReady: (info) => {
              webglReady = true;
              chromeObject?.classList.add("is-webgl-ready");
              if (chromeObject) chromeObject.dataset.chromeRenderer = info.api;
              chromeInner.style.removeProperty("transform");
              applyFrame();
              requestTick();
            },
            onContextLost: () => {
              webglReady = false;
              chromeObject?.classList.remove("is-webgl-ready");
            },
            onContextRestored: () => {
              webglReady = true;
              chromeObject?.classList.add("is-webgl-ready");
              applyFrame();
              requestTick();
            },
            onFallback: () => {
              webglReady = false;
              chromeObject?.classList.remove("is-webgl-ready");
              if (chromeObject) chromeObject.dataset.chromeRenderer = "fallback";
              applyFrame();
            },
          })
        : null;

    let heroTop = 0;
    let stageW = 1;
    let stageH = 1;
    let scrollRange = 1;
    let expertiseTop = 0;
    let expertiseHeight = 0;
    let baseCenterX = 0;
    let baseCenterY = 0;
    let contentLeft = 0;
    let contentWidth = 1;
    let chapterY = [0.5, 0.5];
    let stackedY = [0.64, 0.34];

    let targetProgress = 0;
    let targetPointerX = 0;
    let targetPointerY = 0;
    let targetYaw = 0;
    let targetPitch = 0;
    let isDragging = false;
    let dragState = null;

    const state = {
      progress: 0,
      pointerX: 0,
      pointerY: 0,
      yaw: 0,
      pitch: 0,
      floatPhase: 0,
    };

    let rafId = 0;
    let lastTime = 0;
    let isVisible = true;

    function measure() {
      heroTop = hero.getBoundingClientRect().top + window.scrollY;
      stageW = Math.max(1, stage.clientWidth);
      stageH = Math.max(1, stage.clientHeight);
      scrollRange = Math.max(1, hero.offsetHeight - stageH);

      if (expertiseGlow?.parentElement) {
        const expRect = expertiseGlow.parentElement.getBoundingClientRect();
        expertiseTop = expRect.top + window.scrollY;
        expertiseHeight = expRect.height;
      }

      const cs = getComputedStyle(chromeWrap);
      baseCenterX = Number.parseFloat(cs.left) + Number.parseFloat(cs.width) / 2;
      baseCenterY = Number.parseFloat(cs.top) + Number.parseFloat(cs.height) / 2;

      const gridLines = Array.from(storyGrid.children);
      const gridRect = storyGrid.getBoundingClientRect();
      const stageRect = stage.getBoundingClientRect();
      const inset = mobileQuery.matches || gridLines.length < 2
        ? 0
        : gridLines[1].getBoundingClientRect().left - gridRect.left;

      contentLeft = gridRect.left - stageRect.left + inset;
      contentWidth = Math.max(1, gridRect.width - 2 * inset);
      chapterY = [chapters[1], chapters[2]].map((el) => (el ? el.offsetTop / stageH : 0.5));
      stackedY = [0.64, 0.34];

      [chapters[0], chapters[3]].forEach((el, idx) => {
        if (!el) return;
        if (mobileQuery.matches || reducedMotionQuery.matches) {
          el.style.removeProperty("translate");
          return;
        }
        const chromeH = Number.parseFloat(cs.height);
        const topBound = -0.385 * chromeH;
        const bottomBound = 0.211 * chromeH;
        const targetY = stackedY[idx] * stageH;
        const shift = stageH / 2 - (Math.min(el.offsetTop, targetY + topBound) + Math.max(el.offsetTop + el.offsetHeight, targetY + bottomBound)) / 2;
        el.style.translate = `-50% ${shift}px`;
        stackedY[idx] += shift / stageH;
      });

      onScroll();
    }

    function applyFrame() {
      if (reducedMotionQuery.matches) {
        [chromeWrap, chromeCrop, chromeInner, heroCopy, heroClients, heroScrollCue, ...chapters, homeGlow, storyLight].forEach((el) => {
          if (el) el.removeAttribute("style");
        });
        heroCopy.inert = false;
        heroClients.inert = false;
        if (heroScrollCue) heroScrollCue.inert = false;
        orbitBtn.inert = false;

        if (webglReady && chromeRenderer) {
          chromeRenderer.render({
            progress: 0,
            pointerX: 0,
            pointerY: 0,
            yawDeg: state.yaw,
            pitchDeg: state.pitch,
            floatPhase: 0,
            reducedMotion: true,
            opacity: 1,
          });
        } else if (state.yaw !== 0 || state.pitch !== 0) {
          chromeInner.style.transform = `rotateY(${state.yaw.toFixed(2)}deg) rotateX(${state.pitch.toFixed(2)}deg)`;
        }
        return;
      }

      const p = state.progress;
      const pose = chromePose(p, mobileQuery.matches, chapterY, stackedY);
      const anchorPxX = contentLeft + contentWidth * pose.anchorX;
      const dx = anchorPxX - baseCenterX;
      const dy = stageH * pose.anchorY - baseCenterY;

      chromeWrap.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
      chromeWrap.style.opacity = `${pose.opacity}`;
      chromeCrop.style.transform = `scale(${pose.scale})`;
      orbitBtn.inert = pose.opacity < 0.75;

      if (webglReady && chromeRenderer) {
        chromeInner.style.removeProperty("transform");
        chromeRenderer.render({
          progress: p,
          pointerX: state.pointerX,
          pointerY: state.pointerY,
          yawDeg: state.yaw,
          pitchDeg: state.pitch,
          floatPhase: state.floatPhase,
          reducedMotion: false,
          opacity: pose.opacity,
        });
      } else {
        // Fallback 2.5D interactive tilt + subtle continuous float
        const floatY = Math.sin(state.floatPhase) * 6;
        const rotY = state.yaw + state.pointerX * 12 + Math.sin(state.floatPhase * 0.6) * 5;
        const rotX = state.pitch - state.pointerY * 9 + Math.cos(state.floatPhase * 0.5) * 3;
        chromeInner.style.transform = `translate3d(0, ${floatY}px, 0) rotateY(${rotY.toFixed(2)}deg) rotateX(${rotX.toFixed(2)}deg)`;
        chromeInner.style.setProperty("--sheen-x", `${clamp(50 + state.pointerX * 30 + state.yaw * 0.6, 10, 90)}%`);
        chromeInner.style.setProperty("--sheen-y", `${clamp(40 + state.pointerY * 25 - state.pitch * 0.6, 10, 90)}%`);
      }

      // Hero intro copy + clients fade out smoothly
      const introOut = storyPhase(p, 0.025, 0.14);
      if (introOut >= 0.996) {
        if (heroCopy.style.visibility !== "hidden") {
          heroCopy.style.opacity = "0";
          heroCopy.style.visibility = "hidden";
          heroCopy.style.filter = "none";
          heroCopy.inert = true;
        }
      } else {
        heroCopy.style.visibility = "visible";
        heroCopy.style.opacity = `${1 - introOut}`;
        heroCopy.style.transform = `translate3d(0, ${-100 * introOut}px, 0) scale(${1 - 0.1 * introOut})`;
        heroCopy.style.filter = introOut > 0.015 ? `blur(${(6 * introOut).toFixed(2)}px)` : "none";
        heroCopy.inert = introOut > 0.95;
      }

      heroClients.style.opacity = `${1 - introOut}`;
      heroClients.style.transform = `translate3d(0, ${16 * introOut}px, 0)`;
      heroClients.inert = introOut > 0.95;

      if (heroScrollCue) {
        const cueOut = storyPhase(p, 0.015, 0.11);
        heroScrollCue.style.opacity = `${1 - cueOut}`;
        heroScrollCue.style.transform = `translate3d(0, ${18 * cueOut}px, 0)`;
        heroScrollCue.inert = cueOut > 0.9;
      }

      // 4 Story chapters — skip GPU blur/transform work on invisible chapters
      chapters.forEach((chapter, idx) => {
        const cp = chapterPose(p, idx);
        if (cp.opacity < 0.003) {
          if (chapter.style.visibility !== "hidden") {
            chapter.style.opacity = "0";
            chapter.style.visibility = "hidden";
            chapter.style.filter = "none";
          }
          return;
        }
        chapter.style.visibility = "visible";
        chapter.style.opacity = `${cp.opacity}`;
        chapter.style.transform = `translate3d(0, ${cp.y}px, 0) scale(${cp.scale})`;
        chapter.style.filter = cp.blur > 0.1 ? `blur(${cp.blur.toFixed(2)}px)` : "none";
      });

      // Atmospheric light choreography
      const lightStrength = storyPhase(p, 0.06, 0.24) * (1 - storyPhase(p, 0.91, 1));
      if (homeGlow) homeGlow.style.opacity = `${1 - storyPhase(p, 0.08, 0.28)}`;
      if (storyLight) {
        storyLight.style.opacity = `${0.72 * lightStrength}`;
        storyLight.style.transform = `translate3d(${(anchorPxX - 0.5 * stageW) * 0.42}px, ${(pose.anchorY - 0.5) * stageH * 0.22}px, 0)`;
      }
    }

    function tick(now) {
      rafId = 0;
      if (!isVisible || document.hidden) {
        lastTime = 0;
        return;
      }

      const rawDt = lastTime ? (now - lastTime) / 1000 : 1 / 60;
      const dt = rawDt > 0 ? clamp(rawDt, 0.001, 0.04) : 1 / 120;
      lastTime = now;

      if (reducedMotionQuery.matches) {
        state.yaw = targetYaw;
        state.pitch = targetPitch;
      } else {
        // Avoid double-damping lag when smooth scroll already eases window.scrollY
        const scrollLambda = document.documentElement.classList.contains("is-smooth-scroll") ? 28 : 13;
        state.progress = damp(state.progress, targetProgress, dt, scrollLambda);
        state.pointerX = damp(state.pointerX, targetPointerX, dt, 10);
        state.pointerY = damp(state.pointerY, targetPointerY, dt, 10);
        state.yaw = damp(state.yaw, targetYaw, dt, 16);
        state.pitch = damp(state.pitch, targetPitch, dt, 16);
        if (!isDragging && state.progress > 0.005) {
          state.floatPhase = (state.floatPhase + dt * 1.15) % (Math.PI * 200);
        }
      }

      applyFrame();

      const needsMore =
        !reducedMotionQuery.matches &&
        (state.progress > 0.005 ||
          state.progress !== targetProgress ||
          state.pointerX !== targetPointerX ||
          state.pointerY !== targetPointerY ||
          state.yaw !== targetYaw ||
          state.pitch !== targetPitch);

      if (needsMore) {
        requestTick();
      } else {
        lastTime = 0;
      }
    }

    function requestTick() {
      if (!rafId && isVisible && !document.hidden) {
        if (!lastTime) lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    }

    function updateScrollFromY(scrollY) {
      targetProgress = reducedMotionQuery.matches
        ? 0
        : clamp((scrollY - heroTop) / scrollRange, 0, 1);
      requestTick();

      // Subtle parallax on 03 / Approach radial glow using cached geometry (zero forced layout)
      if (expertiseGlow && expertiseHeight > 0 && !reducedMotionQuery.matches) {
        const vh = window.innerHeight || 900;
        const relTop = expertiseTop - scrollY;
        if (relTop < vh && relTop + expertiseHeight > 0) {
          const ratio = clamp((vh - relTop) / (vh + expertiseHeight), 0, 1);
          expertiseGlow.style.transform = `translate3d(0, ${(ratio - 0.5) * 110}px, 0)`;
        }
      }
    }

    function onScroll() {
      updateScrollFromY(window.scrollY);
    }

    // Orbit Drag & Keyboard Rotation on Chrome Centerpiece
    orbitBtn.addEventListener("pointerdown", (e) => {
      if (orbitBtn.disabled || orbitBtn.inert || e.button !== 0 || !e.isPrimary) return;
      if (e.pointerType === "mouse") e.preventDefault();
      isDragging = true;
      dragState = { id: e.pointerId, x: e.clientX, y: e.clientY };
      orbitBtn.setPointerCapture(e.pointerId);
      orbitBtn.classList.add("is-dragging");
      chromeObject?.classList.add("is-interacting");
      requestTick();
    });

    orbitBtn.addEventListener("pointermove", (e) => {
      if (!dragState || e.pointerId !== dragState.id) return;
      const dx = e.clientX - dragState.x;
      const dy = e.clientY - dragState.y;
      dragState.x = e.clientX;
      dragState.y = e.clientY;
      if (webglReady) {
        targetYaw += dx * 0.42;
        targetPitch = clamp(targetPitch - dy * 0.32, -65, 65);
      } else {
        targetYaw = clamp(targetYaw + dx * 0.25, -45, 45);
        targetPitch = clamp(targetPitch - dy * 0.22, -32, 32);
      }
      requestTick();
    });

    function endDrag() {
      if (!dragState) return;
      if (orbitBtn.hasPointerCapture(dragState.id)) {
        orbitBtn.releasePointerCapture(dragState.id);
      }
      dragState = null;
      isDragging = false;
      orbitBtn.classList.remove("is-dragging");
      chromeObject?.classList.remove("is-interacting");
    }

    ["pointerup", "pointercancel", "lostpointercapture"].forEach((evt) => {
      orbitBtn.addEventListener(evt, endDrag);
    });

    orbitBtn.addEventListener("dblclick", () => {
      targetYaw = 0;
      targetPitch = 0;
      requestTick();
    });

    orbitBtn.addEventListener("keydown", (e) => {
      const yawStep = webglReady ? 18 : 10;
      const pitchStep = webglReady ? 14 : 10;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        targetYaw = webglReady ? targetYaw - yawStep : clamp(targetYaw - yawStep, -45, 45);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        targetYaw = webglReady ? targetYaw + yawStep : clamp(targetYaw + yawStep, -45, 45);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        targetPitch = clamp(targetPitch + pitchStep, webglReady ? -65 : -32, webglReady ? 65 : 32);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        targetPitch = clamp(targetPitch - pitchStep, webglReady ? -65 : -32, webglReady ? 65 : 32);
      } else if (e.key === "Enter" || e.key === "Home") {
        e.preventDefault();
        targetYaw = 0;
        targetPitch = 0;
      } else {
        return;
      }
      requestTick();
    });

    stage.addEventListener(
      "pointermove",
      (e) => {
        if (isDragging || reducedMotionQuery.matches || !finePointerQuery.matches || e.pointerType !== "mouse") return;
        targetPointerX = clamp((e.clientX / stageW - 0.5) * 2, -1, 1);
        targetPointerY = clamp((e.clientY / stageH - 0.5) * 2, -1, 1);
        requestTick();
      },
      { passive: true }
    );

    stage.addEventListener("pointerleave", () => {
      targetPointerX = 0;
      targetPointerY = 0;
      requestTick();
    });

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure, { passive: true });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        lastTime = 0;
      } else if (isVisible) {
        requestTick();
      }
    });
    reducedMotionQuery.addEventListener("change", measure);
    mobileQuery.addEventListener("change", measure);

    if ("IntersectionObserver" in window) {
      const heroObserver = new IntersectionObserver(([entry]) => {
        isVisible = entry.isIntersecting;
        if (isVisible) requestTick();
      });
      heroObserver.observe(hero);
    }

    measure();
    return { updateScrollFromY };
  }

  /* ------------------------------------------------------------------------
     6. Viewport Video Autoplay & Accessible Pause/Play Controls
     ------------------------------------------------------------------------ */
  function initVideos() {
    const videos = Array.from(document.querySelectorAll("video[data-autoplay-video]"));
    if (!videos.length) return;

    videos.forEach((video) => {
      const frame = video.closest(".project-image");
      if (!frame) return;

      const controls = document.createElement("div");
      controls.className = "video-controls";
      const toggleBtn = document.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.className = "video-toggle";
      toggleBtn.textContent = reducedMotionQuery.matches ? "Play" : "Pause";
      toggleBtn.setAttribute("aria-label", reducedMotionQuery.matches ? "Play project preview video" : "Pause project preview video");

      let userPaused = reducedMotionQuery.matches;

      toggleBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (video.paused) {
          userPaused = false;
          video.play().catch(() => {});
          toggleBtn.textContent = "Pause";
          toggleBtn.setAttribute("aria-label", "Pause project preview video");
        } else {
          userPaused = true;
          video.pause();
          toggleBtn.textContent = "Play";
          toggleBtn.setAttribute("aria-label", "Play project preview video");
        }
      });

      controls.appendChild(toggleBtn);
      frame.appendChild(controls);
      video._isUserPaused = () => userPaused;
    });

    if (!("IntersectionObserver" in window) || reducedMotionQuery.matches) return;

    const videoObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const video = entry.target;
          if (entry.isIntersecting) {
            if (!video._isUserPaused?.()) {
              video.play().catch(() => {});
            }
          } else {
            video.pause();
          }
        });
      },
      { threshold: 0.2 }
    );

    videos.forEach((v) => videoObserver.observe(v));
  }

  /* ------------------------------------------------------------------------
     7. Lazy / Damped Pointer-Tracking View Badges on Project Cards
     ------------------------------------------------------------------------ */
  function initPointerBadges() {
    if (!finePointerQuery.matches) return;

    const cards = Array.from(document.querySelectorAll("[data-pointer-card]"));
    const controllers = [];

    cards.forEach((card) => {
      const actionEl = card.querySelector(".image-action");
      if (!actionEl) return;

      const state = {
        curX: 0,
        curY: 0,
        targetX: 0,
        targetY: 0,
        rafId: 0,
        lastTime: 0,
        rect: null,
        hovered: false,
      };

      function refreshRect() {
        state.rect = card.getBoundingClientRect();
      }

      function getClampedPos(e) {
        if (!state.rect) refreshRect();
        const rect = state.rect;
        return {
          x: clamp(e.clientX - rect.left, 44, Math.max(44, rect.width - 44)),
          y: clamp(e.clientY - rect.top, 26, Math.max(26, rect.height - 26)),
        };
      }

      function applyPos() {
        actionEl.style.transform = `translate3d(${state.curX.toFixed(2)}px, ${state.curY.toFixed(2)}px, 0) translate(-50%, -50%) scale(1)`;
      }

      function tick(now) {
        state.rafId = 0;
        if (!state.hovered) {
          state.lastTime = 0;
          return;
        }

        const rawDt = state.lastTime ? (now - state.lastTime) / 1000 : 1 / 60;
        const dt = rawDt > 0 ? clamp(rawDt, 0.001, 0.033) : 1 / 120;
        state.lastTime = now;

        state.curX = damp(state.curX, state.targetX, dt, 18);
        state.curY = damp(state.curY, state.targetY, dt, 18);
        applyPos();

        if (
          Math.abs(state.curX - state.targetX) > 0.12 ||
          Math.abs(state.curY - state.targetY) > 0.12
        ) {
          state.rafId = window.requestAnimationFrame(tick);
        } else {
          state.curX = state.targetX;
          state.curY = state.targetY;
          applyPos();
          state.lastTime = 0;
        }
      }

      card.addEventListener("pointerenter", (e) => {
        if (e.pointerType !== "mouse") return;
        state.hovered = true;
        refreshRect();
        const pos = getClampedPos(e);
        state.curX = pos.x;
        state.curY = pos.y;
        state.targetX = pos.x;
        state.targetY = pos.y;
        applyPos();
        card.setAttribute("data-pointer-active", "true");
      });

      card.addEventListener(
        "pointermove",
        (e) => {
          if (e.pointerType !== "mouse") return;
          if (!state.hovered) {
            state.hovered = true;
            refreshRect();
            card.setAttribute("data-pointer-active", "true");
          }
          const pos = getClampedPos(e);
          state.targetX = pos.x;
          state.targetY = pos.y;

          if (reducedMotionQuery.matches) {
            state.curX = pos.x;
            state.curY = pos.y;
            applyPos();
            return;
          }

          if (!state.rafId) {
            state.lastTime = performance.now();
            state.rafId = window.requestAnimationFrame(tick);
          }
        },
        { passive: true }
      );

      card.addEventListener("pointerleave", () => {
        state.hovered = false;
        state.rect = null;
        card.removeAttribute("data-pointer-active");
        actionEl.style.removeProperty("transform");
        if (state.rafId) {
          window.cancelAnimationFrame(state.rafId);
          state.rafId = 0;
          state.lastTime = 0;
        }
      });

      controllers.push(state);
    });

    function invalidateRects() {
      for (let i = 0; i < controllers.length; i++) {
        controllers[i].rect = null;
      }
    }

    window.addEventListener("scroll", invalidateRects, { passive: true });
    window.addEventListener("resize", invalidateRects, { passive: true });
  }

  /* ------------------------------------------------------------------------
     7b. Lazy Scroll Down (Silky Smooth Inertia Wheel + Anchor Glide)
     ------------------------------------------------------------------------ */
  function initLazyScroll(onScrollStep) {
    let currentY = window.scrollY;
    let targetY = window.scrollY;
    let prevAppliedY = window.scrollY;
    let lastAppliedY = window.scrollY;
    let lastDriveTime = 0;
    let maxScroll = 0;
    let rafId = 0;
    let lastTime = 0;

    const SCROLLABLE_SEL = ".drawer-body, .cookie-panel, textarea, select, [data-scrollable]";
    const SCROLL_KEYS = new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "]);

    function isEnabled() {
      return !reducedMotionQuery.matches && finePointerQuery.matches;
    }

    function measureMaxScroll() {
      maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      return maxScroll;
    }

    function syncHtmlClass() {
      document.documentElement.classList.toggle("is-smooth-scroll", isEnabled());
    }

    function isOverlayLocked() {
      if (document.documentElement.classList.contains("mobile-menu-open")) return true;
      if (document.body.style.overflow === "hidden") return true;
      const drawer = document.getElementById("app-drawer");
      return Boolean(drawer && drawer.classList.contains("is-open"));
    }

    function hasScrollableAncestor(node, deltaY) {
      if (!(node instanceof Element)) return false;
      const scroller = node.closest(SCROLLABLE_SEL);
      if (!scroller || scroller.scrollHeight <= scroller.clientHeight + 1) return false;
      const canDown = deltaY > 0 && scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight - 1;
      const canUp = deltaY < 0 && scroller.scrollTop > 1;
      return canDown || canUp;
    }

    function stopLoop() {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      lastTime = 0;
      currentY = window.scrollY;
      targetY = currentY;
      prevAppliedY = currentY;
      lastAppliedY = currentY;
    }

    function startLoop() {
      if (!rafId) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    }

    function tick(now) {
      rafId = 0;
      if (document.hidden || !isEnabled() || isOverlayLocked()) {
        stopLoop();
        return;
      }

      const rawDt = lastTime ? (now - lastTime) / 1000 : 1 / 60;
      const dt = rawDt > 0 ? clamp(rawDt, 0.001, 0.033) : 1 / 120;
      lastTime = now;

      targetY = clamp(targetY, 0, maxScroll);
      const diff = targetY - currentY;
      const settled = Math.abs(diff) < 0.25;
      currentY = settled ? targetY : currentY + diff * (1 - Math.exp(-11.5 * dt));

      prevAppliedY = lastAppliedY;
      lastAppliedY = currentY;
      lastDriveTime = now;
      window.scrollTo({ top: currentY, left: 0, behavior: "instant" });
      if (onScrollStep) onScrollStep(currentY);

      if (!settled) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        lastTime = 0;
      }
    }

    function scrollToY(y) {
      measureMaxScroll();
      const clamped = clamp(y, 0, maxScroll);
      if (!isEnabled()) {
        window.scrollTo({ top: clamped, behavior: reducedMotionQuery.matches ? "auto" : "smooth" });
        return;
      }
      if (!rafId) {
        currentY = window.scrollY;
        prevAppliedY = currentY;
        lastAppliedY = currentY;
      }
      targetY = clamped;
      startLoop();
    }

    window.addEventListener(
      "wheel",
      (e) => {
        if (!isEnabled() || e.ctrlKey || e.defaultPrevented || isOverlayLocked()) return;
        if (Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;

        let dy = e.deltaY;
        let boost = 1.18;
        if (e.deltaMode === 1) {
          dy *= 42;
          boost = 1.25;
        } else if (e.deltaMode === 2) {
          dy *= window.innerHeight * 0.9;
          boost = 1;
        } else if (Math.abs(dy) >= 50) {
          // Discrete mouse wheel notches feel crisp and responsive
          boost = 1.35;
        }

        if (hasScrollableAncestor(e.target, dy)) return;

        e.preventDefault();
        if (!rafId) {
          measureMaxScroll();
          currentY = window.scrollY;
          targetY = currentY;
          prevAppliedY = currentY;
          lastAppliedY = currentY;
        }
        targetY = clamp(targetY + dy * boost, 0, maxScroll);
        startLoop();
      },
      { passive: false }
    );

    // Yield immediately to genuine external scroll actions (scrollbar drag, keyboard, touch)
    window.addEventListener(
      "scroll",
      () => {
        const y = window.scrollY;
        const recentlyDriven = rafId !== 0 || performance.now() - lastDriveTime < 120;
        const lo = Math.min(prevAppliedY, lastAppliedY) - 4;
        const hi = Math.max(prevAppliedY, lastAppliedY) + 4;
        if (recentlyDriven && y >= lo && y <= hi) {
          return;
        }
        stopLoop();
      },
      { passive: true }
    );

    window.addEventListener(
      "pointerdown",
      (e) => {
        if (e.clientX >= document.documentElement.clientWidth) {
          stopLoop();
        }
      },
      { passive: true }
    );

    window.addEventListener("touchstart", stopLoop, { passive: true });

    window.addEventListener(
      "keydown",
      (e) => {
        if (!SCROLL_KEYS.has(e.key)) return;
        const tag = e.target instanceof Element ? e.target.tagName : "";
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
        stopLoop();
      },
      { passive: true }
    );

    window.addEventListener(
      "resize",
      () => {
        syncHtmlClass();
        measureMaxScroll();
        currentY = clamp(window.scrollY, 0, maxScroll);
        targetY = clamp(targetY, 0, maxScroll);
        lastAppliedY = currentY;
      },
      { passive: true }
    );

    window.addEventListener("load", measureMaxScroll, { passive: true });
    if ("ResizeObserver" in window) {
      const ro = new ResizeObserver(measureMaxScroll);
      ro.observe(document.body);
    }

    document.addEventListener("visibilitychange", () => {
      if (document.hidden && rafId) {
        stopLoop();
      }
    });

    reducedMotionQuery.addEventListener("change", () => {
      syncHtmlClass();
      stopLoop();
    });

    // Smooth lazy scroll on internal anchor links
    document.querySelectorAll('a[href^="#"]').forEach((link) => {
      if (link.hasAttribute("data-open-drawer") || link.hasAttribute("data-project-slug")) return;
      link.addEventListener("click", (e) => {
        const hash = link.getAttribute("href");
        if (!hash || hash === "#") return;
        if (hash === "#top") {
          e.preventDefault();
          scrollToY(0);
          return;
        }
        const dest = document.querySelector(hash);
        if (dest) {
          e.preventDefault();
          const top = dest.getBoundingClientRect().top + window.scrollY - 110;
          scrollToY(top);
        }
      });
    });

    // Hero Scroll Down Cue -> glide into the first story chapter
    const scrollCue = document.getElementById("hero-scroll-cue");
    if (scrollCue) {
      scrollCue.addEventListener("click", () => {
        const hero = document.querySelector(".hero");
        const stage = hero?.querySelector(".hero-stage");
        if (hero && stage && !reducedMotionQuery.matches) {
          const heroTop = hero.getBoundingClientRect().top + window.scrollY;
          const range = Math.max(0, hero.offsetHeight - stage.clientHeight);
          if (range > 100) {
            scrollToY(heroTop + range * 0.24);
            return;
          }
        }
        const projects = document.getElementById("projets");
        if (projects) {
          scrollToY(projects.getBoundingClientRect().top + window.scrollY - 110);
        }
      });
    }

    measureMaxScroll();
    syncHtmlClass();
    return { scrollToY };
  }

  /* ------------------------------------------------------------------------
     7c. Lazy Mouse Follower (Zero-Lag Dot + Silky GPU-Composited Ring)
     ------------------------------------------------------------------------ */
  function initLazyCursor() {
    const root = document.getElementById("lazy-cursor");
    if (!root) return;
    const ring = root.querySelector(".lazy-cursor-ring");
    const dot = root.querySelector(".lazy-cursor-dot");
    if (!ring || !dot) return;

    const orbitBtn = document.getElementById("chrome-orbit-control");
    const INTERACTIVE_SEL =
      'a, button, [role="tab"], input, select, textarea, label, [tabindex="0"]';

    const state = {
      visible: false,
      targetX: -100,
      targetY: -100,
      ringX: -100,
      ringY: -100,
      ringScale: 1,
      targetScale: 1,
      isDown: false,
      mode: "default",
      lastTarget: null,
      rafId: 0,
      lastTime: 0,
    };

    function canRun() {
      return finePointerQuery.matches && !reducedMotionQuery.matches;
    }

    function resolveTargetScale() {
      if (state.isDown) return 0.76;
      if (state.mode === "dragging") return 1.14;
      if (state.mode === "orbit") return 1.56;
      if (state.mode === "hover") return 1.38;
      return 1;
    }

    function updateHoverContext(target, force = false) {
      if (!force && target === state.lastTarget) return;
      state.lastTarget = target;

      const el = target instanceof Element ? target : null;
      const inCard = Boolean(el && el.closest(".curved-image[data-pointer-card]"));
      const onOrbit = Boolean(el && el.closest("#chrome-orbit-control"));
      const orbitDragging = Boolean(onOrbit && orbitBtn?.classList.contains("is-dragging"));
      const onInteractive = Boolean(el && !inCard && !onOrbit && el.closest(INTERACTIVE_SEL));

      root.classList.toggle("is-card", inCard);
      root.classList.toggle("is-orbit", onOrbit);
      root.classList.toggle("is-dragging", orbitDragging);
      root.classList.toggle("is-hover", onInteractive);

      state.mode = orbitDragging ? "dragging" : onOrbit ? "orbit" : onInteractive ? "hover" : "default";
      const nextScale = resolveTargetScale();
      if (nextScale !== state.targetScale) {
        state.targetScale = nextScale;
        requestTick();
      }
    }

    function tick(now) {
      state.rafId = 0;
      if (document.hidden || !canRun() || !state.visible) {
        state.lastTime = 0;
        return;
      }

      const rawDt = state.lastTime ? (now - state.lastTime) / 1000 : 1 / 60;
      const dt = rawDt > 0 ? clamp(rawDt, 0.001, 0.033) : 1 / 120;
      state.lastTime = now;

      state.ringX = damp(state.ringX, state.targetX, dt, 16.5);
      state.ringY = damp(state.ringY, state.targetY, dt, 16.5);
      state.ringScale = damp(state.ringScale, state.targetScale, dt, 18);

      const dx = state.targetX - state.ringX;
      const dy = state.targetY - state.ringY;
      const lag = Math.hypot(dx, dy);

      const posSettled = lag <= 0.1;
      const scaleSettled = Math.abs(state.targetScale - state.ringScale) <= 0.002;

      if (posSettled && scaleSettled) {
        state.ringX = state.targetX;
        state.ringY = state.targetY;
        state.ringScale = state.targetScale;
        ring.style.transform = `translate3d(${state.ringX.toFixed(2)}px, ${state.ringY.toFixed(2)}px, 0) scale(${state.ringScale.toFixed(3)})`;
        state.lastTime = 0;
        return;
      }

      // Subtle velocity stretch along motion vector, smoothly relaxing to a crisp circle
      const stretch = clamp(lag * 0.0024, 0, 0.15);
      const angle = lag > 0.6 ? Math.atan2(dy, dx) : 0;
      const sx = state.ringScale * (1 + stretch);
      const sy = state.ringScale * (1 - stretch * 0.6);

      ring.style.transform = `translate3d(${state.ringX.toFixed(2)}px, ${state.ringY.toFixed(2)}px, 0) rotate(${angle.toFixed(3)}rad) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
      state.rafId = window.requestAnimationFrame(tick);
    }

    function requestTick() {
      if (!state.rafId && !document.hidden && canRun() && state.visible) {
        state.lastTime = performance.now();
        state.rafId = window.requestAnimationFrame(tick);
      }
    }

    function hide() {
      state.visible = false;
      state.isDown = false;
      state.lastTarget = null;
      state.mode = "default";
      state.targetScale = 1;
      root.classList.remove("is-visible", "is-down", "is-hover", "is-card", "is-orbit", "is-dragging");
      if (state.rafId) {
        window.cancelAnimationFrame(state.rafId);
        state.rafId = 0;
        state.lastTime = 0;
      }
    }

    window.addEventListener(
      "pointermove",
      (e) => {
        if (!canRun() || e.pointerType !== "mouse") {
          if (state.visible) hide();
          return;
        }
        const x = e.clientX;
        const y = e.clientY;
        state.targetX = x;
        state.targetY = y;

        // Center dot tracks pointer directly for zero perceived input lag
        dot.style.transform = `translate3d(${x}px, ${y}px, 0)`;

        if (!state.visible) {
          state.ringX = x;
          state.ringY = y;
          state.ringScale = 1;
          state.targetScale = 1;
          state.visible = true;
          ring.style.transform = `translate3d(${x}px, ${y}px, 0) scale(1)`;
          root.classList.add("is-visible");
        }

        updateHoverContext(e.target);
        requestTick();
      },
      { passive: true }
    );

    window.addEventListener(
      "pointerdown",
      (e) => {
        if (!canRun() || e.pointerType !== "mouse") return;
        state.isDown = true;
        root.classList.add("is-down");
        updateHoverContext(e.target, true);
        state.targetScale = resolveTargetScale();
        requestTick();
      },
      { passive: true }
    );

    window.addEventListener(
      "pointerup",
      (e) => {
        state.isDown = false;
        root.classList.remove("is-down");
        if (canRun() && e.pointerType === "mouse") {
          updateHoverContext(e.target, true);
          state.targetScale = resolveTargetScale();
          requestTick();
        }
      },
      { passive: true }
    );

    document.documentElement.addEventListener("pointerleave", hide);
    window.addEventListener("blur", hide);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) hide();
    });
    reducedMotionQuery.addEventListener("change", () => {
      if (!canRun()) hide();
    });
  }

  /* ------------------------------------------------------------------------
     8. 03 / My Approach Interactive Discipline Tabs + SVG Tile Mask Reveal
     ------------------------------------------------------------------------ */
  function initApproachTabs() {
    const tabs = Array.from(document.querySelectorAll('.expertise-list [role="tab"]'));
    const frames = Array.from(document.querySelectorAll("[data-expertise-frame]"));
    const descEl = document.getElementById("expertise-description");
    const tagsEl = document.getElementById("expertise-tags");
    const titleEl = document.getElementById("expertise-project-title");
    const yearEl = document.getElementById("expertise-project-year");
    const previewCard = document.getElementById("expertise-preview-card");
    const maskEl = document.getElementById("expertise-reveal-mask");

    if (!tabs.length || !frames.length || !descEl) return;

    // Build 6x4 alpha-mask rects inside SVG <mask>
    const maskRects = [];
    if (maskEl) {
      const svgNS = "http://www.w3.org/2000/svg";
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 6; c++) {
          const rect = document.createElementNS(svgNS, "rect");
          rect.setAttribute("x", String(c / 6));
          rect.setAttribute("y", String(r / 4));
          rect.setAttribute("width", String(1 / 6 + 0.002));
          rect.setAttribute("height", String(0.252));
          rect.setAttribute("fill", "white");
          rect.setAttribute("opacity", "1");
          maskEl.appendChild(rect);
          maskRects.push({ rect, delay: ((r * 3 + c * 5) % 12) * 26 });
        }
      }
    }

    let activeIndex = 0;
    let tileTimers = [];

    function activateTab(index, focusTab = false) {
      if (index === activeIndex && !focusTab) return;
      const prevIndex = activeIndex;
      activeIndex = index;
      const data = EXPERTISE_TABS[index];

      tabs.forEach((tab, idx) => {
        const selected = idx === index;
        tab.setAttribute("aria-selected", String(selected));
        tab.setAttribute("tabindex", selected ? "0" : "-1");
      });

      if (focusTab) tabs[index].focus();

      descEl.textContent = data.text;
      descEl.setAttribute("aria-labelledby", tabs[index].id);

      if (tagsEl) {
        tagsEl.innerHTML = data.tags.map((t) => `<li>${t}</li>`).join("");
      }

      if (titleEl) {
        titleEl.innerHTML = `${data.title} <svg class="arrow-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 18 18 6M6 6h12v12"></path></svg>`;
      }

      if (yearEl) {
        yearEl.textContent = data.year;
        yearEl.setAttribute("datetime", data.year);
      }

      if (previewCard) {
        previewCard.setAttribute("data-project-slug", data.slug);
        previewCard.setAttribute("href", `#project-${data.slug}`);
      }

      // Clear any active pixel-hover distortion during tile-mask tab transitions
      const previewContainer = previewCard?.querySelector(".curved-image");
      if (previewContainer && window.AerukPixelHover) {
        window.AerukPixelHover.resetContainer(previewContainer);
      }

      // Tile reveal transition between frames
      tileTimers.forEach((t) => window.clearTimeout(t));
      tileTimers = [];

      const incoming = frames[index];
      const previous = frames[prevIndex];

      if (reducedMotionQuery.matches || !maskRects.length || prevIndex === index) {
        frames.forEach((f, idx) => {
          f.classList.toggle("active", idx === index);
          f.classList.remove("incoming");
          f.style.removeProperty("mask");
          f.style.removeProperty("-webkit-mask");
        });
        return;
      }

      frames.forEach((f, idx) => {
        f.classList.remove("incoming");
        if (idx !== prevIndex && idx !== index) {
          f.classList.remove("active");
        }
        f.style.removeProperty("mask");
        f.style.removeProperty("-webkit-mask");
      });

      if (previous) previous.classList.add("active");
      maskRects.forEach(({ rect }) => rect.setAttribute("opacity", "0"));
      incoming.style.mask = "url(#expertise-reveal-mask)";
      incoming.style.webkitMask = "url(#expertise-reveal-mask)";
      incoming.classList.add("incoming");

      maskRects.forEach(({ rect, delay }) => {
        const timer = window.setTimeout(() => {
          rect.setAttribute("opacity", "1");
        }, delay + 16);
        tileTimers.push(timer);
      });

      const finishTimer = window.setTimeout(() => {
        frames.forEach((f, idx) => {
          f.classList.toggle("active", idx === activeIndex);
          f.classList.remove("incoming");
          f.style.removeProperty("mask");
          f.style.removeProperty("-webkit-mask");
        });
      }, 360);
      tileTimers.push(finishTimer);
    }

    tabs.forEach((tab, idx) => {
      tab.addEventListener("click", () => activateTab(idx));
      tab.addEventListener("keydown", (e) => {
        let next = idx;
        if (e.key === "ArrowDown" || e.key === "ArrowRight") next = (idx + 1) % tabs.length;
        else if (e.key === "ArrowUp" || e.key === "ArrowLeft") next = (idx - 1 + tabs.length) % tabs.length;
        else if (e.key === "Home") next = 0;
        else if (e.key === "End") next = tabs.length - 1;
        else return;
        e.preventDefault();
        activateTab(next, true);
      });
    });
  }

  /* ------------------------------------------------------------------------
     9. 04 / Collaborations Testimonial Carousel
     ------------------------------------------------------------------------ */
  function initTestimonials() {
    const slider = document.getElementById("testimonials-slider");
    const track = document.getElementById("testimonials-track");
    const prevBtn = document.getElementById("testimonial-prev");
    const nextBtn = document.getElementById("testimonial-next");
    const counter = document.getElementById("testimonials-counter");
    const live = document.getElementById("testimonials-live");

    if (!slider || !track || !prevBtn || !nextBtn) return;

    const slides = Array.from(slider.querySelectorAll(".testimonial"));
    let current = 0;

    function goTo(index) {
      current = clamp(index, 0, slides.length - 1);
      slider.style.transform = `translate3d(-${current * 100}%, 0, 0)`;

      slides.forEach((slide, idx) => {
        const active = idx === current;
        slide.setAttribute("aria-hidden", String(!active));
        slide.inert = !active;
      });

      prevBtn.disabled = current === 0;
      nextBtn.disabled = current === slides.length - 1;

      const curLabel = String(current + 1).padStart(2, "0");
      const totalLabel = String(slides.length).padStart(2, "0");
      if (counter) {
        counter.innerHTML = `${curLabel} <span>/ ${totalLabel}</span>`;
      }
      if (live) {
        live.textContent = `Review ${current + 1} of ${slides.length}: ${TESTIMONIALS[current].author}`;
      }
    }

    prevBtn.addEventListener("click", () => goTo(current - 1));
    nextBtn.addEventListener("click", () => goTo(current + 1));

    track.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        goTo(current - 1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        goTo(current + 1);
      }
    });

    goTo(0);
  }

  /* ------------------------------------------------------------------------
     10. Mobile Animated Band Menu
     ------------------------------------------------------------------------ */
  function initMobileMenu() {
    const toggle = document.getElementById("menu-toggle");
    const navLinks = document.querySelectorAll(".main-nav [data-nav-link]");
    if (!toggle) return;

    function setOpen(open) {
      document.documentElement.classList.toggle("mobile-menu-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    }

    toggle.addEventListener("click", () => {
      const next = !document.documentElement.classList.contains("mobile-menu-open");
      setOpen(next);
    });

    navLinks.forEach((link) => {
      link.addEventListener("click", () => setOpen(false));
    });

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && document.documentElement.classList.contains("mobile-menu-open")) {
        setOpen(false);
        toggle.focus();
      }
    });

    mobileQuery.addEventListener("change", (e) => {
      if (!e.matches) setOpen(false);
    });
  }

  /* ------------------------------------------------------------------------
     11. Interactive Cookie Preferences Panel (Local Storage Only)
     ------------------------------------------------------------------------ */
  function initCookieNotice() {
    const STORAGE_KEY = "aeruk_cookie_pref_v1";
    const panel = document.getElementById("cookie-notice");
    const launcher = document.getElementById("cookie-launcher");
    const footerBtn = document.getElementById("footer-cookies-btn");
    const closeBtn = document.getElementById("cookie-close");
    const rejectBtn = document.getElementById("cookie-reject");
    const acceptBtn = document.getElementById("cookie-accept");
    const customizeBtn = document.getElementById("cookie-customize-btn");
    const backBtn = document.getElementById("cookie-back");
    const saveBtn = document.getElementById("cookie-save");
    const resetBtn = document.getElementById("cookie-reset");
    const noticeView = document.getElementById("cookie-view-notice");
    const prefsView = document.getElementById("cookie-view-prefs");
    const analyticsToggle = document.getElementById("cookie-analytics");
    const statusEl = document.getElementById("cookie-status");
    const titleEl = document.getElementById("cookie-notice-title");

    if (!panel || !launcher) return;

    function loadPref() {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : null;
      } catch {
        return null;
      }
    }

    function savePref(pref) {
      try {
        if (pref === null) {
          window.localStorage.removeItem(STORAGE_KEY);
        } else {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(pref));
        }
        return true;
      } catch {
        return false;
      }
    }

    function setExpanded(open) {
      panel.hidden = !open;
      launcher.hidden = open;
      launcher.setAttribute("aria-expanded", String(open));
      if (footerBtn) footerBtn.setAttribute("aria-expanded", String(open));
    }

    function showView(view) {
      noticeView.hidden = view !== "notice";
      prefsView.hidden = view !== "prefs";
      const saved = loadPref();
      if (resetBtn) resetBtn.hidden = !saved;
    }

    function openPanel(view = "notice") {
      const saved = loadPref();
      if (analyticsToggle) analyticsToggle.checked = Boolean(saved?.analytics);
      const retention = saved?.retention || "180-days";
      const radio = panel.querySelector(`input[name="cookie-retention"][value="${retention}"]`);
      if (radio) radio.checked = true;
      if (statusEl) statusEl.textContent = "";
      showView(view);
      setExpanded(true);
      titleEl?.focus({ preventScroll: true });
    }

    function commitChoice(pref, message) {
      savePref(pref);
      setExpanded(false);
      showToast(message);
    }

    // Initial state: show notice only if no choice stored
    const existing = loadPref();
    if (existing) {
      setExpanded(false);
    } else {
      showView("notice");
      setExpanded(true);
    }

    closeBtn?.addEventListener("click", () => setExpanded(false));
    launcher.addEventListener("click", () => openPanel("prefs"));
    footerBtn?.addEventListener("click", () => openPanel("prefs"));

    rejectBtn?.addEventListener("click", () => {
      commitChoice({ analytics: false, retention: "180-days" }, "Cookie preference saved locally: Essential only.");
    });

    acceptBtn?.addEventListener("click", () => {
      commitChoice({ analytics: true, retention: "180-days" }, "Cookie preference saved locally (no live analytics active).");
    });

    customizeBtn?.addEventListener("click", () => showView("prefs"));
    backBtn?.addEventListener("click", () => showView("notice"));

    saveBtn?.addEventListener("click", () => {
      const checkedRadio = panel.querySelector('input[name="cookie-retention"]:checked');
      const retention = checkedRadio ? checkedRadio.value : "180-days";
      const analytics = Boolean(analyticsToggle?.checked);
      commitChoice(
        { analytics, retention },
        `Preferences saved locally (${analytics ? "Analytics on" : "Essential only"}, ${retention === "session" ? "this session" : "180 days"}).`
      );
    });

    resetBtn?.addEventListener("click", () => {
      savePref(null);
      if (analyticsToggle) analyticsToggle.checked = false;
      const defaultRadio = panel.querySelector('input[name="cookie-retention"][value="180-days"]');
      if (defaultRadio) defaultRadio.checked = true;
      if (resetBtn) resetBtn.hidden = true;
      if (statusEl) {
        statusEl.textContent = "Your saved choice has been cleared. This panel will appear again on your next visit.";
      }
    });
  }

  /* ------------------------------------------------------------------------
     12. Prototype Drawers (Case Study, Contact, About, Approach, Work, Legal, Language)
     ------------------------------------------------------------------------ */
  function initDrawers() {
    const backdrop = document.getElementById("drawer-backdrop");
    const drawer = document.getElementById("app-drawer");
    const badgeEl = document.getElementById("drawer-badge");
    const bodyEl = document.getElementById("drawer-body");
    const closeBtn = document.getElementById("drawer-close");

    if (!backdrop || !drawer || !bodyEl || !closeBtn) return;

    let lastTrigger = null;

    function openDrawer(badge, html, triggerEl = null) {
      lastTrigger = triggerEl || document.activeElement;
      if (badgeEl) badgeEl.textContent = badge;
      bodyEl.innerHTML = html;
      drawer.hidden = false;
      backdrop.classList.add("is-open");
      window.requestAnimationFrame(() => {
        drawer.classList.add("is-open");
        closeBtn.focus({ preventScroll: true });
      });
      document.body.style.overflow = "hidden";
      wireDrawerInternals();
    }

    function closeDrawer() {
      drawer.classList.remove("is-open");
      backdrop.classList.remove("is-open");
      document.body.style.overflow = "";
      window.setTimeout(() => {
        if (!drawer.classList.contains("is-open")) {
          drawer.hidden = true;
          bodyEl.innerHTML = "";
        }
      }, 320);
      if (lastTrigger && typeof lastTrigger.focus === "function") {
        lastTrigger.focus({ preventScroll: true });
      }
    }

    function renderProjectDrawer(slug) {
      const p = PROJECTS[slug];
      if (!p) return;
      const mediaHtml =
        p.mediaType === "video"
          ? `<video src="${p.mediaSrc}" ${p.poster ? `poster="${p.poster}"` : ""} autoplay muted loop playsinline controls></video>`
          : `<img src="${p.mediaSrc}" alt="${p.title} cover preview" />`;

      openDrawer(
        `Case Study Preview · ${p.year}`,
        `
          <h2 class="drawer-title" id="drawer-title">${p.title}</h2>
          <div class="drawer-media">${mediaHtml}</div>
          <div class="drawer-meta-grid">
            <div>
              <span class="drawer-meta-label">Year</span>
              <span class="drawer-meta-value">${p.year}</span>
            </div>
            <div>
              <span class="drawer-meta-label">Disciplines</span>
              <span class="drawer-meta-value">${p.tags.join(" · ")}</span>
            </div>
          </div>
          <p class="drawer-copy">${p.summary}</p>
          <div class="drawer-notice">
            <strong>Prototype preview:</strong> This local recreation focuses on the Aeruk homepage. Use the button below to view the full case study on aerukart.com.
          </div>
          <div class="drawer-actions">
            <a class="button button-blue" href="${p.liveUrl}" target="_blank" rel="noopener noreferrer">
              Open live case study
              <svg class="arrow-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 18 18 6M6 6h12v12"></path></svg>
            </a>
            <button type="button" class="button" data-switch-drawer="contact">Start a similar project</button>
          </div>
        `
      );
    }

    function renderContactDrawer() {
      openDrawer(
        "Start a project · Demo Contact",
        `
          <h2 class="drawer-title" id="drawer-title">Have something<br /><em>in mind?</em></h2>
          <p class="drawer-subtitle">Tell me about your project, timeline, and what you need help with. Based in Paris, working worldwide.</p>
          <form class="contact-form" id="demo-contact-form" novalidate>
            <div class="contact-form-row">
              <div class="contact-field">
                <label for="contact-name">Your name *</label>
                <input id="contact-name" name="name" type="text" required autocomplete="name" placeholder="Alex Martin" />
              </div>
              <div class="contact-field">
                <label for="contact-email">Email address *</label>
                <input id="contact-email" name="email" type="email" required autocomplete="email" placeholder="alex@studio.com" />
              </div>
            </div>
            <div class="contact-field">
              <label for="contact-service">Discipline</label>
              <select id="contact-service" name="service">
                <option value="UX/UI design">UX/UI design</option>
                <option value="Art direction">Art direction &amp; visual identity</option>
                <option value="Web development">Web development (WordPress / custom)</option>
                <option value="Full project">Complete website or brand + UI</option>
              </select>
            </div>
            <div class="contact-field">
              <label for="contact-message">Project details *</label>
              <textarea id="contact-message" name="message" required placeholder="Share your goals, scope, and ideal timeline..."></textarea>
            </div>
            <div class="drawer-actions">
              <button type="submit" class="button button-blue">Send demo inquiry</button>
              <a class="button" href="mailto:doomin@aerukart.com">Email doomin@aerukart.com</a>
            </div>
            <p class="contact-form-status" id="demo-contact-status" role="status" aria-live="polite"></p>
          </form>
          <div class="drawer-notice">
            <strong>Prototype notice:</strong> No backend server is connected to this local HTML clone. Submitting validates your message locally without sending external data.
          </div>
        `
      );
    }

    function renderNamedDrawer(kind) {
      if (kind === "contact") {
        renderContactDrawer();
        return;
      }

      if (kind === "about") {
        openDrawer(
          "02 / Behind Aeruk",
          `
            <h2 class="drawer-title" id="drawer-title">Doomin Park,<br /><em>aka Aeruk.</em></h2>
            <p class="drawer-subtitle">Freelance UX/UI Designer &amp; Art Director based in Paris, working worldwide.</p>
            <p class="drawer-copy">At nine, Doomin wanted to make Minecraft videos and taught himself GIMP to create a YouTube banner and logo. After agency experience spanning visual identities, Figma/XD layouts, WordPress builds, and motion, he launched his independent practice under the Aeruk name in early 2025.</p>
            <div class="drawer-meta-grid">
              <div>
                <span class="drawer-meta-label">Location</span>
                <span class="drawer-meta-value">Paris, France · Remote worldwide</span>
              </div>
              <div>
                <span class="drawer-meta-label">Recognition</span>
                <span class="drawer-meta-value">Awwwards Honorable Mention &amp; 2026 Nominee</span>
              </div>
            </div>
            <div class="drawer-actions">
              <a class="button button-blue" href="https://aerukart.com/about" target="_blank" rel="noopener noreferrer">Full About page on aerukart.com</a>
              <button type="button" class="button" data-switch-drawer="contact">Start a project</button>
            </div>
          `
        );
        return;
      }

      if (kind === "approach") {
        openDrawer(
          "03 / My approach",
          `
            <h2 class="drawer-title" id="drawer-title">What I do.<br /><em>How I work.</em></h2>
            <p class="drawer-subtitle">From initial brief and identity studies to interactive Figma prototypes and live websites.</p>
            <div class="drawer-meta-grid">
              <div>
                <span class="drawer-meta-label">01 · UX/UI Design</span>
                <span class="drawer-meta-value">Information architecture, interactive Figma prototypes, design systems, and developer handoff.</span>
              </div>
              <div>
                <span class="drawer-meta-label">02 · Art Direction</span>
                <span class="drawer-meta-value">Logo sketches, typography &amp; colour studies, brand guidelines for screen and print.</span>
              </div>
              <div>
                <span class="drawer-meta-label">03 · Web Development</span>
                <span class="drawer-meta-value">Responsive WordPress or custom-code builds ready for launch and day-to-day updates.</span>
              </div>
              <div>
                <span class="drawer-meta-label">Support</span>
                <span class="drawer-meta-value">Post-delivery support for minor adjustments and smooth handover.</span>
              </div>
            </div>
            <div class="drawer-actions">
              <a class="button button-blue" href="https://aerukart.com/approach" target="_blank" rel="noopener noreferrer">View full Approach page</a>
              <button type="button" class="button" data-switch-drawer="contact">Discuss your project</button>
            </div>
          `
        );
        return;
      }

      if (kind === "work-index") {
        const listHtml = Object.values(PROJECTS)
          .map(
            (p, idx) => `
              <button type="button" class="button" style="width:100%;justify-content:space-between;padding:0 18px;height:52px" data-open-project="${p.slug}">
                <span>${String(idx + 1).padStart(2, "0")} · ${p.title}</span>
                <span style="color:var(--muted);font-size:13px">${p.year}</span>
              </button>
            `
          )
          .join("");

        openDrawer(
          "Selected Projects · 01 to 08",
          `
            <h2 class="drawer-title" id="drawer-title">All selected<br /><em>work.</em></h2>
            <p class="drawer-subtitle">Jump directly to any featured case study preview from this homepage clone.</p>
            <div style="display:grid;gap:10px;margin-top:24px">${listHtml}</div>
            <div class="drawer-actions">
              <a class="button button-blue" href="https://aerukart.com/work" target="_blank" rel="noopener noreferrer">Open archive on aerukart.com</a>
            </div>
          `
        );
        return;
      }

      if (kind === "legal") {
        openDrawer(
          "Legal & Privacy",
          `
            <h2 class="drawer-title" id="drawer-title">Legal &amp;<br /><em>privacy.</em></h2>
            <p class="drawer-copy">This standalone HTML file is a local design recreation of <strong>aerukart.com</strong> (Doomin Park / Aeruk). All brand names, copy, and project visuals belong to their respective owners.</p>
            <p class="drawer-copy">No Google Analytics 4 scripts, third-party trackers, or advertising cookies are loaded in this local prototype. Cookie preference selections are stored strictly in your browser’s local storage for UI demonstration.</p>
            <div class="drawer-actions">
              <a class="button button-blue" href="https://aerukart.com/legal" target="_blank" rel="noopener noreferrer">Original Legal Notice</a>
            </div>
          `
        );
        return;
      }

      if (kind === "language") {
        openDrawer(
          "Language · EN / FR",
          `
            <h2 class="drawer-title" id="drawer-title">Language<br /><em>options.</em></h2>
            <p class="drawer-copy">This portable clone reproduces the primary English homepage (<strong>aerukart.com</strong>). The original portfolio also publishes a French version at <strong>aerukart.com/fr</strong>.</p>
            <div class="drawer-actions">
              <a class="button button-blue" href="https://aerukart.com/fr" target="_blank" rel="noopener noreferrer">Open French version on aerukart.com/fr</a>
            </div>
          `
        );
      }
    }

    function wireDrawerInternals() {
      bodyEl.querySelectorAll("[data-switch-drawer]").forEach((btn) => {
        btn.addEventListener("click", () => renderNamedDrawer(btn.getAttribute("data-switch-drawer")));
      });

      bodyEl.querySelectorAll("[data-open-project]").forEach((btn) => {
        btn.addEventListener("click", () => renderProjectDrawer(btn.getAttribute("data-open-project")));
      });

      const form = document.getElementById("demo-contact-form");
      const status = document.getElementById("demo-contact-status");
      if (form && status) {
        form.addEventListener("submit", (e) => {
          e.preventDefault();
          const name = form.elements.name.value.trim();
          const email = form.elements.email.value.trim();
          const message = form.elements.message.value.trim();

          if (!name || !email || !email.includes("@") || !message) {
            status.className = "contact-form-status is-error";
            status.textContent = "Please complete your name, a valid email address, and your project details.";
            return;
          }

          status.className = "contact-form-status is-success";
          status.textContent = `Demo inquiry validated for ${name} (${email}). Because this is a local prototype with no live backend, nothing was transmitted—email doomin@aerukart.com directly to reach Aeruk.`;
          form.reset();
        });
      }
    }

    // Bind project card clicks
    document.querySelectorAll("[data-project-slug]").forEach((card) => {
      card.addEventListener("click", (e) => {
        e.preventDefault();
        renderProjectDrawer(card.getAttribute("data-project-slug"));
      });
    });

    // Bind named drawer triggers
    document.querySelectorAll("[data-open-drawer]").forEach((trigger) => {
      trigger.addEventListener("click", (e) => {
        e.preventDefault();
        renderNamedDrawer(trigger.getAttribute("data-open-drawer"));
      });
    });

    closeBtn.addEventListener("click", closeDrawer);
    backdrop.addEventListener("click", closeDrawer);
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && drawer.classList.contains("is-open")) {
        closeDrawer();
      }
    });
  }

  /* ------------------------------------------------------------------------
     Initialize All Modules
     ------------------------------------------------------------------------ */
  hydrateRollText();
  initScrollReveals();
  const heroCtrl = initHeroChoreography();
  initLazyScroll((y) => heroCtrl?.updateScrollFromY(y));
  initVideos();
  initPointerBadges();
  initLazyCursor();
  if (window.AerukPixelHover) window.AerukPixelHover.init();
  initApproachTabs();
  initTestimonials();
  initMobileMenu();
  initCookieNotice();
  initDrawers();
})();

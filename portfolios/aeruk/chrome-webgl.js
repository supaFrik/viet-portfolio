/* ==========================================================================
   Aeruk — Real-Time WebGL2 / WebGL1 Renderer for assets/aeruk-chrome.glb
   Zero-dependency binary glTF 2.0 parser + studio-lit PBR polished chrome
   with KHR_materials_clearcoat, ACES tone mapping, DPR cap, resize sync,
   context-loss recovery, and clean GPU resource disposal.
   ========================================================================== */

(() => {
  "use strict";

  const GLB_MAGIC = 0x46546c67; // "glTF"
  const CHUNK_JSON = 0x4e4f534a; // "JSON"
  const CHUNK_BIN = 0x004e4942; // "BIN\0"

  const COMPONENT_BYTES = {
    5120: 1, // BYTE
    5121: 1, // UNSIGNED_BYTE
    5122: 2, // SHORT
    5123: 2, // UNSIGNED_SHORT
    5125: 4, // UNSIGNED_INT
    5126: 4, // FLOAT
  };

  const TYPE_COMPONENTS = {
    SCALAR: 1,
    VEC2: 2,
    VEC3: 3,
    VEC4: 4,
    MAT2: 4,
    MAT3: 9,
    MAT4: 16,
  };

  /* ------------------------------------------------------------------------
     1. Lightweight Column-Major Matrix Utilities (Pre-Allocated Friendly)
     ------------------------------------------------------------------------ */
  function mat4Identity(out) {
    out[0] = 1; out[1] = 0; out[2] = 0; out[3] = 0;
    out[4] = 0; out[5] = 1; out[6] = 0; out[7] = 0;
    out[8] = 0; out[9] = 0; out[10] = 1; out[11] = 0;
    out[12] = 0; out[13] = 0; out[14] = 0; out[15] = 1;
    return out;
  }

  function mat4Multiply(out, a, b) {
    const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3];
    const a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7];
    const a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11];
    const a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];

    let b0 = b[0], b1 = b[1], b2 = b[2], b3 = b[3];
    out[0] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
    out[1] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
    out[2] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
    out[3] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;

    b0 = b[4]; b1 = b[5]; b2 = b[6]; b3 = b[7];
    out[4] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
    out[5] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
    out[6] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
    out[7] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;

    b0 = b[8]; b1 = b[9]; b2 = b[10]; b3 = b[11];
    out[8] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
    out[9] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
    out[10] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
    out[11] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;

    b0 = b[12]; b1 = b[13]; b2 = b[14]; b3 = b[15];
    out[12] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
    out[13] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
    out[14] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
    out[15] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
    return out;
  }

  function mat4Perspective(out, fovyRad, aspect, near, far) {
    const f = 1.0 / Math.tan(fovyRad * 0.5);
    const nf = 1.0 / (near - far);
    out[0] = f / Math.max(aspect, 1e-4);
    out[1] = 0; out[2] = 0; out[3] = 0;
    out[4] = 0; out[5] = f; out[6] = 0; out[7] = 0;
    out[8] = 0; out[9] = 0; out[10] = (far + near) * nf; out[11] = -1;
    out[12] = 0; out[13] = 0; out[14] = 2 * far * near * nf; out[15] = 0;
    return out;
  }

  function mat4FromTranslation(out, x, y, z) {
    mat4Identity(out);
    out[12] = x;
    out[13] = y;
    out[14] = z;
    return out;
  }

  function mat4FromRotationX(out, rad) {
    const s = Math.sin(rad);
    const c = Math.cos(rad);
    mat4Identity(out);
    out[5] = c; out[6] = s;
    out[9] = -s; out[10] = c;
    return out;
  }

  function mat4FromRotationY(out, rad) {
    const s = Math.sin(rad);
    const c = Math.cos(rad);
    mat4Identity(out);
    out[0] = c; out[2] = -s;
    out[8] = s; out[10] = c;
    return out;
  }

  function mat4FromRotationZ(out, rad) {
    const s = Math.sin(rad);
    const c = Math.cos(rad);
    mat4Identity(out);
    out[0] = c; out[1] = s;
    out[4] = -s; out[5] = c;
    return out;
  }

  function mat4FromTRS(out, t, q, s) {
    const x = q[0], y = q[1], z = q[2], w = q[3];
    const x2 = x + x, y2 = y + y, z2 = z + z;
    const xx = x * x2, xy = x * y2, xz = x * z2;
    const yy = y * y2, yz = y * z2, zz = z * z2;
    const wx = w * x2, wy = w * y2, wz = w * z2;
    const sx = s[0], sy = s[1], sz = s[2];

    out[0] = (1 - (yy + zz)) * sx;
    out[1] = (xy + wz) * sx;
    out[2] = (xz - wy) * sx;
    out[3] = 0;
    out[4] = (xy - wz) * sy;
    out[5] = (1 - (xx + zz)) * sy;
    out[6] = (yz + wx) * sy;
    out[7] = 0;
    out[8] = (xz + wy) * sz;
    out[9] = (yz - wx) * sz;
    out[10] = (1 - (xx + yy)) * sz;
    out[11] = 0;
    out[12] = t[0];
    out[13] = t[1];
    out[14] = t[2];
    out[15] = 1;
    return out;
  }

  function mat3NormalFromMat4(out, m) {
    const a00 = m[0], a01 = m[1], a02 = m[2];
    const a10 = m[4], a11 = m[5], a12 = m[6];
    const a20 = m[8], a21 = m[9], a22 = m[10];

    const b01 = a22 * a11 - a12 * a21;
    const b11 = -a22 * a10 + a12 * a20;
    const b21 = a21 * a10 - a11 * a20;

    let det = a00 * b01 + a01 * b11 + a02 * b21;
    if (Math.abs(det) < 1e-8) {
      out[0] = 1; out[1] = 0; out[2] = 0;
      out[3] = 0; out[4] = 1; out[5] = 0;
      out[6] = 0; out[7] = 0; out[8] = 1;
      return out;
    }
    det = 1.0 / det;

    out[0] = b01 * det;
    out[1] = (-a22 * a01 + a02 * a21) * det;
    out[2] = (a12 * a01 - a02 * a11) * det;
    out[3] = b11 * det;
    out[4] = (a22 * a00 - a02 * a20) * det;
    out[5] = (-a12 * a00 + a02 * a10) * det;
    out[6] = b21 * det;
    out[7] = (-a21 * a00 + a01 * a20) * det;
    out[8] = (a11 * a00 - a01 * a10) * det;
    return out;
  }

  /* ------------------------------------------------------------------------
     2. Binary glTF 2.0 (GLB) Parser
     ------------------------------------------------------------------------ */
  function readAccessorFloat32(gltf, binBuffer, binOffset, accessorIndex) {
    const acc = gltf.accessors[accessorIndex];
    const bv = gltf.bufferViews[acc.bufferView];
    const compCount = TYPE_COMPONENTS[acc.type];
    const compBytes = COMPONENT_BYTES[acc.componentType];
    if (!compCount || !compBytes) {
      throw new Error(`Unsupported glTF accessor type/componentType: ${acc.type}/${acc.componentType}`);
    }

    const start = binOffset + (bv.byteOffset || 0) + (acc.byteOffset || 0);
    const stride = bv.byteStride || compCount * compBytes;
    const out = new Float32Array(acc.count * compCount);

    if (acc.componentType === 5126 && stride === compCount * 4) {
      const sliced = binBuffer.slice(start, start + acc.count * compCount * 4);
      out.set(new Float32Array(sliced));
      return out;
    }

    const dv = new DataView(binBuffer);
    for (let i = 0; i < acc.count; i++) {
      const base = start + i * stride;
      for (let c = 0; c < compCount; c++) {
        const p = base + c * compBytes;
        let v = 0;
        if (acc.componentType === 5126) v = dv.getFloat32(p, true);
        else if (acc.componentType === 5123) v = dv.getUint16(p, true);
        else if (acc.componentType === 5122) v = dv.getInt16(p, true);
        else if (acc.componentType === 5121) v = dv.getUint8(p);
        else if (acc.componentType === 5120) v = dv.getInt8(p);
        else if (acc.componentType === 5125) v = dv.getUint32(p, true);
        out[i * compCount + c] = v;
      }
    }
    return out;
  }

  function readIndices(gltf, binBuffer, binOffset, accessorIndex) {
    const acc = gltf.accessors[accessorIndex];
    const bv = gltf.bufferViews[acc.bufferView];
    const compBytes = COMPONENT_BYTES[acc.componentType];
    const start = binOffset + (bv.byteOffset || 0) + (acc.byteOffset || 0);
    const byteLength = acc.count * compBytes;
    const sliced = binBuffer.slice(start, start + byteLength);

    if (acc.componentType === 5123) {
      return { data: new Uint16Array(sliced), glType: 5123, count: acc.count };
    }
    if (acc.componentType === 5125) {
      return { data: new Uint32Array(sliced), glType: 5125, count: acc.count };
    }
    if (acc.componentType === 5121) {
      return { data: new Uint8Array(sliced), glType: 5121, count: acc.count };
    }
    throw new Error(`Unsupported glTF index componentType: ${acc.componentType}`);
  }

  function computeFlatNormals(positions, indices) {
    const normals = new Float32Array(positions.length);
    const triCount = indices ? indices.length / 3 : positions.length / 9;

    for (let t = 0; t < triCount; t++) {
      const i0 = indices ? indices[t * 3] : t * 3;
      const i1 = indices ? indices[t * 3 + 1] : t * 3 + 1;
      const i2 = indices ? indices[t * 3 + 2] : t * 3 + 2;

      const x0 = positions[i0 * 3], y0 = positions[i0 * 3 + 1], z0 = positions[i0 * 3 + 2];
      const ux = positions[i1 * 3] - x0, uy = positions[i1 * 3 + 1] - y0, uz = positions[i1 * 3 + 2] - z0;
      const vx = positions[i2 * 3] - x0, vy = positions[i2 * 3 + 1] - y0, vz = positions[i2 * 3 + 2] - z0;

      const nx = uy * vz - uz * vy;
      const ny = uz * vx - ux * vz;
      const nz = ux * vy - uy * vx;

      normals[i0 * 3] += nx; normals[i0 * 3 + 1] += ny; normals[i0 * 3 + 2] += nz;
      normals[i1 * 3] += nx; normals[i1 * 3 + 1] += ny; normals[i1 * 3 + 2] += nz;
      normals[i2 * 3] += nx; normals[i2 * 3 + 1] += ny; normals[i2 * 3 + 2] += nz;
    }

    for (let i = 0; i < normals.length; i += 3) {
      const len = Math.hypot(normals[i], normals[i + 1], normals[i + 2]) || 1;
      normals[i] /= len;
      normals[i + 1] /= len;
      normals[i + 2] /= len;
    }
    return normals;
  }

  function parseGLB(arrayBuffer) {
    if (!arrayBuffer || arrayBuffer.byteLength < 20) {
      throw new Error("GLB buffer is empty or truncated.");
    }

    const dv = new DataView(arrayBuffer);
    const magic = dv.getUint32(0, true);
    const version = dv.getUint32(4, true);
    if (magic !== GLB_MAGIC || version !== 2) {
      throw new Error(`Invalid GLB header (magic=0x${magic.toString(16)}, version=${version}).`);
    }

    let gltf = null;
    let binOffset = 0;
    let binLength = 0;
    let offset = 12;

    while (offset + 8 <= arrayBuffer.byteLength) {
      const chunkLen = dv.getUint32(offset, true);
      const chunkType = dv.getUint32(offset + 4, true);
      const dataStart = offset + 8;

      if (chunkType === CHUNK_JSON) {
        const jsonBytes = new Uint8Array(arrayBuffer, dataStart, chunkLen);
        gltf = JSON.parse(new TextDecoder("utf-8").decode(jsonBytes));
      } else if (chunkType === CHUNK_BIN) {
        binOffset = dataStart;
        binLength = chunkLen;
      }
      offset = dataStart + chunkLen;
    }

    if (!gltf || !binLength) {
      throw new Error("GLB is missing JSON or BIN chunk.");
    }

    const primitives = [];
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];

    const sceneIndex = gltf.scene ?? 0;
    const rootNodes = gltf.scenes?.[sceneIndex]?.nodes || (gltf.nodes ? [0] : []);

    function getNodeLocalMatrix(node) {
      const m = new Float32Array(16);
      if (node.matrix && node.matrix.length === 16) {
        m.set(node.matrix);
        return m;
      }
      const t = node.translation || [0, 0, 0];
      const r = node.rotation || [0, 0, 0, 1];
      const s = node.scale || [1, 1, 1];
      return mat4FromTRS(m, t, r, s);
    }

    function traverse(nodeIdx, parentMatrix) {
      const node = gltf.nodes?.[nodeIdx];
      if (!node) return;

      const local = getNodeLocalMatrix(node);
      const world = new Float32Array(16);
      mat4Multiply(world, parentMatrix, local);

      if (node.mesh !== undefined && gltf.meshes?.[node.mesh]) {
        const mesh = gltf.meshes[node.mesh];
        const normMat = new Float32Array(9);
        mat3NormalFromMat4(normMat, world);

        for (const prim of mesh.primitives || []) {
          if (prim.attributes?.POSITION === undefined) continue;

          const rawPos = readAccessorFloat32(gltf, arrayBuffer, binOffset, prim.attributes.POSITION);
          const idxInfo = prim.indices !== undefined
            ? readIndices(gltf, arrayBuffer, binOffset, prim.indices)
            : null;
          const rawNrm = prim.attributes.NORMAL !== undefined
            ? readAccessorFloat32(gltf, arrayBuffer, binOffset, prim.attributes.NORMAL)
            : computeFlatNormals(rawPos, idxInfo ? idxInfo.data : null);

          // Bake node world transform into scene-space vertices so bounding sphere is exact
          const positions = new Float32Array(rawPos.length);
          const normals = new Float32Array(rawNrm.length);

          for (let i = 0; i < rawPos.length; i += 3) {
            const x = rawPos[i], y = rawPos[i + 1], z = rawPos[i + 2];
            const wx = world[0] * x + world[4] * y + world[8] * z + world[12];
            const wy = world[1] * x + world[5] * y + world[9] * z + world[13];
            const wz = world[2] * x + world[6] * y + world[10] * z + world[14];
            positions[i] = wx;
            positions[i + 1] = wy;
            positions[i + 2] = wz;

            if (wx < min[0]) min[0] = wx;
            if (wy < min[1]) min[1] = wy;
            if (wz < min[2]) min[2] = wz;
            if (wx > max[0]) max[0] = wx;
            if (wy > max[1]) max[1] = wy;
            if (wz > max[2]) max[2] = wz;

            const nx = rawNrm[i], ny = rawNrm[i + 1], nz = rawNrm[i + 2];
            const wnx = normMat[0] * nx + normMat[3] * ny + normMat[6] * nz;
            const wny = normMat[1] * nx + normMat[4] * ny + normMat[7] * nz;
            const wnz = normMat[2] * nx + normMat[5] * ny + normMat[8] * nz;
            const nLen = Math.hypot(wnx, wny, wnz) || 1;
            normals[i] = wnx / nLen;
            normals[i + 1] = wny / nLen;
            normals[i + 2] = wnz / nLen;
          }

          const matDef = prim.material !== undefined ? gltf.materials?.[prim.material] : null;
          const pbr = matDef?.pbrMetallicRoughness || {};
          const clearcoatExt = matDef?.extensions?.KHR_materials_clearcoat || {};

          primitives.push({
            positions,
            normals,
            indices: idxInfo,
            vertexCount: positions.length / 3,
            mode: prim.mode ?? 4, // TRIANGLES
            material: {
              baseColor: (pbr.baseColorFactor || [0.93, 0.96, 1.0, 1.0]).slice(0, 3),
              metallic: pbr.metallicFactor ?? 1.0,
              roughness: Math.max(0.02, pbr.roughnessFactor ?? 0.075),
              doubleSided: matDef?.doubleSided !== false,
              clearcoat: clearcoatExt.clearcoatFactor ?? 0.5,
              clearcoatRoughness: Math.max(0.015, clearcoatExt.clearcoatRoughnessFactor ?? 0.04),
            },
          });
        }
      }

      if (Array.isArray(node.children)) {
        for (const childIdx of node.children) {
          traverse(childIdx, world);
        }
      }
    }

    const identity = mat4Identity(new Float32Array(16));
    for (const rootIdx of rootNodes) {
      traverse(rootIdx, identity);
    }

    if (!primitives.length) {
      throw new Error("GLB contains no renderable mesh primitives.");
    }

    const center = [
      (min[0] + max[0]) * 0.5,
      (min[1] + max[1]) * 0.5,
      (min[2] + max[2]) * 0.5,
    ];

    let boundingRadius = 0;
    for (const prim of primitives) {
      const p = prim.positions;
      for (let i = 0; i < p.length; i += 3) {
        const r = Math.hypot(p[i] - center[0], p[i + 1] - center[1], p[i + 2] - center[2]);
        if (r > boundingRadius) boundingRadius = r;
      }
    }

    return {
      primitives,
      center,
      boundingRadius: Math.max(boundingRadius, 0.001),
    };
  }

  /* ------------------------------------------------------------------------
     3. Studio PBR Polished Chrome + Clearcoat Shaders (WebGL2 & WebGL1)
     ------------------------------------------------------------------------ */
  const SHARED_FRAGMENT_BODY = `
uniform vec3 uCameraPos;
uniform vec3 uBaseColor;
uniform float uMetallic;
uniform float uRoughness;
uniform float uClearcoat;
uniform float uClearcoatRoughness;
uniform vec2 uLightShift;
uniform float uOpacity;

const float PI = 3.14159265359;

float gauss(float x, float width) {
  float t = x / max(width, 0.001);
  return exp(-(t * t));
}

float pow5(float x) {
  float c = clamp(x, 0.0, 1.0);
  float c2 = c * c;
  return c2 * c2 * c;
}

vec3 rotateEnv(vec3 d, vec2 shift) {
  float cy = cos(shift.x);
  float sy = sin(shift.x);
  vec3 r1 = vec3(cy * d.x + sy * d.z, d.y, -sy * d.x + cy * d.z);
  float cx = cos(shift.y);
  float sx = sin(shift.y);
  return vec3(r1.x, cx * r1.y - sx * r1.z, sx * r1.y + cx * r1.z);
}

// High-contrast studio HDR environment matching Aeruk's obsidian + cobalt + cyan palette
vec3 sampleStudioEnv(vec3 rawDir, float rough) {
  vec3 d = normalize(rotateEnv(rawDir, uLightShift));
  float blur = clamp(rough, 0.02, 0.9);
  float edge = 0.08 + blur * 0.55;

  // Deep obsidian studio backdrop with faint cobalt horizon
  vec3 env = mix(vec3(0.012, 0.022, 0.042), vec3(0.032, 0.055, 0.095), smoothstep(-0.65, 0.65, d.y));
  float horizonGlow = gauss(d.y + 0.06, 0.14 + blur * 0.3);
  env += vec3(0.055, 0.145, 0.255) * horizonGlow * 0.9;

  // 1. Overhead studio key softbox (crisp cool silver-white strip)
  float keyY = smoothstep(0.32 - edge, 0.58 + edge * 0.4, d.y) *
               (1.0 - smoothstep(0.84 - edge * 0.3, 0.98 + edge * 0.2, d.y));
  float keyX = gauss(d.x + 0.14, 0.55 + blur * 0.5);
  float keyZ = smoothstep(-0.35 - edge, 0.45 + edge, d.z);
  env += vec3(3.35, 3.65, 4.05) * (keyY * keyX * (0.45 + 0.55 * keyZ));

  // 2. Electric cyan architectural side softbox (#17c1fe in HDR)
  float cyanAxis = dot(d, normalize(vec3(-0.82, 0.22, 0.52)));
  float cyanStrip = smoothstep(0.62 - edge, 0.93 + edge * 0.2, cyanAxis);
  float cyanWash = pow(max(cyanAxis, 0.0001), mix(5.0, 2.0, blur));
  env += vec3(0.16, 2.45, 3.75) * (cyanStrip * 1.15 + cyanWash * 0.48);

  // 3. Secondary crisp ice-white right kicker strip (catches opposite bevels)
  float kickAxis = dot(d, normalize(vec3(0.78, 0.36, 0.51)));
  float kickCore = smoothstep(0.76 - edge * 0.85, 0.96 + edge * 0.1, kickAxis);
  env += vec3(2.85, 3.15, 3.55) * kickCore;

  // 4. Deep cobalt studio floor/side bounce (#0c477f lifted in HDR)
  float cobaltAxis = dot(d, normalize(vec3(0.46, -0.58, 0.67)));
  float cobaltGlow = pow(max(cobaltAxis, 0.0001), mix(4.2, 1.8, blur));
  env += vec3(0.14, 0.78, 1.88) * cobaltGlow * 1.35;

  // 5. Rear rim highlight so 360-degree orbiting reveals sculpted back bevels
  float backRim = smoothstep(0.68 - edge, 0.94 + edge * 0.15, dot(d, normalize(vec3(0.28, 0.42, -0.86))));
  env += vec3(1.65, 2.25, 2.95) * backRim;

  // 6. Studio negative-fill dark contrast band (gives authentic liquid-chrome contrast)
  float negBand = gauss(d.y - 0.08 + d.x * 0.22, 0.095 + blur * 0.16);
  env *= mix(1.0, 0.18, negBand * (1.0 - blur * 0.55));

  // 7. Crisp lower-horizon silver reflection ribbon
  float ribbon = gauss(d.y + 0.24 - d.x * 0.12, 0.045 + blur * 0.12);
  env += vec3(0.95, 1.25, 1.55) * ribbon * (0.45 + 0.55 * smoothstep(-0.3, 0.7, d.z));

  return env;
}

float distributionGGX(float NdotH, float rough) {
  float a = rough * rough;
  float a2 = a * a;
  float denom = NdotH * NdotH * (a2 - 1.0) + 1.0;
  return a2 / max(PI * denom * denom, 0.0001);
}

float geometrySmith(float NdotV, float NdotL, float rough) {
  float r = rough + 1.0;
  float k = (r * r) / 8.0;
  float gv = NdotV / (NdotV * (1.0 - k) + k);
  float gl = NdotL / (NdotL * (1.0 - k) + k);
  return gv * gl;
}

vec3 fresnelSchlick(float cosTheta, vec3 F0) {
  return F0 + (1.0 - F0) * pow5(1.0 - cosTheta);
}

vec3 evalDirectLight(vec3 N, vec3 V, vec3 L, vec3 radiance, vec3 F0, float rough, float ccFactor, float ccRough) {
  float NdotL = max(dot(N, L), 0.0);
  if (NdotL <= 0.0) return vec3(0.0);

  vec3 H = normalize(V + L);
  float NdotV = max(dot(N, V), 0.001);
  float NdotH = max(dot(N, H), 0.0);
  float HdotV = max(dot(H, V), 0.0);

  float D = distributionGGX(NdotH, rough);
  float G = geometrySmith(NdotV, NdotL, rough);
  vec3 F = fresnelSchlick(HdotV, F0);
  vec3 spec = (D * G * F) / max(4.0 * NdotV * NdotL, 0.001);

  // KHR_materials_clearcoat dielectric lobe
  float Dc = distributionGGX(NdotH, ccRough);
  float Gc = geometrySmith(NdotV, NdotL, ccRough);
  float Fc = 0.04 + 0.96 * pow5(1.0 - HdotV);
  float ccSpec = (Dc * Gc * Fc) / max(4.0 * NdotV * NdotL, 0.001);

  return (spec * (1.0 - ccFactor * Fc) + vec3(ccSpec * ccFactor)) * radiance * NdotL;
}

vec3 acesToneMap(vec3 x) {
  const float a = 2.51;
  const float b = 0.03;
  const float c = 2.43;
  const float d = 0.59;
  const float e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

vec4 shadeChrome(vec3 worldPos, vec3 worldNormal) {
  vec3 N = normalize(worldNormal);
  if (!gl_FrontFacing) N = -N;

  vec3 V = normalize(uCameraPos - worldPos);
  float NdotV = max(dot(N, V), 0.001);
  vec3 R = reflect(-V, N);

  vec3 F0 = mix(vec3(0.04), uBaseColor, uMetallic);
  float fresnelTerm = pow5(1.0 - NdotV);
  vec3 Fenv = F0 + (max(vec3(1.0 - uRoughness), F0) - F0) * fresnelTerm;

  // Primary metallic specular IBL + micro-roughness broad reflection blend
  vec3 envSharp = sampleStudioEnv(R, uRoughness);
  vec3 envBroad = sampleStudioEnv(normalize(mix(R, N, uRoughness * 0.35)), min(uRoughness + 0.16, 0.85));
  vec3 envMetal = mix(envSharp, envBroad, 0.22);

  // Subtle grazing-angle cool chrome edge dispersion
  float graze = pow(max(1.0 - NdotV, 0.0001), 3.4);
  vec3 edgeTint = mix(vec3(1.0), vec3(0.84, 0.97, 1.12), graze * 0.55);

  vec3 baseSpecular = envMetal * Fenv * edgeTint;
  vec3 diffuse = (1.0 - uMetallic) * (uBaseColor / PI) * sampleStudioEnv(N, 0.85);

  // KHR_materials_clearcoat IBL
  float Fc = 0.04 + 0.96 * fresnelTerm;
  vec3 ccEnv = sampleStudioEnv(R, uClearcoatRoughness);

  // Direct studio lights for crisp bevel glints
  vec3 L1 = normalize(rotateEnv(vec3(-0.32, 0.72, 0.62), uLightShift * 0.6));
  vec3 L2 = normalize(rotateEnv(vec3(-0.85, 0.16, 0.50), uLightShift * 0.6));
  vec3 L3 = normalize(rotateEnv(vec3(0.68, -0.35, 0.64), uLightShift * 0.6));

  vec3 direct = vec3(0.0);
  direct += evalDirectLight(N, V, L1, vec3(2.35, 2.50, 2.75), F0, uRoughness, uClearcoat, uClearcoatRoughness);
  direct += evalDirectLight(N, V, L2, vec3(0.24, 1.65, 2.35), F0, uRoughness, uClearcoat, uClearcoatRoughness);
  direct += evalDirectLight(N, V, L3, vec3(0.32, 0.85, 1.55), F0, uRoughness, uClearcoat, uClearcoatRoughness);

  float ao = 0.82 + 0.18 * smoothstep(-0.85, 0.65, N.y);
  vec3 hdr = (diffuse + baseSpecular * (1.0 - uClearcoat * Fc) + ccEnv * (uClearcoat * Fc) * 1.12) * ao + direct;

  // Delicate Fresnel rim luminance so dark edges separate crisply from obsidian ground
  hdr += vec3(0.11, 0.56, 0.82) * pow(max(1.0 - NdotV, 0.0001), 4.2) * 0.52;

  vec3 mapped = acesToneMap(hdr * 1.08);
  vec3 srgb = pow(max(mapped, vec3(0.0)), vec3(1.0 / 2.2));
  float a = clamp(uOpacity, 0.0, 1.0);
  return vec4(srgb * a, a);
}
`;

  const VERT_GL2 = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;

uniform mat4 uModelMatrix;
uniform mat4 uViewProjMatrix;
uniform mat3 uNormalMatrix;

out vec3 vWorldPos;
out vec3 vWorldNormal;

void main() {
  vec4 worldPos = uModelMatrix * vec4(aPosition, 1.0);
  vWorldPos = worldPos.xyz;
  vWorldNormal = normalize(uNormalMatrix * aNormal);
  gl_Position = uViewProjMatrix * worldPos;
}
`;

  const FRAG_GL2 = `#version 300 es
precision highp float;

in vec3 vWorldPos;
in vec3 vWorldNormal;
out vec4 fragColor;
${SHARED_FRAGMENT_BODY}
void main() {
  fragColor = shadeChrome(vWorldPos, vWorldNormal);
}
`;

  const VERT_GL1 = `
precision highp float;

attribute vec3 aPosition;
attribute vec3 aNormal;

uniform mat4 uModelMatrix;
uniform mat4 uViewProjMatrix;
uniform mat3 uNormalMatrix;

varying vec3 vWorldPos;
varying vec3 vWorldNormal;

void main() {
  vec4 worldPos = uModelMatrix * vec4(aPosition, 1.0);
  vWorldPos = worldPos.xyz;
  vWorldNormal = normalize(uNormalMatrix * aNormal);
  gl_Position = uViewProjMatrix * worldPos;
}
`;

  const FRAG_GL1 = `
precision highp float;

varying vec3 vWorldPos;
varying vec3 vWorldNormal;
${SHARED_FRAGMENT_BODY}
void main() {
  gl_FragColor = shadeChrome(vWorldPos, vWorldNormal);
}
`;

  function compileShader(gl, type, source, label) {
    const shader = gl.createShader(type);
    if (!shader) {
      throw new Error(`Failed to allocate WebGL shader (${label}).`);
    }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(shader) || "Unknown shader compilation error.";
      gl.deleteShader(shader);
      throw new Error(`${label} shader compile failed:\n${log}`);
    }
    return shader;
  }

  function createProgram(gl, vertSrc, fragSrc, isWebGL2) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, vertSrc, isWebGL2 ? "WebGL2 Vertex" : "WebGL1 Vertex");
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc, isWebGL2 ? "WebGL2 Fragment" : "WebGL1 Fragment");
    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      throw new Error("Failed to allocate WebGL program.");
    }

    if (!isWebGL2) {
      gl.bindAttribLocation(program, 0, "aPosition");
      gl.bindAttribLocation(program, 1, "aNormal");
    }

    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);

    const linked = gl.getProgramParameter(program, gl.LINK_STATUS);
    const linkLog = gl.getProgramInfoLog(program) || "";
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    if (!linked) {
      gl.deleteProgram(program);
      throw new Error(`WebGL program link failed:\n${linkLog || "Unknown link error."}`);
    }
    return program;
  }

  /* ------------------------------------------------------------------------
     4. WebGL Chrome Renderer Controller
     ------------------------------------------------------------------------ */
  function createChromeWebGLRenderer({ canvas, modelUrl, onReady, onFallback, onContextLost, onContextRestored }) {
    if (!canvas) {
      onFallback?.("Canvas element not found.");
      return null;
    }

    const contextOpts = {
      alpha: true,
      antialias: true,
      depth: true,
      stencil: false,
      premultipliedAlpha: true,
      preserveDrawingBuffer: false,
      powerPreference: "high-performance",
    };

    let isWebGL2 = true;
    let gl = canvas.getContext("webgl2", contextOpts);
    if (!gl) {
      isWebGL2 = false;
      gl = canvas.getContext("webgl", contextOpts) || canvas.getContext("experimental-webgl", contextOpts);
    }

    if (!gl) {
      onFallback?.("WebGL is unavailable in this browser.");
      return null;
    }

    let destroyed = false;
    let contextLost = false;
    let ready = false;
    let parsedModel = null;
    let program = null;
    let uniforms = null;
    let gpuPrimitives = [];
    let viewportWidth = 0;
    let viewportHeight = 0;
    let aspect = 1;
    let cameraDist = 5.4;
    let lastPose = {
      progress: 0,
      pointerX: 0,
      pointerY: 0,
      yawDeg: 0,
      pitchDeg: 0,
      floatPhase: 0,
      reducedMotion: false,
      opacity: 1,
    };

    // Pre-allocated matrices — zero per-frame garbage collection
    const projMatrix = new Float32Array(16);
    const viewMatrix = new Float32Array(16);
    const viewProjMatrix = new Float32Array(16);
    const modelMatrix = new Float32Array(16);
    const centerMat = new Float32Array(16);
    const rotYMat = new Float32Array(16);
    const rotXMat = new Float32Array(16);
    const rotZMat = new Float32Array(16);
    const floatMat = new Float32Array(16);
    const tmpA = new Float32Array(16);
    const tmpB = new Float32Array(16);
    const normalMatrix = new Float32Array(9);

    const FOV_Y_RAD = (34 * Math.PI) / 180;
    const NEAR = 0.1;
    const FAR = 40.0;

    function releaseGPUResources() {
      if (!gl) return;
      for (const item of gpuPrimitives) {
        if (item.vao && isWebGL2) gl.deleteVertexArray(item.vao);
        if (item.posBuf) gl.deleteBuffer(item.posBuf);
        if (item.nrmBuf) gl.deleteBuffer(item.nrmBuf);
        if (item.idxBuf) gl.deleteBuffer(item.idxBuf);
      }
      gpuPrimitives = [];
      if (program) {
        gl.deleteProgram(program);
        program = null;
      }
      uniforms = null;
    }

    function updateCameraProjection() {
      if (!parsedModel) return;
      const halfFovY = FOV_Y_RAD * 0.5;
      const halfFovX = Math.atan(Math.tan(halfFovY) * Math.max(aspect, 0.25));
      const minHalfFov = Math.min(halfFovY, halfFovX);
      // Separate camera comfortably from origin with breathing margin for full 360-degree orbit
      cameraDist = (parsedModel.boundingRadius / Math.sin(minHalfFov)) * 1.18;

      mat4Perspective(projMatrix, FOV_Y_RAD, aspect, NEAR, FAR);
      mat4FromTranslation(viewMatrix, 0, 0, -cameraDist);
      mat4Multiply(viewProjMatrix, projMatrix, viewMatrix);
    }

    function resize() {
      if (destroyed || contextLost || !gl) return false;
      const cssW = Math.max(1, Math.round(canvas.clientWidth));
      const cssH = Math.max(1, Math.round(canvas.clientHeight));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nextW = Math.max(1, Math.round(cssW * dpr));
      const nextH = Math.max(1, Math.round(cssH * dpr));

      if (nextW !== viewportWidth || nextH !== viewportHeight) {
        viewportWidth = nextW;
        viewportHeight = nextH;
        canvas.width = nextW;
        canvas.height = nextH;
        aspect = nextW / nextH;
        gl.viewport(0, 0, nextW, nextH);
        updateCameraProjection();
        return true;
      }
      return false;
    }

    function initGPUState() {
      if (!parsedModel || !gl) return;
      releaseGPUResources();

      program = createProgram(
        gl,
        isWebGL2 ? VERT_GL2 : VERT_GL1,
        isWebGL2 ? FRAG_GL2 : FRAG_GL1,
        isWebGL2
      );

      uniforms = {
        modelMatrix: gl.getUniformLocation(program, "uModelMatrix"),
        viewProjMatrix: gl.getUniformLocation(program, "uViewProjMatrix"),
        normalMatrix: gl.getUniformLocation(program, "uNormalMatrix"),
        cameraPos: gl.getUniformLocation(program, "uCameraPos"),
        baseColor: gl.getUniformLocation(program, "uBaseColor"),
        metallic: gl.getUniformLocation(program, "uMetallic"),
        roughness: gl.getUniformLocation(program, "uRoughness"),
        clearcoat: gl.getUniformLocation(program, "uClearcoat"),
        clearcoatRoughness: gl.getUniformLocation(program, "uClearcoatRoughness"),
        lightShift: gl.getUniformLocation(program, "uLightShift"),
        opacity: gl.getUniformLocation(program, "uOpacity"),
      };

      const needsUint32 = parsedModel.primitives.some((p) => p.indices?.glType === 5125);
      if (needsUint32 && !isWebGL2) {
        gl.getExtension("OES_element_index_uint");
      }

      for (const prim of parsedModel.primitives) {
        const vao = isWebGL2 ? gl.createVertexArray() : null;
        if (vao) gl.bindVertexArray(vao);

        const posBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
        gl.bufferData(gl.ARRAY_BUFFER, prim.positions, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

        const nrmBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, nrmBuf);
        gl.bufferData(gl.ARRAY_BUFFER, prim.normals, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(1);
        gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);

        let idxBuf = null;
        if (prim.indices) {
          idxBuf = gl.createBuffer();
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
          gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, prim.indices.data, gl.STATIC_DRAW);
        }

        if (vao) gl.bindVertexArray(null);

        gpuPrimitives.push({
          vao,
          posBuf,
          nrmBuf,
          idxBuf,
          indexType: prim.indices ? prim.indices.glType : 0,
          indexCount: prim.indices ? prim.indices.count : 0,
          vertexCount: prim.vertexCount,
          mode: prim.mode,
          material: prim.material,
        });
      }

      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LESS);
      gl.clearColor(0, 0, 0, 0);

      viewportWidth = 0;
      viewportHeight = 0;
      resize();
      updateCameraProjection();
    }

    function render(pose = lastPose) {
      lastPose = pose;
      if (destroyed || contextLost || !ready || !gl || !program || !parsedModel) return;

      resize();
      if (viewportWidth <= 0 || viewportHeight <= 0) return;

      const opacity = pose.opacity ?? 1;
      if (opacity <= 0.001) return;
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      const p = pose.progress || 0;
      const reduced = Boolean(pose.reducedMotion);
      const floatPhase = reduced ? 0 : (pose.floatPhase || 0);
      const pointerX = reduced ? 0 : (pose.pointerX || 0);
      const pointerY = reduced ? 0 : (pose.pointerY || 0);

      // Sculptural scroll choreography + user 360-degree orbit + subtle hover gaze
      const scrollYaw = reduced ? -0.24 : (-0.26 + Math.sin(p * Math.PI * 2.15) * 0.58 + p * 0.85);
      const scrollPitch = reduced ? 0.08 : (0.1 - Math.cos(p * Math.PI * 2.0) * 0.1);
      const scrollRoll = reduced ? 0 : (Math.sin(p * Math.PI * 1.5) * 0.07);

      const userYawRad = ((pose.yawDeg || 0) * Math.PI) / 180;
      const userPitchRad = ((pose.pitchDeg || 0) * Math.PI) / 180;

      const idleYaw = reduced ? 0 : Math.sin(floatPhase * 0.55) * 0.09;
      const idlePitch = reduced ? 0 : Math.cos(floatPhase * 0.45) * 0.05;
      const floatY = reduced ? 0 : Math.sin(floatPhase) * 0.055;

      const totalYaw = scrollYaw + userYawRad + pointerX * 0.24 + idleYaw;
      const totalPitch = scrollPitch + userPitchRad - pointerY * 0.18 + idlePitch;
      const totalRoll = scrollRoll - pointerX * 0.04;

      mat4FromTranslation(
        centerMat,
        -parsedModel.center[0],
        -parsedModel.center[1],
        -parsedModel.center[2]
      );
      mat4FromRotationY(rotYMat, totalYaw);
      mat4FromRotationX(rotXMat, -totalPitch);
      mat4FromRotationZ(rotZMat, totalRoll);
      mat4FromTranslation(floatMat, 0, floatY, 0);

      // model = T(floatY) * Rz(roll) * Rx(-pitch) * Ry(yaw) * T(-center)
      mat4Multiply(tmpA, rotYMat, centerMat);
      mat4Multiply(tmpB, rotXMat, tmpA);
      mat4Multiply(tmpA, rotZMat, tmpB);
      mat4Multiply(modelMatrix, floatMat, tmpA);
      mat3NormalFromMat4(normalMatrix, modelMatrix);

      gl.useProgram(program);
      gl.uniformMatrix4fv(uniforms.modelMatrix, false, modelMatrix);
      gl.uniformMatrix4fv(uniforms.viewProjMatrix, false, viewProjMatrix);
      gl.uniformMatrix3fv(uniforms.normalMatrix, false, normalMatrix);
      gl.uniform3f(uniforms.cameraPos, 0, 0, cameraDist);

      // Glide studio softboxes gently with pointer + scroll progress
      const lightShiftX = pointerX * 0.45 + Math.sin(p * Math.PI * 2.0) * 0.28 + Math.sin(floatPhase * 0.35) * 0.08;
      const lightShiftY = pointerY * 0.28 + (p - 0.5) * 0.2;
      gl.uniform2f(uniforms.lightShift, lightShiftX, lightShiftY);
      gl.uniform1f(uniforms.opacity, 1.0);

      for (const item of gpuPrimitives) {
        const m = item.material;
        if (m.doubleSided) {
          gl.disable(gl.CULL_FACE);
        } else {
          gl.enable(gl.CULL_FACE);
        }

        gl.uniform3f(uniforms.baseColor, m.baseColor[0], m.baseColor[1], m.baseColor[2]);
        gl.uniform1f(uniforms.metallic, m.metallic);
        gl.uniform1f(uniforms.roughness, m.roughness);
        gl.uniform1f(uniforms.clearcoat, m.clearcoat);
        gl.uniform1f(uniforms.clearcoatRoughness, m.clearcoatRoughness);

        if (item.vao && isWebGL2) {
          gl.bindVertexArray(item.vao);
        } else {
          gl.bindBuffer(gl.ARRAY_BUFFER, item.posBuf);
          gl.enableVertexAttribArray(0);
          gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

          gl.bindBuffer(gl.ARRAY_BUFFER, item.nrmBuf);
          gl.enableVertexAttribArray(1);
          gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);

          if (item.idxBuf) {
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, item.idxBuf);
          }
        }

        if (item.idxBuf) {
          gl.drawElements(item.mode, item.indexCount, item.indexType, 0);
        } else {
          gl.drawArrays(item.mode, 0, item.vertexCount);
        }

        if (item.vao && isWebGL2) {
          gl.bindVertexArray(null);
        }
      }
    }

    function handleContextLost(event) {
      event.preventDefault();
      contextLost = true;
      ready = false;
      onContextLost?.();
    }

    function handleContextRestored() {
      if (destroyed) return;
      contextLost = false;
      try {
        initGPUState();
        ready = true;
        render(lastPose);
        onContextRestored?.();
      } catch (err) {
        console.error("[AerukChromeWebGL] Failed to restore WebGL context:", err);
        onFallback?.(err.message);
      }
    }

    canvas.addEventListener("webglcontextlost", handleContextLost, false);
    canvas.addEventListener("webglcontextrestored", handleContextRestored, false);

    let resizeObserver = null;
    if ("ResizeObserver" in window) {
      resizeObserver = new ResizeObserver(() => {
        if (ready && resize()) {
          render(lastPose);
        }
      });
      resizeObserver.observe(canvas);
    }

    function destroy() {
      if (destroyed) return;
      destroyed = true;
      ready = false;
      if (resizeObserver) {
        resizeObserver.disconnect();
        resizeObserver = null;
      }
      canvas.removeEventListener("webglcontextlost", handleContextLost, false);
      canvas.removeEventListener("webglcontextrestored", handleContextRestored, false);
      releaseGPUResources();
    }

    window.addEventListener("pagehide", destroy, { once: true });

    // Load and parse the local GLB asynchronously
    fetch(modelUrl)
      .then((res) => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status} loading ${modelUrl}`);
        }
        return res.arrayBuffer();
      })
      .then((buffer) => {
        if (destroyed) return;
        parsedModel = parseGLB(buffer);
        initGPUState();
        ready = true;
        render(lastPose);
        onReady?.({
          api: isWebGL2 ? "webgl2" : "webgl",
          primitives: parsedModel.primitives.length,
        });
      })
      .catch((err) => {
        if (destroyed) return;
        console.warn("[AerukChromeWebGL] Falling back to static chrome render:", err);
        onFallback?.(err?.message || "Unable to load 3D model.");
      });

    return {
      isReady: () => ready && !contextLost && !destroyed,
      render,
      resize,
      destroy,
    };
  }

  window.AerukChromeWebGL = {
    create: createChromeWebGLRenderer,
  };
})();

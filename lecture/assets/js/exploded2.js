/* ============================================================
 * exploded2.js — 検出器がバラけて、部品に名前が付く（画面①「しくみ」）
 *
 * 発表デッキの ../../assets/js/exploded.js からの移植。
 * 3D・シェーダ・分解タイムライン・キャプションのレール配置は同一。
 * lecture2 向けの差分だけ挙げると:
 *   ・起動を IntersectionObserver → DECK.onChange に付け替え
 *     （.screen は display:none で切り替わるので IO は当てにならない）
 *   ・縦積みの境目を (max-width:1100px) → (max-aspect-ratio:1/1) に
 *     （lecture2.css のブレークポイントに合わせる）
 *   ・キャンバスを透過にして .stage のグラデーションを背景に出す
 *   ・右レールの4枚の解説カードを演出と同期して光らせる
 *   ・↻ はステージ内の丸ボタンではなくレールの #xv-replay
 * 片方を直したらもう片方も見ること。共通化はしていない
 * （型スケールも起動契機も違うため）。
 * ============================================================ */
(function () {
  'use strict';

  const STATIC = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    || /[?&](static|noanim)/.test(location.search);
  // must match the breakpoint in lecture2.css that folds the caption rails away
  const narrowMQ = window.matchMedia && window.matchMedia('(max-aspect-ratio: 1/1)');
  const SCREEN_ID = 's-det';

  const MOVE_DUR = 1.15;          // seconds a part spends travelling
  const CAP_FROM = 0.95;          // first caption starts here
  const CAP_STEP = 0.16;          // and each next one this much later
  const CAP_DUR = 0.34;
  const DURATION = 2.45;          // the explode; parts are settled after this

  /* ---------- detection animation ----------
     Runs once the explode has settled: a cosmic ray comes down through the
     scintillator, the flash it makes travels to the SiPM, and the SiPM's
     electrical pulse runs down to the Arduino. Windows are [start, end] in
     seconds within the sequence. */
  const FX_START = 3.0;           // beat of quiet after the parts settle
  // Each stage STAYS once it has played, so the picture builds up to the whole
  // chain. It runs ONCE and then holds — no loop — so the finished diagram is
  // what the reader studies, and the rAF loop can stop entirely.
  const FX_END = 3.25;            // fx-local time at which everything has landed
  let fxU = 0, fxAlpha = 0;       // position in the sequence, and the global fade
  let pulseFired = false;
  const FX = {
    muon:    [0.00, 0.55],
    scint:   [0.30, 1.20],
    photons: [0.45, 1.20],
    sipm:    [0.95, 1.80],
    pulse:   [1.20, 2.00],
    nano:    [1.80, 2.60],
    oled:    [2.10, 2.95],
  };
  // the four stages that have a narration label AND a rail card
  const STAGES = ['muon', 'photons', 'pulse', 'oled'];
  const RAYS = 5;                 // scintillation rays drawn toward the SiPM
  const RAIL_GAP = 8;             // px between stacked captions
  const STUB = 14;                // px of horizontal leader either end
  const FIT_PAD = 1.08;           // framing margin (the fit itself is tight)

  let wrap, canvas, svg, capsBox, gl, prog, vbo, ibo, model, groups;
  let capEls = [], leaders = [], byId = {}, fxEls = null, stepEls = [];
  let cardEls = {}, cardLit = {};
  let cssW = 0, cssH = 0, dpr = 1, railW = 0, railInset = 0;
  let t0 = 0, tNow = 0, raf = 0, running = false, onScreen = false;
  let ready = false;
  let azim = 0.78, elev = 0.52;
  let loc = {};

  /* ---------- mat4 (column-major, WebGL's own order) ---------- */
  /* Only what this scene needs. Note there is deliberately no normal matrix:
     group transforms are pure translation and the view has uniform scale, and
     the shader derives normals in view space anyway. */

  function m4persp(o, fovY, aspect, near, far) {
    const f = 1 / Math.tan(fovY / 2), nf = 1 / (near - far);
    o[0] = f / aspect; o[1] = 0; o[2] = 0; o[3] = 0;
    o[4] = 0; o[5] = f; o[6] = 0; o[7] = 0;
    o[8] = 0; o[9] = 0; o[10] = (far + near) * nf; o[11] = -1;
    o[12] = 0; o[13] = 0; o[14] = 2 * far * near * nf; o[15] = 0;
    return o;
  }

  function m4lookAt(o, ex, ey, ez, cx, cy, cz) {
    let zx = ex - cx, zy = ey - cy, zz = ez - cz;
    let l = Math.hypot(zx, zy, zz) || 1;
    zx /= l; zy /= l; zz /= l;
    // x = normalize(cross(up, z)) with up = (0,1,0), which reduces to
    // (z.z, 0, -z.x). Elevation is clamped clear of the poles, so this can
    // never degenerate.
    let xx = zz, xy = 0, xz = -zx;
    l = Math.hypot(xx, xy, xz) || 1;
    xx /= l; xy /= l; xz /= l;
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    o[0] = xx; o[1] = yx; o[2] = zx; o[3] = 0;
    o[4] = xy; o[5] = yy; o[6] = zy; o[7] = 0;
    o[8] = xz; o[9] = yz; o[10] = zz; o[11] = 0;
    o[12] = -(xx * ex + xy * ey + xz * ez);
    o[13] = -(yx * ex + yy * ey + yz * ez);
    o[14] = -(zx * ex + zy * ey + zz * ez);
    o[15] = 1;
    return o;
  }

  const proj = new Float32Array(16);
  const view = new Float32Array(16);

  /* transform a point by a column-major mat4, returning clip-space xyzw */
  function xform(m, x, y, z, out) {
    out[0] = m[0] * x + m[4] * y + m[8] * z + m[12];
    out[1] = m[1] * x + m[5] * y + m[9] * z + m[13];
    out[2] = m[2] * x + m[6] * y + m[10] * z + m[14];
    out[3] = m[3] * x + m[7] * y + m[11] * z + m[15];
    return out;
  }

  /* ---------- mesh ---------- */

  function decodeMesh() {
    const bin = atob(window.DETECTOR_MESH_B64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const vBytes = model.vertexCount * 4;   // 4-byte stride keeps the uint16
    return {                                // index section 2-byte aligned
      verts: bytes.subarray(0, vBytes),
      index: new Uint16Array(bytes.buffer, vBytes, model.triangleCount * 3),
    };
  }

  /* ---------- shaders ---------- */

  /* Two dialects, not one. Derivatives are core in GLSL ES 3.00 but need an
     explicit #extension in ES 1.00, and an ES 1.00 shader compiled inside a
     WebGL2 context gets neither — dFdx simply does not resolve. */

  function vertSource(es3) {
    return [
      es3 ? '#version 300 es' : '',
      es3 ? 'in vec3 aPos;' : 'attribute vec3 aPos;',   // 0..255, unnormalized
      'uniform mat4 uProj, uView;',
      'uniform vec3 uQuantScale, uQuantOffset, uOffset;',
      es3 ? 'out vec3 vView;' : 'varying vec3 vView;',
      'void main() {',
      '  vec3 p = aPos * uQuantScale + uQuantOffset + uOffset;',
      '  vec4 v = uView * vec4(p, 1.0);',
      '  vView = v.xyz;',
      '  gl_Position = uProj * v;',
      '}',
    ].filter(Boolean).join('\n');
  }

  function fragSource(es3) {
    return [
      es3 ? '#version 300 es' : '#extension GL_OES_standard_derivatives : enable',
      'precision highp float;',
      es3 ? 'in vec3 vView;' : 'varying vec3 vView;',
      'uniform vec4 uColor;',
      'uniform vec3 uKeyDir, uFillDir, uFlashColor;',
      'uniform float uFlash;',
      es3 ? 'out vec4 fragColor;' : '',
      'void main() {',
      // exact face normal from screen-space derivatives — no normals in the
      // vertex buffer at all, and the faceting is perfect by construction
      '  vec3 n = normalize(cross(dFdx(vView), dFdy(vView)));',
      '  n *= gl_FrontFacing ? 1.0 : -1.0;',
      '  float key  = max(dot(n, uKeyDir),  0.0);',
      '  float fill = max(dot(n, uFillDir), 0.0);',
      '  float rim  = pow(1.0 - max(dot(n, normalize(-vView)), 0.0), 2.5);',
      // Tuned for the CAD colours, which are mostly light greys. The weights sum
      // to ~1.06: much above 1.0 and an already-bright grey clips to flat white
      // and the part loses its shape.
      '  vec3 c = uColor.rgb * (0.32 + 0.56 * key + 0.18 * fill)',
      '         + vec3(0.15, 0.17, 0.21) * rim;',
      '  c = pow(clamp(c, 0.0, 1.0), vec3(0.72));',
      // the detection animation lights a part from within; the alpha lift is
      // what makes the (transparent) scintillator read as glowing
      '  c = mix(c, uFlashColor, uFlash);',
      '  float a = mix(uColor.a, min(1.0, uColor.a + 0.35), uFlash);',
      (es3 ? '  fragColor' : '  gl_FragColor') + ' = vec4(c, a);',
      '}',
    ].filter(Boolean).join('\n');
  }

  function compile(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      throw new Error('shader: ' + gl.getShaderInfoLog(s));
    }
    return s;
  }

  function buildProgram(es3) {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vertSource(es3)));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fragSource(es3)));
    gl.bindAttribLocation(p, 0, 'aPos');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error('link: ' + gl.getProgramInfoLog(p));
    }
    return p;
  }

  /* ---------- timeline ---------- */

  const easeOutQuint = t => 1 - Math.pow(1 - t, 5);

  function offsetOf(g, t) {
    const local = Math.max(0, Math.min(1, (t - g.delay) / MOVE_DUR));
    const k = easeOutQuint(local) * g.dist;
    return [g.dir[0] * k, g.dir[1] * k, g.dir[2] * k];
  }

  function capAlpha(i, t) {
    return Math.max(0, Math.min(1, (t - (CAP_FROM + i * CAP_STEP)) / CAP_DUR));
  }

  /* ---------- detection animation ---------- */

  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  /* fast attack, slow decay — a scintillation flash, not a fade in and out */
  const flare = u => u <= 0 || u >= 1 ? 0
    : (u < 0.18 ? u / 0.18 : Math.pow(1 - (u - 0.18) / 0.82, 1.8));

  const fx = {};                  // window name -> 0..1 progress this frame
  const flash = {};               // group id -> 0..1 emissive

  function fxPhase(t) {
    for (const k in flash) flash[k] = 0;
    const set = (id, v) => { if (byId[id]) flash[id] = v; };

    if (STATIC) {
      for (const k in FX) fx[k] = 1;
      fxU = FX_END; fxAlpha = 1;
      // the same residual glows the animation settles on, so the ?static frame
      // and the held end of the sequence are the same picture
      set('scint', 0.22); set('sipm', 0.30); set('nano', 0.14); set('oled', 0.16);
      return;
    }
    if (t < FX_START) {
      for (const k in FX) fx[k] = 0;
      fxU = 0; fxAlpha = 0;
      return;
    }

    // clamped, not wrapped: the sequence plays through once and then stays put
    fxU = Math.min(t - FX_START, FX_END);
    fxAlpha = 1;
    if (!pulseFired && fxU >= FX.pulse[0]) {
      pulseFired = true;
      document.dispatchEvent(new CustomEvent('xv:pulse'));
    }
    for (const k in FX) {
      const [a, b] = FX[k];
      fx[k] = clamp01((fxU - a) / (b - a));
    }
    // A part flares as it fires, then keeps a low residual glow for the rest of
    // the sequence — otherwise "the scintillator lit up" has vanished from the
    // picture by the time the pulse reaches the Arduino.
    const lit = (k, peak, residual) => {
      const [a, b] = FX[k];
      const f = flare((fxU - a) / (b - a));
      return Math.max(peak * f, fxU >= a ? residual : 0) * fxAlpha;
    };
    set('scint', lit('scint', 1, 0.22));
    set('sipm', lit('sipm', 1, 0.30));
    set('nano', lit('nano', 0.40, 0.14));
    set('oled', lit('oled', 0.45, 0.16));
  }

  /* A stage label fades in with its stage and then STAYS, so once the sequence
     has run all four are on screen together and the whole chain reads at once. */
  function labelAlpha(k) {
    if (STATIC) return 1;
    const a = FX[k][0];
    if (fxU < a) return 0;
    return Math.min(1, (fxU - a) / 0.20) * fxAlpha;
  }

  /* the rail's four explanation cards light in step with the 3D, so "what is
     happening right now" is on screen as a picture AND as words */
  function syncCards() {
    for (const k of STAGES) {
      const el = cardEls[k];
      if (!el) continue;
      const on = labelAlpha(k) > 0.5;
      if (cardLit[k] === on) continue;
      cardLit[k] = on;
      el.classList.toggle('is-on', on);
    }
  }

  /* project a world point into CSS pixels; false if it is behind the camera */
  const _p = [0, 0, 0, 0];
  function project(pv, x, y, z, out) {
    xform(pv, x, y, z, _p);
    if (_p[3] <= 0) return false;
    out[0] = (_p[0] / _p[3] * 0.5 + 0.5) * cssW;
    out[1] = (1 - (_p[1] / _p[3] * 0.5 + 0.5)) * cssH;
    return true;
  }

  /* a group's current centre, optionally offset along Y by n half-heights */
  function centreOf(g, t, ny) {
    const o = offsetOf(g, t);
    return [g.centroid[0] + o[0],
            g.centroid[1] + o[1] + (ny || 0) * g.half[1],
            g.centroid[2] + o[2]];
  }

  const A = [0, 0], B = [0, 0], C = [0, 0];

  function updateFx(t, pv) {
    if (!fxEls) return;
    const scint = byId.scint, sipm = byId.sipm, nano = byId.nano, pcb = byId.pcb;
    if (!scint || !sipm || !nano || !pcb) return;

    const sTop = centreOf(scint, t, 1), sBot = centreOf(scint, t, -1);
    const pTop = centreOf(sipm, t, 1);
    const nTop = centreOf(nano, t, 1), pcbC = centreOf(pcb, t, 0);
    const oled = byId.oled ? centreOf(byId.oled, t, 0) : nTop;
    const dot = (el, x, y, r, a) => {
      el.setAttribute('cx', x.toFixed(1));
      el.setAttribute('cy', y.toFixed(1));
      el.setAttribute('r', r.toFixed(1));
      el.style.opacity = a.toFixed(3);
      el.style.display = a > 0.01 ? '' : 'none';
    };
    const seg = (a, b) => `M${a[0].toFixed(1)},${a[1].toFixed(1)}`
                        + `L${b[0].toFixed(1)},${b[1].toFixed(1)}`;

    // 1 · the cosmic ray: its track is TRACED from the top rather than drawn as
    // a moving comet, so the path it took is still there once it has passed.
    const yTop = sTop[1] + 0.8, yBot = nTop[1] - 0.55;
    const uM = fx.muon;
    fxEls.muon.show(uM > 0 && fxAlpha > 0);
    if (uM > 0 && project(pv, sTop[0], yTop, sTop[2], A)
        && project(pv, sTop[0], yTop + (yBot - yTop) * uM, sTop[2], B)) {
      fxEls.muon.d(seg(A, B));
      fxEls.muon.alpha(fxAlpha);
      dot(fxEls.muonHead, B[0], B[1], 6, (!STATIC && uM < 1) ? fxAlpha : 0);
    } else {
      dot(fxEls.muonHead, 0, 0, 6, 0);
    }

    // 2 · scintillation light converging on the SiPM. Drawn as a fan because
    // the light really is isotropic — only a fraction of it reaches the sensor.
    const uP = fx.photons;
    const fade = fxAlpha;
    for (let i = 0; i < RAYS; i++) {
      const el = fxEls.rays[i];
      el.show(uP > 0 && fxAlpha > 0);
      if (uP <= 0) continue;
      const a = (i / (RAYS - 1) - 0.5) * 2;                   // -1 .. 1
      const ax = sBot[0] + a * scint.half[0] * 0.72;
      const az = sBot[2] + (i % 2 ? 1 : -1) * scint.half[2] * 0.32;
      const ex = ax + (pTop[0] - ax) * uP;
      const ey = sBot[1] + (pTop[1] - sBot[1]) * uP;
      const ez = az + (pTop[2] - az) * uP;
      if (project(pv, ax, sBot[1], az, A) && project(pv, ex, ey, ez, B)) el.d(seg(A, B));
      el.alpha(fade);
    }

    // the light landing: a ring that blooms out of the SiPM as the rays arrive
    if (project(pv, pTop[0], pTop[1], pTop[2], A)) {
      const uB = STATIC ? 0.45 : clamp01((uP - 0.72) / 0.28);
      dot(fxEls.burst, A[0], A[1], 5 + 26 * uB,
          uB > 0 && uB < 1 ? (1 - uB) * 0.9 * fxAlpha : 0);
    }

    // 3 · the SiPM's electrical pulse, routed down through the main board to
    // the Arduino. Yellow, not blue — past the sensor this is a signal, not light.
    const uS = fx.pulse;
    fxEls.sig.show(uS > 0 && fxAlpha > 0);
    if (uS > 0 && project(pv, pTop[0], pTop[1], pTop[2], A)
        && project(pv, pcbC[0], pcbC[1], pcbC[2], B)
        && project(pv, nTop[0], nTop[1], nTop[2], C)) {
      // grow the polyline over its two legs, then park a head dot on it
      const l1 = Math.hypot(B[0] - A[0], B[1] - A[1]);
      const l2 = Math.hypot(C[0] - B[0], C[1] - B[1]);
      const d = uS * (l1 + l2);
      let hx, hy;
      if (d <= l1) { const k = l1 ? d / l1 : 0; hx = A[0] + (B[0] - A[0]) * k; hy = A[1] + (B[1] - A[1]) * k; }
      else { const k = l2 ? (d - l1) / l2 : 0; hx = B[0] + (C[0] - B[0]) * k; hy = B[1] + (C[1] - B[1]) * k; }
      fxEls.sig.d(d <= l1
        ? `M${A[0].toFixed(1)},${A[1].toFixed(1)}L${hx.toFixed(1)},${hy.toFixed(1)}`
        : `M${A[0].toFixed(1)},${A[1].toFixed(1)}L${B[0].toFixed(1)},${B[1].toFixed(1)}`
          + `L${hx.toFixed(1)},${hy.toFixed(1)}`);
      fxEls.sig.alpha(fxAlpha);
      dot(fxEls.head, hx, hy, 5, (!STATIC && uS < 1) ? fxAlpha : 0);
    } else if (uS <= 0) {
      dot(fxEls.head, 0, 0, 5, 0);
    }

    // 4 · the narration. Each label sits beside the stage it describes; the
    // pixel nudge keeps the text off the line it is labelling.
    // [x, y, z, dx px, dy px, rightAligned]
    const at = { muon: [sTop[0], sTop[1] + 0.16, sTop[2], 18, -2, false],
                 photons: [(sBot[0] + pTop[0]) / 2 - 0.55, (sBot[1] + pTop[1]) / 2,
                           (sBot[2] + pTop[2]) / 2, -14, 0, true],
                 pulse: [pcbC[0], pcbC[1] - 0.2, pcbC[2], 18, 10, false],
                 oled: [oled[0], oled[1] + 0.62, oled[2], 20, -12, false] };
    const placed = [];
    for (const el of stepEls) {
      const k = el.dataset.fx, p = at[k];
      const a = labelAlpha(k);
      if (!p || a <= 0.01 || !project(pv, p[0], p[1], p[2], A)) {
        el.style.opacity = '0';
        continue;
      }
      const w = el.offsetWidth, h = el.offsetHeight;
      // keep inside the canvas AND clear of the caption rails, so a label can
      // never be printed straight over a part name
      const want = A[0] + p[3] - (p[5] ? w : 0);
      const lo = railW, hi = cssW - railW - w - STUB - 6;
      const x = hi > lo ? Math.max(lo, Math.min(hi, want))
                        : Math.max(2, Math.min(cssW - w - 2, want));
      const y = Math.max(2, Math.min(cssH - h - 2, A[1] + p[4]));
      placed.push({ el, a, x, y, w, h });
    }
    // Two labels clamped into the same band can land on top of each other.
    // Push the lower of any overlapping pair further down.
    placed.sort((u, v) => u.y - v.y);
    for (let i = 1; i < placed.length; i++) {
      for (let j = 0; j < i; j++) {
        const a = placed[j], b = placed[i];
        if (b.x > a.x + a.w || a.x > b.x + b.w) continue;      // clear in x
        const need = a.y + a.h + 6 - b.y;
        if (need > 0) b.y = Math.min(cssH - b.h - 2, b.y + need);
      }
    }
    for (const it of placed) {
      it.el.style.opacity = it.a.toFixed(3);
      it.el.style.transform = `translate3d(${it.x.toFixed(1)}px,${it.y.toFixed(1)}px,0)`;
    }
  }

  /* ---------- camera ---------- */
  /* Framing is derived from where the parts actually are, so it stays correct
     when the explode vectors are retuned and it pulls back smoothly as the
     model opens up instead of starting tiny to leave room for the finish. */

  const corners = [];   // scratch, refilled each frame: vx,vy,vz per corner

  function frame(t) {
    const fovY = model.camera.fovY;
    const aspect = Math.max(cssW / Math.max(cssH, 1), 0.2);
    // The model is fitted to the band BETWEEN the caption rails, not to the
    // whole canvas, so leaders stay short and nothing ever sits under a label.
    const usable = Math.max(cssW - 2 * railW - 4 * STUB, cssW * 0.35);
    const fovXfit = 2 * Math.atan(Math.tan(fovY / 2) * (usable / Math.max(cssH, 1)));
    const tx = Math.tan(fovXfit / 2), ty = Math.tan(fovY / 2);

    // Rotation depends only on azim/elev, so the basis is known before dist is.
    const ce = Math.cos(elev), se = Math.sin(elev);
    const zx = ce * Math.sin(azim), zy = se, zz = ce * Math.cos(azim);
    let xx = zz, xy = 0, xz = -zx;
    const xl = Math.hypot(xx, xy, xz) || 1;
    xx /= xl; xy /= xl; xz /= xl;
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;

    // Fit each group's own box, not one union AABB over all of them: the
    // exploded parts lie along a diagonal, so the union box's off-diagonal
    // corners are empty space that no part occupies.
    let n = 0;
    let lx = 1e9, hx = -1e9, ly = 1e9, hy = -1e9, lz = 1e9, hz = -1e9;
    for (const g of groups) {
      const o = offsetOf(g, t);
      for (let i = 0; i < 8; i++) {
        const px = g.centroid[0] + o[0] + (i & 1 ? g.half[0] : -g.half[0]);
        const py = g.centroid[1] + o[1] + (i & 2 ? g.half[1] : -g.half[1]);
        const pz = g.centroid[2] + o[2] + (i & 4 ? g.half[2] : -g.half[2]);
        const vx = px * xx + py * xy + pz * xz;
        const vy = px * yx + py * yy + pz * yz;
        const vz = px * zx + py * zy + pz * zz;
        corners[n++] = vx; corners[n++] = vy; corners[n++] = vz;
        if (vx < lx) lx = vx; if (vx > hx) hx = vx;
        if (vy < ly) ly = vy; if (vy > hy) hy = vy;
        if (vz < lz) lz = vz; if (vz > hz) hz = vz;
      }
    }
    // Centre in view space, then rotate that back out to a world-space target.
    const cvx = (lx + hx) / 2, cvy = (ly + hy) / 2, cvz = (lz + hz) / 2;
    const c = [xx * cvx + yx * cvy + zx * cvz,
               xy * cvx + yy * cvy + zy * cvz,
               xz * cvx + yz * cvy + zz * cvz];

    // Exact per-corner solve: the top frustum plane needs vy <= (d-vz)*ty,
    // i.e. d >= vy/ty + vz.
    let dist = 0, r = 0;
    for (let i = 0; i < n; i += 3) {
      const vx = corners[i] - cvx, vy = corners[i + 1] - cvy, vz = corners[i + 2] - cvz;
      dist = Math.max(dist, Math.max(Math.abs(vx) / tx, Math.abs(vy) / ty) + vz);
      r = Math.max(r, Math.hypot(vx, vy, vz));
    }
    return { c, r, dist: FIT_PAD * dist, fovY, aspect };
  }

  /* ---------- captions ---------- */

  function relax(items, height) {
    if (!items.length) return;
    items.sort((a, b) => a.y - b.y);
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 1; i < items.length; i++) {
        const need = items[i - 1].y + items[i - 1].h + RAIL_GAP - items[i].y;
        if (need > 0) { items[i].y += need / 2; items[i - 1].y -= need / 2; }
      }
      items[0].y = Math.max(items[0].y, 4);
      const last = items[items.length - 1];
      last.y = Math.min(last.y, height - last.h - 4);
    }
  }

  function placeCaptions(t, pv) {
    // In portrait the captions are folded away (see lecture2.css) and the part
    // names are carried by the rail instead, so projecting them is wasted work.
    if (narrowMQ && narrowMQ.matches) return;
    const rails = { L: [], R: [] };
    const p = [0, 0, 0, 0];

    capEls.forEach((el, i) => {
      const g = groups[i];
      const o = offsetOf(g, t);
      xform(pv, g.anchor[0] + o[0], g.anchor[1] + o[1], g.anchor[2] + o[2], p);
      const a = STATIC ? 1 : capAlpha(i, t);
      if (p[3] <= 0) {          // behind the camera — only reachable once drag
        el.style.opacity = '0'; // orbit is enabled, but silent NaNs are worse
        leaders[i].setAttribute('d', '');
        return;
      }
      // project into CSS pixels, never backing-store pixels: mixing the two is
      // what makes labels drift on a retina laptop but look right on a projector
      const sx = (p[0] / p[3] * 0.5 + 0.5) * cssW;
      const sy = (1 - (p[1] / p[3] * 0.5 + 0.5)) * cssH;
      rails[g.side].push({
        i, el,
        ax: Math.max(8, Math.min(cssW - 8, sx)),
        ay: Math.max(8, Math.min(cssH - 8, sy)),
        y: sy - el.offsetHeight / 2,
        h: el.offsetHeight,
        w: el.offsetWidth,
        a,
      });
    });

    for (const side of ['L', 'R']) {
      const items = rails[side];
      relax(items, cssH);
      for (const it of items) {
        // damp toward the relaxed target so captions settle rather than jitter
        // while the parts underneath them are still moving
        const prev = it.el._y;
        it.el._y = (prev == null || STATIC) ? it.y : prev + (it.y - prev) * 0.35;
        it.el.style.transform = 'translate3d(0,' + it.el._y.toFixed(1) + 'px,0)';
        it.el.style.opacity = it.a.toFixed(3);

        const cy = it.el._y + it.h / 2;
        const ix = side === 'L' ? railInset + it.w : cssW - railInset - it.w;
        const s = side === 'L' ? -STUB : STUB;
        leaders[it.i].setAttribute('d',
          'M' + it.ax.toFixed(1) + ',' + it.ay.toFixed(1) +
          'L' + (it.ax + s).toFixed(1) + ',' + it.ay.toFixed(1) +
          'L' + (ix - s).toFixed(1) + ',' + cy.toFixed(1) +
          'L' + ix.toFixed(1) + ',' + cy.toFixed(1));
        leaders[it.i].style.opacity = (it.a * 0.55).toFixed(3);
      }
    }
  }

  /* ---------- draw ---------- */

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return false;           // the screen is hidden — nothing to fit
    cssW = w; cssH = h;
    // read the rail inset back off the layout rather than duplicating the CSS
    // number here, so the two cannot drift apart
    railInset = capsBox ? capsBox.offsetLeft : 0;
    railW = 0;
    if (!(narrowMQ && narrowMQ.matches)) {
      for (const el of capEls) railW = Math.max(railW, el.offsetWidth);
      railW += railInset;
    }
    const bw = Math.round(w * dpr), bh = Math.round(h * dpr);
    if (canvas.width === bw && canvas.height === bh) return false;
    canvas.width = bw; canvas.height = bh;
    gl.viewport(0, 0, bw, bh);
    return true;
  }

  const pv = new Float32Array(16);

  function mul(o, a, b) {           // o = a * b
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1]
                     + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
      }
    }
    return o;
  }

  function render(t) {
    if (!cssW || !cssH) return;      // hidden screen: nothing meaningful to draw
    const f = frame(t);
    const ce = Math.cos(elev), se = Math.sin(elev);
    const ex = f.c[0] + f.dist * ce * Math.sin(azim);
    const ey = f.c[1] + f.dist * se;
    const ez = f.c[2] + f.dist * ce * Math.cos(azim);
    // near/far hug the scene: SMD parts sit ~0.02 units off the board face and
    // a slack near plane z-fights them into a shimmering mess
    m4persp(proj, f.fovY, f.aspect,
            Math.max(0.05, f.dist - f.r * 1.25), f.dist + f.r * 1.25);
    m4lookAt(view, ex, ey, ez, f.c[0], f.c[1], f.c[2]);
    mul(pv, proj, view);

    // transparent: the .stage's own gradient is the background, so this screen
    // matches every other screen in the deck
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    // No back-face culling on the opaque pass. The CAD models copper pours as
    // coplanar decals with inconsistent winding, so culling deletes roughly half
    // of every pour. The shader flips its normal on gl_FrontFacing anyway.
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.POLYGON_OFFSET_FILL);   // see draw(): coplanar mask vs copper

    gl.useProgram(prog);
    gl.uniformMatrix4fv(loc.uProj, false, proj);
    gl.uniformMatrix4fv(loc.uView, false, view);
    gl.uniform3fv(loc.uQuantScale, model.quantScale);
    gl.uniform3fv(loc.uQuantOffset, model.quantOffset);
    gl.uniform3f(loc.uKeyDir, 0.35, 0.72, 0.60);
    gl.uniform3f(loc.uFillDir, -0.55, 0.20, 0.45);
    gl.uniform3f(loc.uFlashColor, 0.86, 0.93, 1.0);   // scintillation blue-white
    fxPhase(t);

    // One draw call per colour the group contains — the build sorted each
    // group's triangles by their original STL colour into contiguous index
    // ranges. Around 60 calls for the whole model.
    const draw = (g) => {
      const o = offsetOf(g, t);
      gl.uniform3f(loc.uOffset, o[0], o[1], o[2]);
      const fl = flash[g.id] || 0;
      gl.uniform1f(loc.uFlash, fl);
      for (let i = 0; i < g.parts.length; i++) {
        const p = g.parts[i];
        const k = Math.min(i, 8);         // cap so deep stacks cannot punch out
        gl.polygonOffset(-1.0 * k, -8.0 * k);
        gl.uniform4f(loc.uColor, p.c[0], p.c[1], p.c[2], g.alpha);
        gl.drawElements(gl.TRIANGLES, p.count, gl.UNSIGNED_SHORT, p.first * 2);
      }
    };

    for (const g of groups) if (!g.transparent) draw(g);

    const clear = groups.filter(g => g.transparent);
    if (clear.length) {
      // Depth order between the enclosure and the scintillator inverts partway
      // through the explode, so this has to be recomputed every frame.
      const p = [0, 0, 0, 0];
      for (const g of clear) {
        const o = offsetOf(g, t);
        xform(view, g.centroid[0] + o[0], g.centroid[1] + o[1],
              g.centroid[2] + o[2], p);
        g._z = p[2];
      }
      clear.sort((a, b) => a._z - b._z);            // farthest first
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);                          // still tested, not written
      for (const g of clear) {
        if (g.twoSided) {
          // a hollow shell drawn in one pass loses its far wall and reads as a
          // flat sheet instead of a box
          gl.cullFace(gl.FRONT); draw(g);
          gl.cullFace(gl.BACK);
        }
        draw(g);
      }
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }
    gl.polygonOffset(0, 0);
    gl.disable(gl.POLYGON_OFFSET_FILL);

    placeCaptions(t, pv);
    updateFx(t, pv);
    syncCards();
  }

  const TOTAL = FX_START + FX_END;   // explode, then the detection sequence

  function loop(now) {
    if (!running) return;
    tNow = Math.min(TOTAL, (now - t0) / 1000);
    resize();
    render(tNow);
    // The sequence runs once and holds, so the last frame is static and there
    // is no reason to keep a GPU busy for the rest of the screen.
    if (tNow >= TOTAL) { running = false; return; }
    raf = requestAnimationFrame(loop);
  }

  function start() {
    t0 = performance.now();
    pulseFired = false;
    for (const k of STAGES) { cardLit[k] = false; if (cardEls[k]) cardEls[k].classList.remove('is-on'); }
    // kept from the deck version: nothing on this page listens (the signal chain
    // is its own screen and starts itself), but the handoff costs nothing and
    // stays true if the two are ever shown side by side again
    document.dispatchEvent(new CustomEvent('xv:restart'));
    if (!running) { running = true; raf = requestAnimationFrame(loop); }
  }

  function setRunning(on) {
    if (STATIC || on === running) return;
    running = on;
    if (on) { t0 = performance.now() - tNow * 1000; raf = requestAnimationFrame(loop); }
    else cancelAnimationFrame(raf);
  }

  function redraw() {
    if (!ready) return;
    if (STATIC || !running) { resize(); render(STATIC ? DURATION : tNow); }
  }

  /* ---------- screen enter / leave ---------- */

  function enter() {
    onScreen = true;
    if (!ready) return;
    if (STATIC) {
      // one fully-exploded frame, every caption up, no rAF ever
      resize();
      render(DURATION);
      return;
    }
    tNow = 0;
    start();
  }

  function leave() {
    onScreen = false;
    setRunning(false);
  }

  /* ---------- setup ---------- */

  function failToPoster(why) {
    if (why) console.error('exploded2.js:', why);
    if (wrap) {
      wrap.classList.add('xv-fallback');
      if (canvas) canvas.remove();
      if (svg) svg.remove();
    }
    // the animation is what normally lights the rail one stage at a time; with
    // a still poster the words are all the reader gets, so hand them over in
    // full. .xv-nogl also hides the replay/drag affordances, which now lie.
    const screen = document.getElementById(SCREEN_ID);
    if (screen) screen.classList.add('xv-nogl');
    for (const k in cardEls) cardEls[k].classList.add('is-on');
  }

  function buildGL() {
    const opts = {
      // alpha:true so the .stage gradient shows behind the model
      alpha: true, antialias: true, depth: true, stencil: false,
      premultipliedAlpha: false, powerPreference: 'high-performance',
    };
    let es3 = true;
    gl = canvas.getContext('webgl2', opts);
    if (!gl) {
      gl = canvas.getContext('webgl', opts) || canvas.getContext('experimental-webgl', opts);
      if (!gl) throw new Error('no WebGL context');
      // WebGL1 has no derivatives without this, and the shader needs them for
      // its face normals.
      if (!gl.getExtension('OES_standard_derivatives')) {
        throw new Error('OES_standard_derivatives unavailable');
      }
      es3 = false;
    }
    prog = buildProgram(es3);
    for (const n of ['uProj', 'uView', 'uQuantScale', 'uQuantOffset', 'uOffset',
                     'uColor', 'uKeyDir', 'uFillDir', 'uFlash', 'uFlashColor']) {
      loc[n] = gl.getUniformLocation(prog, n);
    }
    const mesh = decodeMesh();
    vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.verts, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    // UNSIGNED_BYTE, not normalized: the shader wants 0..255 and scales it
    gl.vertexAttribPointer(0, 3, gl.UNSIGNED_BYTE, false, 4, 0);
    ibo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.index, gl.STATIC_DRAW);
  }

  function bindPointer() {
    let px = 0, py = 0, down = false;
    canvas.style.touchAction = 'none';
    canvas.addEventListener('pointerdown', e => {
      down = true; px = e.clientX; py = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', e => {
      if (!down) return;
      azim += (e.clientX - px) * 0.006;
      elev = Math.max(-0.2, Math.min(1.35, elev - (e.clientY - py) * 0.006));
      px = e.clientX; py = e.clientY;
      redraw();
    });
    const up = e => { down = false; try { canvas.releasePointerCapture(e.pointerId); } catch (_) {} };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
  }

  function init() {
    wrap = document.querySelector('.xv-wrap');
    if (!wrap) return;
    canvas = wrap.querySelector('#xv-canvas');
    svg = wrap.querySelector('.xv-leaders');
    capsBox = wrap.querySelector('.xv-caps');

    // the rail's explanation cards, whatever happens to the 3D below
    const screen = document.getElementById(SCREEN_ID);
    if (screen) {
      for (const el of screen.querySelectorAll('.ro.step[data-fx]')) {
        cardEls[el.dataset.fx] = el;
      }
    }
    const replay = document.getElementById('xv-replay');
    if (replay) replay.addEventListener('click', () => { tNow = 0; if (STATIC) redraw(); else start(); });

    if (!canvas || !window.DETECTOR_MODEL || !window.DETECTOR_MESH_B64) {
      return failToPoster('mesh asset missing');
    }
    try {
      model = window.DETECTOR_MODEL;
      // caption order follows the manifest, which is the explode order
      byId = {};
      for (const g of model.groups) byId[g.id] = g;
      capEls = Array.prototype.slice.call(wrap.querySelectorAll('.xv-cap'));
      capEls = capEls.filter(el => byId[el.dataset.g]);
      groups = capEls.map(el => byId[el.dataset.g]);
      if (groups.length !== model.groups.length) {
        console.warn('exploded2.js: markup covers', groups.length, 'of',
                     model.groups.length, 'groups');
      }
      capEls.forEach(el => { el.setAttribute('data-side', byId[el.dataset.g].side); });

      buildGL();

      const NS = 'http://www.w3.org/2000/svg';
      leaders = groups.map(() => {
        const p = document.createElementNS(NS, 'path');
        p.setAttribute('fill', 'none');
        p.setAttribute('stroke', 'currentColor');
        p.setAttribute('stroke-width', '1.5');
        svg.appendChild(p);
        return p;
      });

      // detection animation overlay — drawn after the leaders so it sits on top
      const fxG = document.createElementNS(NS, 'g');
      fxG.setAttribute('class', 'xv-fx');
      svg.appendChild(fxG);
      // Each stroke is drawn twice — a wide, faint halo under a bright core.
      // That is the cheap way to make a line glow.
      const mkGlow = (cls) => {
        const halo = document.createElementNS(NS, 'path');
        const core = document.createElementNS(NS, 'path');
        halo.setAttribute('class', cls + ' fx-halo');
        core.setAttribute('class', cls + ' fx-core');
        halo.setAttribute('fill', 'none');
        core.setAttribute('fill', 'none');
        fxG.appendChild(halo);
        fxG.appendChild(core);
        return {
          halo, core,
          d(v) { halo.setAttribute('d', v); core.setAttribute('d', v); },
          show(on) {
            const v = on ? '' : 'none';
            halo.style.display = v; core.style.display = v;
          },
          alpha(a) {
            halo.style.opacity = (a * 0.30).toFixed(3);
            core.style.opacity = a.toFixed(3);
          },
        };
      };
      const mkDot = (cls, r) => {
        const c = document.createElementNS(NS, 'circle');
        c.setAttribute('class', cls);
        c.setAttribute('r', String(r));
        fxG.appendChild(c);
        return c;
      };
      fxEls = {
        // halos first so every core draws over every halo
        rays: Array.from({ length: RAYS }, () => mkGlow('fx-ray')),
        muon: mkGlow('fx-muon'),
        sig: mkGlow('fx-sig'),
        burst: mkDot('fx-burst', 5),
        muonHead: mkDot('fx-muon-head', 6),
        head: mkDot('fx-head', 5),
      };
      stepEls = Array.prototype.slice.call(wrap.querySelectorAll('.xv-step'));

      canvas.addEventListener('webglcontextlost', e => {
        // a dual-GPU laptop switching adapters on HDMI hotplug does this
        e.preventDefault();
        running = false;
        cancelAnimationFrame(raf);
      });
      canvas.addEventListener('webglcontextrestored', () => {
        try { buildGL(); tNow = 0; if (STATIC || !onScreen) redraw(); else start(); }
        catch (err) { failToPoster(err.message); }
      });

      if (STATIC) capEls.forEach(el => el.classList.add('on'));
      ready = true;
      resize();
      // the screen starts hidden, so the first real measurement arrives when it
      // is shown — that is what this observer is for
      if (window.ResizeObserver) new ResizeObserver(redraw).observe(canvas);
      window.addEventListener('resize', redraw);
      if (!STATIC) bindPointer();
      document.addEventListener('visibilitychange', () => {
        setRunning(onScreen && !document.hidden && tNow < TOTAL);
      });
      if (onScreen) enter();          // deep-linked straight to #s-det
    } catch (err) {
      // a failure here must never take the screen down with it
      failToPoster(err && err.message);
    }
  }

  window.EXPLODED2 = { init, enter, leave, replay: start };

  /* defer scripts run in order, before DOMContentLoaded, so DECK exists and
     main2.js's DECK.init() has not fired yet — registering here cannot be missed */
  init();
  if (window.DECK) {
    window.DECK.onChange(id => { if (id === SCREEN_ID) enter(); else leave(); });
  }
})();

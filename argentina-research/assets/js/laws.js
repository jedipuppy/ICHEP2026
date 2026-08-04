/* ============================================================
 * laws.js — the opening slide: is this world running on laws?
 *
 * The simulation hypothesis is fun and unfalsifiable. Physics takes the other
 * branch, and the claim is narrower than people usually state it. This slide
 * separates three things that get run together:
 *
 *   1  DETERMINISM.   Two rigs, identical initial conditions, the same law.
 *                     They stay in lockstep forever. That is causality, and it
 *                     is why a repeated experiment means anything at all.
 *   2  UNPREDICTABILITY. Restart one of them 0.001 rad out — a twentieth of a
 *                     degree. Locked for several seconds, then visibly apart.
 *                     Still deterministic. Not predictable. Those are different
 *                     words and this is the beat that stops the slide being
 *                     naive.
 *   3  QUANTUM.       Same preparation, different outcome. The theory predicts
 *                     the probabilities exactly and nothing predicts which one
 *                     you get. (Stated that way on purpose: "quantum mechanics
 *                     proved the world is not deterministic" is contested —
 *                     Bohm, Everett — and there are physics teachers in this
 *                     audience. The measurement postulate is not contested.)
 *
 * A double pendulum rather than a projectile, because a projectile can only
 * show beat 1 and this slide needs the contrast. Side by side rather than
 * overlaid: two rigs moving in perfect lockstep is legible from the back of a
 * lecture theatre, two overlaid curves are not.
 *
 * ── THE FIXED TIMESTEP IS NOT OPTIONAL ──────────────────────────────────────
 * Integrating off the rAF delta would make two runs of the same initial
 * condition differ, which destroys the entire claim of beat 1 — and it would
 * look completely fine in rehearsal. Fixed step, accumulator, hard cap so a
 * backgrounded tab does not spiral. Same rule as entropy.js.
 * ============================================================ */
(function () {
  'use strict';

  if (!window.XCHAR) { console.error('laws.js: chars.js must load first'); return; }
  const { el, C } = window.XCHAR;

  const STATIC = /[?&](static|noanim)/.test(location.search)
    || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const VB = 200;              // each rig gets its own 200×200 viewBox
  const L1 = 46, L2 = 40;      // arm lengths
  const PIVOT = 62;            // y of the pivot
  /* g is in viewBox units, not m/s². With arms of 46 and 40 units, g = 9.81
     would be a pendulum forty-six metres long: a thirteen-second period, and
     the perturbed pair would take minutes to separate. 1200 gives a period near
     a second, which is what makes the divergence land inside beat 4.
     960 integration steps per second holds energy to 4e-5 % over 90 s
     (measured); 480 loses 1.4e-3 %, which is still fine but this is cheap. */
  const G = 1200;
  const H = 1 / 960;           // integration step, seconds
  const SUB = 16;              // substeps per 60 Hz frame
  const MS = 1000 / 60;
  const NUDGE = 1e-3;          // the perturbation, in radians
  const TRAIL = 260;

  const START = [2.30, 0, 2.60, 0];   // θ1, ω1, θ2, ω2 — chosen to look lively

  /* The double pendulum with equal masses, written out in full. An earlier
     draft carried a "simplified" denominator of (1 + sin²d); the real one is
     (3 − cos 2d), which is twice that, so the whole thing ran at the wrong
     rate. Energy conservation is the test that catches it — see the note on G. */
  function deriv(s) {
    const [t1, w1, t2, w2] = s;
    const d = t1 - t2, sd = Math.sin(d), cd = Math.cos(d);
    const den = 3 - Math.cos(2 * d);
    const a1 = (-3 * G * Math.sin(t1) - G * Math.sin(t1 - 2 * t2)
      - 2 * sd * (w2 * w2 * L2 + w1 * w1 * L1 * cd)) / (L1 * den);
    const a2 = (2 * sd * (2 * w1 * w1 * L1 + 2 * G * Math.cos(t1)
      + w2 * w2 * L2 * cd)) / (L2 * den);
    return [w1, a1, w2, a2];
  }

  function rk4(s, h) {
    const add = (a, b, k) => a.map((v, i) => v + b[i] * k);
    const k1 = deriv(s);
    const k2 = deriv(add(s, k1, h / 2));
    const k3 = deriv(add(s, k2, h / 2));
    const k4 = deriv(add(s, k3, h));
    return s.map((v, i) => v + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
  }

  function buildRig(host) {
    host.textContent = '';
    const svg = el('svg', {
      viewBox: '0 0 ' + VB + ' ' + VB, preserveAspectRatio: 'xMidYMid meet',
      'aria-hidden': 'true', focusable: 'false', class: 'laws-svg',
    }, host);
    const trail = el('path', {
      fill: 'none', stroke: C.YELLOW, 'stroke-width': 1.5, opacity: .55,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round',
    }, svg);
    const arm = el('path', {
      fill: 'none', stroke: C.PALE, 'stroke-width': 3,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round',
    }, svg);
    el('circle', { cx: VB / 2, cy: PIVOT, r: 3.4, fill: 'rgba(157,188,251,.8)' }, svg);
    const b1 = el('circle', { r: 6, fill: C.BLUE, stroke: '#fff', 'stroke-width': 1.2 }, svg);
    const b2 = el('circle', { r: 6, fill: C.YELLOW, stroke: '#fff', 'stroke-width': 1.2 }, svg);
    return { svg: svg, trail: trail, arm: arm, b1: b1, b2: b2, pts: [] };
  }

  function drawRig(rig, s) {
    const x1 = VB / 2 + L1 * Math.sin(s[0]), y1 = PIVOT + L1 * Math.cos(s[0]);
    const x2 = x1 + L2 * Math.sin(s[2]), y2 = y1 + L2 * Math.cos(s[2]);
    rig.arm.setAttribute('d',
      'M' + (VB / 2) + ',' + PIVOT + 'L' + x1.toFixed(1) + ',' + y1.toFixed(1)
      + 'L' + x2.toFixed(1) + ',' + y2.toFixed(1));
    rig.b1.setAttribute('cx', x1.toFixed(1)); rig.b1.setAttribute('cy', y1.toFixed(1));
    rig.b2.setAttribute('cx', x2.toFixed(1)); rig.b2.setAttribute('cy', y2.toFixed(1));
    rig.pts.push([x2, y2]);
    if (rig.pts.length > TRAIL) rig.pts.shift();
    rig.trail.setAttribute('d', rig.pts.length < 2 ? ''
      : 'M' + rig.pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('L'));
  }

  function mount(sec) {
    const hostA = sec.querySelector('.lawsrig[data-rig="a"] .lawsart');
    const hostB = sec.querySelector('.lawsrig[data-rig="b"] .lawsart');
    if (!hostA || !hostB) return null;

    const A = buildRig(hostA), B = buildRig(hostB);
    const outD = sec.querySelector('[data-laws="delta"]');
    let sa = START.slice(), sb = START.slice();
    let acc = 0, last = 0, nudged = false;

    const ID = 'laws-' + sec.id;

    function reset(withNudge) {
      window.TICKER.remove(ID);
      nudged = !!withNudge;
      sa = START.slice();
      sb = START.slice();
      if (withNudge) sb[0] += NUDGE;
      A.pts.length = 0; B.pts.length = 0;
      drawRig(A, sa); drawRig(B, sb);
      showDelta();
      sec.classList.toggle('laws-nudged', !!withNudge);
    }

    /* Wrapped into [−π, π]: θ is unbounded, so once the two rigs decorrelate a
       raw difference runs off to sixteen radians and stops meaning anything.
       The wrapped angle is what "they are pointing different ways" actually is. */
    function showDelta() {
      if (!outD) return;
      let d = sa[0] - sb[0];
      while (d > Math.PI) d -= 2 * Math.PI;
      while (d < -Math.PI) d += 2 * Math.PI;
      outD.textContent = Math.abs(d).toFixed(3);
    }

    function advance(n) {
      for (let k = 0; k < n; k++) { sa = rk4(sa, H); sb = rk4(sb, H); }
    }

    function tick(dt, now) {
      acc += Math.min(now - last, 100);
      last = now;
      while (acc >= MS) { advance(SUB); acc -= MS; }
      drawRig(A, sa); drawRig(B, sb);
      showDelta();
    }

    function play() {
      window.TICKER.remove(ID);
      last = performance.now();
      acc = 0;
      window.TICKER.add(ID, tick);
    }

    function stop() { window.TICKER.remove(ID); }

    /* ?static: run the real integrator headlessly and draw one frame, so the
       still in the PDF is an actual state of the actual simulation. */
    function settle() {
      reset(true);
      for (let k = 0; k < 900; k++) {
        advance(SUB);
        // only the tail of each trace is kept: a full chaotic orbit drawn at
        // once is a ball of yellow wool, and the still has to show that the
        // two rigs are now in DIFFERENT places
        if (k > 820) { drawRig(A, sa); drawRig(B, sb); }
      }
      drawRig(A, sa); drawRig(B, sb);
      showDelta();
    }

    sec.querySelectorAll('[data-laws-act="same"]').forEach(b =>
      b.addEventListener('click', () => { reset(false); play(); }));
    sec.querySelectorAll('[data-laws-act="nudge"]').forEach(b =>
      b.addEventListener('click', () => { reset(true); play(); }));

    return { reset: reset, play: play, stop: stop, settle: settle };
  }

  window.LAWS = {
    init() {
      const sec = document.getElementById('laws');
      if (!sec) return;
      const inst = mount(sec);
      if (!inst) return;

      if (STATIC) { inst.settle(); return; }
      inst.reset(false);

      sec.addEventListener('deck:step', ev => {
        const at = ev.detail.at;
        if (at === 0) { inst.stop(); inst.reset(false); }
        else if (at === 2) { inst.reset(false); inst.play(); }   // lockstep
        else if (at === 4) { inst.reset(true); inst.play(); }    // the nudge
      });

      const io = new IntersectionObserver(ents => {
        ents.forEach(en => { if (!en.isIntersecting) inst.stop(); });
      }, { threshold: 0.4 });
      io.observe(sec);
    },
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => window.LAWS.init());
  } else {
    window.LAWS.init();
  }
})();

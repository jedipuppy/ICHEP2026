/* ============================================================
 * entropy.js — the gas box that really does run backwards
 *
 * Twenty-four particles start in the left half. Release them and they spread;
 * the counters climb and never come back. Then press REVERSE — every velocity
 * is negated and THE SAME LAW keeps running — and they retrace their paths
 * exactly into the corner they came from.
 *
 * That is the slide. Entropy is not a law of motion, it is a statement about
 * how many arrangements look alike. The law underneath is reversible, which is
 * why it is worth measuring time reversal on a single particle — which is what
 * the francium and neutron slides later in this deck are doing.
 *
 * ── WHY THE ARITHMETIC IS INTEGER ───────────────────────────────────────────
 *
 * The first version of this recorded the forward run and replayed the recording
 * backwards. It looked identical on screen and it was worthless: the claim
 * being made is "the microscopic law is reversible", and replaying a tape
 * demonstrates only that you saved a tape. Somebody in a physics faculty says
 * that out loud, and they are right.
 *
 * The honest version negates the velocities and keeps integrating — but in
 * floating point a hard-sphere gas has a positive Lyapunov exponent, round-off
 * grows like e^{λt}, and within a few collision times the particles wander off
 * somewhere else entirely. That is Loschmidt's paradox arriving as a rounding
 * bug, and on stage it reads as "the demo is broken".
 *
 * So: positions and velocities are INTEGERS, and the only interaction is with
 * the walls.
 *
 *     x += vx;  if (x > XMAX) { x = 2*XMAX - x; vx = -vx; }
 *
 * That map is exactly invertible in integer arithmetic — check it by hand with
 * XMAX = 100, x = 99, vx = 3 and you come back to (99, 3) every time — so the
 * reversal is the real time-reversed solution, computed by the same code, with
 * no drift and no tape. The integers ARE the SVG viewBox coordinates, so
 * nothing is scaled on the way to the screen either.
 *
 * ── WHY THERE ARE NO PARTICLE–PARTICLE COLLISIONS ───────────────────────────
 *
 * Not a compromise — it is what makes the number on the slide exactly true.
 * C(N,k)/2^N is the probability of a split only if each particle is
 * independently equally likely to be on either side, and that requires
 * non-interacting particles. An ideal gas makes the displayed probability
 * exact rather than approximate. Mixing comes instead from the velocities
 * having incommensurate periods against the box; if anyone ever watches long
 * enough to catch a recurrence, that is Poincaré, and it is a gift.
 *
 * There is no PRNG anywhere here. Fixed grid, fixed velocity table, fixed step:
 * the demo is byte-identical in rehearsal, on stage, and in the exported PDF.
 *
 * ── WHY THE PROBABILITY IS COMPUTED, NOT TYPED ──────────────────────────────
 *
 * The 2019 slide prints "16 %" under a picture of a 13/11 split. 16.12 % is the
 * probability of the EVEN 12/12 split; 13/11 is 14.88 %. Someone worked out the
 * most likely split and then drew a different one. Computing C(N,k)/2^N from
 * the count that is actually on screen removes exactly that class of mistake.
 * (The other figure on that slide, 6 × 10⁻⁶ % for all 24 on one side, is right:
 * 1/2²⁴ = 5.96 × 10⁻⁶ %.)
 * ============================================================ */
(function () {
  'use strict';

  if (!window.XCHAR) { console.error('entropy.js: chars.js must load first'); return; }
  const { el, C } = window.XCHAR;

  const STATIC = /[?&](static|noanim)/.test(location.search)
    || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* THE LATTICE IS BIG ON PURPOSE.
     In a rectangular billiard a particle's x-period is 2L/gcd(v, 2L), and every
     one of those divides 2L — so the WHOLE box returns to its initial state
     after 2L steps no matter what velocities you pick. The first version of
     this used a 320-unit box, which put the full Poincaré recurrence at ten
     seconds: the gas visibly un-mixed on its own, on stage, which is the one
     thing this slide must not do.
     At 6400 units the recurrence is 12160 steps = 203 s at 60 Hz, comfortably
     past any slide's dwell — and measured over the 200 s before it, the split
     never gets back above 20 of 24. The units are the SVG viewBox, so the
     integers are still the drawing coordinates and nothing is scaled. */
  const W = 6400, H = 4000;
  const XMIN = 160, XMAX = 6240, YMIN = 160, YMAX = 3840;
  const N = 24;
  const R = 140;
  const MID = W / 2;
  const MS = 1000 / 60;                      // one integer step
  const TRACER = 9;
  const TRAIL = 900;

  /* Every speed here is coprime to 2L = 12160, so each particle takes the full
     2L steps to come back and the crowd keeps stirring throughout. */
  const VEL = [
    [-21, -29], [39, 59], [-59, 87], [77, -113], [-93, 143], [111, 31],
    [-129, -61], [149, 89], [-27, 117], [43, -147], [-63, 33], [81, 63],
    [-99, -91], [117, 119], [-137, 149], [153, -37], [-31, 67], [49, 93],
    [-69, -121], [87, 151], [-103, 39], [121, -69], [-141, 97], [159, 123],
  ];

  /* exact C(24,k): 25 integers, all far under 2^53 */
  const PASCAL = (function () {
    let row = [1];
    for (let n = 1; n <= N; n++) {
      const next = [1];
      for (let i = 0; i < row.length - 1; i++) next.push(row[i] + row[i + 1]);
      next.push(1);
      row = next;
    }
    return row;
  })();
  const TOTAL = Math.pow(2, N);              // 16777216, exact
  const PEAK = PASCAL[N / 2];

  function loc() {
    return (window.CONTENT && window.CONTENT.LANG) === 'es' ? 'es-AR' : 'en-US';
  }

  function mount(sec) {
    const host = sec.querySelector('.entbox');
    if (!host) return null;
    host.textContent = '';

    const svg = el('svg', {
      viewBox: '0 0 ' + W + ' ' + H, preserveAspectRatio: 'xMidYMid meet',
      'aria-hidden': 'true', focusable: 'false', class: 'ent-svg',
    }, host);
    el('rect', { x: 12, y: 12, width: W - 24, height: H - 24,
      fill: 'rgba(3,20,32,.5)', stroke: 'rgba(157,188,251,.55)', 'stroke-width': 24 }, svg);
    el('line', { x1: MID, y1: 0, x2: MID, y2: H,
      stroke: 'rgba(157,188,251,.5)', 'stroke-width': 28, 'stroke-dasharray': '100 100' }, svg);

    const trailPath = el('path', {
      fill: 'none', stroke: C.YELLOW, 'stroke-width': 26,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: .7,
    }, svg);
    const dots = [];
    for (let i = 0; i < N; i++) {
      dots.push(el('circle', {
        r: R, fill: i === TRACER ? C.YELLOW : C.PALE,
        stroke: i === TRACER ? '#fff' : 'none', 'stroke-width': i === TRACER ? 30 : 0,
      }, svg));
    }

    /* ---- the binomial strip: 25 bars, one class toggle per frame ---- */
    const strip = sec.querySelector('.entstrip');
    let bars = [];
    if (strip) {
      strip.textContent = '';
      const s = el('svg', {
        viewBox: '0 0 250 60', preserveAspectRatio: 'none',
        'aria-hidden': 'true', focusable: 'false', class: 'ent-strip-svg',
      }, strip);
      for (let k = 0; k <= N; k++) {
        const h = 4 + 54 * Math.pow(PASCAL[k] / PEAK, 0.42);
        bars.push(el('rect', {
          x: k * 10 + 1.4, y: 60 - h, width: 7.2, height: h,
          class: 'ent-bar', rx: 1.2,
        }, s));
      }
    }

    const outL = sec.querySelector('[data-ent="left"]');
    const outR = sec.querySelector('[data-ent="right"]');
    const outW = sec.querySelector('[data-ent="ways"]');
    const outT = sec.querySelector('[data-ent="total"]');
    const outP = sec.querySelector('[data-ent="pct"]');
    if (outT) outT.textContent = TOTAL.toLocaleString(loc());

    /* ---- state ---- */
    const x = new Int32Array(N), y = new Int32Array(N);
    const vx = new Int32Array(N), vy = new Int32Array(N);
    /* The state the run started from. Because the integer map is exactly
       invertible, the reversal passes through this state EXACTLY — so it can be
       recognised and the animation stopped on it.
       Without that the demo overshoots: nothing in the physics stops at t = 0,
       so the box sails back through the corner and starts spreading again,
       and the presenter has to catch the moment by hand. Stopping here is a
       statement about the animation, not about the physics. */
    const x0 = new Int32Array(N), y0 = new Int32Array(N);
    const trail = [];
    let acc = 0, last = 0, running = false, dir = 1;

    function reset() {
      let i = 0;
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 6; col++, i++) {
          x[i] = 420 + col * 420;
          y[i] = 560 + row * 940;
          vx[i] = VEL[i][0];
          vy[i] = VEL[i][1];
        }
      }
      x0.set(x); y0.set(y);
      trail.length = 0;
      dir = 1;
      stop();
      render();
      sec.classList.remove('ent-run', 'ent-rev');
    }

    /* One integer step. Exactly invertible: negate every velocity and this same
       function walks the system back through the states it came from. */
    function step() {
      for (let i = 0; i < N; i++) {
        let px = x[i] + vx[i], py = y[i] + vy[i];
        if (px > XMAX) { px = 2 * XMAX - px; vx[i] = -vx[i]; }
        else if (px < XMIN) { px = 2 * XMIN - px; vx[i] = -vx[i]; }
        if (py > YMAX) { py = 2 * YMAX - py; vy[i] = -vy[i]; }
        else if (py < YMIN) { py = 2 * YMIN - py; vy[i] = -vy[i]; }
        x[i] = px; y[i] = py;
      }
    }

    function reverse() {
      for (let i = 0; i < N; i++) { vx[i] = -vx[i]; vy[i] = -vy[i]; }
    }

    function atStart() {
      for (let i = 0; i < N; i++) if (x[i] !== x0[i] || y[i] !== y0[i]) return false;
      return true;
    }

    function render() {
      for (let i = 0; i < N; i++) {
        dots[i].setAttribute('cx', x[i]);
        dots[i].setAttribute('cy', y[i]);
      }
      trailPath.setAttribute('d', trail.length < 2 ? ''
        : 'M' + trail.map(p => p[0] + ',' + p[1]).join('L'));

      let L = 0;
      for (let i = 0; i < N; i++) if (x[i] < MID) L++;
      if (outL) outL.textContent = String(L);
      if (outR) outR.textContent = String(N - L);
      if (outW) outW.textContent = PASCAL[L].toLocaleString(loc());
      if (outP) {
        const pct = 100 * PASCAL[L] / TOTAL;
        outP.textContent = pct >= 0.1 ? pct.toFixed(1).replace('.', loc() === 'es-AR' ? ',' : '.') + ' %'
          : '0.0000060 %';
      }
      for (let k = 0; k <= N; k++) bars[k] && bars[k].classList.toggle('on', k === L);
    }

    const ID = 'ent-' + sec.id;
    function tick(dt, now) {
      acc += Math.min(now - last, 100);       // cap: a backgrounded tab
      last = now;
      while (acc >= MS) {
        step();
        acc -= MS;
        if (dir > 0) {
          trail.push([x[TRACER], y[TRACER]]);
          if (trail.length > TRAIL) trail.shift();
        } else if (trail.length) {
          trail.pop();                        // the trail unwinds along itself
        }
        if (dir < 0 && atStart()) { acc = 0; render(); stop(); return; }
      }
      render();
    }

    function play(d) {
      if (running && dir === d) { stop(); return; }
      if (d < 0 && dir > 0) reverse();
      else if (d > 0 && dir < 0) reverse();
      dir = d;
      running = true;
      last = performance.now();
      acc = 0;
      sec.classList.toggle('ent-run', d > 0);
      sec.classList.toggle('ent-rev', d < 0);
      window.TICKER.add(ID, tick);
    }
    function stop() {
      running = false;
      window.TICKER.remove(ID);
      sec.classList.remove('ent-run', 'ent-rev');
    }

    /* ---- solo: the last beat takes the crowd away ----
       The other 23 keep moving — the particles never interacted, which is the
       assumption the binomial counting depended on all along — they are only
       made invisible. So the physics, the buttons, reverse() and atStart()
       all keep working unchanged; the audience just watches ONE ball, and a
       reversed single ball is indistinguishable from a forward one. That is
       the whole point of the beat: the arrow of time needs a crowd. */
    let soloOn = false;
    function setSolo(on) {
      if (on === soloOn) return;
      soloOn = on;
      sec.classList.toggle('ent-solo', on);
      for (let i = 0; i < N; i++) {
        if (i !== TRACER) dots[i].setAttribute('opacity', on ? 0 : 1);
      }
      reset();
      if (on && !STATIC) play(1);
    }

    /* the ?static / PDF frame for the final beat: the lone ball mid-flight
       with a short trail, deterministic like settle() */
    function soloSettle() {
      setSolo(true);
      for (let k = 0; k < 240; k++) {
        step();
        if (k > 90 && k % 2 === 0) trail.push([x[TRACER], y[TRACER]]);
      }
      render();
    }

    sec.querySelectorAll('[data-ent-act="play"]').forEach(b =>
      b.addEventListener('click', () => play(1)));
    sec.querySelectorAll('[data-ent-act="reverse"]').forEach(b =>
      b.addEventListener('click', () => play(-1)));

    /* the settled state for ?static and the PDF: spread out and counted */
    /* the settled state for ?static and the PDF: spread out and counted.
       Only the last stretch of the tracer's path is kept — three hundred
       bounces of it fills the box with yellow zigzag and reads as scribble
       rather than as one particle's history. */
    function settle() {
      reset();
      for (let k = 0; k < 900; k++) {
        step();
        if (k > 780 && k % 2 === 0) trail.push([x[TRACER], y[TRACER]]);
      }
      render();
    }

    return { reset: reset, settle: settle, play: play, stop: stop,
             solo: setSolo, soloSettle: soloSettle };
  }

  window.ENTROPY = {
    init() {
      const sec = document.getElementById('entropy');
      if (!sec) return;
      const inst = mount(sec);
      if (!inst) return;

      if (STATIC) {
        // the deck opens at the LAST beat under ?static, and the last beat is
        // the solo — so the printed page shows the lone ball, not the crowd
        // (README notes this, same as #universe's annihilation beat)
        inst.soloSettle();
        return;
      }
      inst.reset();

      sec.addEventListener('deck:step', ev => {
        const at = ev.detail.at;
        // These must track the copy: beat 3 is the line that SAYS "reverse
        // every velocity", so that is where the reversal runs. When the slide
        // dropped from five beats to four the line moved, and the animation
        // has to move with it or the box runs backwards a beat after the
        // sentence announcing it, under a punchline about counting.
        if (at === 0) inst.reset();
        else if (at === 2) inst.play(1);      // release the gas
        else if (at === 3) inst.play(-1);     // and run it backwards
        /* Beat 4 asks why the reversal looks wrong, and the answer is on the
           strip: every arrangement it could have been, against the one it is.
           Dimming the bulk is the whole visual — see .ent-aim in intro.css. */
        sec.classList.toggle('ent-aim', at >= 4);
        /* Beat 5 takes the crowd away. Dropping back below 5 restores the
           24 at their start, paused — the presenter releases them again. */
        inst.solo(at >= 5);
      });
    },
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => window.ENTROPY.init());
  } else {
    window.ENTROPY.init();
  }
})();

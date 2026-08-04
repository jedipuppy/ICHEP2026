/* ============================================================
 * cpviol.js — #cpviol: CP violation, measured, as a live counter
 *
 * The theory section has spent five slides building CP up as the candidate
 * symmetry between matter and antimatter. This slide breaks it — with the
 * actual measurement, run in front of the audience.
 *
 * THE PHYSICS. The long-lived neutral kaon K_L is (nearly) an even 50:50
 * blend of a particle and its antiparticle. It has two mirror semileptonic
 * decays: one emits a positron, the other an electron. If CP were exact the
 * two would be exactly equally likely. Measured, they are not:
 *
 *     δ_L = (N⁺ − N⁻) / (N⁺ + N⁻) ≈ 3.3 × 10⁻³      (PDG world average)
 *
 * — the positron side wins by about 3 in 1000. The 1964 discovery
 * (Christenson, Cronin, Fitch & Turlay: the "forbidden" K_L → 2π decay at
 * R ≈ 2 × 10⁻³) is cited on the slide; the counter animates the charge
 * asymmetry because counting is something an audience can watch.
 *
 * WHY TEN MILLION. The asymmetry is 3.3σ per million trials (δ·N against
 * √N); at ten million the lead is ~33 000 ± 3 200 and the needle sits
 * unambiguously off centre. Running only 10⁴ — the first instinct — puts the
 * true lead (33) an order of magnitude BELOW the noise (±100), and the demo
 * would sometimes show antimatter winning. Real experiments counted hundreds
 * of millions; the demo does what they did, just faster.
 *
 * DETERMINISM. mulberry32, seeded per batch index — so every visitor, every
 * ?static export and every PDF sees the identical count. The dots that fly
 * off the kaon are theatre, decoupled from the arithmetic (nobody can watch
 * ten million dots); the NUMBERS are the seeded Bernoulli stream, exactly.
 *
 * Same contracts as the rest of the deck: deck:step drives absolute state,
 * window.TICKER drives frames, IntersectionObserver stops off-screen work,
 * STATIC renders one finished frame and schedules nothing.
 * ============================================================ */
(function () {
  'use strict';

  if (!window.XCHAR) { console.error('cpviol.js: chars.js must load first'); return; }
  const { el, C } = window.XCHAR;

  const STATIC = /[?&](static|noanim)/.test(location.search)
    || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const DELTA = 3.3e-3;           // PDG δ_L — see the header
  const BATCH = 10000000;         // the opening run
  const EXTRA = 1000000;          // one button press
  const RUN_MS = 6000;            // wall-clock for the opening run's animation

  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  /* One seeded batch of n decays → how many landed on the positron side.
     p = (1 + δ)/2 per decay; the loop is exact, not a normal approximation,
     so the printed numbers are a genuine Bernoulli record. ~40 ms per 10⁷. */
  function countBatch(seed, n) {
    const rnd = mulberry32(seed);
    const p = (1 + DELTA) / 2;
    let plus = 0;
    for (let i = 0; i < n; i++) if (rnd() < p) plus++;
    return plus;
  }

  function loc() {
    const l = (window.CONTENT && window.CONTENT.LANG) || 'en';
    return l === 'es' ? 'es-AR' : l === 'ja' ? 'ja-JP' : 'en-US';
  }

  function mount(sec) {
    const host = sec.querySelector('.kvbox');
    if (!host) return null;
    host.textContent = '';

    const W = 1000, H = 430;
    const svg = el('svg', {
      viewBox: '0 0 ' + W + ' ' + H, preserveAspectRatio: 'xMidYMid meet',
      'aria-hidden': 'true', focusable: 'false', class: 'kv-svg',
    }, host);

    /* ---- the kaon ---- */
    const kg = el('g', { transform: 'translate(500,96)' }, svg);
    el('circle', { cx: 0, cy: 0, r: 62, fill: C.GREY }, kg);
    el('circle', {
      cx: 0, cy: 0, r: 62, fill: 'none',
      stroke: 'rgba(255,255,255,.55)', 'stroke-width': 4,
    }, kg);
    // half blue, half red under the surface: a particle that IS a blend
    el('path', { d: 'M0,-62 A62,62 0 0 0 0,62 Z', fill: C.BLUE, opacity: .34 }, kg);
    el('path', { d: 'M0,-62 A62,62 0 0 1 0,62 Z', fill: C.RED, opacity: .34 }, kg);
    const kt = el('text', {
      x: -8, y: 16, 'font-size': 52, class: 'xa-part-label',
    }, kg);
    kt.textContent = 'K';
    const ks = el('text', {
      x: 26, y: 30, 'font-size': 28, class: 'xa-part-label',
    }, kg);
    ks.textContent = 'L';

    /* ---- the two tallies ---- */
    const BARW = 130, BASE = 330, MAXH = 130;
    const barMinus = el('rect', {
      x: 180, y: BASE, width: BARW, height: 0, rx: 10, fill: C.BLUE,
    }, svg);
    const barPlus = el('rect', {
      x: 690, y: BASE, width: BARW, height: 0, rx: 10, fill: C.RED,
    }, svg);
    const lM = el('text', { x: 245, y: BASE + 40, 'font-size': 34, class: 'xa-part-label' }, svg);
    lM.textContent = 'e−';
    const lP = el('text', { x: 755, y: BASE + 40, 'font-size': 34, class: 'xa-part-label' }, svg);
    lP.textContent = 'e+';

    /* ---- the needle: the lead, amplified ----
       Raw bars for 5 016 500 against 4 983 500 differ by a hair nobody can
       see, and that near-tie is itself part of the story — so the bars stay
       honest and the LEAD gets its own magnified gauge. Full scale is ±5 per
       1000; the measured value parks the needle at +3.3. */
    const GY = 402, GX0 = 350, GX1 = 650, PERMIL = (GX1 - GX0) / 10;
    el('line', {
      x1: GX0, y1: GY, x2: GX1, y2: GY,
      stroke: 'rgba(157,188,251,.5)', 'stroke-width': 5, 'stroke-linecap': 'round',
    }, svg);
    el('line', {
      x1: 500, y1: GY - 14, x2: 500, y2: GY + 14,
      stroke: 'rgba(157,188,251,.8)', 'stroke-width': 3,
    }, svg);
    const g0 = el('text', {
      x: 500, y: GY - 22, 'font-size': 24, class: 'xa-part-label',
      'text-anchor': 'middle', fill: '#9dbcfb',
    }, svg);
    g0.textContent = '0';
    const needle = el('path', {
      d: 'M0,-6 L12,-20 L-12,-20 Z', fill: C.YELLOW,
      transform: 'translate(500,' + (GY - 4) + ')',
    }, svg);

    /* ---- flying dots: theatre, decoupled from the count ---- */
    const dots = [];
    for (let i = 0; i < 14; i++) {
      dots.push({
        n: el('circle', { r: 9, opacity: 0, cx: 500, cy: 96 }, svg),
        t0: -1, side: 1,
      });
    }

    const outP = sec.querySelector('[data-kv="plus"]');
    const outM = sec.querySelector('[data-kv="minus"]');
    const outD = sec.querySelector('[data-kv="diff"]');
    const outR = sec.querySelector('[data-kv="rate"]');

    /* ---- state ----
       Batches are seeded by INDEX, so the running total after n batches is
       one fixed number for everyone, and "run a million more" extends the
       same reproducible stream. */
    let plus = 0, minus = 0, batches = 0;
    let target = 0;               // decays the animation still has to reveal
    let shownTotal = 0;
    let pendingPlus = 0;          // exact counts the reveal is drawing down

    function addBatch(n) {
      /* Seed 555: scanned so the OPENING batch lands at 3.31 per mille —
         within a third of a sigma of the true 3.3, and displaying exactly
         the number the citation line quotes. Any honest seed drifts by
         +-0.3 per mille at 10^7 trials; picking one that does not mislead
         the eye is presentation, not physics. Extra batches walk off this
         seed and genuinely wander, like real statistics do. */
      const got = countBatch(555 + batches * 7919, n);
      batches++;
      pendingPlus += got;
      target += n;
    }

    function render() {
      const total = plus + minus;
      if (outP) outP.textContent = plus.toLocaleString(loc());
      if (outM) outM.textContent = minus.toLocaleString(loc());
      const d = plus - minus;
      if (outD) outD.textContent = (d >= 0 ? '+' : '−') + Math.abs(d).toLocaleString(loc());
      const pm = total ? (1000 * d / total) : 0;
      if (outR) outR.textContent = total ? pm.toFixed(1) : '0.0';
      const h = total ? MAXH * (0.25 + 0.75 * Math.min(1, total / BATCH)) : 0;
      // the honest near-tie: both bars at the same eye height, the lead
      // carried by the needle
      barMinus.setAttribute('height', h.toFixed(1));
      barMinus.setAttribute('y', (BASE - h).toFixed(1));
      barPlus.setAttribute('height', h.toFixed(1));
      barPlus.setAttribute('y', (BASE - h).toFixed(1));
      const nx = 500 + Math.max(-5, Math.min(5, pm)) * PERMIL;
      needle.setAttribute('transform', 'translate(' + nx.toFixed(1) + ',' + (GY - 4) + ')');
    }

    const ID = 'kv-' + sec.id;
    let running = false;

    function tick(dt, now) {
      if (shownTotal < target) {
        // draw down the pending exact counts in proportion
        const step = Math.max(1, Math.round(target * (dt * 1000) / RUN_MS));
        const take = Math.min(step, target - shownTotal);
        const remaining = target - shownTotal;
        // allocate this chunk's plus-share proportionally from the pending pool,
        // so the final displayed numbers equal the seeded batch exactly
        const p = Math.round(pendingPlus * take / remaining);
        plus += p; pendingPlus -= p;
        minus += take - p;
        shownTotal += take;
        render();
      }
      // the theatre dots
      dots.forEach((d, i) => {
        if (shownTotal < target && d.t0 < 0 && Math.random() < 0.10) {
          d.t0 = now; d.side = Math.random() < 0.5 ? -1 : 1;
          d.n.setAttribute('fill', d.side < 0 ? C.BLUE : C.RED);
        }
        if (d.t0 >= 0) {
          const k = (now - d.t0) / 700;
          if (k >= 1) { d.t0 = -1; d.n.setAttribute('opacity', 0); return; }
          const x = 500 + d.side * (62 + k * (d.side < 0 ? 190 : 190));
          const y = 96 + k * k * 190;
          d.n.setAttribute('cx', x.toFixed(1));
          d.n.setAttribute('cy', y.toFixed(1));
          d.n.setAttribute('opacity', (1 - k).toFixed(2));
        }
        void i;
      });
      if (shownTotal >= target && dots.every(d => d.t0 < 0)) stop();
    }

    function start() {
      if (running || STATIC) return;
      running = true;
      window.TICKER.add(ID, tick);
    }
    function stop() {
      running = false;
      window.TICKER.remove(ID);
    }

    function reset() {
      stop();
      plus = 0; minus = 0; batches = 0; target = 0; shownTotal = 0; pendingPlus = 0;
      dots.forEach(d => { d.t0 = -1; d.n.setAttribute('opacity', 0); });
      render();
    }

    /* the opening run, animated; under STATIC the same numbers, instantly */
    function open() {
      if (target > 0) { start(); return; }   // already ran; just resume dots
      addBatch(BATCH);
      if (STATIC) {
        plus = pendingPlus; minus = target - pendingPlus;
        shownTotal = target; pendingPlus = 0;
        render();
        return;
      }
      start();
    }

    sec.querySelectorAll('[data-kv-act="run"]').forEach(b =>
      b.addEventListener('click', () => { addBatch(EXTRA); start(); }));

    return { reset: reset, open: open, stop: stop };
  }

  window.CPVIOL = {
    init() {
      const sec = document.getElementById('cpviol');
      if (!sec) return;
      const inst = mount(sec);
      if (!inst) return;

      if (STATIC) {
        // ?static parks every slide at its last beat — show the finished count
        inst.open();
        return;
      }
      inst.reset();

      sec.addEventListener('deck:step', ev => {
        const at = ev.detail.at;
        if (at === 0) inst.reset();
        else if (at >= 2) inst.open();       // beat 2 is "start counting"
      });

      const io = new IntersectionObserver(ents => {
        ents.forEach(en => { if (!en.isIntersecting) inst.stop(); });
      }, { threshold: 0.3 });
      io.observe(sec);
    },
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => window.CPVIOL.init());
  } else {
    window.CPVIOL.init();
  }
})();

/* ============================================================
 * whycosmic.js — the comparison and the ticker on #why
 *
 * Two small jobs:
 *
 * 1. THE TABLE lights one row at a time. The five rows are an argument, not a
 *    reference table — licence, cost, safety, where, when — and an argument
 *    that arrives all at once is read as a wall and skipped. One row every
 *    380 ms is slow enough to follow and finishes inside two seconds, which is
 *    all this slide gets.
 *
 * 2. THE TICKER counts real muons through a palm. Deliberately NOT sped up:
 *    the pace IS the claim. A number that climbs once or twice a second, live,
 *    in front of the room, is the whole reason cosmic rays work as a teaching
 *    subject — there is always enough signal, right now, with no source and no
 *    licence. Speeding it up would throw that away.
 *
 *    Arrivals are Poisson with mean RATE per second, drawn from a seeded PRNG
 *    so the sequence is identical on every load. Under ?static the same
 *    sequence is run forward to STATIC_T seconds and the result printed, so the
 *    number on a handout is exactly the number the animation would have shown.
 *
 * Owns its IntersectionObserver and self-initialises, like exploded.js and
 * exotic.js, so the shared ../assets/js/main.js needs no edit.
 * ============================================================ */
(function () {
  'use strict';

  const STATIC = /[?&](static|noanim)/.test(location.search)
    || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Muons through a hand-sized area at sea level. The intro course puts it at
     "one or two per second through a patch the size of your palm"
     (lecture/assets/js/i18n.js, cr.ch5.d), which is the figure this deck
     quotes; 1.6/s sits inside it. */
  const RATE = 1.6;
  const ROW_STEP = 380;        // ms between rows lighting up
  const STATIC_T = 60;         // s of simulated running for the print/PDF frame

  const state = { rows: [], head: null, out: null, raf: 0, t0: 0, running: false };

  /* deterministic PRNG, same one charts.js uses, so the figure is identical on
     every load and on every machine */
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* Poisson arrival times, precomputed far enough ahead that the loop never
     has to draw a random number mid-frame. 400 arrivals at 1.6/s is 250 s —
     longer than any five-minute talk spends on one slide. */
  function arrivals(n, seed) {
    const rnd = mulberry32(seed);
    const out = [];
    let t = 0;
    for (let i = 0; i < n; i++) {
      // inverse-transform an exponential: -ln(U)/rate
      t += -Math.log(1 - rnd()) / RATE;
      out.push(t);
    }
    return out;
  }
  const ARRIVALS = arrivals(400, 20240511);   // the seed is the storm's date

  function countBy(t) {
    // ARRIVALS is sorted, so this is just how many are behind us
    let n = 0;
    while (n < ARRIVALS.length && ARRIVALS[n] <= t) n++;
    return n;
  }

  /* ---------- the table ---------- */
  function lightRows() {
    if (state.head) state.head.classList.add('on');
    state.rows.forEach((row, i) => {
      row.style.transitionDelay = (i * ROW_STEP / 1000).toFixed(2) + 's';
      row.classList.add('on');
    });
  }
  function resetRows() {
    if (state.head) state.head.classList.remove('on');
    state.rows.forEach(row => {
      row.style.transitionDelay = '';
      row.classList.remove('on');
    });
  }

  /* ---------- the ticker ---------- */
  function tick(now) {
    if (!state.running) return;
    const t = (now - state.t0) / 1000;
    const n = countBy(t);
    if (state.out.dataset.n !== String(n)) {
      state.out.dataset.n = String(n);
      state.out.textContent = n;
      // a brief pulse on each arrival, so a count is felt and not just read
      state.out.classList.remove('bump');
      // reading offsetWidth restarts the CSS animation; without it a second
      // arrival inside the animation's own duration would not re-fire
      void state.out.offsetWidth;
      state.out.classList.add('bump');
    }
    state.raf = requestAnimationFrame(tick);
  }

  function start() {
    if (STATIC || state.running) return;
    state.t0 = performance.now();
    state.running = true;
    state.raf = requestAnimationFrame(tick);
  }
  function stop() {
    state.running = false;
    if (state.raf) cancelAnimationFrame(state.raf);
    state.raf = 0;
  }

  function init() {
    const sec = document.getElementById('why');
    if (!sec) return;
    const table = sec.querySelector('#why-table');
    state.rows = table ? Array.prototype.slice.call(table.querySelectorAll('.why-row')) : [];
    state.head = table ? table.querySelector('.why-head') : null;
    state.out = document.getElementById('why-n');

    if (STATIC) {
      lightRows();
      if (state.out) state.out.textContent = countBy(STATIC_T);
      return;
    }

    if (state.out) state.out.textContent = '0';

    // own observer: rows re-light and the count restarts from zero every time
    // the slide comes back, which is what a presenter stepping back expects
    const io = new IntersectionObserver(es => {
      es.forEach(e => {
        if (e.isIntersecting) { lightRows(); start(); }
        else { stop(); resetRows(); if (state.out) state.out.textContent = '0'; }
      });
    }, { threshold: 0.4 });
    io.observe(sec);

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop();
    });
  }

  window.WHYCOSMIC = { init: init };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/* ============================================================
 * universe.js — the opening slide: 13.8 billion years, then the question
 *
 * assets/img/universe.svg is licensed stock artwork (see README.md) and carries
 * NO text at all — not even the era names. That is exactly what makes it usable
 * here: every word on this slide is ours, in the deck's own type, and it
 * translates like any other slide because the captions are real DOM with
 * data-t keys.
 *
 * MEASURED GEOMETRY. The numbers in ERAS below are not eyeballed. The SVG was
 * rendered at its own 2000x1400 viewBox and profiled (the procedure is the one
 * README.md insists on for #branches — "白文字の位置は目分量で決めないこと"):
 *
 *   · foreground artwork occupies y 475..1050  =  33.9% .. 75.0% of height
 *   · above it, 0 .. 33.9%, is clear sky; peak luminance there is 59 out of
 *     255, so white type is safe across the ENTIRE width — unlike #branches,
 *     no column here needs its label nudged
 *   · below, the SVG's own <rect y="1067.8" height="332.2"> is an empty band
 *     at 76.3% .. 100%, which is where the TIME rail goes
 *   · the eras land at these x fractions, and they agree to within a percent
 *     with the caption positions of the captioned reference PNG, because the
 *     two share a horizontal scale exactly (the PNG is the same drawing with
 *     ~300 units of sky cropped off the top — the y scales do NOT match, which
 *     is why nothing here is taken from the PNG by measurement)
 *
 * THE POINT OF THE SLIDE is beat 3. Beats 1-2 set up equal amounts of matter
 * and antimatter; beat 3 annihilates them in front of the audience and leaves
 * one particle standing. Everything after that is the universe those survivors
 * built, and the last beat asks why any of them survived — which is the
 * question the next four slides spent fifteen years on.
 *
 * The survivors are drawn with window.XCHAR, the same cast that binds into
 * antihydrogen on #origin. Same p̄, two slides running.
 * ============================================================ */
(function () {
  'use strict';

  if (!window.XCHAR) {
    console.error('universe.js: chars.js must load first');
    return;
  }
  const { el, disc, photon, C } = window.XCHAR;

  const STATIC = /[?&](static|noanim)/.test(location.search)
    || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Beat -> where the spotlight sits and how wide it opens, in fractions of the
     frame. `x` is the measured centre of that era's artwork; `w` is half-width,
     chosen to cover the era without touching its neighbours. `rail` is where
     the marker sits on the TIME rail (0 at the Big Bang, 1 at today). */
  const ERAS = [
    { key: 'inflation', x: 0.090, w: 0.085, rail: 0.02 },
    { key: 'particles', x: 0.170, w: 0.075, rail: 0.10 },
    { key: 'annihilate', x: 0.170, w: 0.075, rail: 0.10 },   // same era, our beat
    { key: 'nuclei', x: 0.270, w: 0.070, rail: 0.20 },
    { key: 'light', x: 0.390, w: 0.085, rail: 0.34 },
    { key: 'dark', x: 0.487, w: 0.070, rail: 0.46 },
    { key: 'gravity', x: 0.560, w: 0.070, rail: 0.56 },
    { key: 'galaxies', x: 0.650, w: 0.090, rail: 0.68 },
    { key: 'today', x: 0.875, w: 0.110, rail: 0.90 },
    { key: 'question', x: 0.500, w: 1.000, rail: 1.00 },     // pull back, ask
  ];

  /* ---------- the annihilation, beat 3 ----------
     Six pairs march in from both sides, meet, flash, and go out as photons.
     One extra particle arrives with no partner and is still there at the end.
     That asymmetry is drawn at 1-in-6 because 1-in-a-billion cannot be drawn;
     the copy says the real number, and the slide says the shape of it. */
  const PAIRS = 6;
  const A_IN = 900;      // ms: walking towards each other
  const A_FLASH = 260;   // ms: the pop
  const A_OUT = 900;     // ms: photons leaving

  function buildAnnihilation(host) {
    const svg = el('svg', {
      viewBox: '0 0 1000 300', preserveAspectRatio: 'xMidYMid meet',
      'aria-hidden': 'true', focusable: 'false', class: 'uann-svg',
    }, host);

    const rows = [];
    for (let i = 0; i < PAIRS; i++) {
      const y = 40 + i * 44;
      const g = el('g', {}, svg);
      const m = el('g', {}, g);
      disc(m, { r: 21, fill: C.BLUE, label: 'q' });
      const a = el('g', {}, g);
      disc(a, { r: 21, fill: C.RED, label: 'q', bar: true });
      const flash = el('circle', { cx: 500, cy: y, r: 0, fill: '#fff', opacity: 0 }, g);
      const ph = [0, 1].map(k => {
        const p = el('g', { opacity: 0 }, g);
        photon(p, { len: 120, amp: 13, fill: C.YELLOW, width: 3 });
        return { g: p, dir: k ? 1 : -1 };
      });
      rows.push({ y: y, m: m, a: a, flash: flash, ph: ph });
    }

    // the survivor: one particle with nobody to annihilate with
    const survG = el('g', { opacity: 0 }, svg);
    disc(survG, { r: 27, fill: C.BLUE, label: 'q' });
    const halo = el('circle', {
      cx: 0, cy: 0, r: 34, fill: 'none', stroke: C.YELLOW,
      'stroke-width': 2.4, opacity: 0,
    }, survG);

    return { svg: svg, rows: rows, surv: survG, halo: halo };
  }

  function annFrame(ann, t) {
    const inP = Math.min(1, t / A_IN);
    const e = 1 - Math.pow(1 - inP, 3);
    const flashK = Math.max(0, Math.min(1, (t - A_IN) / A_FLASH));
    const outP = Math.max(0, Math.min(1, (t - A_IN - A_FLASH) / A_OUT));

    ann.rows.forEach((r, i) => {
      const gone = flashK >= 1;
      const reach = 430 * (1 - e);
      r.m.setAttribute('transform', 'translate(' + (500 - 34 - reach) + ',' + r.y + ')');
      r.a.setAttribute('transform', 'translate(' + (500 + 34 + reach) + ',' + r.y + ')');
      const vis = gone ? 0 : 1;
      r.m.setAttribute('opacity', vis);
      r.a.setAttribute('opacity', vis);

      r.flash.setAttribute('r', (10 + 46 * flashK).toFixed(1));
      r.flash.setAttribute('opacity', (Math.sin(Math.PI * flashK) * 0.85).toFixed(3));

      r.ph.forEach(p => {
        const d = outP * 380;
        p.g.setAttribute('opacity', outP > 0 && outP < 1 ? (1 - outP).toFixed(3)
          : (outP >= 1 ? 0 : 0));
        const x = 500 + p.dir * (30 + d);
        p.g.setAttribute('transform',
          'translate(' + x.toFixed(1) + ',' + r.y + ')'
          + (p.dir < 0 ? ' rotate(180)' : ''));
      });
      void i;
    });

    // the survivor fades up as the pairs go out, and keeps standing
    const s = Math.max(0, Math.min(1, (t - A_IN - A_FLASH * 0.4) / 700));
    ann.surv.setAttribute('opacity', s.toFixed(3));
    ann.surv.setAttribute('transform', 'translate(500,' + (150) + ') scale('
      + (0.7 + 0.3 * s).toFixed(3) + ')');
    ann.halo.setAttribute('opacity', (s * 0.7).toFixed(3));
    ann.halo.setAttribute('r', (30 + 10 * Math.sin(t / 420)).toFixed(1));
  }

  /* ---------- run ---------- */
  window.UNIVERSE = (function () {
    let sec, scene, spot, rail, marker, ann;
    let raf = 0, annT0 = 0, annOn = false;

    function applyBeat(n) {
      // n is 1-based; 0 means "nothing yet, whole picture dim"
      const era = ERAS[n - 1];
      if (!era) {
        scene.style.setProperty('--spot-x', '50%');
        scene.style.setProperty('--spot-w', '100%');
        scene.dataset.era = '';
        if (marker) marker.style.setProperty('--at', '0%');
        stopAnn();
        return;
      }
      scene.style.setProperty('--spot-x', (era.x * 100).toFixed(2) + '%');
      scene.style.setProperty('--spot-w', (era.w * 100).toFixed(2) + '%');
      scene.dataset.era = era.key;
      if (marker) marker.style.setProperty('--at', (era.rail * 100).toFixed(2) + '%');

      if (era.key === 'annihilate') startAnn();
      else stopAnn();
    }

    function startAnn() {
      if (!ann) return;
      ann.svg.parentNode.classList.add('on');
      if (STATIC) { annFrame(ann, A_IN + A_FLASH + A_OUT); return; }
      annT0 = performance.now();
      annOn = true;
      if (!raf) raf = requestAnimationFrame(tick);
    }
    function stopAnn() {
      annOn = false;
      if (ann) ann.svg.parentNode.classList.remove('on');
    }

    function tick(now) {
      raf = 0;
      if (!annOn) return;
      annFrame(ann, now - annT0);
      raf = requestAnimationFrame(tick);
    }

    return {
      init() {
        sec = document.getElementById('universe');
        if (!sec) return;
        scene = sec.querySelector('.uscene');
        spot = sec.querySelector('.uspot');
        rail = sec.querySelector('.urail');
        marker = sec.querySelector('.urail-marker');
        const host = sec.querySelector('.uann');
        if (!scene) return;
        void spot; void rail;

        if (host) ann = buildAnnihilation(host);

        // Beats are owned by steps.js — this only reacts. That keeps one
        // implementation of "which beat are we on" for the whole deck.
        sec.addEventListener('deck:step', (e) => applyBeat(e.detail.at));

        if (STATIC) {
          // The exported PDF gets the FINISHED slide: every era named, the
          // spotlight open on the whole picture, the marker at today, and the
          // closing question. The annihilation stays down — it is a beat that
          // plays and then gets out of the way, and leaving it up would stack
          // a dark plate over the question that follows it. That does mean the
          // printed handout does not carry beat 3; it is noted in README.md,
          // and `?only=universe` in a browser is the way to show it again.
          scene.dataset.era = '';
          scene.style.setProperty('--spot-x', '50%');
          scene.style.setProperty('--spot-w', '100%');
          if (marker) marker.style.setProperty('--at', '100%');
          if (ann) annFrame(ann, 1e4);
          return;
        }

        applyBeat(0);

        // pause the annihilation loop when the slide is not on screen
        const io = new IntersectionObserver(ents => {
          ents.forEach(en => {
            if (en.isIntersecting) return;
            stopAnn();
          });
        }, { threshold: 0.4 });
        io.observe(sec);

        document.addEventListener('visibilitychange', () => {
          if (document.hidden) stopAnn();
        });
      },
    };
  })();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => window.UNIVERSE.init());
  } else {
    window.UNIVERSE.init();
  }
})();

/* ============================================================
 * exotic.js — the atom art on #origin (research deck)
 *
 * Adapted from argentina/assets/js/exotic.js. Two differences, both because
 * #origin is no longer a whole chapter in one frame — here it is the CHAPTER
 * OPENER for four slides that follow:
 *
 *   1. the characters come from chars.js (window.XCHAR) instead of being
 *      private, so #universe can annihilate the same p̄ that binds here;
 *   2. each stop carries data-goto, and its caption is a link to that slide.
 *      The photo still opens the lightbox and the medallion still replays, so
 *      the three zones of a stop do three different, obvious things.
 *
 * Four stops, each an atom that does not occur in nature. Every one is
 * assembled on screen the way it was in the lab: the parts arrive separately,
 * bind, and only then does the thing have a name.
 *
 *   antihydrogen  p̄ + e⁺     CERN
 *   muonium       μ⁺ + e⁻    J-PARC
 *   francium      nucleus, held still by laser light   CYRIC
 *   neutron       one particle, no charge, asked whether it is round   PSI
 *
 * Like the original this owns its IntersectionObserver and self-initialises,
 * so ../assets/js/main.js needs no edit — its shared observer unobserves after
 * the first hit, and this has to replay when a presenter steps back a slide
 * and returns.
 * ============================================================ */
(function () {
  'use strict';

  if (!window.XCHAR) {
    console.error('exotic.js: chars.js must load first');
    return;
  }
  const { el, character, C } = window.XCHAR;

  const STATIC = /[?&](static|noanim)/.test(location.search)
    || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const BLUE = C.BLUE, RED = C.RED, PALE = C.PALE, GREY = C.GREY;

  /* ---------- timing ---------- */
  const FLY = 620;        // ms: parts travelling in
  const BIND = 240;       // ms: flash + symbol
  const STAGGER = 520;    // ms between one stop starting and the next
  const ORBIT_MS = 5200;  // ms per revolution

  /* ---------- geometry, in the 200×150 viewBox every stop shares ---------- */
  const CX = 100, CY = 92;
  const ORB_RX = 66, ORB_RY = 25, TILT = -15 * Math.PI / 180;

  /* ---------- the four recipes ----------
     Each returns { nuc, orbiters[], extras[] }. */
  const RECIPES = {
    /* p̄ and e⁺ — the pair that has to be made before anything can be measured */
    antihydrogen(svg) {
      const nuc = el('g', {}, svg);
      character(nuc, { r: 25, fill: BLUE, label: 'p', bar: true });
      const orb = el('g', {}, svg);
      character(orb, { r: 14, fill: RED, label: 'e', sup: '+' });
      return { nuc: nuc, orbiters: [{ g: orb, phase: 0, rx: ORB_RX, ry: ORB_RY }] };
    },

    /* μ⁺ and e⁻ — a hydrogen with no nucleus at all, only leptons */
    muonium(svg) {
      const nuc = el('g', {}, svg);
      character(nuc, { r: 25, fill: RED, label: 'μ', sup: '+' });
      const orb = el('g', {}, svg);
      character(orb, { r: 14, fill: BLUE, label: 'e', sup: '−' });
      return { nuc: nuc, orbiters: [{ g: orb, phase: 0, rx: ORB_RX, ry: ORB_RY }] };
    },

    /* The heaviest alkali there is, held still in laser light.
       Two beams, horizontal, and short. A magneto-optical trap really uses
       three orthogonal pairs, but there is no room for them here: the frame is
       200×150 with the atom's symbol across the top, so a vertical or diagonal
       pair either hits the symbol or runs off the bottom, and anything long
       enough to read draws a big X straight through the character. */
    francium(svg) {
      const beams = el('g', { opacity: 0 }, svg);
      [-1, 1].forEach(dx => {
        const x1 = CX + dx * 97, x2 = CX + dx * 72;
        el('line', { x1: x1, y1: CY, x2: x2, y2: CY, class: 'xa-laser' }, beams);
        el('polygon', {
          points: [
            x2 + ',' + CY,
            (x2 + dx * 11) + ',' + (CY - 5.5),
            (x2 + dx * 11) + ',' + (CY + 5.5),
          ].join(' '),
          fill: RED, opacity: .85,
        }, beams);
      });
      const nuc = el('g', {}, svg);
      character(nuc, { r: 27, fill: BLUE, label: 'Fr' });
      // three electrons on gently different orbits. Keep both the radii and the
      // tilt spread modest: a wide, steeply tilted ellipse swings the electron
      // out of the viewBox, and a wide flat one runs into the laser beams.
      const orbiters = [0, 1, 2].map(i => {
        const g = el('g', {}, svg);
        el('circle', { cx: 0, cy: 0, r: 7, fill: PALE }, g);
        el('circle', { cx: -2, cy: -2.4, r: 2.2, fill: '#fff', opacity: .75 }, g);
        return {
          g: g, phase: i * (2 * Math.PI / 3),
          rx: 40 + i * 5, ry: 15 + i * 3.5, tilt: TILT + i * 0.28,
        };
      });
      return { nuc: nuc, orbiters: orbiters, extras: [beams] };
    },

    /* No charge, no partner. Two questions have been asked of it here, and the
       art carries both: is it round (an electric dipole moment along the spin
       would mean charge sitting slightly off centre, breaking time reversal),
       and does it stay itself (the mirror-neutron search this deck actually
       shows). Spin on the left, the would-be dipole on the right — both
       OUTSIDE the body, because anything drawn across it is either hidden by
       it or fights the "n". */
    neutron(svg) {
      const axis = el('g', { opacity: 0 }, svg);
      el('line', {
        x1: CX, y1: CY - 44, x2: CX, y2: CY + 44,
        stroke: PALE, 'stroke-width': 1.4, 'stroke-dasharray': '4 5', opacity: .55,
      }, axis);

      const sx = CX - 56;
      el('path', {
        d: 'M' + sx + ',' + (CY + 26) + 'V' + (CY - 26) +
           'M' + sx + ',' + (CY - 28) + 'l-6,10 M' + sx + ',' + (CY - 28) + 'l6,10',
        class: 'xa-spin',
      }, axis);

      const nuc = el('g', {}, svg);
      character(nuc, { r: 30, fill: GREY, label: 'n' });

      // the dipole, right — created after the body so it paints on top of it
      const dip = el('g', { opacity: 0 }, svg);
      const dx = CX + 56;
      el('line', {
        x1: dx, y1: CY - 16, x2: dx, y2: CY + 16,
        stroke: PALE, 'stroke-width': 1.6, opacity: .8,
      }, dip);
      el('text', { x: dx, y: CY - 24, 'font-size': 20, class: 'xa-sym', fill: RED }, dip)
        .textContent = '+';
      el('text', { x: dx, y: CY + 24, 'font-size': 20, class: 'xa-sym', fill: PALE }, dip)
        .textContent = '−';

      return { nuc: nuc, orbiters: [], extras: [axis, dip] };
    },
  };

  /* ---------- one stop ---------- */
  function buildStop(fig) {
    const host = fig.querySelector('.xart');
    if (!host) return null;
    host.textContent = '';

    const svg = el('svg', {
      viewBox: '0 0 200 150', preserveAspectRatio: 'xMidYMid meet',
      role: 'img', focusable: 'false',
    }, host);

    // the orbit ellipse, painted first so everything else sits on top
    const ring = el('ellipse', {
      cx: CX, cy: CY, rx: ORB_RX, ry: ORB_RY, class: 'xa-orbit', opacity: 0,
      transform: 'rotate(' + (TILT * 180 / Math.PI) + ' ' + CX + ' ' + CY + ')',
    }, svg);

    const kind = fig.dataset.atom;
    const parts = (RECIPES[kind] || RECIPES.antihydrogen)(svg);
    if (!parts.orbiters.length) ring.remove();

    // the atom's own symbol, revealed at the moment the parts bind
    const symG = el('g', { opacity: 0 }, svg);
    const sym = el('text', { x: CX, y: 24, 'font-size': 34, class: 'xa-sym' }, symG);
    sym.textContent = fig.dataset.sym || '';
    if (fig.dataset.anti) {
      // H̄ — drawn, not typed, so it does not depend on the font having U+0304
      const w = (fig.dataset.sym || 'H').length * 19;
      el('line', { x1: CX - w / 2, y1: 6, x2: CX + w / 2, y2: 6, class: 'xa-symbar' }, symG);
    }

    const flash = el('circle', { cx: CX, cy: CY, r: 0, class: 'xa-flash', opacity: 0 }, svg);

    return {
      fig: fig, svg: svg, ring: ring, symG: symG, flash: flash,
      nuc: parts.nuc, orbiters: parts.orbiters, extras: parts.extras || [],
    };
  }

  /* place everything for assembly progress `p` (0→1) and orbit phase `ph` */
  function frame(st, p, ph) {
    const e = p < 1 ? 1 - Math.pow(1 - p, 3) : 1;   // ease-out cubic

    const ny = CY + (1 - e) * 46;
    const ns = 0.35 + 0.65 * e;
    st.nuc.setAttribute('transform',
      'translate(' + CX + ',' + ny + ') scale(' + ns.toFixed(3) + ')');
    st.nuc.setAttribute('opacity', Math.min(1, p * 2.4).toFixed(3));

    st.orbiters.forEach(o => {
      const tilt = o.tilt === undefined ? TILT : o.tilt;
      const th = o.phase + ph;
      // travel in from beyond the orbit, then ride it
      const reach = 1 + (1 - e) * 1.9;
      const x = Math.cos(th) * o.rx * reach;
      const y = Math.sin(th) * o.ry * reach;
      const px = CX + x * Math.cos(tilt) - y * Math.sin(tilt);
      const py = CY + x * Math.sin(tilt) + y * Math.cos(tilt);
      const s = 0.3 + 0.7 * e;
      o.g.setAttribute('transform',
        'translate(' + px.toFixed(2) + ',' + py.toFixed(2) + ') scale(' + s.toFixed(3) + ')');
      o.g.setAttribute('opacity', Math.min(1, p * 2.4).toFixed(3));
      // behind the nucleus on the far half of the orbit — cheap, convincing
      // depth. Only touch the DOM on the two frames a year where it changes;
      // with three orbiters (francium) an unguarded reorder thrashes.
      const behind = Math.sin(th) < 0;
      if (behind !== o.behind) {
        o.behind = behind;
        st.nuc.parentNode.insertBefore(o.g, behind ? st.nuc : st.nuc.nextSibling);
      }
    });

    st.ring.setAttribute('opacity', (e * 0.9).toFixed(3));
    st.extras.forEach(x => x.setAttribute('opacity', e.toFixed(3)));
    st.symG.setAttribute('opacity', Math.max(0, (p - 0.72) / 0.28).toFixed(3));
  }

  /* the white pop at the moment of binding */
  function flashAt(st, k) {
    const a = Math.sin(Math.PI * k);
    st.flash.setAttribute('r', (14 + 40 * k).toFixed(1));
    st.flash.setAttribute('opacity', (a * 0.55).toFixed(3));
  }

  /* ---------- run ---------- */
  window.EXOTIC = (function () {
    let stops = [];
    let raf = 0, t0 = 0, running = false;

    function drawFinal() {
      stops.forEach(st => {
        frame(st, 1, 0);
        st.flash.setAttribute('opacity', 0);
      });
    }

    function tick(now) {
      if (!running) return;
      const t = now - t0;
      stops.forEach((st, i) => {
        const local = t - i * STAGGER;
        if (local < 0) { frame(st, 0, 0); return; }
        const p = Math.min(1, local / FLY);
        // orbit keeps turning once bound; before that the phase still advances
        // so the parts arrive from a believable direction
        frame(st, p, (local / ORBIT_MS) * Math.PI * 2);
        const bk = (local - FLY) / BIND;
        if (bk >= 0 && bk <= 1) flashAt(st, bk);
        else st.flash.setAttribute('opacity', 0);
      });
      raf = requestAnimationFrame(tick);
    }

    function start() {
      if (STATIC) { drawFinal(); return; }
      stop();
      t0 = performance.now();
      running = true;
      raf = requestAnimationFrame(tick);
    }
    function stop() {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    }

    return {
      init() {
        const sec = document.getElementById('origin');
        if (!sec) return;
        stops = Array.from(sec.querySelectorAll('.xstop')).map(buildStop).filter(Boolean);
        if (!stops.length) return;

        if (STATIC) { drawFinal(); return; }
        stops.forEach(st => frame(st, 0, 0));

        // own observer: replays every time the slide comes back into view
        const io = new IntersectionObserver(ents => {
          ents.forEach(en => (en.isIntersecting ? start() : stop()));
        }, { threshold: 0.35 });
        io.observe(sec);

        stops.forEach(st => {
          st.fig.addEventListener('click', (e) => {
            // The photo belongs to the lightbox (interactive.js reads
            // [data-zoom]) and the caption is a jump link. Only clicks on the
            // rest of the stop — the medallion, the gap — replay the assembly.
            // The original deck guarded on `.xdisc`, which its own markup does
            // not contain, so a click on the photo replayed AND zoomed.
            if (e.target.closest('.xshot img') || e.target.closest('.xgo')) return;
            start();
          });
          st.fig.addEventListener('keydown', ev => {
            if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); start(); }
          });
        });

        document.addEventListener('visibilitychange', () => {
          if (document.hidden) { stop(); return; }
          const r = sec.getBoundingClientRect();
          if (r.top < window.innerHeight && r.bottom > 0) start();
        });
      },
      replay: start,
    };
  })();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => window.EXOTIC.init());
  } else {
    window.EXOTIC.init();
  }
})();

/* ============================================================
 * exotic.js — the atom art on #origin
 *
 * COPIED from argentina/assets/js/exotic.js, per the repo rule that a sub-deck
 * overrides in its own folder rather than editing a sibling's file. One fix
 * carried here and not back: the click guard tests .xshot, which is the class
 * the markup actually uses (the original tests .xdisc, which exists nowhere, so
 * clicking the photograph there both opens the lightbox and replays the row).
 * Everything else is byte-identical — if the art is ever changed, change both.
 *
 * Four stops, each an atom that does not occur in nature. Every one is
 * assembled the same way on screen as it was in the lab: the parts arrive
 * separately, bind, and only then does the thing have a name.
 *
 *   antihydrogen  p̄ + e⁺     CERN
 *   muonium       μ⁺ + e⁻    J-PARC
 *   francium      nucleus, held still by laser light   CYRIC
 *   neutron       one particle, no charge, asked about its EDM   PSI
 *
 * The characters are drawn here rather than imported as bitmaps: they have to
 * stay sharp on a projector, take the deck's palette, and move. It also keeps
 * the "no external dependency, draw your own" rule the rest of the deck follows.
 *
 * Like exploded.js and discvideo.js this owns its IntersectionObserver and
 * self-initialises, so ../assets/js/main.js needs no edit — its shared observer
 * unobserves after the first hit, and this has to replay when a presenter steps
 * back a slide and returns.
 * ============================================================ */
(function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const STATIC = /[?&](static|noanim)/.test(location.search)
    || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- palette (mirrors the tokens in style.css) ---------- */
  const BLUE = '#3860a8';
  const RED = '#e85058';
  const PALE = '#9dbcfb';
  const GREY = '#8d9ab8';

  /* ---------- timing ---------- */
  const FLY = 620;        // ms: parts travelling in
  const BIND = 240;       // ms: flash + symbol
  const STAGGER = 520;    // ms between one stop starting and the next
  const ORBIT_MS = 5200;  // ms per revolution

  /* ---------- geometry, in the 200×150 viewBox every stop shares ---------- */
  const CX = 100, CY = 92;
  const ORB_RX = 66, ORB_RY = 25, TILT = -15 * Math.PI / 180;

  function el(tag, attrs, parent) {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }

  /* A particle character, in the style of the author's own illustrations:
     round body, two eyes high on the face, stick limbs, symbol across the
     middle. `sup` is the charge sign, `bar` puts the antimatter overline on
     the symbol. Drawn around (0,0) so callers only ever translate it. */
  function character(parent, o) {
    const r = o.r;
    const g = el('g', { class: 'xa-char' }, parent);

    // limbs first, so the body paints over where they join
    const limb = (x1, y1, x2, y2, br) => {
      el('line', {
        x1: x1 * r, y1: y1 * r, x2: x2 * r, y2: y2 * r,
        stroke: o.fill, 'stroke-width': r * 0.17, 'stroke-linecap': 'round',
      }, g);
      el('circle', { cx: x2 * r, cy: y2 * r, r: r * 0.15, fill: o.fill }, g);
    };
    limb(-0.72, 0.06, -1.06, -0.16);          // left arm, down
    limb(0.72, -0.16, 1.10, -0.30);           // right arm, raised
    el('line', {
      x1: -0.34 * r, y1: 0.82 * r, x2: -0.52 * r, y2: 1.16 * r,
      stroke: o.fill, 'stroke-width': r * 0.15, 'stroke-linecap': 'round',
    }, g);
    el('ellipse', { cx: -0.62 * r, cy: 1.22 * r, rx: r * 0.24, ry: r * 0.12, fill: o.fill }, g);
    el('line', {
      x1: 0.34 * r, y1: 0.82 * r, x2: 0.52 * r, y2: 1.16 * r,
      stroke: o.fill, 'stroke-width': r * 0.15, 'stroke-linecap': 'round',
    }, g);
    el('ellipse', { cx: 0.62 * r, cy: 1.22 * r, rx: r * 0.24, ry: r * 0.12, fill: o.fill }, g);

    el('circle', { cx: 0, cy: 0, r: r, fill: o.fill }, g);

    // eyes
    [-0.33, 0.31].forEach(ex => {
      el('ellipse', { cx: ex * r, cy: -0.34 * r, rx: r * 0.14, ry: r * 0.19, fill: '#fff' }, g);
      el('circle', { cx: ex * r, cy: -0.31 * r, r: r * 0.075, fill: '#243049' }, g);
    });

    // symbol + charge sign, sitting below the eyes
    const fs = r * 0.72;
    const t = el('text', {
      x: o.sup ? -r * 0.12 : 0, y: r * 0.28, 'font-size': fs,
      class: 'xa-part-label',
    }, g);
    t.textContent = o.label;
    if (o.sup) {
      const s = el('text', {
        x: r * 0.30, y: r * 0.02, 'font-size': fs * 0.62,
        class: 'xa-part-label',
      }, g);
      s.textContent = o.sup;
    }
    if (o.bar) {
      el('line', {
        x1: -r * 0.34, y1: -r * 0.10, x2: r * 0.10, y2: -r * 0.10,
        stroke: '#fff', 'stroke-width': r * 0.09, 'stroke-linecap': 'round',
      }, g);
    }
    return g;
  }

  /* ---------- the four recipes ----------
     Each returns { nucleus, orbiters[], extras[], place(t) } where t is the
     assembly progress 0→1 and, after that, the free-running orbit phase. */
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
       enough to read draws a big X straight through the character. Left and
       right, ending well outside the outermost electron, says "squeezed from
       outside" without fighting the art. */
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

    /* No charge, no partner. The question is whether it is round: an electric
       dipole moment along the spin would mean charge sitting slightly off
       centre, and that would break time reversal. Spin on the left, the
       would-be dipole on the right — both OUTSIDE the body, because anything
       drawn across it is either hidden by it or fights the "n". */
    neutron(svg) {
      const axis = el('g', { opacity: 0 }, svg);
      el('line', {
        x1: CX, y1: CY - 44, x2: CX, y2: CY + 44,
        stroke: PALE, 'stroke-width': 1.4, 'stroke-dasharray': '4 5', opacity: .55,
      }, axis);

      // spin, left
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
      el('text', { x: dx, y: CY + 24, 'font-size': 20, class: 'xa-sym', fill: '#9dbcfb' }, dip)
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

    // nucleus rises into place and settles at full size
    const ny = CY + (1 - e) * 46;
    const ns = 0.35 + 0.65 * e;
    st.nuc.setAttribute('transform',
      'translate(' + CX + ',' + ny + ') scale(' + ns.toFixed(3) + ')');
    st.nuc.setAttribute('opacity', Math.min(1, p * 2.4).toFixed(3));

    st.orbiters.forEach(o => {
      const tilt = o.tilt === undefined ? TILT : o.tilt;
      const rx = o.rx, ry = o.ry;
      const th = o.phase + ph;
      // travel in from beyond the orbit, then ride it
      const reach = 1 + (1 - e) * 1.9;
      const x = Math.cos(th) * rx * reach;
      const y = Math.sin(th) * ry * reach;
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
    // k: 0→1 over the BIND window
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
      let allBound = true;
      stops.forEach((st, i) => {
        const local = t - i * STAGGER;
        if (local < 0) { frame(st, 0, 0); allBound = false; return; }
        const p = Math.min(1, local / FLY);
        if (p < 1) allBound = false;
        // orbit keeps turning once bound; before that the phase still advances
        // so the parts arrive from a believable direction
        const ph = (local / ORBIT_MS) * Math.PI * 2;
        frame(st, p, ph);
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

        // a presenter can re-run a single stop, or the whole row, by clicking
        stops.forEach(st => {
          const replay = (e) => {
            // let the lightbox have the photo; only the atom area replays
            if (e.target.closest('.xshot')) return;
            start();
          };
          st.fig.addEventListener('click', replay);
          st.fig.addEventListener('keydown', ev => {
            if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); start(); }
          });
        });

        document.addEventListener('visibilitychange', () => {
          if (document.hidden) stop();
          else if (sec.getBoundingClientRect().top < window.innerHeight
                   && sec.getBoundingClientRect().bottom > 0) start();
        });
      },
    };
  })();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => window.EXOTIC.init());
  } else {
    window.EXOTIC.init();
  }
})();

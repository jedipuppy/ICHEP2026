/* ============================================================
 * branches.js — the connectors on #branches (Neuquén deck only)
 *
 * Three lines from the palm-sized detector, standing at street level in the
 * illustration, out to the three places the same technique ended up: up into
 * orbit, a few centimetres into a patient, ten metres down under a street.
 * The cross-section already puts each card in its own layer; these lines say
 * the three came from the SAME box, which is the whole point of the slide.
 *
 * Drawn from MEASURED element positions rather than hard-coded coordinates, so
 * the frame can be any size — different language, different projector aspect —
 * and the lines still land on the cards.
 *
 * Uses the deck's existing stroke-draw idiom (dasharray → dashoffset 0), the
 * same one charts.js animates its maps with.
 *
 * Owns its IntersectionObserver, for the same reason exploded.js does: the
 * shared observer in ../assets/js/main.js unobserves after one hit, and this
 * has to run again when a presenter steps back and returns.
 * ============================================================ */
(function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const STATIC = /[?&](static|noanim)/.test(location.search)
    || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* light strokes: these run over a dark illustration, not over paper */
  const STROKE = { up: '#9dbcfb', in: '#ff9aa0', down: '#f0b810' };
  const ORDER = ['up', 'in', 'down'];
  const DRAW_MS = 620;
  const STAGGER = 190;

  function el(tag, attrs, parent) {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }

  window.BRANCHES = (function () {
    let map = null, hub = null, svg = null;
    let paths = [];       // [{ dir, node, len }]
    let drawn = false;

    /* rebuild the geometry from where things actually are right now */
    function layout() {
      if (!map || !hub) return;
      const box = map.getBoundingClientRect();
      if (!box.width || !box.height) return;

      svg.setAttribute('width', box.width);
      svg.setAttribute('height', box.height);
      svg.setAttribute('viewBox', '0 0 ' + box.width + ' ' + box.height);

      const hb = hub.getBoundingClientRect();
      const hx = hb.right - box.left;
      const hy = hb.top + hb.height / 2 - box.top;

      paths.forEach(p => {
        const cb = p.card.getBoundingClientRect();
        const cx = cb.left - box.left;
        const cy = cb.top + cb.height / 2 - box.top;
        const d = Math.max(24, (cx - hx) * 0.55);
        p.node.setAttribute('d',
          'M' + hx.toFixed(1) + ',' + hy.toFixed(1) +
          'C' + (hx + d).toFixed(1) + ',' + hy.toFixed(1) +
          ' ' + (cx - d).toFixed(1) + ',' + cy.toFixed(1) +
          ' ' + cx.toFixed(1) + ',' + cy.toFixed(1));
        p.len = p.node.getTotalLength ? p.node.getTotalLength() : 400;
        p.node.style.strokeDasharray = p.len;
        // keep whatever state we were in: hidden before the reveal, full after
        p.node.style.strokeDashoffset = (drawn || STATIC) ? 0 : p.len;
      });
    }

    function draw() {
      if (STATIC) { paths.forEach(p => { p.node.style.strokeDashoffset = 0; }); drawn = true; return; }
      drawn = true;
      paths.forEach((p, i) => {
        p.node.style.transition = 'none';
        p.node.style.strokeDashoffset = p.len;
        // next frame, so the reset above is committed before the transition
        requestAnimationFrame(() => requestAnimationFrame(() => {
          p.node.style.transition = 'stroke-dashoffset ' + DRAW_MS + 'ms ease ' + (i * STAGGER) + 'ms';
          p.node.style.strokeDashoffset = 0;
        }));
      });
    }

    function reset() {
      if (STATIC) return;
      drawn = false;
      paths.forEach(p => {
        p.node.style.transition = 'none';
        p.node.style.strokeDashoffset = p.len;
      });
    }

    return {
      init() {
        const sec = document.getElementById('branches');
        map = sec && sec.querySelector('.bscene');
        if (!sec || !map) return;
        hub = map.querySelector('.bhub-disc');
        if (!hub) return;

        svg = el('svg', { id: 'brlines', 'aria-hidden': 'true', focusable: 'false' });
        // after the background image, before the cards, so the lines run over
        // the illustration but under the panels they connect
        map.insertBefore(svg, map.querySelector('.bscene-bg').nextSibling);

        paths = ORDER.map(dir => {
          const card = map.querySelector('.bstop[data-dir="' + dir + '"]');
          if (!card) return null;
          const node = el('path', {
            class: 'brline', stroke: STROKE[dir] || '#3860a8',
          }, svg);
          return { dir: dir, card: card, node: node, len: 400 };
        }).filter(Boolean);
        if (!paths.length) return;

        layout();

        // re-measure whenever anything that moves the cards moves them:
        // window resize, font swap, and the language switch changing text length
        if (window.ResizeObserver) {
          const ro = new ResizeObserver(() => layout());
          ro.observe(map);
          paths.forEach(p => ro.observe(p.card));
        } else {
          window.addEventListener('resize', layout);
        }
        if (document.fonts && document.fonts.ready) {
          document.fonts.ready.then(layout).catch(() => {});
        }

        if (STATIC) { draw(); return; }

        const io = new IntersectionObserver(ents => {
          ents.forEach(en => {
            if (en.isIntersecting) { layout(); draw(); }
            else reset();
          });
        }, { threshold: 0.35 });
        io.observe(sec);
      },
    };
  })();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => window.BRANCHES.init());
  } else {
    window.BRANCHES.init();
  }
})();

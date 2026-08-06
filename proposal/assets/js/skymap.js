/* ============================================================
 * skymap.js — the two figures on #network
 *
 * Left  (#net-worldmap): where the instruments are. Same equirectangular
 *        projection and same land path as #reach, so the two slides read as one
 *        picture of the same planet.
 * Right (#net-allsky):   what those instruments can actually reach — the whole
 *        celestial sphere, with the band each site covers drawn on it.
 *
 * THE ARGUMENT, AND WHY IT IS DRAWN THIS WAY
 * A ground array does not see the sky above it; it sees the sky within some
 * zenith angle of straight up, swept round once a day by the Earth's rotation.
 * So a site at geographic latitude φ, analysing events out to zenith angle
 * θmax, covers declinations
 *
 *      φ - θmax  ≤  δ  ≤  φ + θmax        (clipped to ±90°)
 *
 * θmax = 55° below, which is the cut the Telescope Array / Auger joint
 * working group uses for surface-detector arrival directions. That gives
 *
 *      Telescope Array (39.3°N)   δ from -16° to the north pole
 *      Pierre Auger    (35.2°S)   δ from the south pole to +20°
 *
 * — two bands with a narrow shared strip in the middle and a large cap each is
 * blind to. Stepping north → south → both is therefore not a slideshow: the
 * third state is the only one where the oval fills, and the overlap that
 * appears in it is what lets the two arrays be cross-calibrated at all.
 *
 * Nothing here is claimed beyond that. The bands are geometry, not exposure:
 * real coverage thins towards the edge of each band, and this figure does not
 * try to show that.
 *
 * Coordinates and instrument names live in this file because they are notation,
 * not prose. The places and each country's role come through data-t so they
 * translate — see net.o.* in assets/js/content-en.js.
 *
 * Owns its IntersectionObserver and self-initialises, like exploded.js and
 * exotic.js, so the shared ../assets/js/main.js needs no edit.
 * ============================================================ */
(function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const T = () => (window.CONTENT && window.CONTENT.T) || {};
  const STATIC = /[?&](static|noanim)/.test(location.search)
    || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- the observatories ----------
     `hemi` is which half of the Earth the site is on, and is what the north /
     south / both cycle keys off. `kind` splits the two messengers: Telescope
     Array and Auger catch the highest-energy charged cosmic rays, CTAO catches
     gamma rays. They are grouped on one slide because the hemisphere argument
     is identical for both and because Japan is inside all four — but they are
     NOT the same measurement, and the legend says so. */
  const ZMAX = 55;              // zenith-angle cut, degrees. See the note above.

  /* `dy` is where the FIRST of three stacked lines goes (name, place, role),
     each ~19 map units apart. So a block placed above its pin needs dy ≈ -60,
     not -20, or the middle line lands on the marker.

     Chile and Argentina are the tight pair: CTAO-South sits at y≈319 and Auger
     at y≈348, only 29 units apart, which is half of one label block. They are
     therefore pushed in opposite directions — CTAO-South's block entirely above
     its pin and to the left, Auger's entirely below and to the right — so the
     two never meet. Anything gentler and "大口径望遠鏡は日本が主導" runs straight
     into "Pierre Auger". */
  const SITES = [
    {
      id: 'ta', name: 'Telescope Array', kind: 'uhecr', hemi: 'north',
      lat: 39.30, lon: -112.91, dx: 0, dy: -62, anchor: 'middle',
    },
    {
      id: 'ctan', name: 'CTAO-North', kind: 'gamma', hemi: 'north',
      lat: 28.76, lon: -17.89, dx: 17, dy: -12, anchor: 'start',
    },
    {
      id: 'ctas', name: 'CTAO-South', kind: 'gamma', hemi: 'south',
      lat: -24.68, lon: -70.32, dx: -17, dy: -58, anchor: 'end',
    },
    {
      id: 'auger', name: 'Pierre Auger', kind: 'uhecr', hemi: 'south',
      lat: -35.21, lon: -69.32, dx: 17, dy: 28, anchor: 'start',
    },
  ];

  const COL = {
    uhecr: '#e85058',
    gamma: '#f0b810',
    north: '#9dbcfb',
    south: '#f0b810',
  };

  const MODES = ['north', 'south', 'both'];
  /* ms per state. The whole sequence therefore lands on `both` 5.6 s after the
     slide appears, which is inside the ~50 s this slide gets in a five-minute
     talk but not so slow that a presenter is left waiting on their own figure. */
  const DWELL = 2800;

  /* ---------- world map geometry ----------
     Full globe minus the polar caps nobody has an array in: Greenland's top and
     Antarctica are dead weight on a slide whose subject is the two inhabited
     hemispheres. */
  const MVIEW = [30, 45, 970, 390];
  const EQ_Y = 250;            // (90 - 0) / 180 * 500

  /* ---------- all-sky geometry ----------
     A Mollweide-shaped silhouette: declination maps linearly to y, and the
     ellipse's own half-width at that y stands in for the shrinking circles of
     right ascension. Enough to read as "the whole sky" without pretending to be
     an equal-area projection. */
  const SVIEW = [0, 0, 400, 264];
  const SCX = 200, SCY = 132, SRX = 186, SRY = 120;

  const state = { built: false, mode: 'both', timer: 0, manual: false, parts: {} };

  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  function proj(lon, lat) {
    return [(lon + 180) / 360 * window.WORLDMAP.W,
            (90 - lat) / 180 * window.WORLDMAP.H];
  }

  /* declination → y in the all-sky frame */
  function decY(d) { return SCY - (Math.max(-90, Math.min(90, d)) / 90) * SRY; }

  /* the declination band a site covers, as [south edge, north edge] */
  function bandOf(site) {
    return [Math.max(-90, site.lat - ZMAX), Math.min(90, site.lat + ZMAX)];
  }

  /* ══════════════ world map ══════════════ */
  function buildWorldMap() {
    const host = document.getElementById('net-worldmap');
    if (!host || !window.WORLDMAP) return;
    host.textContent = '';
    const svg = el('svg', { viewBox: MVIEW.join(' ') }, host);

    el('path', {
      d: window.WORLDMAP.PATH, fill: 'rgba(255,255,255,.30)',
      stroke: 'rgba(255,255,255,.42)', 'stroke-width': 0.6, 'fill-rule': 'evenodd',
    }, svg);

    // the equator, because the whole slide turns on which side of it you are
    el('line', {
      x1: MVIEW[0], y1: EQ_Y, x2: MVIEW[0] + MVIEW[2], y2: EQ_Y,
      stroke: 'rgba(255,255,255,.34)', 'stroke-width': 1.4, 'stroke-dasharray': '7 7',
    }, svg);

    /* The dimmers: one over each hemisphere, faded in when that half is not in
       play. Painted before the pins so a pin is never greyed — a dimmed site
       still has to be identifiable. */
    state.parts.dimN = el('rect', {
      x: MVIEW[0], y: MVIEW[1], width: MVIEW[2], height: EQ_Y - MVIEW[1],
      fill: '#141b2e', opacity: 0, class: 'net-dim',
    }, svg);
    state.parts.dimS = el('rect', {
      x: MVIEW[0], y: EQ_Y, width: MVIEW[2], height: MVIEW[1] + MVIEW[3] - EQ_Y,
      fill: '#141b2e', opacity: 0, class: 'net-dim',
    }, svg);

    state.parts.sites = SITES.map(site => {
      const [px, py] = proj(site.lon, site.lat);
      const g = el('g', { class: 'net-site kind-' + site.kind }, svg);
      const col = COL[site.kind];

      // a soft halo so the marker survives over the light land fill
      el('circle', { cx: px, cy: py, r: 13, fill: col, opacity: 0.22 }, g);
      el('circle', {
        cx: px, cy: py, r: 6.5, fill: col, stroke: '#fff', 'stroke-width': 2,
      }, g);

      const label = el('text', {
        x: px + site.dx, y: py + site.dy, 'font-size': 20, fill: '#eef2fc',
        class: 'chart-anno', 'text-anchor': site.anchor,
        stroke: '#141b2e', 'stroke-width': 4.5, 'paint-order': 'stroke',
      }, g);
      label.textContent = site.name;

      // place and role, translated, on the line under the name
      const sub = el('text', {
        x: px + site.dx, y: py + site.dy + 20, 'font-size': 16, fill: col,
        class: 'chart-anno', 'text-anchor': site.anchor,
        stroke: '#141b2e', 'stroke-width': 4, 'paint-order': 'stroke',
      }, g);
      sub.textContent = T()['net.o.' + site.id + '.where'] || '';

      const role = el('text', {
        x: px + site.dx, y: py + site.dy + 38, 'font-size': 16, fill: '#c3cee8',
        class: 'chart-anno', 'text-anchor': site.anchor,
        stroke: '#141b2e', 'stroke-width': 4, 'paint-order': 'stroke',
      }, g);
      role.textContent = T()['net.o.' + site.id + '.role'] || '';

      el('title', {}, g).textContent = site.name;
      return { site, g };
    });
  }

  /* ══════════════ all-sky oval ══════════════ */
  function buildAllSky() {
    const host = document.getElementById('net-allsky');
    if (!host) return;
    host.textContent = '';
    const svg = el('svg', { viewBox: SVIEW.join(' ') }, host);

    // everything inside the oval is clipped to it, so a band can be a plain rect
    const defs = el('defs', {}, svg);
    const cp = el('clipPath', { id: 'net-sky-clip' }, defs);
    el('ellipse', { cx: SCX, cy: SCY, rx: SRX, ry: SRY }, cp);

    el('ellipse', {
      cx: SCX, cy: SCY, rx: SRX, ry: SRY, fill: 'rgba(10,14,26,.55)',
    }, svg);

    const inner = el('g', { 'clip-path': 'url(#net-sky-clip)' }, svg);

    /* declination grid. Labelled only at ±60 and 0 — at --fs-floor there is no
       room for five, and those three are what the bands have to be read
       against. */
    [60, 30, 0, -30, -60].forEach(d => {
      const y = decY(d);
      el('line', {
        x1: 0, y1: y, x2: 400, y2: y,
        stroke: 'rgba(255,255,255,' + (d === 0 ? '.34' : '.15') + ')',
        'stroke-width': d === 0 ? 1.4 : 1,
        'stroke-dasharray': d === 0 ? '6 6' : '3 6',
      }, inner);
    });

    /* the two coverage bands. Translucent and stacked, so where they overlap
       the colour doubles up on its own — that darker strip IS the region both
       arrays can see, and it needs no label to be visible. */
    function band(site) {
      const [lo, hi] = bandOf(site);
      const yTop = decY(hi), yBot = decY(lo);
      return el('rect', {
        x: 0, y: yTop, width: 400, height: Math.max(0, yBot - yTop),
        fill: COL[site.hemi], opacity: 0, class: 'net-band',
      }, inner);
    }
    // one band per hemisphere, taken from that hemisphere's cosmic-ray array
    const ta = SITES.filter(s => s.id === 'ta')[0];
    const auger = SITES.filter(s => s.id === 'auger')[0];
    state.parts.bandN = band(ta);
    state.parts.bandS = band(auger);

    /* the blind cap for whichever single-hemisphere state is showing:
       hatched, not merely empty, because "nothing was measured here" has to
       look deliberate rather than unfinished */
    const hatch = el('pattern', {
      id: 'net-hatch', width: 9, height: 9, patternUnits: 'userSpaceOnUse',
      patternTransform: 'rotate(45)',
    }, defs);
    el('line', {
      x1: 0, y1: 0, x2: 0, y2: 9, stroke: 'rgba(255,255,255,.30)', 'stroke-width': 2.4,
    }, hatch);

    state.parts.blind = el('rect', {
      x: 0, y: 0, width: 400, height: 0, fill: 'url(#net-hatch)',
      opacity: 0, class: 'net-blind',
    }, inner);

    // the oval's own edge, over the bands
    el('ellipse', {
      cx: SCX, cy: SCY, rx: SRX, ry: SRY, fill: 'none',
      stroke: 'rgba(255,255,255,.55)', 'stroke-width': 1.6,
    }, svg);

    // declination labels, outside the ink of the bands
    [[60, '+60°'], [0, '0°'], [-60, '−60°']].forEach(([d, txt]) => {
      el('text', {
        x: 8, y: decY(d) - 5, 'font-size': 15, fill: 'rgba(238,242,252,.75)',
        class: 'chart-anno',
      }, svg).textContent = txt;
    });

    /* the caption that changes with the state: what is missing, or that
       nothing is */
    state.parts.note = el('text', {
      x: SCX, y: SCY, 'font-size': 20, fill: '#fff', class: 'chart-anno net-note',
      'text-anchor': 'middle', stroke: '#0a0e1a', 'stroke-width': 4.5,
      'paint-order': 'stroke',
    }, svg);

    // which array is which colour, right under the oval
    const key = el('g', {}, svg);
    [[ta, 8], [auger, 210]].forEach(([site, x]) => {
      el('rect', {
        x: x, y: 246, width: 15, height: 11, rx: 2,
        fill: COL[site.hemi], opacity: 0.75,
      }, key);
      el('text', {
        x: x + 21, y: 256, 'font-size': 16, fill: 'rgba(238,242,252,.9)',
        class: 'chart-anno',
      }, key).textContent = site.name;
    });
  }

  /* ══════════════ state ══════════════ */
  function apply(mode) {
    state.mode = mode;
    const p = state.parts;
    if (!p.bandN) return;

    const showN = mode === 'north' || mode === 'both';
    const showS = mode === 'south' || mode === 'both';

    p.bandN.style.opacity = showN ? 0.5 : 0;
    p.bandS.style.opacity = showS ? 0.5 : 0;
    p.dimN.style.opacity = showN ? 0 : 0.62;
    p.dimS.style.opacity = showS ? 0 : 0.62;

    /* The blind cap is the complement of the single visible band. With both
       arrays there is no cap, which is the whole point of the slide. */
    if (mode === 'both') {
      p.blind.style.opacity = 0;
      p.blind.setAttribute('height', 0);
      p.note.textContent = T()['net.sky.full'] || '';
      p.note.setAttribute('y', decY(0) + 7);
    } else {
      const site = mode === 'north'
        ? SITES.filter(s => s.id === 'ta')[0]
        : SITES.filter(s => s.id === 'auger')[0];
      const [lo, hi] = bandOf(site);
      // north-only is blind below its lower edge; south-only above its upper one
      const yFrom = mode === 'north' ? decY(lo) : 0;
      const yTo = mode === 'north' ? SVIEW[3] : decY(hi);
      p.blind.setAttribute('y', yFrom);
      p.blind.setAttribute('height', Math.max(0, yTo - yFrom));
      p.blind.style.opacity = 1;
      p.note.textContent = T()['net.sky.blind'] || '';
      p.note.setAttribute('y', (yFrom + yTo) / 2 + 7);
    }

    // the site markers follow the same rule as the hemispheres
    (p.sites || []).forEach(({ site, g }) => {
      g.style.opacity = (site.hemi === 'north' ? showN : showS) ? 1 : 0.32;
    });

    document.querySelectorAll('.net-modes [data-mode]').forEach(b => {
      const on = b.getAttribute('data-mode') === mode;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', String(on));
    });
  }

  /* North → south → both, then STOP on `both`. It holds on the payoff instead
     of looping: a figure that keeps re-hiding the answer while the speaker is
     talking about it works against them. */
  function cycle() {
    if (state.manual) return;
    const i = MODES.indexOf(state.mode);
    if (i >= MODES.length - 1) return;             // landed on `both`; stay there
    apply(MODES[i + 1]);
    state.timer = setTimeout(cycle, DWELL);
  }

  function startCycle() {
    if (state.manual || STATIC) return;
    clearTimeout(state.timer);
    apply('north');
    state.timer = setTimeout(cycle, DWELL);
  }

  function wireButtons() {
    document.querySelectorAll('.net-modes [data-mode]').forEach(b => {
      b.addEventListener('click', () => {
        // a presenter taking hold of it ends the automatic run for good
        state.manual = true;
        clearTimeout(state.timer);
        apply(b.getAttribute('data-mode'));
      });
    });
  }

  function init() {
    const sec = document.getElementById('network');
    if (!sec) return;
    try {
      buildWorldMap();
      buildAllSky();
      state.built = true;
    } catch (e) {
      console.error('skymap', e);
      return;
    }
    wireButtons();

    /* ?static settles on `both`: the finished argument is the frame worth
       printing, and the two single-hemisphere states are only meaningful in
       sequence anyway. */
    if (STATIC) { apply('both'); return; }

    apply('north');
    // own observer, so stepping back to this slide restarts the sequence —
    // main.js's shared one unobserves after the first hit
    const io = new IntersectionObserver(es => {
      es.forEach(e => {
        if (e.isIntersecting) startCycle();
        else clearTimeout(state.timer);
      });
    }, { threshold: 0.4 });
    io.observe(sec);

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) clearTimeout(state.timer);
    });
  }

  window.SKYMAP = { init: init, apply: apply };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

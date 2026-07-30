/* ============================================================
 * charts.js — hand-built SVG figures
 *   · May 2024 storm: Forbush decrease + GOES (#storm-chart)
 *   · World maps: GCG network (#global-map), 2026 tour (#tour-map)
 *   · Mt. Fuji rate-vs-altitude (#fuji-chart) — OPTIONAL: builds only
 *     if the element exists. Currently unplaced so the research map can
 *     use the full slide; drop a `<figure class="chart-float" ...>` with
 *     `<div id="fuji-chart">` into any slide to bring it back.
 * All figures are static SVG recreations of the slide graphics
 * (illustrative data), animated with stroke-draw + fades.
 * ============================================================ */
(function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const T = () => window.CONTENT.T;
  /* The asset paths in this file (flag pins, photo bubbles) are document-
     relative, so a deck living in a subdirectory would resolve them against
     its own folder. Such a deck sets `window.ASSET_BASE = '../'` before
     loading this file — see argentina/index.html. Unset means '', i.e. this
     deck's own behaviour, unchanged. */
  const A = (p) => (window.ASSET_BASE || '') + p;
  /* ?static (or reduced motion): skip all hide/draw animation states */
  const STATIC = /[?&](static|noanim)/.test(location.search)
    || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* deterministic PRNG so figures look identical on every load */
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  function makeDrawable(path, delay) {
    if (STATIC) return path;
    const len = path.getTotalLength();
    path.style.strokeDasharray = len;
    path.style.strokeDashoffset = len;
    path.classList.add('drawable');
    if (delay) path.style.transitionDelay = delay + 's';
    return path;
  }
  function drawNow(path) { if (!STATIC) path.style.strokeDashoffset = 0; }

  function fadeGroup(g, delay) {
    if (STATIC) return g;
    g.style.opacity = 0;
    g.style.transition = 'opacity .8s ease' + (delay ? ' ' + delay + 's' : '');
    return g;
  }
  function showGroup(g) { if (!STATIC) g.style.opacity = 1; }

  /* ────────────────────────────────────────────────
   *  Mt. Fuji chart
   * ──────────────────────────────────────────────── */
  const fuji = { built: false, animated: false, parts: {} };

  function altitudeAt(t) { // t = hours since Day-1 08:00
    const seg = [
      [0, 0], [1, 60], [3, 2305], [10, 3200], [18, 3550],
      [21, 3776], [24, 3776], [27, 2305], [30, 400], [32, 20],
    ];
    for (let i = 1; i < seg.length; i++) {
      if (t <= seg[i][0]) {
        const [t0, a0] = seg[i - 1], [t1, a1] = seg[i];
        return a0 + (a1 - a0) * (t - t0) / (t1 - t0);
      }
    }
    return 20;
  }

  function buildFuji() {
    const host = document.getElementById('fuji-chart');
    if (!host) return;
    const W = 560, H = 320, L = 62, R = 66, TP = 16, B = 52;
    const iw = W - L - R, ih = H - TP - B;
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}` }, host);
    const x = t => L + (t / 32) * iw;
    const yRate = r => TP + ih - (r / 26) * ih;
    const yAlt = a => TP + ih - (a / 4100) * ih;

    // axes
    el('line', { x1: L, y1: TP + ih, x2: L + iw, y2: TP + ih, class: 'axis-line' }, svg);
    el('line', { x1: L, y1: TP, x2: L, y2: TP + ih, class: 'axis-line' }, svg);
    el('line', { x1: L + iw, y1: TP, x2: L + iw, y2: TP + ih, class: 'axis-line' }, svg);
    [[0, 'Day 1\n08:00'], [8, '16:00'], [16, 'Day 2\n00:00'], [24, '08:00'], [32, '16:00']]
      .forEach(([t, lab]) => {
        const lines = lab.split('\n');
        lines.forEach((ln, i) => {
          el('text', {
            x: x(t), y: TP + ih + 20 + i * 16, 'text-anchor': 'middle',
            'font-size': 15, class: 'axis-label',
          }, svg).textContent = ln;
        });
      });
    [5, 10, 15, 20, 25].forEach(r => {
      el('text', { x: L - 7, y: yRate(r) + 5, 'text-anchor': 'end', 'font-size': 15, class: 'axis-label' }, svg)
        .textContent = r;
    });
    [0, 1000, 2000, 3000, 4000].forEach(a => {
      el('text', { x: L + iw + 7, y: yAlt(a) + 5, 'font-size': 15, class: 'axis-label' }, svg)
        .textContent = a;
    });
    const yl = el('text', { x: 14, y: TP + ih / 2, 'font-size': 15.5, class: 'axis-label',
      transform: `rotate(-90 12 ${TP + ih / 2})`, 'text-anchor': 'middle' }, svg);
    yl.textContent = 'cosmic rays / min';
    const yr = el('text', { x: W - 11, y: TP + ih / 2, 'font-size': 15.5, class: 'axis-label',
      transform: `rotate(90 ${W - 10} ${TP + ih / 2})`, 'text-anchor': 'middle' }, svg);
    yr.textContent = 'altitude [m]';

    // rate dots (Poisson-ish around altitude-driven mean)
    const rnd = mulberry32(20240811);
    const dots = el('g', {}, svg);
    for (let t = 0; t <= 32; t += 1 / 6) {
      const a = altitudeAt(t);
      const mean = 5.5 + (a / 3776) * 16.5;
      const v = Math.max(2, mean + (rnd() + rnd() + rnd() - 1.5) * 2.4);
      el('circle', { cx: x(t).toFixed(1), cy: yRate(v).toFixed(1), r: 2.3, fill: '#f0b810', opacity: .85 }, dots);
    }
    // altitude line
    let d = '';
    for (let t = 0; t <= 32; t += 0.25) {
      d += (t === 0 ? 'M' : 'L') + x(t).toFixed(1) + ' ' + yAlt(altitudeAt(t)).toFixed(1);
    }
    const altPath = el('path', { d, fill: 'none', stroke: '#e85058', 'stroke-width': 2.6 }, svg);
    // summit annotation
    const anno = el('g', {}, svg);
    el('text', { x: x(22.5), y: yAlt(3776) - 10, 'text-anchor': 'middle', 'font-size': 19,
      fill: '#e85058', class: 'chart-anno' }, anno).textContent = '▲ summit 3776 m';

    fuji.parts = { altPath: makeDrawable(altPath, 0.3), dots: fadeGroup(dots, 0.9), anno: fadeGroup(anno, 1.6) };
    fuji.built = true;
  }

  function animateFuji() {
    if (!fuji.built || fuji.animated) return;
    fuji.animated = true;
    requestAnimationFrame(() => {
      drawNow(fuji.parts.altPath);
      showGroup(fuji.parts.dots);
      showGroup(fuji.parts.anno);
    });
  }

  /* ────────────────────────────────────────────────
   *  Storm chart (Forbush decrease + GOES)
   * ──────────────────────────────────────────────── */
  const storm = { built: false, entered: false, phase: 0, parts: {}, timers: [] };

  function dipShape(t, depth) { // t in "May day" units
    const t0 = 10.72, tMin = 11.25, tRec = 14.6;
    if (t < t0) return 0;
    if (t < tMin) return depth * (t - t0) / (tMin - t0);
    if (t < tRec) return depth * Math.exp(-(t - tMin) / 1.35);
    return 0;
  }

  function buildStorm() {
    const host = document.getElementById('storm-chart');
    if (!host) return;
    /* The card is far wider than it is tall, so a fixed 640×450 viewBox used to
       letterbox the drawing inside it — about 40 % of the card's width was empty
       margin. Take the height from the box we are actually given and the chart
       fills the frame; `L`/`R` are only the room the first and last date label
       need, since this chart has no y axis. */
    const W = 640, L = 40, R = 20;
    const box = host.getBoundingClientRect();
    const ratio = box.width > 0 ? box.height / box.width : 450 / 640;
    const H = Math.round(W * Math.min(0.9, Math.max(0.34, ratio)));
    const iw = W - L - R;
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}` }, host);
    const x = t => L + ((t - 9) / 7) * iw;
    const stations = [
      { name: 'CHICAGO', depth: 0.050, seed: 11 },
      { name: 'CHICAGO 2', depth: 0.058, seed: 22 },
      { name: 'HAWAII', depth: 0.064, seed: 33 },
      { name: 'JAPAN', depth: 0.044, seed: 44 },
    ];
    /* vertical layout, derived from H rather than hard-coded: the four station
       panels and the GOES panel below them split whatever is left after the top
       inset, the "cosmic-ray dip" caption line and the date axis. The 1.313 is
       the panels-to-GOES ratio the chart was designed with (294 : 92), so at the
       old H = 450 this lands back on the original geometry. */
    const GAP = 10, TOP = 8, CAP = 18, AX = 28;   /* AX = one line of date labels */
    const stack = (H - TOP - CAP - AX) / 1.313;
    const PH = (stack - 3 * GAP) / 4;
    /* Annotation size in viewBox units, so it tracks the panels instead of the
       old fixed 21: a shorter panel needs a smaller label, and every label is
       hung from the TOP of its panel — the flat part of each trace runs through
       the panel's middle, and a baseline below that line put the type straight
       across the data. */
    const FS = Math.min(21, Math.max(14, Math.round(PH * 0.42)));
    const paths = [];

    stations.forEach((st, i) => {
      const py = TOP + i * (PH + GAP);
      el('rect', { x: L, y: py, width: iw, height: PH, fill: 'rgba(255,255,255,.045)', rx: 6 }, svg);
      el('text', { x: L + 10, y: py + FS - 3, 'font-size': FS, fill: '#dfe6f7', class: 'chart-anno' }, svg)
        .textContent = st.name;
      const rnd = mulberry32(st.seed);
      let d = '';
      let k = 0;
      for (let t = 9; t <= 16; t += 1 / 24) {
        const v = 1 + (rnd() - 0.5) * 0.016 - dipShape(t, st.depth);
        const yy = py + PH * (0.5 - (v - 1) / 0.17);
        d += (k++ === 0 ? 'M' : 'L') + x(t).toFixed(1) + ' ' + yy.toFixed(1);
      }
      const p = el('path', { d, fill: 'none', stroke: '#9fc0ff', 'stroke-width': 1.9, opacity: .95 }, svg);
      paths.push(makeDrawable(p, 0.25 * i));
    });

    // GOES panel — takes the height the station stack left over
    const gy = TOP + 4 * (PH + GAP) + CAP;
    const GH = H - AX - gy;
    el('rect', { x: L, y: gy, width: iw, height: GH, fill: 'rgba(255,255,255,.045)', rx: 6 }, svg);
    const goesG = el('g', {}, svg);
    el('text', { x: L + 10, y: gy + FS, 'font-size': FS, fill: '#f0b810', class: 'chart-anno' }, goesG)
      .textContent = T()['storm.chart.goes'];
    const rndg = mulberry32(55);
    let gd = 'M' + x(9) + ' ' + (gy + GH - 4);
    for (let t = 9; t <= 16; t += 1 / 48) {
      let v = 0.015 + rndg() * 0.01;
      v += 1.00 * Math.exp(-Math.pow((t - 10.75) / 0.10, 2)) + 0.55 * Math.exp(Math.max(-30, -(t - 10.75)) / 0.55) * (t > 10.75 ? 1 : 0);
      v += 0.34 * Math.exp(-Math.pow((t - 11.45) / 0.07, 2));
      v += 0.22 * Math.exp(-Math.pow((t - 12.40) / 0.08, 2));
      v = Math.min(v, 1);
      gd += 'L' + x(t).toFixed(1) + ' ' + (gy + GH - 4 - v * (GH - 22)).toFixed(1);
    }
    gd += 'L' + x(16) + ' ' + (gy + GH - 4) + 'Z';
    el('path', { d: gd, fill: 'rgba(255,255,255,.75)', stroke: 'none' }, goesG);
    /* sits under the GOES label, in the panel's own proportions */
    const arrive = el('text', { x: x(10.9) + 10, y: gy + Math.round(GH * 0.44), 'font-size': FS,
      fill: '#f0b810', class: 'chart-anno' }, goesG);
    arrive.textContent = '← ' + T()['storm.chart.arrive'];

    // x axis labels. The month comes from the copy file when it is there, so a
    // translated deck does not leave an English "May" on an otherwise
    // translated chart; absent the key this is the same string it always was.
    const month = T()['storm.chart.month'] || 'May';
    for (let d9 = 9; d9 <= 15; d9++) {
      el('text', { x: x(d9), y: H - 8, 'text-anchor': 'middle', 'font-size': FS, fill: '#8d99b8' }, svg)
        .textContent = month + ' ' + d9;
    }

    // dip highlight band (phase 1)
    const band = el('g', {}, svg);
    el('rect', { x: x(10.72), y: TOP, width: x(11.9) - x(10.72), height: 4 * (PH + GAP) - GAP,
      fill: 'rgba(240,184,16,.14)', stroke: 'rgba(240,184,16,.7)', 'stroke-dasharray': '5 4', rx: 4 }, band);
    el('text', { x: x(11.31), y: TOP + 4 * (PH + GAP) + 4, 'text-anchor': 'middle', 'font-size': FS,
      fill: '#f0b810', class: 'chart-anno' }, band).textContent = '↓ ' + T()['storm.chart.dip'];

    storm.parts = { paths, band: fadeGroup(band), goes: fadeGroup(goesG) };
    storm.built = true;
  }

  function stormApply(phase) {
    if (phase >= 1) showGroup(storm.parts.band);
    if (phase >= 2) showGroup(storm.parts.goes);
  }

  function stormAdvance() {              // manual (→ key). true = consumed
    if (!storm.built || storm.phase >= 2) return false;
    storm.phase++;
    stormApply(storm.phase);
    return true;
  }

  function stormEnter() {
    if (!storm.built || storm.entered) return;
    storm.entered = true;
    requestAnimationFrame(() => storm.parts.paths.forEach(drawNow));
    // generous auto-advance so casual scrolling also shows everything;
    // the presenter can pre-empt with the → key at their own pace.
    storm.timers.push(setTimeout(() => { if (storm.phase < 1) { storm.phase = 1; stormApply(1); } }, 6000));
    storm.timers.push(setTimeout(() => { if (storm.phase < 2) { storm.phase = 2; stormApply(2); } }, 12000));
  }

  /* ────────────────────────────────────────────────
   *  World maps
   * ──────────────────────────────────────────────── */
  function proj(lon, lat) {
    return [(lon + 180) / 360 * window.WORLDMAP.W, (90 - lat) / 180 * window.WORLDMAP.H];
  }

  function baseMap(hostId, landFill, landStroke, viewBox) {
    const host = document.getElementById(hostId);
    if (!host) return null;
    const svg = el('svg', { viewBox: viewBox || '0 42 1000 372' }, host);
    el('path', { d: window.WORLDMAP.PATH, fill: landFill, stroke: landStroke, 'stroke-width': 0.6, 'fill-rule': 'evenodd' }, svg);
    return svg;
  }

  /* ────────────────────────────────────────────────
   *  GOING GLOBAL map — pins come from assets/data/gcg-projects.js
   *  Every pin is a link to that project's own site.
   * ──────────────────────────────────────────────── */
  const globalMap = { animated: false, pins: [] };

  /* `r` is the flag radius; `fill` is the ring around it, which is what still
     carries the legend's colour coding now that the dots are country flags. */
  const PIN_STYLE = {
    home:    { r: 13, fill: '#e85058', label: true },
    network: { r: 10, fill: '#f0b810' },
    partner: { r: 10, fill: '#e85058' },
  };
  const PHOTO_R = 48;

  function attachTip(node, html) {
    const show = () => window.INTERACTIVE &&
      window.INTERACTIVE.showTip(html, node.getBoundingClientRect());
    const hide = () => window.INTERACTIVE && window.INTERACTIVE.hideTip();
    node.addEventListener('mouseenter', show);
    node.addEventListener('focus', show);
    node.addEventListener('mouseleave', hide);
    node.addEventListener('blur', hide);
  }

  /**
   * Europe holds 11 of the 15 projects, so several pins land on top of
   * each other. Nudge overlapping pins apart (a few relaxation passes)
   * so every one stays hoverable and clickable — positions stay within
   * a few map units of the true location.
   */
  function spreadPins(points, minDist) {
    for (let pass = 0; pass < 60; pass++) {
      let moved = false;
      for (let i = 0; i < points.length; i++) {
        for (let j = i + 1; j < points.length; j++) {
          const a = points[i], b = points[j];
          let dx = b[0] - a[0], dy = b[1] - a[1];
          let d = Math.hypot(dx, dy);
          if (d >= minDist) continue;
          if (d < 0.001) { dx = (i % 2 ? 1 : -1); dy = 0.3; d = 1; }
          const push = (minDist - d) / 2;
          const ux = dx / d, uy = dy / d;
          a[0] -= ux * push; a[1] -= uy * push;
          b[0] += ux * push; b[1] += uy * push;
          moved = true;
        }
      }
      if (!moved) break;
    }
    return points;
  }

  function buildGlobalMap() {
    /* Trimmed to the actual ink: empty Pacific off the left, a couple of units
       of slack top and bottom. Every unit shaved is map size gained, since the
       slide is width-limited. The right edge is NOT the last pin — it has to
       clear the "Accel Kitchen" label that hangs off the Japan pin out to
       x≈1034; the map used to be letterboxed with slack to spare, and now it
       is not, so an over-tight box clips the label. */
    const VIEW = [74, 52, 1004, 326];
    const svg = baseMap('global-map', 'rgba(255,255,255,.30)', 'rgba(255,255,255,.42)', VIEW.join(' '));
    if (!svg) return;
    const projects = window.GCG_PROJECTS || [];
    // flags are much wider than the old dots, so they need more room to not overlap
    const spread = spreadPins(projects.map(pr => proj(pr.lon, pr.lat)), 28);
    /* spreading can push a pin past the top of the frame (Scandinavia especially),
       where the SVG viewBox would clip it — keep every marker fully inside */
    const clamp = (pt, pad) => {
      pt[0] = Math.min(Math.max(pt[0], VIEW[0] + pad), VIEW[0] + VIEW[2] - pad);
      pt[1] = Math.min(Math.max(pt[1], VIEW[1] + pad), VIEW[1] + VIEW[3] - pad);
      return pt;
    };
    spread.forEach((pt, i) => clamp(pt, (PIN_STYLE[projects[i].kind] || PIN_STYLE.network).r + 3));

    // photo bubbles go in first so every flag paints on top of them
    projects.forEach((pr, idx) => {
      if (!pr.photo) return;
      const [px, py] = spread[idx];
      const [cx, cy] = clamp([px + pr.photo.dx, py + pr.photo.dy], PHOTO_R + 4);
      const g = el('g', { class: 'map-photo' }, svg);
      el('line', {
        x1: px, y1: py, x2: cx, y2: cy,
        stroke: 'rgba(255,255,255,.55)', 'stroke-width': 2,
      }, g);
      const clipId = 'photoclip-' + pr.id;
      const cp = el('clipPath', { id: clipId }, g);
      el('circle', { cx: cx, cy: cy, r: PHOTO_R }, cp);
      // `slice` = cover: fills the circle and crops the overflow
      el('image', {
        href: A(pr.photo.src), x: cx - PHOTO_R, y: cy - PHOTO_R,
        width: PHOTO_R * 2, height: PHOTO_R * 2,
        preserveAspectRatio: 'xMidYMid slice', 'clip-path': 'url(#' + clipId + ')',
      }, g);
      el('circle', {
        cx: cx, cy: cy, r: PHOTO_R, fill: 'none',
        stroke: '#fff', 'stroke-width': 1.5,
      }, g);
      globalMap.pins.push(fadeGroup(g));
    });

    projects.forEach((pr, idx) => {
      const [px, py] = spread[idx];
      const style = PIN_STYLE[pr.kind] || PIN_STYLE.network;

      // an <a> wrapper makes each pin clickable and keyboard-focusable;
      // sites without their own page render as a plain group instead
      const a = pr.url
        ? el('a', {
            href: pr.url, target: '_blank', rel: 'noopener',
            class: 'map-pin pin-' + pr.kind,
          }, svg)
        : el('g', { class: 'map-pin pin-' + pr.kind, tabindex: '0' }, svg);
      a.setAttribute('aria-label', pr.name + ' — ' + pr.country);

      if (pr.kind === 'home') {
        const ring = el('circle', { cx: px, cy: py, r: 8, fill: 'none', stroke: style.fill, 'stroke-width': 2 }, a);
        el('animate', { attributeName: 'r', values: '7;17', dur: '1.8s', repeatCount: 'indefinite' }, ring);
        el('animate', { attributeName: 'opacity', values: '.9;0', dur: '1.8s', repeatCount: 'indefinite' }, ring);
      }
      // generous transparent hit area — the visible flag stays small
      el('circle', { cx: px, cy: py, r: Math.max(15, style.r + 5), fill: 'transparent' }, a);
      // the circle-flags SVGs arrive pre-masked to a circle, so no clip needed;
      // the coloured ring is what keeps the legend readable
      el('image', {
        href: A('assets/img/flags/' + (pr.flag || 'jp') + '.svg'),
        x: px - style.r, y: py - style.r,
        width: style.r * 2, height: style.r * 2, class: 'pin-flag',
      }, a);
      el('circle', {
        cx: px, cy: py, r: style.r + 1.5, fill: 'none',
        stroke: style.fill, 'stroke-width': 3, class: 'pin-dot',
      }, a);
      if (style.label) {
        el('text', { x: px + style.r + 7, y: py + 6, 'font-size': 20, fill: '#fff', class: 'chart-anno' }, a)
          .textContent = pr.name;
      }

      const blurb = T()['gcg.' + pr.id] || '';
      el('title', {}, a).textContent = pr.name + ' — ' + pr.country;
      attachTip(a,
        '<b>' + pr.name + '</b><span class="tip-sub">' + pr.country + '</span>' +
        (blurb ? '<span class="tip-body">' + blurb + '</span>' : '') +
        // sites with no page of their own must not advertise a link
        (pr.url ? '<span class="tip-link">' + T()['ui.openLink'] + '</span>' : ''));

      globalMap.pins.push(fadeGroup(a));
    });
  }

  function animateGlobalMap() {
    if (globalMap.animated) return;
    globalMap.animated = true;
    requestAnimationFrame(() => {
      globalMap.pins.forEach((g, i) => {
        g.style.transitionDelay = (0.07 * i).toFixed(2) + 's';
        showGroup(g);
      });
    });
  }

  /* ────────────────────────────────────────────────
   *  WORLD TOUR map — the routes in window.TOURS
   * ──────────────────────────────────────────────── */
  const tour = { animated: false, routes: [] };

  /* the tour map runs full-bleed, so its photo bubbles can afford to run
     larger than the ones on the (busier) Going Global map — but only a
     little: past this they read as stickers pasted over the map rather
     than as part of it. */
  const TOUR_PHOTO_R = 58;

  function routeSegment(p1, p2) {
    /* Sample a quadratic arc, going whichever way round the globe is shorter.
       That is what sends the Santo Domingo → Tokyo return leg over the Pacific:
       eastward across the Atlantic it would run 582 map units, westward only
       418, so it wraps at the antimeridian instead of retracing the outbound. */
    const W = window.WORLDMAP.W;
    let x2 = p2[0];
    if (x2 - p1[0] < -W / 2) x2 += W;        // wrap east across the antimeridian
    else if (x2 - p1[0] > W / 2) x2 -= W;    // wrap west across it
    const dx = x2 - p1[0], dy = p2[1] - p1[1];
    const dist = Math.hypot(dx, dy) || 1;
    // bulge to the left of the direction of travel (great-circle look)
    const mx = (p1[0] + x2) / 2 + (dy / dist) * dist * 0.14;
    const my = (p1[1] + p2[1]) / 2 + (-dx / dist) * dist * 0.14;
    const runs = [[]];
    const N = 48;
    let wrapped = false;
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      let xx = (1 - t) * (1 - t) * p1[0] + 2 * (1 - t) * t * mx + t * t * x2;
      const yy = (1 - t) * (1 - t) * p1[1] + 2 * (1 - t) * t * my + t * t * p2[1];
      if (xx > W || xx < 0) {     // ran off either edge — bring it back round
        xx += xx > W ? -W : W;
        if (!wrapped) {           // start a new run once, at the antimeridian
          wrapped = true;
          if (runs[runs.length - 1].length) runs.push([]);
        }
      }
      runs[runs.length - 1].push([xx, yy]);
    }
    return runs.filter(r => r.length > 1)
      .map(r => 'M' + r.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L'));
  }

  function starPoints(px, py, outer) {
    const pts = [];
    for (let k = 0; k < 10; k++) {
      const r = k % 2 === 0 ? outer : outer * 0.41;
      const a = -Math.PI / 2 + k * Math.PI / 5;
      pts.push((px + r * Math.cos(a)).toFixed(1) + ',' + (py + r * Math.sin(a)).toFixed(1));
    }
    return pts.join(' ');
  }

  function buildTourMap() {
    const svg = baseMap('tour-map', '#c8d0b4', '#b2bb9e');
    if (!svg) return;

    (window.TOURS || []).forEach(route => {
      const entry = { segs: [], pins: [], id: route.id };
      const pts = route.stops.map(s => proj(s.lon, s.lat));

      // legs first, so pins sit on top of them
      for (let i = 0; i < pts.length - 1; i++) {
        const isReturn = route.stops[i + 1].state === 'return';
        routeSegment(pts[i], pts[i + 1]).forEach(d => {
          const attrs = {
            d, fill: 'none', stroke: route.color,
            'stroke-width': isReturn ? 2 : 3.2,
            'stroke-linecap': 'round',
            opacity: isReturn ? 0.45 : 1,
          };
          if (route.dash) attrs['stroke-dasharray'] = route.dash;
          else if (isReturn) attrs['stroke-dasharray'] = '5 8';
          entry.segs.push(makeDrawable(el('path', attrs, svg)));
        });
      }

      // photo bubbles go in before the pins so every stop marker paints on top
      route.stops.forEach(stop => {
        if (!stop.photo) return;
        const [px, py] = proj(stop.lon, stop.lat);
        const cx = px + stop.photo.dx, cy = py + stop.photo.dy;
        const g = el('g', { class: 'map-photo' }, svg);
        el('line', {
          x1: px, y1: py, x2: cx, y2: cy,
          stroke: route.color, 'stroke-width': 1.6, opacity: 0.45,
        }, g);
        const clipId = 'tourphotoclip-' + route.id + '-' + stop.id;
        const cp = el('clipPath', { id: clipId }, g);
        el('circle', { cx: cx, cy: cy, r: TOUR_PHOTO_R }, cp);
        // `slice` = cover: fills the circle and crops the overflow
        el('image', {
          href: A(stop.photo.src), x: cx - TOUR_PHOTO_R, y: cy - TOUR_PHOTO_R,
          width: TOUR_PHOTO_R * 2, height: TOUR_PHOTO_R * 2,
          preserveAspectRatio: 'xMidYMid slice', 'clip-path': 'url(#' + clipId + ')',
        }, g);
        // a thin wash of the slide cream over the photo pulls its contrast
        // down towards the map's own range, and the ring is split in two:
        // a soft land-toned halo outside a slim cream edge, so the bubble
        // fades into the map instead of cutting a hole in it.
        el('circle', {
          cx: cx, cy: cy, r: TOUR_PHOTO_R, fill: '#f0f0d8', opacity: 0.14,
        }, g);
        el('circle', {
          cx: cx, cy: cy, r: TOUR_PHOTO_R + 2.5, fill: 'none',
          stroke: '#b2bb9e', 'stroke-width': 3, opacity: 0.5,
        }, g);
        el('circle', {
          cx: cx, cy: cy, r: TOUR_PHOTO_R, fill: 'none',
          stroke: '#f0f0d8', 'stroke-width': 2, opacity: 0.85,
        }, g);
        entry.pins.push(fadeGroup(g));
      });

      // pins (the duplicated home stop that closes the loop gets no pin)
      route.stops.forEach(stop => {
        if (stop.state === 'return') return;
        const [px, py] = proj(stop.lon, stop.lat);
        const g = el('g', { class: 'tour-stop state-' + stop.state, tabindex: '0', role: 'img' }, svg);
        g.setAttribute('aria-label', stop.name + ' — ' + (T()['tour.state.' + stop.state] || ''));

        el('circle', { cx: px, cy: py, r: 16, fill: 'transparent' }, g);
        if (stop.state === 'here') {
          const ring = el('circle', { cx: px, cy: py, r: 14, fill: 'none', stroke: '#f0b810', 'stroke-width': 2.5 }, g);
          el('animate', { attributeName: 'r', values: '13;26', dur: '1.9s', repeatCount: 'indefinite' }, ring);
          el('animate', { attributeName: 'opacity', values: '.95;0', dur: '1.9s', repeatCount: 'indefinite' }, ring);
          el('polygon', { points: starPoints(px, py, 15), fill: '#f0b810', stroke: '#fff', 'stroke-width': 1.8 }, g);
        } else {
          const upcoming = stop.state === 'next';
          el('circle', {
            cx: px, cy: py, r: 7.5,
            fill: upcoming ? '#f0f0d8' : route.color,
            stroke: upcoming ? route.color : '#fff',
            'stroke-width': upcoming ? 3 : 2.2,
          }, g);
        }

        const anchor = stop.dx === 0 ? 'middle' : (stop.dx < 0 ? 'end' : 'start');
        el('text', {
          x: px + stop.dx, y: py + stop.dy, 'font-size': 21, fill: '#1c2330', class: 'chart-anno',
          'text-anchor': anchor, stroke: '#f0f0d8', 'stroke-width': 4.5, 'paint-order': 'stroke',
        }, g).textContent = stop.name;

        if (stop.state === 'here') {
          el('text', {
            x: px + stop.dx, y: py + stop.dy + 23, 'font-size': 17, fill: '#b37f00', class: 'chart-anno',
            'text-anchor': anchor, stroke: '#f0f0d8', 'stroke-width': 4, 'paint-order': 'stroke',
          }, g).textContent = T()['tour.here'];
        }

        el('title', {}, g).textContent = stop.name;
        attachTip(g,
          '<b>' + stop.name + '</b><span class="tip-sub">' +
          route.year + ' · ' + (T()['tour.state.' + stop.state] || '') + '</span>');

        entry.pins.push(fadeGroup(g));
      });

      tour.routes.push(entry);
    });
  }

  function animateTourMap() {
    if (tour.animated) return;
    tour.animated = true;
    requestAnimationFrame(() => {
      tour.routes.forEach((route, ri) => {
        const base = ri * 0.5;                 // the older route trails behind
        const lens = route.segs.map(p => p.getTotalLength());
        const total = lens.reduce((a, b) => a + b, 0) || 1;
        let acc = base + 0.2;
        route.segs.forEach((p, i) => {
          const dur = 3.0 * (lens[i] / total);
          p.style.transitionDuration = dur.toFixed(2) + 's';
          p.style.transitionDelay = acc.toFixed(2) + 's';
          drawNow(p);
          acc += dur;
        });
        route.pins.forEach((g, i) => {
          const frac = route.pins.length > 1 ? i / (route.pins.length - 1) : 0;
          g.style.transitionDelay = (base + 0.2 + frac * 3.0).toFixed(2) + 's';
          showGroup(g);
        });
      });
    });
  }

  /* ────────────────────────────────────────────────
   *  public API
   * ──────────────────────────────────────────────── */
  window.CHARTS = {
    init() {
      try { buildFuji(); } catch (e) { console.error('fuji', e); }
      try { buildStorm(); } catch (e) { console.error('storm', e); }
      try { buildGlobalMap(); } catch (e) { console.error('gmap', e); }
      try { buildTourMap(); } catch (e) { console.error('tmap', e); }
    },
    onEnter(id) {
      if (id === 'research') animateFuji();
      else if (id === 'storm') stormEnter();
      else if (id === 'global') animateGlobalMap();
      else if (id === 'tour') animateTourMap();
    },
    stormAdvance,
  };
})();

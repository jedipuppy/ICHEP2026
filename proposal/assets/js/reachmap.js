/* ============================================================
 * reachmap.js — the one map on #reach
 *
 * The ICHEP deck spends two slides on this: #global (flag pins for every
 * project in the network) and #tour (the routes the detectors were carried
 * along). Five minutes has room for one, and the two halves need each other —
 * the pins alone read as a membership list, the routes alone throw away the
 * nineteen countries. So this draws both into a single SVG:
 *
 *   land  →  routes  →  photo bubbles  →  flag pins  →  Santo Domingo callout
 *
 * WHY NOT ../assets/js/charts.js
 * That file builds #fuji, #storm, #global and #tour by element id and would
 * find none of them here, and it is SHARED — editing it would change the ICHEP
 * and Neuquén decks. The four things worth having from it (the projection,
 * the base map, the pin-spreading relaxation, the shorter-way-round arc) are
 * ported below, unchanged in behaviour and credited in place.
 *
 * Reads:  window.WORLDMAP     ../assets/data/worldmap-path.js
 *         window.GCG_PROJECTS ../assets/data/gcg-projects.js
 *         window.TOURS        ../assets/data/gcg-projects.js
 *         window.CONTENT.T    assets/js/content-*.js (blurbs, stop states)
 * Neither data file is modified; the two things this deck says differently are
 * applied to local copies in prepare().
 *
 * Owns its IntersectionObserver and self-initialises, like exploded.js and
 * exotic.js, so the shared ../assets/js/main.js needs no edit.
 * ============================================================ */
(function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const T = () => (window.CONTENT && window.CONTENT.T) || {};
  /* Asset paths here are document-relative, so this deck sets
     window.ASSET_BASE = '../' before loading — the same contract charts.js
     documents. Unset means '', i.e. a deck at the repo root. */
  const A = (p) => (window.ASSET_BASE || '') + p;
  const STATIC = /[?&](static|noanim)/.test(location.search)
    || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* The frame. Trimmed to the actual ink: the empty Pacific off the left edge
     is cut, a couple of units of slack top and bottom. Wider than #global's box
     (74 52 1004 326) because the routes run further south than any pin does —
     Neuquén sits at y≈357 and its photo bubble hangs below that. */
  const VIEW = [70, 44, 1010, 372];

  /* flag radius by kind; `fill` is the ring, which is what carries the legend
     now that the dots are country flags */
  const PIN = {
    home:    { r: 13, fill: '#e85058', label: true },
    network: { r: 10, fill: '#f0b810' },
    partner: { r: 10, fill: '#e85058' },
  };
  const PIN_PHOTO_R = 44;      /* bubbles hanging off a project pin */
  const TOUR_PHOTO_R = 52;     /* and off a delivery stop; slightly larger */

  const state = { built: false, animated: false, segs: [], fades: [] };

  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  /* ---------- animation helpers (charts.js:44-61) ---------- */
  function makeDrawable(path) {
    if (STATIC) return path;
    const len = path.getTotalLength();
    path.style.strokeDasharray = len;
    path.style.strokeDashoffset = len;
    path.classList.add('drawable');
    return path;
  }
  function drawNow(p) { if (!STATIC) p.style.strokeDashoffset = 0; }
  function fadeGroup(g) {
    if (STATIC) return g;
    g.style.opacity = 0;
    g.style.transition = 'opacity .8s ease';
    return g;
  }
  function showGroup(g) { if (!STATIC) g.style.opacity = 1; }

  /* ---------- projection (charts.js:291) ----------
     Equirectangular, matching the 1000×500 land path exactly. */
  function proj(lon, lat) {
    return [(lon + 180) / 360 * window.WORLDMAP.W,
            (90 - lat) / 180 * window.WORLDMAP.H];
  }

  /* ---------- pin spreading (charts.js:334) ----------
     Europe holds 11 of the 15 network projects, so several pins land on top of
     each other. A few relaxation passes nudge them apart so every one stays
     hoverable; positions stay within a few map units of the truth. */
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

  /* keep a marker fully inside the viewBox — spreading can push Scandinavia
     off the top, where the frame would clip it */
  function clamp(pt, pad) {
    pt[0] = Math.min(Math.max(pt[0], VIEW[0] + pad), VIEW[0] + VIEW[2] - pad);
    pt[1] = Math.min(Math.max(pt[1], VIEW[1] + pad), VIEW[1] + VIEW[3] - pad);
    return pt;
  }

  /* ---------- route arcs (charts.js:475) ----------
     Sample a quadratic arc, going whichever way round the globe is shorter.
     That is what sends the Santo Domingo → Tokyo return leg over the Pacific:
     eastward across the Atlantic it would run 582 map units, westward only 418,
     so it wraps at the antimeridian instead of retracing the outbound. */
  function routeSegment(p1, p2) {
    const W = window.WORLDMAP.W;
    let x2 = p2[0];
    if (x2 - p1[0] < -W / 2) x2 += W;
    else if (x2 - p1[0] > W / 2) x2 -= W;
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
      if (xx > W || xx < 0) {
        xx += xx > W ? -W : W;
        if (!wrapped) {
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

  function attachTip(node, html) {
    const show = () => window.INTERACTIVE
      && window.INTERACTIVE.showTip(html, node.getBoundingClientRect());
    const hide = () => window.INTERACTIVE && window.INTERACTIVE.hideTip();
    node.addEventListener('mouseenter', show);
    node.addEventListener('focus', show);
    node.addEventListener('mouseleave', hide);
    node.addEventListener('blur', hide);
  }

  /* ---------- this deck's view of the shared data ----------
     Returns local copies. The data files belong to the ICHEP deck and are not
     ours to edit, so the two things this room needs said differently are said
     here.

     1. Santo Domingo is the point of the slide, so it is promoted from a plain
        upcoming stop to the one the eye lands on.
     2. Nothing is ADDED. The tour notes flag that Chile (8/9 Neuquén→Santiago)
        is missing from TOURS, but whether that is a connection or a stay is not
        settled, and an unconfirmed pin in front of an embassy is worse than a
        missing one. ASTRODOM is likewise not given a second pin: it shares
        Santo Domingo with UASD and the two would collide — it is named in the
        UASD blurb instead (see gcg.uasd in content-en.js). */
  function prepare() {
    const projects = (window.GCG_PROJECTS || []).map(p => Object.assign({}, p));
    const tours = (window.TOURS || []).map(t => Object.assign({}, t, {
      stops: t.stops.map(s => Object.assign({}, s)),
    }));
    tours.forEach(t => t.stops.forEach(s => {
      if (s.id === 'sdq') s.state = 'focus';
    }));
    return { projects, tours };
  }

  /* ---------- build ---------- */
  function build() {
    const host = document.getElementById('reach-map');
    if (!host || !window.WORLDMAP) return;
    host.textContent = '';

    const svg = el('svg', { viewBox: VIEW.join(' ') }, host);
    /* Land in the cream deck's own greens, as on #tour: on this slide the map
       is the whole picture, and white land would make the routes disappear. */
    el('path', {
      d: window.WORLDMAP.PATH, fill: '#c8d0b4', stroke: '#b2bb9e',
      'stroke-width': 0.6, 'fill-rule': 'evenodd',
    }, svg);

    const data = prepare();

    /* ── 1 · the delivery routes, under everything else ── */
    data.tours.forEach(route => {
      const pts = route.stops.map(s => proj(s.lon, s.lat));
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
          state.segs.push(makeDrawable(el('path', attrs, svg)));
        });
      }
    });

    /* ── 2 · photo bubbles from the delivery stops ──
       In before the markers so every pin paints on top of them. A thin cream
       wash pulls each photo's contrast down towards the map's range, and the
       ring is split — a soft land-toned halo outside a slim cream edge — so a
       bubble settles into the map instead of cutting a hole in it. */
    function bubble(svgRoot, px, py, cx, cy, src, r, id, tether) {
      const g = el('g', { class: 'map-photo' }, svgRoot);
      el('line', {
        x1: px, y1: py, x2: cx, y2: cy,
        stroke: tether, 'stroke-width': 1.6, opacity: 0.45,
      }, g);
      const clipId = 'reachclip-' + id;
      const cp = el('clipPath', { id: clipId }, g);
      el('circle', { cx: cx, cy: cy, r: r }, cp);
      el('image', {
        href: A(src), x: cx - r, y: cy - r, width: r * 2, height: r * 2,
        preserveAspectRatio: 'xMidYMid slice', 'clip-path': 'url(#' + clipId + ')',
      }, g);
      el('circle', { cx: cx, cy: cy, r: r, fill: '#f0f0d8', opacity: 0.14 }, g);
      el('circle', {
        cx: cx, cy: cy, r: r + 2.5, fill: 'none',
        stroke: '#b2bb9e', 'stroke-width': 3, opacity: 0.5,
      }, g);
      el('circle', {
        cx: cx, cy: cy, r: r, fill: 'none',
        stroke: '#f0f0d8', 'stroke-width': 2, opacity: 0.85,
      }, g);
      return fadeGroup(g);
    }

    data.tours.forEach(route => {
      route.stops.forEach(stop => {
        if (!stop.photo) return;
        const [px, py] = proj(stop.lon, stop.lat);
        const [cx, cy] = clamp([px + stop.photo.dx, py + stop.photo.dy], TOUR_PHOTO_R + 4);
        state.fades.push(bubble(svg, px, py, cx, cy, stop.photo.src,
                                TOUR_PHOTO_R, route.id + '-' + stop.id, route.color));
      });
    });

    /* ── 3 · the flag pins ── */
    const spread = spreadPins(data.projects.map(p => proj(p.lon, p.lat)), 28);
    spread.forEach((pt, i) => clamp(pt, (PIN[data.projects[i].kind] || PIN.network).r + 3));

    /* Five places are in BOTH data sets, at identical coordinates: Dakar,
       Santo Domingo, Neuquén, Chiang Mai and Yangon are each an Accel Kitchen
       partner in GCG_PROJECTS and a stop in TOURS. The ICHEP deck never notices
       because it draws them on two different slides; merged onto one map they
       stack a plain route dot on top of a country flag and both become
       unreadable — worst of all at Santo Domingo, which is the point of the
       slide. So: where they coincide the FLAG wins and the stop contributes
       only its name and, for Santo Domingo, the ring around it. */
    const atProject = {};
    data.projects.forEach((pr, i) => {
      atProject[pr.lat.toFixed(2) + ',' + pr.lon.toFixed(2)] = i;
    });
    const coincident = (stop) => {
      const i = atProject[stop.lat.toFixed(2) + ',' + stop.lon.toFixed(2)];
      return i === undefined ? null : spread[i];
    };

    // project photo bubbles first, same reason as above
    data.projects.forEach((pr, idx) => {
      if (!pr.photo) return;
      const [px, py] = spread[idx];
      const [cx, cy] = clamp([px + pr.photo.dx, py + pr.photo.dy], PIN_PHOTO_R + 4);
      state.fades.push(bubble(svg, px, py, cx, cy, pr.photo.src,
                              PIN_PHOTO_R, 'p-' + pr.id, '#8d9578'));
    });

    data.projects.forEach((pr, idx) => {
      const [px, py] = spread[idx];
      const style = PIN[pr.kind] || PIN.network;

      // an <a> makes each pin clickable and keyboard-focusable; sites with no
      // page of their own render as a plain focusable group instead
      const a = pr.url
        ? el('a', {
            href: pr.url, target: '_blank', rel: 'noopener',
            class: 'map-pin pin-' + pr.kind,
          }, svg)
        : el('g', { class: 'map-pin pin-' + pr.kind, tabindex: '0' }, svg);
      a.setAttribute('aria-label', pr.name + ' — ' + pr.country);

      if (pr.kind === 'home') {
        const ring = el('circle', {
          cx: px, cy: py, r: 8, fill: 'none',
          stroke: style.fill, 'stroke-width': 2,
        }, a);
        el('animate', { attributeName: 'r', values: '7;17', dur: '1.8s', repeatCount: 'indefinite' }, ring);
        el('animate', { attributeName: 'opacity', values: '.9;0', dur: '1.8s', repeatCount: 'indefinite' }, ring);
      }
      // generous transparent hit area; the visible flag stays small
      el('circle', { cx: px, cy: py, r: Math.max(15, style.r + 5), fill: 'transparent' }, a);
      // the circle-flag SVGs arrive pre-masked, so no clip is needed; the
      // coloured ring is what keeps the legend readable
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
        el('text', {
          x: px + style.r + 7, y: py + 6, 'font-size': 20, fill: '#1c2330',
          class: 'chart-anno', stroke: '#f0f0d8', 'stroke-width': 4.5,
          'paint-order': 'stroke',
        }, a).textContent = pr.name;
      }

      const blurb = T()['gcg.' + pr.id] || '';
      el('title', {}, a).textContent = pr.name + ' — ' + pr.country;
      attachTip(a,
        '<b>' + pr.name + '</b><span class="tip-sub">' + pr.country + '</span>' +
        (blurb ? '<span class="tip-body">' + blurb + '</span>' : '') +
        // a site with no page of its own must not advertise a link
        (pr.url ? '<span class="tip-link">' + (T()['ui.openLink'] || '') + '</span>' : ''));

      state.fades.push(fadeGroup(a));
    });

    /* ── 4 · the delivery-stop markers, on top of the pins ──
       These are the route's own stops, so they are named. The duplicated home
       stop that closes each loop gets no marker. */
    data.tours.forEach(route => {
      route.stops.forEach(stop => {
        if (stop.state === 'return' || stop.state === 'start') return;
        const onFlag = coincident(stop);
        const [px, py] = onFlag || proj(stop.lon, stop.lat);
        const g = el('g', {
          class: 'tour-stop state-' + stop.state, tabindex: '0', role: 'img',
        }, svg);
        g.setAttribute('aria-label',
          stop.name + ' — ' + (T()['tour.state.' + stop.state] || ''));

        el('circle', { cx: px, cy: py, r: 16, fill: 'transparent' }, g);

        if (stop.state === 'focus') {
          // Santo Domingo. The pulsing ring #tour uses for "you are here" — on
          // this slide the room IS the next stop. It goes round whatever marker
          // is already there, flag or dot.
          const ring = el('circle', {
            cx: px, cy: py, r: 14, fill: 'none',
            stroke: '#e85058', 'stroke-width': 2.5,
          }, g);
          el('animate', { attributeName: 'r', values: '13;27', dur: '1.9s', repeatCount: 'indefinite' }, ring);
          el('animate', { attributeName: 'opacity', values: '.95;0', dur: '1.9s', repeatCount: 'indefinite' }, ring);
          if (!onFlag) {
            el('polygon', {
              points: starPoints(px, py, 15), fill: '#e85058',
              stroke: '#fff', 'stroke-width': 1.8,
            }, g);
          }
        } else if (!onFlag) {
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
          x: px + stop.dx, y: py + stop.dy, 'font-size': 21,
          fill: stop.state === 'focus' ? '#a3212a' : '#1c2330', class: 'chart-anno',
          'text-anchor': anchor, stroke: '#f0f0d8', 'stroke-width': 4.5,
          'paint-order': 'stroke',
        }, g).textContent = stop.name;

        el('title', {}, g).textContent = stop.name;
        attachTip(g,
          '<b>' + stop.name + '</b><span class="tip-sub">' +
          route.year + ' · ' + (T()['tour.state.' + stop.state] || '') + '</span>');

        state.fades.push(fadeGroup(g));
      });
    });

    state.built = true;
  }

  /* ---------- reveal ----------
     Routes draw first, west to east in the order they were laid down, then the
     pins fade in behind them. Under ?static everything is already final. */
  function animate() {
    if (!state.built || state.animated) return;
    state.animated = true;
    if (STATIC) return;
    requestAnimationFrame(() => {
      const lens = state.segs.map(p => p.getTotalLength());
      const total = lens.reduce((a, b) => a + b, 0) || 1;
      let acc = 0.15;
      state.segs.forEach((p, i) => {
        const dur = 2.6 * (lens[i] / total);
        p.style.transitionDuration = dur.toFixed(2) + 's';
        p.style.transitionDelay = acc.toFixed(2) + 's';
        drawNow(p);
        acc += dur;
      });
      state.fades.forEach((g, i) => {
        const frac = state.fades.length > 1 ? i / (state.fades.length - 1) : 0;
        g.style.transitionDelay = (0.3 + frac * 2.4).toFixed(2) + 's';
        showGroup(g);
      });
    });
  }

  function init() {
    const sec = document.getElementById('reach');
    if (!sec) return;
    try { build(); } catch (e) { console.error('reachmap', e); return; }
    if (STATIC) { animate(); return; }
    // own observer: main.js's shared one unobserves after the first hit, and a
    // presenter who steps back and returns should see the map draw again only
    // if it never finished — so this fires once and stays finished.
    const io = new IntersectionObserver(es => {
      es.forEach(e => { if (e.isIntersecting) { animate(); io.unobserve(sec); } });
    }, { threshold: 0.3 });
    io.observe(sec);
  }

  window.REACHMAP = { init: init, animate: animate };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

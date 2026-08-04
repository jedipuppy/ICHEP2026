/* ============================================================
 * experiments.js — the four research slides, drawn as CONCEPTS
 *
 * These four slides used to lead with the paper's own figure: a cusp-trap
 * cross-section, a Rabi-oscillation fit, a storage-cycle counting plot. Those
 * are drawn for a referee. On a projector their axis labels sit far below
 * --fs-floor, and even when legible they answer "how was this measured" when
 * the question the talk is asking is "what is this measuring".
 *
 * So each slide now draws the QUESTION instead, and the four are deliberately
 * built as TWO PAIRS that reach back into the theory section:
 *
 *   hyperfine pair   #antihydrogen · #muonium   →  the same tuning fork twice
 *                    the splitting between spin-parallel and spin-antiparallel,
 *                    measured on matter and on antimatter. Reaches back to #cpt.
 *
 *   EDM pair         #francium · #neutron       →  run T and watch it break
 *                    a charge offset along the spin axis, with the time-reversal
 *                    operator applied to it. Reaches back to #timerev, and is
 *                    drawn with THE SAME grammar #timerev uses — a before panel,
 *                    a T pill, an after panel — because the recognition is the
 *                    argument. Do not restyle one of these without the other.
 *
 * ── WORDS ───────────────────────────────────────────────────────────────────
 * Nothing here draws prose. Every <text> is a symbol, a number or a unit
 * (e⁻, p̄, Fr, n, B, E, T, ×900, 21 cm) — things that read the same in English,
 * Spanish and Japanese. Sentences belong to the DOM, in .rbeats and figcaption
 * with data-t keys, or they would not translate. Same rule symmetry.js follows.
 *
 * ── BEATS ───────────────────────────────────────────────────────────────────
 * Same contract as symmetry.js: applyBeat(n) is ABSOLUTE — it renders the state
 * at beat n from scratch and never mutates its way there — so stepping
 * backwards, jumping with ?static, and re-entering a slide all land in exactly
 * the same place. Groups carry data-at (appear at n) and optionally data-until
 * (disappear at n), which is what lets a spin flip be two drawings rather than
 * a mutable one.
 *
 * ── MOTION ──────────────────────────────────────────────────────────────────
 * Only two things actually move: the quarks inside a composite particle, and
 * the neutron's Larmor precession. Both are the point of their beat — "this one
 * has structure inside", "this one turns, and we time the turning". Everything
 * else is a beat-revealed state, which is cheaper and steadier to read.
 * Motion rides the shared window.TICKER and stops when the slide leaves the
 * screen. Under ?static one fixed frame is drawn from a fixed phase, so the
 * exported PDF is identical between builds.
 * ============================================================ */
(function () {
  'use strict';

  if (!window.XCHAR) { console.error('experiments.js: chars.js must load first'); return; }
  const { el, disc, photon, C } = window.XCHAR;

  const STATIC = /[?&](static|noanim)/.test(location.search)
    || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- small shared vocabulary ---------- */

  function svgIn(host, w, h) {
    return el('svg', {
      viewBox: '0 0 ' + w + ' ' + h, preserveAspectRatio: 'xMidYMid meet',
      'aria-hidden': 'true', focusable: 'false', class: 'rart-svg',
    }, host);
  }

  /* A group that belongs to a beat. `at` is when it appears; `until` is when it
     goes away again (used for the two halves of a spin flip). */
  function layer(parent, at, until) {
    const g = el('g', { class: 'xb' }, parent);
    g.dataset.at = String(at);
    if (until !== undefined) g.dataset.until = String(until);
    return g;
  }

  function at(g, x, y, extra) {
    g.setAttribute('transform',
      'translate(' + x + ',' + y + ')' + (extra ? ' ' + extra : ''));
    return g;
  }

  function label(parent, x, y, s, size, fill, anchor) {
    const t = el('text', {
      x: x, y: y, 'font-size': size, class: 'xa-part-label',
      fill: fill || '#fff', 'text-anchor': anchor || 'middle',
    }, parent);
    t.textContent = s;
    return t;
  }

  /* The operator pill, the same object #timerev clicks. Drawn rather than
     reused from the DOM because here it is part of the picture, not a control. */
  function opPill(parent, x, y, letter) {
    const g = at(el('g', {}, parent), x, y);
    // same grammar as the theory pills: the letter above, a coin-sized disc
    // below with the whole icon inside it
    label(g, 0, -30, letter, 22, C.YELLOW);
    el('circle', {
      cx: 0, cy: 4, r: 21, fill: '#16233f', stroke: C.PALE, 'stroke-width': 1.6,
    }, g);
    el('path', { d: 'M-2 4 11 -3.5v15ZM-15 4 -2 -3.5v15Z', fill: C.PALE }, g);
    return g;
  }

  /* An EDM: a + and a − pulled apart ALONG the spin axis (which is vertical in
     both of these slides). This is the whole physical content of the EDM pair —
     spin is an axial vector and survives T, the charge offset is a polar vector
     and also survives T, so under T the two stop agreeing. Drawing them on one
     axis is what makes that visible rather than asserted. */
  function edm(parent, o) {
    // `off` has to clear the particle's own radius, or the + and − land ON the
    // disc and read as decoration instead of as a charge pulled off centre.
    const off = o.off, dot = o.dot;
    const g = el('g', {}, parent);
    el('line', {
      x1: 0, y1: -off, x2: 0, y2: off,
      stroke: 'rgba(255,255,255,.45)', 'stroke-width': dot * 0.22,
      'stroke-dasharray': (dot * 0.5) + ' ' + (dot * 0.42),
    }, g);
    [[-off, C.RED, '+'], [off, C.BLUE, '−']].forEach(p => {
      el('circle', { cx: 0, cy: p[0], r: dot, fill: p[1] }, g);
      label(g, 0, p[0] + dot * 0.36, p[2], dot * 1.45);
    });
    return g;
  }

  /* A plain up/down arrow. Used by BOTH pairs.

     The EDM panels first drew spin as spinCurl() rotated a quarter turn, to
     rhyme with #timerev. Measured, that failed: after the rotation the two
     arrowheads landed 22 px apart on a glyph 42 px tall, so the "before" and
     "after T" panels were indistinguishable and the slide's whole argument
     stopped reading. An axis that flips end for end cannot be missed; a loop
     whose arrowhead shifts by half its own height can. The rhyme with #timerev
     is carried by the T pill and the layout, which survive.

     For the HYPERFINE pair the question is "are these two spins parallel or
     antiparallel", which is again the one thing an arrow answers instantly. */
  function spinArrow(parent, x, y, len, dir, fill) {
    const g = at(el('g', {}, parent), x, y);
    const d = dir >= 0 ? -1 : 1;          // -1 draws upwards
    const w = len * 0.30;
    el('line', {
      x1: 0, y1: -d * len * 0.5, x2: 0, y2: d * len * 0.5 - d * w * 0.5,
      stroke: fill, 'stroke-width': len * 0.15, 'stroke-linecap': 'round',
    }, g);
    el('polygon', {
      points: [0 + ',' + (d * len * 0.5),
               (-w * 0.5) + ',' + (d * len * 0.5 - d * w),
               (w * 0.5) + ',' + (d * len * 0.5 - d * w)].join(' '),
      fill: fill,
    }, g);
    return g;
  }

  /* Three quarks inside a composite particle. `phase` seeds their wander so a
     static frame is reproducible. Returns a step(t) the ticker can drive. */
  function quarks(parent, r, phase) {
    const cols = [C.PALE, C.YELLOW, C.RED];
    const nodes = cols.map((c, i) => {
      const q = el('circle', { cx: 0, cy: 0, r: r * 0.13, fill: c, opacity: .92 }, parent);
      return { n: q, a: phase + i * (Math.PI * 2 / 3) };
    });
    /* They wander on a ring near the rim, not across the middle. The symbol
       set by disc() sits at font-size 0.95r, so anything inside about 0.4r of
       centre lands on top of the letter — which is what the first cut did, and
       it made a proton look like it had a rash. */
    function step(t) {
      nodes.forEach((q, i) => {
        const a = q.a + t * (0.0009 + i * 0.00022);
        const rad = r * (0.60 + 0.06 * Math.sin(t * 0.0013 + q.a));
        q.n.setAttribute('cx', (Math.cos(a) * rad).toFixed(2));
        q.n.setAttribute('cy', (Math.sin(a) * rad * 0.86).toFixed(2));
      });
    }
    step(0);
    return step;
  }

  /* An energy ladder: two levels a hair apart, and the photon that crosses the
     gap. The gap is drawn far wider than it is — the real splitting is 6 parts
     in 10^7 of the binding energy — because a true-to-scale gap is invisible.
     The beat text says the number; the picture says the shape. */
  function ladder(parent, w, gap, colour) {
    const g = el('g', {}, parent);
    for (let i = 0; i < 2; i++) {
      el('line', {
        x1: 0, y1: i * gap, x2: w, y2: i * gap,
        stroke: colour, 'stroke-width': 3, 'stroke-linecap': 'round',
      }, g);
    }
    el('line', {
      x1: w * 0.5, y1: 2, x2: w * 0.5, y2: gap - 2,
      stroke: '#fff', 'stroke-width': 1.6, 'stroke-dasharray': '3 3',
    }, g);
    return g;
  }

  /* ---------- 3 · ANTIHYDROGEN — the same tuning fork, twice ---------- */
  function buildAntihydrogen(host) {
    const W = 360, H = 290;
    const svg = svgIn(host, W, H);
    const PR = 27, ER = 14;          // proton / electron radii
    const ROW = [66, 168];           // y of the hydrogen row, then antihydrogen
    const AX = 78, EX = 152;         // x of the nucleus, then the lepton

    /* one atom: nucleus + lepton, each with a spin loop. `flip` turns the
       lepton's loop over — that IS the hyperfine transition. */
    function atom(parent, y, anti, flip) {
      const g = at(el('g', {}, parent), 0, y);
      const col = anti ? C.RED : C.BLUE;
      const nuc = at(el('g', {}, g), AX, 0);
      disc(nuc, { r: PR, fill: col, label: 'p', bar: anti });
      spinArrow(g, AX, -PR - 24, 34, 1, C.YELLOW);
      const lep = at(el('g', {}, g), EX, 0);
      disc(lep, { r: ER, fill: col, label: 'e', sup: anti ? '+' : '−' });
      // the lepton's arrow is the one that turns over — that IS the transition
      spinArrow(g, EX, -PR - 24, 34, flip ? -1 : 1, C.YELLOW);
      return g;
    }

    // beat 1 — hydrogen, both spins the same way round
    atom(layer(svg, 1, 2), ROW[0], false, false);
    // beat 2 — the electron has turned over, and the ladder opens
    const b2 = layer(svg, 2);
    atom(b2, ROW[0], false, true);
    const l1 = at(ladder(b2, 92, 26, C.PALE), 232, ROW[0] - 13);
    // photon to the right of the label, not on top of it
    at(photon(el('g', {}, b2), { len: 40, amp: 7, fill: C.YELLOW, width: 2.6 }),
      288, ROW[0] + 30);
    label(l1, 22, 46, '21 cm', 15, C.YELLOW);

    // beat 3 — antihydrogen, and its ladder has to match
    const b3 = layer(svg, 3);
    atom(b3, ROW[1], true, true);
    const l2 = at(ladder(b3, 92, 26, C.PALE), 232, ROW[1] - 13);
    label(l2, 22, 46, '21 cm', 15, C.YELLOW);

    /* beat 4 — both frequencies laid on one axis. They land on the SAME tick,
       which is the claim under test: no words, just two bars that coincide and
       a ring drawing the eye to the fact that they do. */
    const b4 = layer(svg, 4);
    const AY = 250;
    el('line', {
      x1: 40, y1: AY, x2: 320, y2: AY,
      stroke: C.GREY, 'stroke-width': 2, 'stroke-linecap': 'round',
    }, b4);
    el('circle', {
      cx: 180, cy: AY, r: 17, fill: 'none', stroke: C.YELLOW,
      'stroke-width': 1.8, opacity: .8,
    }, b4);
    // the antihydrogen bar is drawn wider and behind, so both stay visible
    el('line', {
      x1: 180, y1: AY - 26, x2: 180, y2: AY + 26,
      stroke: C.RED, 'stroke-width': 9, 'stroke-linecap': 'round',
    }, b4);
    el('line', {
      x1: 180, y1: AY - 26, x2: 180, y2: AY + 26,
      stroke: C.BLUE, 'stroke-width': 3.4, 'stroke-linecap': 'round',
    }, b4);

    return svg;
  }

  /* ---------- 4 · MUONIUM — the tuning fork with no nucleus ---------- */
  function buildMuonium(host) {
    const W = 360, H = 290;
    const svg = svgIn(host, W, H);
    const NR = 30, ER = 14;
    const COL = [96, 264];           // x of the hydrogen side, then muonium
    const AY = 66;
    const steps = [];

    /* beat 1 — hydrogen's nucleus has three quarks moving inside it; muonium's
       has nothing inside at all. That contrast is the slide. */
    const b1 = layer(svg, 1);
    [0, 1].forEach(k => {
      const g = at(el('g', {}, b1), COL[k], AY);
      const nuc = at(el('g', {}, g), -30, 0);
      disc(nuc, {
        r: NR, fill: k ? C.RED : C.BLUE, label: k ? 'μ' : 'p',
        sup: k ? '+' : undefined,
      });
      if (!k) steps.push(quarks(nuc, NR, 0.7));
      const lep = at(el('g', {}, g), 34, 0);
      disc(lep, { r: ER, fill: C.BLUE, label: 'e', sup: '−' });
    });

    /* beat 2 — the same ladder under each, but the width of the THEORY band
       differs: the proton's structure has to be modelled, the muon's does not. */
    const b2 = layer(svg, 2);
    [0, 1].forEach(k => {
      at(ladder(b2, 104, 26, C.PALE), COL[k] - 52, 132);
      // the theory band: fat where the nucleus has structure, hairline where not
      const bw = k ? 5 : 46;
      el('rect', {
        x: COL[k] - bw / 2, y: 145 - 7, width: bw, height: 14, rx: 6,
        fill: k ? C.YELLOW : 'rgba(240,184,16,.30)',
        stroke: C.YELLOW, 'stroke-width': 1.2,
      }, b2);
    });

    // beat 3 — the measurement lands inside the narrow band
    const b3 = layer(svg, 3);
    el('line', {
      x1: COL[1], y1: 120, x2: COL[1], y2: 168,
      stroke: '#fff', 'stroke-width': 2.4, 'stroke-linecap': 'round',
    }, b3);
    label(b3, COL[1], 188, '160 ppb', 17, '#fff');

    /* beat 4 — what that number is an input TO. Two chips, because the muon's
       magnetic moment is where g−2 and the muon EDM both live. */
    const b4 = layer(svg, 4);
    const CY = 244;
    [[COL[1] - 74, 'g−2'], [COL[1] + 62, 'EDM']].forEach((c, i) => {
      el('line', {
        x1: COL[1], y1: 200, x2: c[0], y2: CY - 20,
        stroke: C.PALE, 'stroke-width': 2, opacity: .8,
      }, b4);
      const chip = at(el('g', {}, b4), c[0], CY);
      const w = i ? 66 : 60;
      el('rect', {
        x: -w / 2, y: -19, width: w, height: 38, rx: 19,
        fill: i ? 'rgba(232,80,88,.26)' : 'rgba(56,96,168,.30)',
        stroke: i ? C.RED : C.PALE, 'stroke-width': 1.6,
      }, chip);
      label(chip, 0, 7, c[1], 19, i ? '#fff' : C.YELLOW);
    });

    return { svg: svg, steps: steps };
  }

  /* ---------- the EDM pair ----------
     #francium and #neutron share this. Same before / T / after grammar as
     #timerev, same colours, same pill — so the audience reads the second one
     without being taught it again. `o` only says which particle it is. */
  /* A vertical red-over-blue fill for the EDM pair. An EDM is a charge
     OFFSET, and a flat blue disc with a + and a − stuck outside it makes the
     markers look like labels rather than like the particle's own polarisation.
     One gradient per slide, id'd by slide so two of them can coexist.
     Note it does NOT flip under T — that is the whole argument, so the seam
     staying put while the spin arrow turns over is the thing to watch. */
  function polar(svg, id) {
    const defs = el('defs', {}, svg);
    const lg = el('linearGradient', {
      id: id, x1: '0', y1: '0', x2: '0', y2: '1',
    }, defs);
    el('stop', { offset: '0%', 'stop-color': C.RED }, lg);
    el('stop', { offset: '46%', 'stop-color': '#7a5f86' }, lg);
    el('stop', { offset: '100%', 'stop-color': C.BLUE }, lg);
    return 'url(#' + id + ')';
  }

  function edmPanels(svg, o) {
    const b1 = layer(svg, 1);
    const b2 = layer(svg, 2);
    const PX = [78, 282], PY = 74, R = o.r;

    function body(parent, dir) {
      const g = at(el('g', {}, parent), 0, 0);
      // spin to the LEFT of the particle, charge offset ON it — two separate
      // places, so T flipping one and not the other is a difference you can
      // see from the back of a lecture hall
      spinArrow(g, -R * 1.95, 0, R * 1.8, dir, C.YELLOW);
      disc(g, { r: R, fill: o.fill, label: o.label, sup: o.sup });
      if (o.composite) quarks(g, R, o.phase || 0.4);
      edm(g, { off: R * 1.62, dot: R * 0.40 });
      return g;
    }

    // left panel: as it is
    body(at(el('g', {}, b1), PX[0], PY), 1);
    // right panel: after T. The spin loop has turned over; the +/− has NOT.
    body(at(el('g', {}, b2), PX[1], PY), -1);
    opPill(b2, 180, PY, 'T');

    return { b1: b1, b2: b2, PX: PX, PY: PY };
  }

  /* ---------- 5 · FRANCIUM — an electron's EDM, amplified ---------- */
  function buildFrancium(host) {
    const W = 360, H = 300;
    const svg = svgIn(host, W, H);
    edmPanels(svg, {
      r: 23, label: 'e', sup: '−', fill: polar(svg, 'edm-fr'),
    });

    /* beat 3 — the offset is far too small to see on a bare electron, so it is
       measured inside the heaviest alkali, where the atom's own EDM is about
       900 times the electron's (NIM-A 1017, 165803, §1). */
    const b3 = layer(svg, 3);
    const g3 = at(el('g', {}, b3), 92, 208);
    el('circle', {
      cx: 0, cy: 0, r: 54, fill: 'none',
      stroke: 'rgba(157,188,251,.34)', 'stroke-width': 1.4,
      'stroke-dasharray': '5 5',
    }, g3);
    disc(g3, { r: 30, fill: C.RED, label: 'Fr' });
    const e = at(el('g', {}, g3), 0, -54);
    disc(e, { r: 11, fill: C.BLUE, label: 'e', sup: '−' });
    label(g3, 0, 78, '× 900', 21, C.YELLOW);

    /* beat 4 — and francium has to be made first: it arrives buried in the gold
       beam it was made from, one part in about two hundred. */
    const b4 = layer(svg, 4);
    const g4 = at(el('g', {}, b4), 258, 208);
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2 + 0.4;
      const rad = 20 + (i % 4) * 12;
      el('circle', {
        cx: Math.cos(a) * rad, cy: Math.sin(a) * rad * 0.74,
        r: 4.2, fill: C.GREY, opacity: .55,
      }, g4);
    }
    el('circle', { cx: 4, cy: -4, r: 14, fill: 'rgba(240,184,16,.22)' }, g4);
    el('circle', { cx: 4, cy: -4, r: 7.4, fill: C.YELLOW }, g4);
    label(g4, 0, 78, '1 : 200', 21, C.YELLOW);

    return svg;
  }

  /* ---------- 6 · NEUTRON — the same question, on a neutral particle ---------- */
  function buildNeutron(host) {
    const W = 360, H = 300;
    const svg = svgIn(host, W, H);
    const steps = [];
    edmPanels(svg, {
      r: 23, label: 'n', composite: true, phase: 1.1, fill: polar(svg, 'edm-nt'),
    });

    /* beat 3 — how you actually look: hold ultracold neutrons in a bottle, let
       the spin precess in B, then flip E and time the turning again. */
    const b3 = layer(svg, 3);
    const g3 = at(el('g', {}, b3), 96, 210);
    el('rect', {
      x: -62, y: -50, width: 124, height: 100, rx: 16,
      fill: 'rgba(56,96,168,.15)', stroke: C.PALE, 'stroke-width': 1.8,
    }, g3);
    // B up the left edge, E down the right — flipping E is the experiment
    el('line', {
      x1: -76, y1: 40, x2: -76, y2: -40, stroke: C.PALE,
      'stroke-width': 2.6, 'stroke-linecap': 'round',
    }, g3);
    el('polygon', { points: '-76,-48 -81,-36 -71,-36', fill: C.PALE }, g3);
    label(g3, -90, -30, 'B', 17, C.PALE);
    el('line', {
      x1: 76, y1: -40, x2: 76, y2: 40, stroke: C.RED,
      'stroke-width': 2.6, 'stroke-linecap': 'round',
    }, g3);
    el('polygon', { points: '76,48 71,36 81,36', fill: C.RED }, g3);
    label(g3, 90, -30, 'E', 17, C.RED);
    // the precessing spin — the only thing on this slide that has to move
    const prec = el('g', {}, g3);
    const arm = el('line', {
      x1: 0, y1: 0, x2: 0, y2: -34, stroke: C.YELLOW,
      'stroke-width': 3.4, 'stroke-linecap': 'round',
    }, prec);
    const tip = el('circle', { cx: 0, cy: -34, r: 5.4, fill: C.YELLOW }, prec);
    el('ellipse', {
      cx: 0, cy: -34, rx: 26, ry: 8, fill: 'none',
      stroke: 'rgba(240,184,16,.42)', 'stroke-width': 1.4,
    }, prec);
    disc(g3, { r: 15, fill: C.GREY, label: 'n' });
    steps.push(function (t) {
      const a = t * 0.0016;
      const x = Math.cos(a) * 26, y = -34 + Math.sin(a) * 8;
      arm.setAttribute('x2', x.toFixed(2)); arm.setAttribute('y2', y.toFixed(2));
      tip.setAttribute('cx', x.toFixed(2)); tip.setAttribute('cy', y.toFixed(2));
    });

    /* beat 4 — the answer so far, as a size you can picture. Blow the neutron
       up to the size of the Earth and the two charge centres are about 1.4 µm
       apart: r_n 0.8 fm → R_Earth 6371 km is a factor 8.0e21, and
       1.8e-26 e·cm is a 1.8e-28 m offset. See README. */
    const b4 = layer(svg, 4);
    const g4 = at(el('g', {}, b4), 264, 208);
    el('circle', {
      cx: 0, cy: 0, r: 52, fill: 'rgba(56,96,168,.22)',
      stroke: C.PALE, 'stroke-width': 1.8,
    }, g4);
    el('ellipse', {
      cx: 0, cy: 0, rx: 52, ry: 19, fill: 'none',
      stroke: 'rgba(157,188,251,.45)', 'stroke-width': 1.2,
    }, g4);
    el('line', {
      x1: 0, y1: -52, x2: 0, y2: 52, stroke: 'rgba(157,188,251,.45)',
      'stroke-width': 1.2,
    }, g4);
    /* The caliper — deliberately the smallest mark on the slide, then a
       magnifier ring and a leader straight down to the number, so the eye is
       told where to look instead of hunting for two hairlines. */
    [-3, 3].forEach(x => {
      el('line', {
        x1: x, y1: -7, x2: x, y2: 7, stroke: C.YELLOW, 'stroke-width': 2.6,
        'stroke-linecap': 'round',
      }, g4);
    });
    el('circle', {
      cx: 0, cy: 0, r: 15, fill: 'none', stroke: C.YELLOW,
      'stroke-width': 1.5, opacity: .85,
    }, g4);
    el('line', {
      x1: 0, y1: 15, x2: 0, y2: 60, stroke: C.YELLOW,
      'stroke-width': 1.4, opacity: .7, 'stroke-dasharray': '4 4',
    }, g4);
    label(g4, 0, 80, '< 1.5 µm', 21, C.YELLOW);

    return { svg: svg, steps: steps };
  }

  /* ════════════════════════════════════════════════════════════════════════
   * THE INTERDISCIPLINARY FOUR — #therapy, #mouse, #satellite, #muography.
   *
   * Same replacement, same reason as the experiment four: the journal figures
   * answered "how was it measured" in referee-sized type. These draw the
   * CONCEPT; the real photographs and results sit beside them in .rside and
   * open in the lightbox. Numbers inside the SVGs are symbols and units only
   * (79 keV, 7.2 h) — sentences stay in the DOM where they translate.
   *
   * Beat-dependent BEHAVIOUR (not just reveals) reads the section's data-at
   * inside the tick — steps.js owns that attribute, so it is already the one
   * source of truth for "which beat are we on".
   * ════════════════════════════════════════════════════════════════════════ */

  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  /* JS % keeps the sign of the dividend, and every animation here staggers
     its actors with t0 = now + delay — so (now − t0) starts NEGATIVE, and a
     signed modulo teleported particles BEHIND their sources (the static
     frame showed secondaries to the right of the body). Always wrap phases
     with this. */
  function pmod(t, m) { return ((t % m) + m) % m; }

  /* ---------- #therapy — the beam that stops, measured from outside ------ */
  function buildTherapy(host, sec) {
    const W = 1000, H = 560;
    const svg = svgIn(host, W, H);
    const rnd = mulberry32(0xBEA7);

    // body cross-section, tumour, and the corset of detectors on the skin
    const BODY = { cx: 430, cy: 240, rx: 300, ry: 170 };
    const TUMOR = { x: 560, y: 235, r: 44 };
    const b1 = layer(svg, 1);
    el('ellipse', {
      cx: BODY.cx, cy: BODY.cy, rx: BODY.rx, ry: BODY.ry,
      fill: 'rgba(56,96,168,.16)', stroke: C.PALE, 'stroke-width': 2.4,
    }, b1);
    el('circle', {
      cx: TUMOR.x, cy: TUMOR.y, r: TUMOR.r,
      fill: 'rgba(232,80,88,.30)', stroke: C.RED, 'stroke-width': 2,
      'stroke-dasharray': '7 5',
    }, b1);

    // the corset: detector tiles riding the upper-left rim, where the
    // backscattered particles come OUT (the beam enters on that side)
    const b2 = layer(svg, 2);
    const tiles = [];
    for (let i = 0; i < 8; i++) {
      const a = Math.PI * (0.62 + i * 0.055);      // 112°..190° around the rim
      const tx = BODY.cx + Math.cos(a) * (BODY.rx + 14);
      const ty = BODY.cy + Math.sin(a) * (BODY.ry + 14) * -1;
      const g = at(el('g', {}, b2), tx, ty,
        'rotate(' + (a * 180 / Math.PI + 90) + ')');
      const r = el('rect', {
        x: -11, y: -17, width: 22, height: 34, rx: 4,
        fill: '#16233f', stroke: C.PALE, 'stroke-width': 1.6,
      }, g);
      tiles.push({ node: r, glow: 0 });
    }

    // Bragg curve panel under the body
    const b3 = layer(svg, 3);
    const AXY = 505, AX0 = 130, AX1 = 860;
    el('line', {
      x1: AX0, y1: AXY, x2: AX1, y2: AXY,
      stroke: 'rgba(157,188,251,.5)', 'stroke-width': 3, 'stroke-linecap': 'round',
    }, b3);
    const curve = el('path', {
      fill: 'none', stroke: C.YELLOW, 'stroke-width': 4,
      'stroke-linecap': 'round',
    }, b3);
    const caret = el('path', { d: 'M0,-8 L9,8 L-9,8 Z', fill: C.YELLOW }, b3);
    const drop = el('line', {
      y1: 0, y2: 0, stroke: 'rgba(240,184,16,.55)', 'stroke-width': 1.6,
      'stroke-dasharray': '5 5',
    }, b3);

    /* Three beam depths the button cycles through: short of the tumour, on
       it, and beyond it — which is the whole clinical point of knowing the
       range. Depth = x where the beam stops. */
    const DEPTHS = [470, TUMOR.x, 655];
    let depth = 1;

    function braggPath(stopX) {
      // entry plateau, sharp peak at the stop, then nothing — the shape is
      // the argument, drawn qualitatively
      const x0 = BODY.cx - BODY.rx;
      let d = 'M' + AX0 + ',' + AXY;
      for (let x = AX0; x <= AX1; x += 8) {
        const bodyX = x0 + (x - AX0) / (AX1 - AX0) * (BODY.rx * 2 + 120);
        const u = (bodyX - x0) / (DEPTHS[depth] - x0);
        let h = 0;
        if (u >= 0 && u <= 1.02) {
          h = 26 + 10 * u * u;
          const peak = Math.exp(-Math.pow((u - 0.985) / 0.045, 2));
          h += 118 * peak;
        }
        d += ' L' + x + ',' + (AXY - h).toFixed(1);
      }
      return d;
    }

    function stopScreenX(stopX) {
      const x0 = BODY.cx - BODY.rx;
      return AX0 + (stopX - x0) / (BODY.rx * 2 + 120) * (AX1 - AX0);
    }

    function applyDepth() {
      const sx = DEPTHS[depth];
      curve.setAttribute('d', braggPath(sx));
      const cx = stopScreenX(sx);
      caret.setAttribute('transform', 'translate(' + cx.toFixed(1) + ',' + (AXY + 12) + ')');
      drop.setAttribute('x1', sx); drop.setAttribute('x2', cx);
      drop.setAttribute('y1', BODY.cy); drop.setAttribute('y2', AXY - 4);
    }
    applyDepth();

    // the moving parts: beam protons in, secondaries out
    const beam = [], secs = [];
    for (let i = 0; i < 7; i++) {
      beam.push({ n: el('circle', { r: 7, fill: C.PALE, opacity: 0 }, svg), t0: -1 });
    }
    for (let i = 0; i < 6; i++) {
      secs.push({
        n: el('circle', { r: 4.5, fill: C.YELLOW, opacity: 0 }, svg),
        t0: -1, ang: 0, tile: 0,
      });
    }
    const flash = el('circle', {
      r: 10, fill: '#fff', opacity: 0, cx: DEPTHS[1], cy: BODY.cy,
    }, svg);

    function step(now) {
      const beatAt = parseInt(sec.dataset.at, 10) || 0;
      const sx = DEPTHS[depth];
      // protons: fast approach, decelerating to the stop — the ease IS the
      // physics being illustrated
      beam.forEach((p, i) => {
        if (beatAt < 1) { p.n.setAttribute('opacity', 0); return; }
        if (p.t0 < 0) p.t0 = now + i * 260;
        const k = pmod(now - p.t0, 1900) / 1900;
        const u = 1 - Math.pow(1 - k, 2.6);
        const x = 40 + (sx - 40) * u;
        p.n.setAttribute('cx', x.toFixed(1));
        p.n.setAttribute('cy', BODY.cy);
        p.n.setAttribute('opacity', (k < 0.97 ? 0.9 : 0).toFixed(2));
        if (k > 0.97) flash.setAttribute('opacity', 0.7);
      });
      flash.setAttribute('cx', sx);
      flash.setAttribute('opacity',
        Math.max(0, parseFloat(flash.getAttribute('opacity')) - 0.03).toFixed(2));
      // secondaries: from the stop point back out to the corset
      secs.forEach((s, i) => {
        if (beatAt < 2) { s.n.setAttribute('opacity', 0); return; }
        if (s.t0 < 0) {
          s.t0 = now + i * 420;
          s.tile = Math.floor(rnd() * tiles.length);
        }
        const k = pmod(now - s.t0, 2500) / 2500;
        if (k > 0.55) { s.n.setAttribute('opacity', 0); return; }
        const u = k / 0.55;
        const t = tiles[s.tile];
        const a = Math.PI * (0.62 + s.tile * 0.055);
        const ex = BODY.cx + Math.cos(a) * (BODY.rx + 6);
        const ey = BODY.cy - Math.sin(a) * (BODY.ry + 6);
        s.n.setAttribute('cx', (sx + (ex - sx) * u).toFixed(1));
        s.n.setAttribute('cy', (BODY.cy + (ey - BODY.cy) * u).toFixed(1));
        s.n.setAttribute('opacity', 0.9);
        if (u > 0.96) t.glow = 1;
      });
      tiles.forEach(t => {
        t.glow = Math.max(0, t.glow - 0.02);
        t.node.setAttribute('fill', t.glow > 0.05
          ? 'rgba(240,184,16,' + (0.25 + 0.6 * t.glow).toFixed(2) + ')' : '#16233f');
        if (t.glow > 0.6) t.node.setAttribute('stroke', C.YELLOW);
        else t.node.setAttribute('stroke', C.PALE);
      });
    }

    sec.querySelectorAll('[data-th-act="depth"]').forEach(b =>
      b.addEventListener('click', () => {
        depth = (depth + 1) % DEPTHS.length;
        applyDepth();
      }));

    return { svg: svg, steps: [step] };
  }

  /* ---------- #mouse — two radioactive clocks, one camera ---------------- */
  function buildMouse(host, sec) {
    const W = 1000, H = 560;
    const svg = svgIn(host, W, H);
    const rnd = mulberry32(0x11CE);

    // the mouse, drawn simple: body, head, ears, tail
    const b1 = layer(svg, 1);
    const mg = at(el('g', {}, b1), 0, 0);
    el('path', {
      d: 'M812 250 q90 -10 128 34', fill: 'none',
      stroke: C.PALE, 'stroke-width': 7, 'stroke-linecap': 'round', opacity: .6,
    }, mg);
    el('ellipse', {
      cx: 560, cy: 230, rx: 260, ry: 118,
      fill: 'rgba(157,188,251,.14)', stroke: C.PALE, 'stroke-width': 2.4,
    }, mg);
    el('circle', {
      cx: 268, cy: 208, r: 74,
      fill: 'rgba(157,188,251,.14)', stroke: C.PALE, 'stroke-width': 2.4,
    }, mg);
    el('circle', { cx: 226, cy: 138, r: 30, fill: 'rgba(157,188,251,.20)', stroke: C.PALE, 'stroke-width': 2 }, mg);
    el('circle', { cx: 306, cy: 128, r: 30, fill: 'rgba(157,188,251,.20)', stroke: C.PALE, 'stroke-width': 2 }, mg);
    el('circle', { cx: 214, cy: 214, r: 6, fill: C.PALE }, mg);

    // the two tracers: At-211 in the tumour, Au-198 nanoparticles in the liver
    const AT = { x: 700, y: 250 }, AU = { x: 470, y: 245 };
    el('circle', { cx: AT.x, cy: AT.y, r: 26, fill: 'rgba(232,80,88,.4)' }, b1);
    el('circle', { cx: AU.x, cy: AU.y, r: 30, fill: 'rgba(240,184,16,.35)' }, b1);
    label(b1, AT.x, AT.y + 6, 'At', 24, '#fff');
    label(b1, AU.x, AU.y + 6, 'Au', 24, '#fff');

    /* the two half-life bars. 7.2 h and 2.7 d are the paper's own numbers
       (Koshikawa et al., Fig. 1b) — the whole slide is the contrast. */
    const b3 = layer(svg, 3);
    const BARY = 452, BARW = 300;
    function bar(x, colr, name, t12) {
      el('rect', {
        x: x, y: BARY, width: BARW, height: 24, rx: 12,
        fill: 'rgba(157,188,251,.14)', stroke: 'rgba(157,188,251,.4)', 'stroke-width': 1.4,
      }, b3);
      const fill = el('rect', {
        x: x + 3, y: BARY + 3, width: BARW - 6, height: 18, rx: 9, fill: colr,
      }, b3);
      label(b3, x + BARW / 2, BARY + 60, name + ' · ' + t12, 22, '#fff');
      return fill;
    }
    const atBar = bar(120, C.RED, 'At', '7.2 h');
    const auBar = bar(580, C.YELLOW, 'Au', '2.7 d');
    const clock = el('text', {
      x: 500, y: BARY - 16, 'font-size': 26, class: 'xa-part-label',
      'text-anchor': 'middle', fill: C.PALE,
    }, b3);

    /* the camera, watching both energy windows at once */
    const b2 = layer(svg, 2);
    at(el('g', {}, b2), 0, 0);
    el('rect', {
      x: 400, y: 366, width: 200, height: 46, rx: 10,
      fill: '#16233f', stroke: C.PALE, 'stroke-width': 2,
    }, b2);
    el('circle', { cx: 500, cy: 389, r: 12, fill: 'none', stroke: C.PALE, 'stroke-width': 2.4 }, b2);
    label(b2, 452, 396, '79', 18, C.RED);
    label(b2, 549, 396, '412', 18, C.YELLOW);
    // dashed sightlines from each tracer into the camera
    el('path', {
      d: 'M' + AT.x + ' ' + (AT.y + 24) + ' L520 368', stroke: 'rgba(232,80,88,.5)',
      'stroke-width': 2, 'stroke-dasharray': '5 6', fill: 'none',
    }, b2);
    el('path', {
      d: 'M' + AU.x + ' ' + (AU.y + 28) + ' L480 368', stroke: 'rgba(240,184,16,.5)',
      'stroke-width': 2, 'stroke-dasharray': '5 6', fill: 'none',
    }, b2);

    /* state: hours elapsed. The button adds 12 h; activities follow the real
       half-lives, so two presses (24 h) leave At at 10 % and Au at 77 %. */
    const T12_AT = 7.2, T12_AU = 64.8;      // hours (2.7 days)
    let hours = 0;
    function act(t12) { return Math.pow(2, -hours / t12); }
    function applyTime() {
      atBar.setAttribute('width', Math.max(0, (BARW - 6) * act(T12_AT)).toFixed(1));
      auBar.setAttribute('width', Math.max(0, (BARW - 6) * act(T12_AU)).toFixed(1));
      clock.textContent = 't = ' + hours + ' h';
    }
    applyTime();

    // decay sparkles, rate proportional to remaining activity
    const sparks = [];
    for (let i = 0; i < 10; i++) {
      sparks.push({ n: el('circle', { r: 3.4, opacity: 0 }, svg), t0: -1, at: i % 2 === 0 });
    }
    function step(now) {
      const beatAt = parseInt(sec.dataset.at, 10) || 0;
      sparks.forEach((s, i) => {
        if (beatAt < 1) { s.n.setAttribute('opacity', 0); return; }
        const a = s.at ? act(T12_AT) : act(T12_AU);
        if (s.t0 < 0) {
          if (rnd() > a * 0.5) return;              // fewer decays as it drains
          s.t0 = now + rnd() * 400;
          s.ang = rnd() * Math.PI * 2;
          s.n.setAttribute('fill', s.at ? C.RED : C.YELLOW);
        }
        const k = (now - s.t0) / 900;
        if (k < 0) return;
        if (k >= 1) { s.t0 = -1; s.n.setAttribute('opacity', 0); return; }
        const src = s.at ? AT : AU;
        const rr = 26 + 34 * k;
        s.n.setAttribute('cx', (src.x + Math.cos(s.ang) * rr).toFixed(1));
        s.n.setAttribute('cy', (src.y + Math.sin(s.ang) * rr * 0.7).toFixed(1));
        s.n.setAttribute('opacity', ((1 - k) * Math.min(1, a * 3)).toFixed(2));
        void i;
      });
    }

    sec.querySelectorAll('[data-ms-act="time"]').forEach(b =>
      b.addEventListener('click', () => {
        hours = hours >= 48 ? 0 : hours + 12;
        applyTime();
      }));

    return { svg: svg, steps: [step] };
  }

  /* ---------- #satellite — a sky map, one photon at a time --------------- */
  function buildSatellite(host, sec) {
    const W = 1000, H = 560;
    const svg = svgIn(host, W, H);
    const rnd = mulberry32(0x5A7);

    const b1 = layer(svg, 1);
    // Earth limb, lower left
    el('circle', {
      cx: -60, cy: 830, r: 470,
      fill: 'rgba(56,96,168,.25)', stroke: 'rgba(157,188,251,.5)', 'stroke-width': 3,
    }, b1);
    // the satellite — a small box with panels, like the CAD render beside it
    const SAT = { x: 300, y: 170 };
    const sg = at(el('g', {}, b1), SAT.x, SAT.y);
    el('rect', { x: -26, y: -20, width: 52, height: 40, rx: 5, fill: '#16233f', stroke: C.PALE, 'stroke-width': 2.4 }, sg);
    el('rect', { x: -78, y: -13, width: 44, height: 26, rx: 3, fill: 'rgba(56,96,168,.5)', stroke: C.PALE, 'stroke-width': 1.6 }, sg);
    el('rect', { x: 34, y: -13, width: 44, height: 26, rx: 3, fill: 'rgba(56,96,168,.5)', stroke: C.PALE, 'stroke-width': 1.6 }, sg);
    el('circle', { cx: 0, cy: -2, r: 9, fill: 'none', stroke: C.YELLOW, 'stroke-width': 2 }, sg);
    // the source: a burst far away, top right
    const SRC = { x: 850, y: 80 };
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2;
      el('line', {
        x1: SRC.x + Math.cos(a) * 10, y1: SRC.y + Math.sin(a) * 10,
        x2: SRC.x + Math.cos(a) * 22, y2: SRC.y + Math.sin(a) * 22,
        stroke: C.YELLOW, 'stroke-width': 2.6, 'stroke-linecap': 'round',
      }, b1);
    }
    el('circle', { cx: SRC.x, cy: SRC.y, r: 6, fill: C.YELLOW }, b1);

    // the sky-map panel: dots accumulate, the error circle tightens
    const b2 = layer(svg, 2);
    const MAP = { x: 560, y: 250, w: 330, h: 260 };
    el('rect', {
      x: MAP.x, y: MAP.y, width: MAP.w, height: MAP.h, rx: 12,
      fill: 'rgba(3,20,32,.55)', stroke: C.PALE, 'stroke-width': 2,
    }, b2);
    const dotsG = el('g', {}, b2);
    const errC = el('circle', {
      cx: MAP.x + MAP.w * 0.62, cy: MAP.y + MAP.h * 0.42, r: 90,
      fill: 'none', stroke: C.YELLOW, 'stroke-width': 2.2, 'stroke-dasharray': '6 5',
    }, b2);
    const nLab = el('text', {
      x: MAP.x + 12, y: MAP.y + MAP.h - 12, 'font-size': 20,
      class: 'xa-part-label', 'text-anchor': 'start', fill: C.PALE,
    }, b2);

    const CTR = { x: MAP.x + MAP.w * 0.62, y: MAP.y + MAP.h * 0.42 };
    let n = 0;
    const MAXDOTS = 340;
    function addDot() {
      n++;
      if (n <= MAXDOTS) {
        // fixed per-photon error; the LOCALISATION tightens as 1/sqrt(N)
        const a = rnd() * Math.PI * 2, r = Math.abs(gauss()) * 46;
        el('circle', {
          cx: (CTR.x + Math.cos(a) * r).toFixed(1),
          cy: (CTR.y + Math.sin(a) * r * 0.8).toFixed(1),
          r: 2.6, fill: C.YELLOW, opacity: .5,
        }, dotsG);
      }
      const rr = Math.max(10, 90 / Math.sqrt(Math.max(1, n / 4)));
      errC.setAttribute('r', rr.toFixed(1));
      nLab.textContent = 'N = ' + n;
    }
    function gauss() {
      return (rnd() + rnd() + rnd() + rnd() - 2) / 1;
    }

    // photons in flight from the source to the satellite
    const phots = [];
    for (let i = 0; i < 4; i++) {
      phots.push({ n: el('circle', { r: 5, fill: C.YELLOW, opacity: 0 }, svg), t0: -1 });
    }
    function step(now) {
      const beatAt = parseInt(sec.dataset.at, 10) || 0;
      phots.forEach((p, i) => {
        if (beatAt < 1) { p.n.setAttribute('opacity', 0); return; }
        if (p.t0 < 0) p.t0 = now + i * 700;
        const k = pmod(now - p.t0, 2100) / 2100;
        const u = k / 0.82;
        if (u >= 1) {
          if (!p.done) { p.done = true; if (beatAt >= 2) addDot(); }
          p.n.setAttribute('opacity', 0);
          if (k > 0.98) p.done = false;
          return;
        }
        p.n.setAttribute('cx', (SRC.x + (SAT.x + 6 - SRC.x) * u).toFixed(1));
        p.n.setAttribute('cy', (SRC.y + (SAT.y - 8 - SRC.y) * u).toFixed(1));
        p.n.setAttribute('opacity', 0.9);
      });
    }

    sec.querySelectorAll('[data-sat-act="more"]').forEach(b =>
      b.addEventListener('click', () => {
        for (let i = 0; i < 40; i++) addDot();
      }));

    // the printed frame carries a converged map
    function settleForStatic() {
      for (let i = 0; i < 200; i++) addDot();
    }

    return { svg: svg, steps: [step], settle: settleForStatic };
  }

  /* ---------- #muography — muons drawn ONTO the keyvisual ----------------
     The city cross-section artwork already says everything except that the
     measurement is CONTINUOUS — so the overlay animates fresh muons along the
     lanes the artwork itself draws. Lane endpoints were MEASURED by scanning
     the image for its cyan track pixels (see README), in the 1000x869 frame
     of the cropped keyvisual; the <img> uses object-fit:contain and the SVG
     the same aspect, so the letterboxes coincide and the lanes line up. */
  function buildMuography(host, sec) {
    const W = 1000, H = 869;
    const svg = svgIn(host, W, H);

    const LANES = [
      { x1: 219, y1: 87, x2: 152, y2: 417, hit: false },   // ends at the surface
      { x1: 600, y1: 26, x2: 536, y2: 348, hit: false },   // ends at a rooftop
      { x1: 868, y1: 174, x2: 730, y2: 626, hit: true },   // into the robot
      { x1: 646, y1: 348, x2: 730, y2: 626, hit: true },   // into the robot
    ];
    const beads = LANES.map((L, i) => ({
      L: L,
      n: el('line', {
        stroke: '#8ff6ff', 'stroke-width': 7, 'stroke-linecap': 'round',
        opacity: 0,
      }, svg),
      off: i * 0.27,
    }));
    const pulse = el('circle', {
      cx: 730, cy: 626, r: 12, fill: 'none', stroke: '#8ff6ff',
      'stroke-width': 3, opacity: 0,
    }, svg);

    // the density window the artwork reveals: beat 3 draws the eye to it
    const b3 = layer(svg, 3);
    const win = el('rect', {
      x: 596, y: 430, width: 190, height: 186, rx: 10,
      fill: 'none', stroke: C.YELLOW, 'stroke-width': 3.2,
    }, b3);

    function step(now) {
      const beatAt = parseInt(sec.dataset.at, 10) || 0;
      beads.forEach(b => {
        if (beatAt < 2) { b.n.setAttribute('opacity', 0); return; }
        const k = ((now / 1600) + b.off) % 1;
        const L = b.L;
        const x = L.x1 + (L.x2 - L.x1) * k, y = L.y1 + (L.y2 - L.y1) * k;
        const dx = (L.x2 - L.x1), dy = (L.y2 - L.y1);
        const m = Math.hypot(dx, dy), s = 34 / m;
        b.n.setAttribute('x1', (x - dx * s).toFixed(1));
        b.n.setAttribute('y1', (y - dy * s).toFixed(1));
        b.n.setAttribute('x2', x.toFixed(1));
        b.n.setAttribute('y2', y.toFixed(1));
        b.n.setAttribute('opacity', (0.9 * Math.sin(Math.PI * k)).toFixed(2));
        if (L.hit && k > 0.96) pulse.setAttribute('opacity', 0.9);
      });
      pulse.setAttribute('opacity',
        Math.max(0, parseFloat(pulse.getAttribute('opacity')) - 0.02).toFixed(2));
      const pr = 12 + (1 - parseFloat(pulse.getAttribute('opacity'))) * 16;
      pulse.setAttribute('r', pr.toFixed(1));
      if (parseInt(sec.dataset.at, 10) >= 3) {
        win.setAttribute('opacity', (0.55 + 0.35 * Math.sin(now / 420)).toFixed(2));
      }
    }

    return { svg: svg, steps: [step] };
  }

  /* ---------- run ---------- */
  const BUILD = {
    antihydrogen: buildAntihydrogen,
    muonium: buildMuonium,
    francium: buildFrancium,
    neutron: buildNeutron,
    therapy: buildTherapy,
    mouse: buildMouse,
    satellite: buildSatellite,
    muography: buildMuography,
  };

  window.EXPERIMENTS = {
    init() {
      Object.keys(BUILD).forEach(id => {
        const sec = document.getElementById(id);
        if (!sec) return;
        const host = sec.querySelector('.rart');
        if (!host) return;

        // the interdisciplinary builders take the section too: their ticks
        // read data-at for beat-dependent BEHAVIOUR, not just reveals
        const built = BUILD[id](host, sec);
        const svg = built.svg || built;
        const steps = built.steps || [];
        const layers = Array.from(svg.querySelectorAll('.xb'));

        function applyBeat(n) {
          layers.forEach(g => {
            const a = parseInt(g.dataset.at, 10) || 0;
            const u = g.dataset.until === undefined
              ? Infinity : parseInt(g.dataset.until, 10);
            g.classList.toggle('on', n >= a && n < u);
          });
        }

        sec.addEventListener('deck:step', ev => applyBeat(ev.detail.at));
        // steps.js has already filled every section under ?static, and it loads
        // first — so read data-at rather than waiting for an event that has been
        // and gone. Same reasoning as symmetry.js:316.
        applyBeat(parseInt(sec.dataset.at, 10) || 0);

        if (!steps.length) return;
        if (STATIC) {
          // one fixed frame; a builder with extra accumulated state to show
          // (the satellite's converged sky map) settles it first
          if (built.settle) built.settle();
          steps.forEach(s => s(1400));
          return;
        }
        const key = 'exp-' + id;
        const io = new IntersectionObserver(ents => {
          ents.forEach(en => {
            if (en.isIntersecting) {
              window.TICKER.add(key, (dt, now) => steps.forEach(s => s(now)));
            } else {
              window.TICKER.remove(key);
            }
          });
        }, { threshold: 0.25 });
        io.observe(sec);
      });
    },
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => window.EXPERIMENTS.init());
  } else {
    window.EXPERIMENTS.init();
  }
})();

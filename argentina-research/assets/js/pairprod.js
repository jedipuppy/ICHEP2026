/* ============================================================
 * pairprod.js — #positron and #pairprod: where antimatter came from,
 *               and where it comes from now
 *
 * The deck used to go straight from #universe ("everything should have
 * annihilated, and here we are") to #antiparticle ("same mass, opposite
 * charge, opposite spin"). Nothing in between said HOW anyone knows. Two
 * slides fill that in, and they are deliberately one historical pair:
 *
 *   #positron   Dirac wrote a second solution in 1928; Anderson photographed
 *               it in 1932. The argument is entirely in the picture — one
 *               track, one lead plate, and which side of it the track bends
 *               harder on.
 *   #pairprod   And now nobody waits for a cosmic ray. Put enough energy in
 *               one place and a pair appears; the bill is 2mc², always.
 *
 * They also collect the title slide. herofx.js draws two arcs of opposite
 * curvature springing from one point and says in its own header that this is
 * how antimatter was found — until now that picture was never referred to
 * again.
 *
 * ── THE ENERGY AXIS ON #pairprod, AND WHY IT SAYS "AVAILABLE" ───────────────
 *
 * The dial is the energy AVAILABLE TO MAKE MASS, not a beam energy, and the
 * two marks on it are simply 2mc²:
 *
 *     e⁺e⁻    2 m_e c² = 1.022 MeV
 *     p p̄     2 m_p c² = 1.876 GeV
 *
 * That is the lesson in one line — the price is the mass, twice, because
 * charge and baryon number are conserved and nothing is ever made alone.
 *
 * Reading the dial as a BEAM energy instead would have been a mess. 1.022 MeV
 * is the threshold for a photon converting in the field of a nucleus; for
 * protons on a fixed target the same e⁺e⁻ pair costs 4 m_e c² = 2.04 MeV of
 * beam kinetic energy, and the antiproton costs 6 m_p c² = 5.63 GeV rather
 * than 1.88 GeV — because most of a fixed-target beam's energy goes into
 * moving the centre of mass rather than into making anything. Two different
 * conversion factors on one axis, and the 1.022 MeV everyone has heard of
 * would not even appear on it.
 *
 * So the axis stays honest and simple, and the fixed-target arithmetic goes
 * where it means something: beat 4's copy, which is why the Bevatron was built
 * at 6.2 GeV in 1955. See README.md.
 *
 * ── COLOUR ─────────────────────────────────────────────────────────────────
 *
 * Matter BLUE, antimatter RED — universe.js's code, which the audience met one
 * slide earlier when six pairs walked into each other. NOT symmetry.js's
 * per-species code (where a matter proton is red and p̄ is grey); that one
 * earns its keep three slides later, where an electron and a proton share a
 * frame. Here they never do, so the code that says "these two are opposites"
 * wins.
 *
 * ── HOW IT RUNS ────────────────────────────────────────────────────────────
 *
 * Same contracts as the rest of the deck. Groups tagged data-at/data-until get
 * .on from applyBeat, which is ABSOLUTE — it renders beat n from scratch, so
 * stepping back and ?static land in the same place. Motion rides window.TICKER
 * and stops off-screen. Under ?static one frame is composed and nothing is
 * scheduled, which is what the PDF exporter shoots.
 *
 * The controls are <button>s, which is the only thing steps.js's
 * click-to-advance skips, and neither is a second beat machine: the ghost
 * track is one boolean and the dial is one integer.
 * ============================================================ */
(function () {
  'use strict';

  if (!window.XCHAR) { console.error('pairprod.js: chars.js must load first'); return; }
  const { el, disc, glow, C } = window.XCHAR;

  const STATIC = /[?&](static|noanim)/.test(location.search)
    || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- small shared vocabulary ----------
     The same helpers experiments.js opens with. Copied rather than pulled into
     chars.js: that file is a drawing vocabulary hand-synced into
     argentina/assets/js/exotic.js, and every export added there is a tax on a
     deck that is finished and shipping (chars.js:339-344). */

  function svgIn(host, w, h) {
    host.textContent = '';
    return el('svg', {
      viewBox: '0 0 ' + w + ' ' + h, preserveAspectRatio: 'xMidYMid meet',
      'aria-hidden': 'true', focusable: 'false', class: 'pp-svg',
    }, host);
  }

  /* A group that belongs to a beat: `at` is when it appears, `until` when it
     goes away again. applyBeat owns .on here, so these must never also carry
     data-step — the trap universe.js documents for .uann. */
  function layer(parent, at, until) {
    const g = el('g', { class: 'xb' }, parent);
    g.dataset.at = String(at);
    if (until !== undefined) g.dataset.until = String(until);
    return g;
  }

  /* `anchor` goes in the STYLE, not in the attribute. .xa-part-label sets
     text-anchor: middle in CSS (intro.css:517-523), and a CSS declaration beats
     a presentation attribute — so `text-anchor="end"` is silently ignored, and
     every off-centre label lands on top of its neighbour. Found the hard way:
     the first cut of the Dirac line rendered as "E =±m c" with the ± buried
     under the m. */
  function label(parent, x, y, s, size, fill, anchor) {
    const t = el('text', {
      x: x, y: y, 'font-size': size, class: 'xa-part-label', fill: fill || '#fff',
    }, parent);
    if (anchor) t.style.textAnchor = anchor;
    t.textContent = s;
    return t;
  }

  /* One <text> laid out by the browser instead of by hand — the only sane way
     to set an equation, since nothing here knows how wide a glyph is. */
  function textRun(parent, x, y, size, parts) {
    const t = el('text', {
      x: x, y: y, 'font-size': size, class: 'xa-part-label', fill: '#fff',
    }, parent);
    parts.forEach(p => {
      const s = el('tspan', p[1] || {}, t);
      s.textContent = p[0];
    });
    return t;
  }

  /* A symbol wearing the antimatter overline — p̄. A real line, for the reason
     chars.js gives: the bundled Fredoka carries no combining macron. */
  function barred(parent, x, y, s, size, fill) {
    const t = label(parent, x, y, s, size, fill);
    const w = size * 0.28;
    el('line', {
      x1: x - w, y1: y - size * 0.46, x2: x + w, y2: y - size * 0.46,
      stroke: fill || '#fff', 'stroke-width': size * 0.09, 'stroke-linecap': 'round',
    }, parent);
    return t;
  }

  /* ---------- a track, integrated the way a charged one really bends --------
     Short straight steps joined nose to tail, turning by kappa per unit length.
     Same idea as herofx.js:64-76, which does it on a canvas: constant kappa is
     a circle of radius 1/kappa, which is what a particle of fixed momentum does
     in a uniform field. Less momentum means a bigger kappa, and that — not the
     direction of the bend — is the entire argument of #positron.

     `stop(x, y, i)` ends the walk; it is how a segment knows it has reached the
     lead plate or the wall of the chamber. */
  function walk(o) {
    const pts = [];
    let x = o.x, y = o.y, a = o.th;
    const ds = o.ds || 3;
    for (let i = 0; i <= (o.max || 400); i++) {
      pts.push([x, y]);
      if (o.stop && o.stop(x, y, i)) break;
      a += o.k * ds;
      x += Math.cos(a) * ds;
      y += Math.sin(a) * ds;
    }
    return { pts: pts, x: x, y: y, th: a };
  }

  function pathOf(pts, upto) {
    const n = Math.max(2, Math.min(pts.length, upto === undefined ? pts.length : upto));
    let d = 'M' + pts[0][0].toFixed(1) + ',' + pts[0][1].toFixed(1);
    for (let i = 1; i < n; i++) d += ' L' + pts[i][0].toFixed(1) + ',' + pts[i][1].toFixed(1);
    return d;
  }

  /* A chevron sitting ON the track, pointing the way the particle went. Same
     grammar chars.js uses for its spin curl: a head that terminates the line it
     rides is the only kind that reads as a direction. */
  function chevron(parent, pts, frac, size, fill) {
    const i = Math.max(1, Math.min(pts.length - 1, Math.round(pts.length * frac)));
    const p = pts[i], q = pts[i - 1];
    const m = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1;
    const ux = (p[0] - q[0]) / m, uy = (p[1] - q[1]) / m;
    const s = 0.545, c = 0.839;             // 33° spread, as in chars.js
    el('path', {
      d: 'M' + (p[0] - size * (ux * c - uy * s)).toFixed(1) + ','
        + (p[1] - size * (uy * c + ux * s)).toFixed(1)
        + ' L' + p[0].toFixed(1) + ',' + p[1].toFixed(1)
        + ' L' + (p[0] - size * (ux * c + uy * s)).toFixed(1) + ','
        + (p[1] - size * (uy * c - ux * s)).toFixed(1),
      fill: 'none', stroke: fill, 'stroke-width': size * 0.4,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round',
    }, parent);
  }

  function put(parent, x, y) {
    return el('g', { transform: 'translate(' + x.toFixed(1) + ',' + y.toFixed(1) + ')' }, parent);
  }

  /* The rail's numbers are drawn INTO the svg, so they never pass through the
     data-t path that translates everything else — and this deck is PROJECTED IN
     SPANISH, where the decimal separator is a comma. Left alone, "1.022 MeV"
     reads as 1022 MeV to the room the slide was made for. cpviol.js meets the
     same wall with its counters and answers it the same way, via
     window.CONTENT.LANG (which lang.js sets at parse time, above this file). */
  function num(s) {
    const l = (window.CONTENT && window.CONTENT.LANG) || 'en';
    return l === 'es' ? s.replace('.', ',') : s;
  }

  /* ══════════════════════════════════════════════════════════════════════════
   * #positron — one photograph, and the three things it proves
   *
   * THE GEOMETRY IS THE ARGUMENT, so it is built rather than eyeballed. One
   * track enters the chamber from below, crosses a 6 mm lead plate and leaves
   * through the top. Both halves bend the SAME way — one charge, one field —
   * but the upper half bends HARDER, so it carries less momentum, so the plate
   * took energy from it, so it was travelling UPWARD. Only once the direction
   * of travel is settled does the sense of the bend mean a sign of charge.
   *
   * Anderson's own numbers: 63 MeV below the plate, 23 MeV above it, in
   * 15 000 gauss. The two radii here are in that ratio (620 : 230 ≈ 63 : 23),
   * so the picture is a scale statement rather than a gesture.
   * ═══════════════════════════════════════════════════════════════════════ */

  const POS = {
    W: 1000, H: 700,
    CX: 500, CY: 350, R: 300,      // the chamber
    PLATE_Y: 336, PLATE_H: 28,     // the lead plate, centred on CY
    ENTRY: [380, 625],             // on the chamber wall, lower left
    TH: -Math.PI / 2 + 0.30,       // heading on the way in: up, leaning right
    R_LOW: 620,                    // 63 MeV
    R_HIGH: 230,                   // 23 MeV — same charge, less momentum
    GROW: 1500,                    // ms for the track to draw itself
    GHOST_GROW: 1000,
  };

  /* Both halves of one particle's path. `sign` mirrors the sense of the bend,
     which is the only difference between the positron that was photographed and
     the electron that was not. */
  function positronTrack(sign) {
    const inside = (x, y) => Math.hypot(x - POS.CX, y - POS.CY) < POS.R;
    const lower = walk({
      x: POS.ENTRY[0], y: POS.ENTRY[1], th: POS.TH, k: sign / POS.R_LOW,
      ds: 2.5, max: 300,
      stop: (x, y) => y <= POS.PLATE_Y + POS.PLATE_H,
    });
    const upper = walk({
      x: lower.x, y: lower.y, th: lower.th, k: sign / POS.R_HIGH,
      ds: 2.5, max: 300,
      stop: (x, y, i) => i > 4 && !inside(x, y),
    });
    return {
      lower: lower.pts, upper: upper.pts,
      pts: lower.pts.concat(upper.pts),
      end: [upper.x, upper.y],
    };
  }

  function buildPositron(host, sec) {
    const svg = svgIn(host, POS.W, POS.H);

    /* ---- beat 1: the prediction, and nothing else on the stage ----
       Symbols and numbers only, like every other <text> in this deck — the
       sentence explaining it is in .rbeats under a data-t key. For a particle
       at rest Dirac's equation gives E = ±mc², and the ± is the whole content:
       one equation, two solutions, and only one of them had been seen.

       This layer is transient (until beat 2), so the exported PDF carries the
       chamber rather than the algebra. Same call README.md records for
       #universe's beat 3; the copy and the citation survive either way. */
    const eq = layer(svg, 1, 2);
    textRun(eq, 500, 290, 64, [
      ['E = '], ['±', { fill: C.YELLOW }], [' mc'],
      ['2', { 'font-size': 38, dy: -24 }],
    ]);
    // the two branches, in the deck's own particle vocabulary
    label(eq, 325, 440, '+', 46, C.YELLOW);
    disc(put(eq, 415, 440), { r: 42, fill: C.BLUE, label: 'e', sup: '−' });
    label(eq, 565, 440, '−', 46, C.YELLOW);
    disc(put(eq, 655, 440), { r: 42, fill: C.RED, label: '?' });

    /* ---- beat 2: the chamber, the plate, and the track ---- */
    const cham = layer(svg, 2);
    el('circle', {
      cx: POS.CX, cy: POS.CY, r: POS.R,
      fill: 'rgba(56,96,168,.14)', stroke: C.PALE, 'stroke-width': 2.4,
    }, cham);

    /* the field, into the page — the reason anything bends at all. Placed in
       the four pockets both tracks leave empty: the top of the chamber, the
       lower left beyond the ghost, and the whole bottom right. */
    [[500, 120], [280, 520], [620, 560], [700, 430]].forEach(p => {
      el('circle', {
        cx: p[0], cy: p[1], r: 12, fill: 'none',
        stroke: 'rgba(157,188,251,.5)', 'stroke-width': 2,
      }, cham);
      el('path', {
        d: 'M' + (p[0] - 8.5) + ' ' + (p[1] - 8.5) + ' l17 17'
          + 'M' + (p[0] + 8.5) + ' ' + (p[1] - 8.5) + ' l-17 17',
        stroke: 'rgba(157,188,251,.5)', 'stroke-width': 2, 'stroke-linecap': 'round',
      }, cham);
    });
    label(cham, 448, 120, 'B', 34, C.PALE);

    // the lead plate: the clock in the picture
    el('rect', {
      x: POS.CX - POS.R + 2, y: POS.PLATE_Y, width: (POS.R - 2) * 2, height: POS.PLATE_H,
      rx: 5, fill: 'rgba(157,188,251,.45)', stroke: C.PALE, 'stroke-width': 1.6,
    }, cham);
    label(cham, 292, POS.PLATE_Y + POS.PLATE_H / 2, 'Pb  6 mm', 24, '#16233f');

    const real = positronTrack(1);
    const ghost = positronTrack(-1);

    const trk = glow(el('g', {}, cham), { fill: C.RED, core: '#ffd9dc', width: 5 });
    trk.d(pathOf(real.pts));
    trk.alpha(0);

    /* ---- beat 3: what the two curvatures say ----
       Two chevrons and two numbers, and nothing else. A dashed circle on each
       half was drawn first, to make the two radii literal — but 620 units is
       most of the frame, so it crossed the picture as a long shallow arc and
       read as a second track, and 230 dangled out of the bottom right with
       nothing attached to it. The tracks already say it: the lower half is
       nearly straight and the upper half hooks right over. */
    const rad = layer(svg, 3);
    chevron(rad, real.lower, 0.62, 21, C.YELLOW);
    chevron(rad, real.upper, 0.5, 21, C.YELLOW);
    label(rad, 296, 452, '63 MeV', 28, C.YELLOW);
    label(rad, 706, 212, '23 MeV', 28, C.YELLOW);

    /* ---- beat 4: the electron that would have gone the other way ----
       NOT an .xb layer: the button owns this one, and applyBeat must not own it
       too. Two owners of one class fight — the trap universe.js documents. */
    const ghostG = el('g', { class: 'ppghost' }, svg);
    const gtrk = glow(ghostG, { fill: C.BLUE, core: '#cfe0ff', width: 4 });
    gtrk.d(pathOf(ghost.pts));
    gtrk.alpha(0);
    disc(put(ghostG, ghost.end[0], ghost.end[1]),
      { r: 26, fill: C.BLUE, label: 'e', sup: '−' });

    /* ---- beat 5: the identification ---- */
    const named = layer(svg, 5);
    disc(put(named, real.end[0], real.end[1]),
      { r: 28, fill: C.RED, label: 'e', sup: '+' });

    /* ---- state ----
       `on` is one boolean. Entering beat 4 raises it once, so the slide still
       makes its argument if nobody touches the control; from beat 5 onwards
       whatever the presenter last chose stands. */
    let on = false, shown = -1, drawT0 = 0, ghostT0 = 0;
    const ID = 'pp-positron';

    function frame(now) {
      if (drawT0) {
        const t = Math.min(1, (now - drawT0) / POS.GROW);
        trk.d(pathOf(real.pts, Math.round((1 - Math.pow(1 - t, 2)) * real.pts.length)));
        trk.alpha(1);
        if (t >= 1) drawT0 = 0;
      }
      if (ghostT0) {
        const t = Math.min(1, (now - ghostT0) / POS.GHOST_GROW);
        gtrk.d(pathOf(ghost.pts, Math.round((1 - Math.pow(1 - t, 2)) * ghost.pts.length)));
        gtrk.alpha(.95);
        if (t >= 1) ghostT0 = 0;
      }
      if (!drawT0 && !ghostT0) window.TICKER.remove(ID);
    }

    function run() {
      if (STATIC) return;
      window.TICKER.add(ID, (dt, now) => frame(now));
    }

    function paintGhost(animate) {
      ghostG.classList.toggle('on', on);
      sec.querySelectorAll('[data-po-act="ghost"]').forEach(b =>
        b.classList.toggle('is-on', on));
      if (!on) { gtrk.alpha(0); ghostT0 = 0; return; }
      if (STATIC || !animate) { gtrk.d(pathOf(ghost.pts)); gtrk.alpha(.95); return; }
      ghostT0 = performance.now();
      run();
    }

    function applyBeat(n) {
      if (n >= 2) {
        if (STATIC) { trk.d(pathOf(real.pts)); trk.alpha(1); }
        else if (shown < 2) { drawT0 = performance.now(); run(); }
      } else {
        trk.alpha(0);
        drawT0 = 0;
      }
      if (n < 4) on = false;
      else if (shown < 4) on = true;
      paintGhost(shown >= 0 && shown < 4);
      shown = n;
    }

    sec.querySelectorAll('[data-po-act="ghost"]').forEach(b =>
      b.addEventListener('click', () => { on = !on; paintGhost(true); }));

    return {
      svg: svg, applyBeat: applyBeat,
      stop() { window.TICKER.remove(ID); },
    };
  }

  /* ══════════════════════════════════════════════════════════════════════════
   * #pairprod — the dial
   *
   * Beam in, target, and whatever the available energy can pay for. The rail
   * underneath is logarithmic because the two prices are three and a half
   * decades apart, and a linear axis would put the electron pair on the zero.
   * ═══════════════════════════════════════════════════════════════════════ */

  /* Measured, not guessed: the event has to SPAN the frame. The first cut put
     the vertex at x 380 with short steep arcs, and the whole picture sat in the
     upper left of a box whose bottom third is a rail running the full width —
     so the top right was a void the size of the drawing itself. The arcs are
     now flatter and half again as long, and the vertex moved right, so the
     event reaches x 780 and the two halves of the stage carry the same width. */
  const PP = {
    W: 1000, H: 700,
    VX: 450, VY: 225,              // the interaction point
    BX0: 90, BX1: 910, BY: 530,    // the energy rail
    E0: 0.1, E1: 10000,            // MeV — five decades
    SHOT: 1600,                    // ms per beam pulse
  };

  /* MeV. The names are display strings, so the slide never does unit
     arithmetic in front of anyone. */
  const RUNGS = [
    { e: 0.3, s: '0.3 MeV' },
    { e: 1.5, s: '1.5 MeV' },
    { e: 100, s: '100 MeV' },
    { e: 1000, s: '1 GeV' },
    { e: 3000, s: '3 GeV' },
  ];
  const TH_E = 1.022;               // 2 m_e c²
  const TH_P = 1876;                // 2 m_p c²

  function xOfE(e) {
    const t = (Math.log(e) - Math.log(PP.E0)) / (Math.log(PP.E1) - Math.log(PP.E0));
    return PP.BX0 + (PP.BX1 - PP.BX0) * Math.max(0, Math.min(1, t));
  }

  function buildPairprod(host, sec) {
    const svg = svgIn(host, PP.W, PP.H);

    /* ---- beat 1: the beam and the target ---- */
    const beam = layer(svg, 1);
    el('line', {
      x1: 40, y1: PP.VY, x2: PP.VX - 40, y2: PP.VY,
      stroke: 'rgba(157,188,251,.34)', 'stroke-width': 3,
      'stroke-dasharray': '2 11', 'stroke-linecap': 'round',
    }, beam);
    /* the target, drawn as nucleons rather than named: the picture then works
       both for something converting in the field of a nucleus and for two
       protons hitting each other */
    [[0, 0], [-16, -10], [16, -10], [-16, 10], [16, 10], [0, -20], [0, 20]].forEach(o => {
      el('circle', {
        cx: PP.VX + o[0], cy: PP.VY + o[1], r: 12,
        fill: 'rgba(141,154,184,.85)', stroke: 'rgba(255,255,255,.38)', 'stroke-width': 1.4,
      }, beam);
    });

    const pulses = [0, 1, 2].map(() => el('circle', {
      r: 8, cx: 40, cy: PP.VY, fill: C.YELLOW, opacity: 0,
    }, beam));
    const flash = el('circle', {
      cx: PP.VX, cy: PP.VY, r: 0, fill: '#fff', opacity: 0,
    }, beam);

    /* the outgoing pair: two arcs of OPPOSITE curvature out of one point, which
       is the title slide's picture and Anderson's photograph in one glyph */
    const out = el('g', { opacity: 0 }, beam);
    const arcs = [-1, 1].map(sign => {
      const w = walk({
        x: PP.VX + 22, y: PP.VY, th: sign * 0.24, k: sign / 650, ds: 3, max: 118,
      });
      const g = glow(out, {
        fill: sign < 0 ? C.BLUE : C.RED,
        core: sign < 0 ? '#cfe0ff' : '#ffd9dc', width: 5,
      });
      g.d(pathOf(w.pts));
      return {
        w: w, g: g, head: el('g', { opacity: 0 }, out),
        fill: sign < 0 ? C.BLUE : C.RED, anti: sign > 0,
      };
    });

    /* ---- beat 2: the rail, and the first price on it ---- */
    const dial = layer(svg, 2);
    el('rect', {
      x: PP.BX0, y: PP.BY - 9, width: PP.BX1 - PP.BX0, height: 18, rx: 9,
      fill: 'rgba(157,188,251,.16)', stroke: 'rgba(157,188,251,.4)', 'stroke-width': 1.4,
    }, dial);
    const fill = el('rect', {
      x: PP.BX0 + 3, y: PP.BY - 6, width: 0, height: 12, rx: 6, fill: C.YELLOW,
    }, dial);
    const pointer = el('g', {}, dial);
    el('path', { d: 'M0,-15 L14,-36 L-14,-36 Z', fill: '#fff' }, pointer);
    const readout = label(pointer, 0, -58, num(RUNGS[0].s), 32, '#fff');

    /* Each price is a tick, the pair it buys, and what it costs. All three are
       symbols, numbers and units — the sentence is in .rbeats. */
    function mark(parent, e, sym, cost, anti) {
      const x = xOfE(e);
      el('line', {
        x1: x, y1: PP.BY - 26, x2: x, y2: PP.BY + 28,
        stroke: C.PALE, 'stroke-width': 3, 'stroke-linecap': 'round',
      }, parent);
      label(parent, x - 22, PP.BY + 58, sym[0], 30, C.PALE);
      if (anti) barred(parent, x + 22, PP.BY + 58, sym[1], 30, C.PALE);
      else label(parent, x + 22, PP.BY + 58, sym[1], 30, C.PALE);
      label(parent, x, PP.BY + 100, num(cost), 27, C.PALE);
    }
    mark(dial, TH_E, ['e−', 'e+'], '1.022 MeV', false);

    /* ---- beat 4: the second price, three and a half decades along ---- */
    mark(layer(svg, 4), TH_P, ['p', 'p'], '1.88 GeV', true);

    /* ---- state: one integer ----
       t0 starts at -1, not 0: `if (!t0) t0 = now` would swallow a phase of
       zero, which is exactly what staticFrame sets — the first cut of the PDF
       frame came out with the beam still in flight and no pair at all. */
    let rung = 0, t0 = -1;
    const ID = 'pp-pairprod';
    const says = Array.from(sec.querySelectorAll('[data-pp-say]'));

    function product() {
      const e = RUNGS[rung].e;
      return e >= TH_P ? 'p' : e >= TH_E ? 'e' : '';
    }

    function paintDial() {
      const r = RUNGS[rung], x = xOfE(r.e), p = product();
      fill.setAttribute('width', Math.max(0, x - PP.BX0 - 3).toFixed(1));
      pointer.setAttribute('transform', 'translate(' + x.toFixed(1) + ',' + PP.BY + ')');
      readout.textContent = num(r.s);
      readout.setAttribute('fill', p ? C.YELLOW : '#fff');
      // the verdict is a SENTENCE, so it lives in the DOM with a data-t key and
      // this only chooses which one is up — the same thing #universe does with
      // its one line of narration
      says.forEach(s => s.classList.toggle('on', s.dataset.ppSay === (p || 'no')));

      /* The heads are rebuilt rather than recoloured: e⁺ and p̄ are different
         characters, and cross-fading one into the other reads as a rendering
         fault. Same call symmetry.js's animateIn makes at its midpoint. */
      arcs.forEach(a => {
        a.head.textContent = '';
        if (!p) return;
        disc(a.head, {
          r: 27, fill: a.fill,
          label: p === 'p' ? 'p' : 'e',
          sup: p === 'p' ? '' : (a.anti ? '+' : '−'),
          bar: p === 'p' && a.anti,
        });
      });
    }

    /* One pulse: in, flash, and out — or in, flash, and nothing at all, which
       is the whole point of the beats below threshold. */
    function frame(now) {
      if (t0 < 0) t0 = now;
      const k = ((now - t0) % PP.SHOT) / PP.SHOT;
      const outK = Math.max(0, (k - 0.5) / 0.5);

      pulses.forEach((n, i) => {
        const kk = (Math.min(1, k / 0.5) + i * 0.13) % 1;
        n.setAttribute('cx', (40 + (PP.VX - 40 - 34) * kk).toFixed(1));
        n.setAttribute('opacity', (k < 0.5 ? 0.9 : 0).toFixed(2));
      });
      const fl = k >= 0.46 && k < 0.74 ? Math.sin(Math.PI * (k - 0.46) / 0.28) : 0;
      flash.setAttribute('r', (12 + 42 * fl).toFixed(1));
      flash.setAttribute('opacity', (0.85 * fl).toFixed(3));

      if (!product() || outK <= 0) { out.setAttribute('opacity', 0); return; }
      // it fades as it leaves, so the next pulse arrives on a clean frame
      out.setAttribute('opacity', (1 - 0.55 * Math.pow(outK, 3)).toFixed(3));
      arcs.forEach(a => {
        const e = 1 - Math.pow(1 - outK, 2);
        const upto = Math.max(2, Math.round(e * a.w.pts.length));
        a.g.d(pathOf(a.w.pts, upto));
        a.g.alpha(1);
        const p = a.w.pts[upto - 1];
        a.head.setAttribute('transform',
          'translate(' + p[0].toFixed(1) + ',' + p[1].toFixed(1) + ')');
        a.head.setAttribute('opacity', outK > 0.22 ? 1 : 0);
      });
    }

    /* One composed frame for ?static, and it is COMPOSED rather than sampled:
       at any single phase the beam and the pair are never both on screen —
       that is the animation's whole grammar, one then the other. So the pair is
       drawn 84 % of the way out and the pulses are then put back by hand, on
       their way in. The still says beam → vertex → pair in one look, which is
       what the printed page has to do without motion. */
    function staticFrame() {
      t0 = 0;
      frame(PP.SHOT * 0.80);
      pulses.forEach((n, i) => {
        n.setAttribute('cx', (40 + (PP.VX - 74) * (0.24 + i * 0.15)).toFixed(1));
        n.setAttribute('opacity', 0.9);
      });
    }

    function start() { window.TICKER.add(ID, (dt, now) => frame(now)); }
    function stop() { window.TICKER.remove(ID); }

    function applyBeat(n) {
      /* The dial walks forward with the beats, so the slide tells its story on
         its own; the buttons are there to go back and play with it. Absolute:
         every beat states the rung it wants, and above beat 2 it only ever
         raises it. */
      if (n < 3) rung = 0;
      else if (n === 3) rung = Math.max(rung, 1);
      else if (n === 4) rung = Math.max(rung, 3);
      else rung = Math.max(rung, 4);
      paintDial();
      if (STATIC) { staticFrame(); return; }
      if (n >= 1) start(); else stop();
    }

    sec.querySelectorAll('[data-pp-act]').forEach(b =>
      b.addEventListener('click', () => {
        rung = Math.max(0, Math.min(RUNGS.length - 1,
          rung + (b.dataset.ppAct === 'up' ? 1 : -1)));
        paintDial();
        if (STATIC) staticFrame();
      }));

    return { svg: svg, applyBeat: applyBeat, stop: stop };
  }

  /* ---------- run ---------- */
  const BUILD = { positron: buildPositron, pairprod: buildPairprod };

  window.PAIRPROD = {
    init() {
      Object.keys(BUILD).forEach(id => {
        const sec = document.getElementById(id);
        if (!sec) return;
        const host = sec.querySelector('.ppart');
        if (!host) return;

        const built = BUILD[id](host, sec);
        const layers = Array.from(built.svg.querySelectorAll('.xb'));

        function applyBeat(n) {
          layers.forEach(g => {
            const a = parseInt(g.dataset.at, 10) || 0;
            const u = g.dataset.until === undefined
              ? Infinity : parseInt(g.dataset.until, 10);
            g.classList.toggle('on', n >= a && n < u);
          });
          built.applyBeat(n);
        }

        sec.addEventListener('deck:step', ev => applyBeat(ev.detail.at));
        /* steps.js has already filled every section under ?static, and it loads
           first — so read data-at rather than waiting for an event that has been
           and gone. Same reasoning as symmetry.js:331. */
        applyBeat(parseInt(sec.dataset.at, 10) || 0);
        if (STATIC) return;                        // nothing scheduled at all

        const io = new IntersectionObserver(ents => {
          ents.forEach(en => { if (!en.isIntersecting) built.stop(); });
        }, { threshold: 0.25 });
        io.observe(sec);

        document.addEventListener('visibilitychange', () => {
          if (document.hidden) built.stop();
        });
      });
    },
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => window.PAIRPROD.init());
  } else {
    window.PAIRPROD.init();
  }
})();

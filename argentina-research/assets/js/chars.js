/* ============================================================
 * chars.js — the particle characters, as a shared vocabulary
 *
 * The Neuquén outreach deck draws its exotic atoms with a little cast of
 * characters: round body, two eyes high on the face, stick limbs, the symbol
 * across the middle, an overline for antimatter. That drawing lives inside
 * argentina/assets/js/exotic.js as a private function.
 *
 * This deck needs the SAME cast in two places — #origin builds atoms out of
 * them, and #universe has matter and antimatter annihilate in front of the Big
 * Bang — so the drawing is lifted out here and published as window.XCHAR.
 * exotic.js and universe.js both call it, and the two slides therefore cannot
 * drift apart: the p̄ that annihilates on slide 1 is the same p̄ that binds into
 * antihydrogen on slide 2, which is the point being made.
 *
 * argentina/ is NOT edited to import this. That deck is finished and shipping,
 * and the repo rule is that a sub-deck may not reach into a sibling's files —
 * so its exotic.js keeps its own private copy. If the character design is ever
 * revised, both have to be revised. That is the cost of the rule, and it is
 * cheaper than coupling two decks that travel to different rooms.
 * ============================================================ */
(function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';

  /* palette, mirroring the tokens in ../../assets/css/style.css */
  const C = {
    BLUE: '#3860a8',
    RED: '#e85058',
    PALE: '#9dbcfb',
    GREY: '#8d9ab8',
    YELLOW: '#f0b810',
    EYE: '#243049',
  };

  function el(tag, attrs, parent) {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }

  /* A particle character, drawn around (0,0) so callers only ever translate it.
     o = { r, fill, label, sup, bar }
       r     body radius; everything else is a fraction of it
       sup   the charge sign, set small and high to the right of the symbol
       bar   the antimatter overline — a real <line>, not U+0304, because the
             bundled Fredoka does not carry the combining macron */
  function character(parent, o) {
    const r = o.r;
    const g = el('g', { class: 'xa-char' }, parent);

    // limbs first, so the body paints over where they join
    const limb = (x1, y1, x2, y2) => {
      el('line', {
        x1: x1 * r, y1: y1 * r, x2: x2 * r, y2: y2 * r,
        stroke: o.fill, 'stroke-width': r * 0.17, 'stroke-linecap': 'round',
      }, g);
      el('circle', { cx: x2 * r, cy: y2 * r, r: r * 0.15, fill: o.fill }, g);
    };
    limb(-0.72, 0.06, -1.06, -0.16);          // left arm, down
    limb(0.72, -0.16, 1.10, -0.30);           // right arm, raised

    const leg = (dx) => {
      el('line', {
        x1: dx * 0.34 * r, y1: 0.82 * r, x2: dx * 0.52 * r, y2: 1.16 * r,
        stroke: o.fill, 'stroke-width': r * 0.15, 'stroke-linecap': 'round',
      }, g);
      el('ellipse', {
        cx: dx * 0.62 * r, cy: 1.22 * r, rx: r * 0.24, ry: r * 0.12, fill: o.fill,
      }, g);
    };
    leg(-1);
    leg(1);

    el('circle', { cx: 0, cy: 0, r: r, fill: o.fill }, g);

    [-0.33, 0.31].forEach(ex => {
      el('ellipse', { cx: ex * r, cy: -0.34 * r, rx: r * 0.14, ry: r * 0.19, fill: '#fff' }, g);
      el('circle', { cx: ex * r, cy: -0.31 * r, r: r * 0.075, fill: C.EYE }, g);
    });

    const fs = r * 0.72;
    const t = el('text', {
      x: o.sup ? -r * 0.12 : 0, y: r * 0.28, 'font-size': fs, class: 'xa-part-label',
    }, g);
    t.textContent = o.label;
    if (o.sup) {
      const s = el('text', {
        x: r * 0.30, y: r * 0.02, 'font-size': fs * 0.62, class: 'xa-part-label',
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

  /* A photon: the thing a matter/antimatter pair turns into. A short wave with
     an arrowhead, drawn along +x from (0,0) so callers rotate it where they
     want it. Only #universe uses this — an annihilation that produced nothing
     visible would be a claim that the energy went away, which is the opposite
     of the point. */
  function photon(parent, o) {
    const len = o.len, amp = o.amp === undefined ? len * 0.13 : o.amp;
    const g = el('g', {}, parent);
    let d = 'M0,0';
    const n = 4;
    for (let i = 0; i < n; i++) {
      const x0 = (i / n) * len, x1 = ((i + 0.5) / n) * len, x2 = ((i + 1) / n) * len;
      const up = i % 2 ? -amp : amp;
      d += ' Q' + x1.toFixed(1) + ',' + up.toFixed(1) + ' ' + x2.toFixed(1) + ',0';
      void x0;
    }
    el('path', {
      d: d, fill: 'none', stroke: o.fill || C.YELLOW,
      'stroke-width': o.width || 2.4, 'stroke-linecap': 'round',
    }, g);
    el('polygon', {
      points: [len + ',0', (len - amp * 0.9) + ',' + (-amp * 0.62),
               (len - amp * 0.9) + ',' + (amp * 0.62)].join(' '),
      fill: o.fill || C.YELLOW,
    }, g);
    return g;
  }

  /* A plain particle: a filled disc with its symbol, and nothing else.
     `o = { r, fill, label, sup, bar }` — the same options character() takes, so
     callers can swap one for the other.

     WHY THIS EXISTS ALONGSIDE character(). The mascot above is charming and it
     is the outreach deck's house style, but on the symmetry slides a particle
     is drawn about 25 px across on a projector, and at that size the eyes,
     limbs and feet occupy as much area as the symbol while carrying no
     information. What the audience has to read there is exactly three things —
     which particle, which way it is going, which way it is turning — so this
     draws the first and gets out of the way of the other two.

     The symbol is set at 0.95r against the mascot's 0.72r, and there is a faint
     ring so a dark-filled disc still has an edge against the navy slide.

     character() stays: #origin still uses it, and #origin is shared visual
     language with argentina/, which is finished and must not drift. */
  function disc(parent, o) {
    const r = o.r;
    const g = el('g', { class: 'xa-disc' }, parent);
    el('circle', { cx: 0, cy: 0, r: r, fill: o.fill }, g);
    el('circle', {
      cx: 0, cy: 0, r: r, fill: 'none',
      stroke: 'rgba(255,255,255,.55)', 'stroke-width': r * 0.07,
    }, g);

    const fs = r * 0.95;
    const t = el('text', {
      x: o.sup ? -r * 0.16 : 0, y: r * 0.02, 'font-size': fs,
      class: 'xa-part-label',
    }, g);
    t.textContent = o.label;
    if (o.sup) {
      const s = el('text', {
        x: r * 0.40, y: -r * 0.30, 'font-size': fs * 0.66,
        class: 'xa-part-label',
      }, g);
      s.textContent = o.sup;
    }
    if (o.bar) {
      // the antimatter overline, drawn rather than typed — the bundled Fredoka
      // has no combining macron
      const w = r * 0.62;
      el('line', {
        x1: -w, y1: -r * 0.46, x2: w, y2: -r * 0.46,
        stroke: '#fff', 'stroke-width': r * 0.10, 'stroke-linecap': 'round',
      }, g);
    }
    return g;
  }

  /* ── momentum and spin, DRAWN ON THE SAME AXIS ──────────────────────────────
     These two exist so the symmetry slides can SHOW helicity instead of
     asserting it, and the way they are drawn is the whole reason they work.

     The 2019 lecture this section is built from draws spin as a little circle
     above the particle's head and momentum as streaks across the page. Those
     are perpendicular, so s·p̂ is identically zero: the artwork depicts a
     helicity of nothing, and the slide has to tell you in words what the
     picture cannot show.

     So both are drawn along ONE axis, ±x:

         momentum   a shaft and an arrowhead, with streaks trailing behind
         spin       a loop WRAPPING that shaft, with an arrowhead at the top

     Handedness is then visible as a single question anyone can answer from the
     back of the room — do the two arrowheads point the same way? Under the
     three operators:

         C   neither arrow moves            → handedness unchanged
         P   momentum flips, spin does not  → they stop agreeing
         T   both flip                      → they agree again

     which is exactly the physics. Spin is angular momentum, an AXIAL vector; it
     survives a mirror. Callers must never "helpfully" flip `spin` when they
     mirror something — see the operator table in symmetry.js. */

  /* The loop around the shaft. Drawn BEFORE the body so the body occludes its
     middle, which is what makes it read as going around rather than in front.

     THIRD DESIGN, and the reasoning is worth keeping. The first head was a
     filled triangle floating beside the loop (at x = ±rx, which is at y = 0,
     not at the top — a whole semi-minor axis off the curve). The second was
     the same triangle moved onto the loop's apex. Both failed the same way: a
     triangle PLACED ON a curve has no direction — at projector size nobody can
     tell which of its three corners is the point. A triangle only points when
     it terminates the line it sits on, which is why straight arrows
     (momentum, spinArrow) read fine and this one never did.

     So the loop is now an OPEN arc whose stroke flows into a chevron: the line
     ends, and the two strokes of the V leave no doubt about which way it was
     going. A second chevron rides the bottom arc — the grammar of every
     recycling / refresh icon: two Vs on one loop, and the rotation reads from
     the back of a hall. Everything is stroke, same width throughout, so the
     head is unmistakably part of the line rather than an object near it.

     The geometry: points at parameter t are (rx·sin t, −ry·cos t), t = 0 at
     the top, +x first. rx < r, so the sides hide behind the disc and only the
     top and bottom arcs show — the gap and both chevrons sit exactly there. */
  function spinCurl(parent, o) {
    const r = o.r, d = o.dir >= 0 ? 1 : -1;
    const g = el('g', { class: 'xa-spin-curl' }, parent);
    const rx = r * 0.72, ry = r * 1.42;
    const sw = r * 0.18;

    /* Two 120° arcs, 180° apart, each ENDING in a chevron at an APEX of the
       ellipse — the recycling-icon grammar. Three geometric facts carry the
       whole glyph:

       · the tangent at an apex is exactly horizontal, so each head points
         purely along ±x — the one direction the helicity comparison needs;
       · the ellipse sits inside the disc for t ∈ (55°, 125°) and its mirror,
         so both CUT ends (60° and 240°) are hidden behind the body and the
         only line-ends anyone ever sees are the two heads;
       · rx must be generous (0.72r, not the 0.46r this started at) or the
         visible arcs shrink to steep slivers and the heads float as antennae —
         which is exactly the failure being fixed.

       P(t) = (d·rx·sin t, −ry·cos t): t = 0 at the top, +x first when d = +1,
       so d mirrors the whole figure and reverses the travel. */
    function P(t) { return [d * rx * Math.sin(t), -ry * Math.cos(t)]; }

    function segment(t0, t1) {
      const a = P(t0), b = P(t1);
      el('path', {
        d: 'M' + a[0].toFixed(1) + ',' + a[1].toFixed(1)
          + ' A' + rx.toFixed(1) + ',' + ry.toFixed(1) + ' 0 0 '
          + (d > 0 ? 1 : 0) + ' '
          + b[0].toFixed(1) + ',' + b[1].toFixed(1),
        fill: 'none', stroke: o.fill, 'stroke-width': sw,
        'stroke-linecap': 'round', opacity: .95,
      }, g);
      // the chevron at the end, aligned to the tangent dP/dt = (d·rx·cos t, ry·sin t)
      const m = Math.hypot(rx * Math.cos(t1), ry * Math.sin(t1));
      const ux = d * rx * Math.cos(t1) / m, uy = ry * Math.sin(t1) / m;
      // Small against the arc, or the glyph reads as two hooks: the head is a
      // barb ON the line, roughly a quarter of the visible arc, not a limb.
      const L = r * 0.34, s = 0.545, c = 0.839;    // 33° spread
      el('path', {
        d: 'M' + (b[0] - L * (ux * c - uy * s)).toFixed(1) + ','
          + (b[1] - L * (uy * c + ux * s)).toFixed(1)
          + ' L' + b[0].toFixed(1) + ',' + b[1].toFixed(1)
          + ' L' + (b[0] - L * (ux * c + uy * s)).toFixed(1) + ','
          + (b[1] - L * (uy * c - ux * s)).toFixed(1),
        fill: 'none', stroke: o.fill, 'stroke-width': sw,
        'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: .95,
      }, g);
    }

    const D = Math.PI / 180;
    segment(240 * D, 360 * D);     // emerges lower-left, head at the TOP apex → ±x
    segment(60 * D, 180 * D);      // emerges upper-right, head at the BOTTOM apex → ∓x
    return g;
  }

  /* The momentum arrow, plus the streaks trailing it. `dir` is ±1 along x. */
  function momentum(parent, o) {
    const r = o.r, d = o.dir >= 0 ? 1 : -1;
    const g = el('g', { class: 'xa-momentum' }, parent);
    const x0 = d * r * 1.30, x1 = d * r * 2.45, hs = r * 0.50;
    el('line', {
      x1: x0, y1: 0, x2: x1 - d * hs * 0.8, y2: 0,
      stroke: o.fill, 'stroke-width': r * 0.22, 'stroke-linecap': 'round',
    }, g);
    el('polygon', {
      points: [x1 + ',0',
               (x1 - d * hs * 1.05) + ',' + (-hs * 0.62),
               (x1 - d * hs * 1.05) + ',' + (hs * 0.62)].join(' '),
      fill: o.fill,
    }, g);
    // streaks behind, so the direction of travel is unmistakable even in a still
    for (let i = -1; i <= 1; i += 2) {
      const y = i * r * 0.62;
      el('line', {
        x1: -d * r * 1.35, y1: y, x2: -d * r * 2.1, y2: y,
        stroke: o.fill, 'stroke-width': r * 0.14, 'stroke-linecap': 'round',
        opacity: .65,
      }, g);
    }
    return g;
  }

  /* A glowing stroke: one wide faint halo under one bright core, two <path>
     elements sharing a `d`. Lifted from ../../assets/js/exploded.js:874-895 —
     an SVG blur filter looks similar and costs a full-canvas offscreen pass
     every frame, which is not affordable inside a rAF loop.
     Returns { d(str), alpha(a), show(on) }. */
  function glow(parent, o) {
    const halo = el('path', {
      fill: 'none', stroke: o.fill, 'stroke-width': (o.width || 3) * 3.4,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0,
    }, parent);
    const core = el('path', {
      fill: 'none', stroke: o.core || '#fff', 'stroke-width': o.width || 3,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0,
    }, parent);
    return {
      d(str) { halo.setAttribute('d', str); core.setAttribute('d', str); },
      alpha(a) {
        halo.setAttribute('opacity', (a * 0.30).toFixed(3));
        core.setAttribute('opacity', a.toFixed(3));
      },
      show(on) { this.alpha(on ? 1 : 0); },
    };
  }

  /* Everything here takes DRAWING parameters — a radius, a direction, a colour.
     Nothing in this file knows what a spin is, and nothing takes a physics
     state object: that belongs to symmetry.js, and keeping it out matters
     because argentina/assets/js/exotic.js carries a hand-synced copy of this
     cast (see the header). Every export added here is a maintenance tax on a
     deck that is finished and shipping. */
  window.XCHAR = {
    NS: NS, C: C, el: el,
    character: character, disc: disc, photon: photon,
    spinCurl: spinCurl, momentum: momentum, glow: glow,
  };
})();

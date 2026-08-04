/* ============================================================
 * symmetry.js — C, P and T, and the five slides made of them
 *
 * The 2019 lecture this section is built from draws essentially one diagram on
 * four separate slides, each adding a corner. Implementing the operators once
 * and letting the markup say which corners a slide shows means the physics
 * cannot drift between slides, and it means a sign error is a bug in twelve
 * lines rather than in four hand-drawn pictures.
 *
 *   #antiparticle  a particle beside its antiparticle
 *   #antiworld     ours → C.  C alone is not the antimatter world.
 *   #cp            ours → C → P.  Now it is.  The diagonal is CP.
 *   #timerev       ours → T, against ours → CP.  Same picture? No.
 *   #cpt           one particle, all four corners, and the theorem.
 *
 * ── THE OPERATORS ───────────────────────────────────────────────────────────
 *
 * Spin is angular momentum, L = r × p, so it is an AXIAL vector and a mirror
 * leaves it alone:
 *
 *            charge      p            s = r × p           helicity  h = s·p̂
 *   C        flips       unchanged    unchanged           unchanged
 *   P        unchanged   flips        (−r)×(−p) = +s      FLIPS
 *   T        unchanged   flips        flips               unchanged
 *
 * Two consequences the whole section rests on:
 *
 *   · C alone gives antiparticles spinning the same way about their direction
 *     of travel. The antiparticles the weak interaction actually makes come out
 *     the other way round. So the antimatter world is CP of ours, not C of ours.
 *
 *   · T flips BOTH p and s, so it leaves helicity alone. This is why helicity
 *     is a derived function here and is never stored: a model that kept only
 *     the handedness would make T a silent no-op, and T is the one operator the
 *     last two slides exist to show.
 *
 * ── CPT, STATED CORRECTLY ───────────────────────────────────────────────────
 *
 * T does not touch charge. So CPT(e⁻) is a POSITRON with the same momentum and
 * opposite spin — not an electron. The 2019 slide labels that fourth corner
 * "electron (should be)", which no product of C, P and T can reach.
 *
 * What the CPT theorem actually says is that this positron has EXACTLY the
 * electron's mass and lifetime and exactly the opposite charge and magnetic
 * moment — not approximately, as a consequence of locality and Lorentz
 * invariance. Which is a measurement, and it is the next chapter of this deck:
 * antihydrogen against hydrogen, muonium's hyperfine splitting. The copy says
 * it that way round.
 *
 * ── HOW IT RUNS ─────────────────────────────────────────────────────────────
 *
 * `applyBeat` is ABSOLUTE: it renders the state at beat n from scratch and
 * never "applies an operator" as a mutation. Back-stepping and steps.js's
 * scroll-out reset are then correct for free. (A mutating version would
 * double-apply on a back-step — and because C∘C is the identity it would look
 * right half the time, which is worse than failing.)
 *
 * Cells carry data-chain and data-cell-at; symmetry.js owns their .on class, so
 * they must NOT also carry data-step. That is the same trap universe.js
 * documents for .uann: two owners of one class fight.
 *
 * No IntersectionObserver here — steps.js already owns one that resets the
 * section on scroll-out, and this module holds no running animation between
 * beats. Do not add one "for consistency" with universe.js and exotic.js; those
 * need one because they own rAF loops.
 * ============================================================ */
(function () {
  'use strict';

  if (!window.XCHAR) { console.error('symmetry.js: chars.js must load first'); return; }
  const { el, disc, spinCurl, momentum, C } = window.XCHAR;

  const STATIC = /[?&](static|noanim)/.test(location.search)
    || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* The viewBox has to match the SHAPE OF THE HOLE, not just wrap the content.
     `.symart svg` is width:100% with a max-height, so preserveAspectRatio fits
     the drawing to whichever dimension binds — and on these slides that is
     always the height. A tall-ish viewBox therefore renders the drawing small
     and centres it in a wide empty box: measured, #timerev's cell was 653 px
     wide and 124 px tall, with the actual particles occupying about 158 px of
     that width. The rest was air.
     So both viewBoxes are now WIDE AND SHORT, matching the cells they sit in,
     and the drawing fills them. Width/height still come from the extents:
     momentum reaches 2.45r, the streaks 2.1r, the spin curl 1.42r.
     Then measured again with getBBox(): the two-particle drawing really occupies
     284 x 93 of what was a 330 x 120 box, so 14 % of the width and 22 % of the
     height was still air — and air inside a viewBox costs scale in whichever
     direction is binding. These are those extents plus a 6-unit margin (the
     momentum shaft is 0.22r = 6.6 wide and getBBox ignores stroke, so the
     margin has to cover half of it). Content is drawn centred on w/2, h/2, so
     the box has to stay symmetric about the content centre. */
  const VB = {
    box: { w: 296, h: 112 },
    solo: { w: 180, h: 118 },
  };
  const MORPH = 780;      // ms for a cell to arrive out of its parent

  /* ---------- state ----------
   * kind  'e' | 'p'      which character
   * anti  bool           matter or antimatter: colour, sign and the overline
   * p     -1 | +1        momentum along x
   * s     -1 | +1        spin projection on the SAME axis
   * x, y  viewBox units from the centre of the cell
   *
   * Helicity is NEVER a field. See the header.
   */
  const helicity = st => st.p * st.s;

  const OPS = {
    /* C flips every charge — electric, baryon, lepton. Momentum and spin sit
       still, so the handedness is untouched. That is #antiworld's whole point,
       and it is also why C is not trivial for a neutron: q = 0 and yet n ≠ n̄. */
    C: st => Object.assign({}, st, { anti: !st.anti }),

    /* P is a MIRROR in x, not a point inversion. The two differ by a 180°
       rotation, which the physics does not care about but which on screen reads
       as "somebody spun the box" and loses the slide. Spin is axial: its
       component along the mirror normal survives. So p flips, s does not. */
    P: st => Object.assign({}, st, { p: -st.p, x: -st.x }),

    /* T runs the film backwards: momentum reverses and so does the rotation.
       Charge is untouched — which is why the fourth corner of #cpt is a
       positron and not an electron. */
    T: st => Object.assign({}, st, { p: -st.p, s: -st.s }),
  };

  /* chain is a string straight out of the markup: '', 'C', 'CP', 'CPT' */
  function apply(st, chain) {
    return Array.prototype.reduce.call(chain, (a, k) => OPS[k](a), st);
  }

  /* ---------- populations ---------- */
  function E(x, y, p, s) { return { kind: 'e', anti: false, p: p, s: s, x: x, y: y }; }
  function P_(x, y, p, s) { return { kind: 'p', anti: false, p: p, s: s, x: x, y: y }; }

  /* TWO particles, not four. "A world" reads perfectly well with one electron
     and one proton, and halving the population lets each be drawn at nearly
     twice the radius in the same box — which is the difference between a
     projector audience being able to see which way the arrows point and not.
     Placed on one row and well apart in x, so that mirroring in x never lands
     one on top of the other. The separation was tried at +/-64 to win 11 % of
     scale on #cp, where the drawing is width-limited: at that spacing the two
     momentum arrows, which point INWARD at each other, run together into one
     unreadable glyph. 80 is the floor. Scale has to come from the cell, not
     from the gap. */
  const CROWD = [
    E(-80, 0, 1, 1),
    P_(78, 0, -1, -1),
  ];
  /* One particle for the slides that have to be read closely. */
  const SOLO = [E(0, 0, 1, 1)];

  /* The LEFT-HANDED NEUTRINO — spin against the motion, which is the only way
     neutrinos have ever been found. This population exists for one argument:
     apply C to it and you get a left-handed antineutrino, and nature has no
     such particle. That is C violation drawn rather than asserted, and it is
     why #antiparticle can say "C is not even a symmetry of our own world"
     before #cp resolves it. Selected per-cell via data-pop="nu". */
  const NU = [{ kind: 'nu', anti: false, p: 1, s: -1, x: 0, y: 0 }];

  /* ---------- drawing ----------
     state → an SVG <g>. This lives here rather than in chars.js: chars.js is a
     drawing vocabulary that knows nothing about physics, and it is hand-copied
     into argentina/assets/js/exotic.js, so every export added there is a tax on
     a finished deck. */
  function drawParticle(parent, st, r) {
    const g = el('g', {}, parent);
    const isE = st.kind === 'e';
    const isNu = st.kind === 'nu';
    // colour is the deck's matter/antimatter code, so the neutral neutrino
    // still goes blue→red under C — that flip is the only thing C does to it
    const fill = isNu ? (st.anti ? C.RED : C.BLUE)
      : st.anti ? (isE ? C.RED : C.GREY) : (isE ? C.BLUE : C.RED);
    momentum(g, { r: r, dir: st.p, fill: fill });
    spinCurl(g, { r: r, dir: st.s, fill: fill });
    /* disc(), not character(): at projector size the mascot's eyes and limbs
       take as much area as the symbol and carry none of the meaning, and the
       meaning here is entirely "which particle, which way, which spin".
       #origin keeps the mascot — see the note in chars.js. */
    disc(g, {
      r: r, fill: fill,
      label: isNu ? 'ν' : isE ? 'e' : 'p',
      sup: isE ? (st.anti ? '+' : '−') : '',
      bar: st.anti && !isE,
    });
    return g;
  }

  function place(g, st, vb) {
    g.setAttribute('transform',
      'translate(' + (vb.w / 2 + st.x).toFixed(1) + ','
      + (vb.h / 2 + st.y).toFixed(1) + ')');
  }

  /* ---------- one cell ---------- */
  function buildCell(host, chain, base, r, vb) {
    host.textContent = '';
    const svg = el('svg', {
      viewBox: '0 0 ' + vb.w + ' ' + vb.h, preserveAspectRatio: 'xMidYMid meet',
      'aria-hidden': 'true', focusable: 'false', class: 'sym-svg',
    }, host);

    const to = base.map(st => apply(st, chain));
    // the state this cell grew out of — its own chain minus the last operator
    const from = base.map(st => apply(st, chain.slice(0, -1)));
    const nodes = to.map(() => el('g', {}, svg));

    function paint(list) {
      list.forEach((st, i) => {
        nodes[i].textContent = '';
        drawParticle(nodes[i], st, r);
        place(nodes[i], st, vb);
      });
    }
    paint(to);

    return { svg: svg, nodes: nodes, from: from, to: to, r: r, vb: vb, paint: paint };
  }

  /* One-shot entrance: the cell morphs out of its parent's state so the
     audience sees WHICH arrow moved. Position eases; charge and spin are
     discrete and swap at the halfway mark, because cross-fading a "+" into a
     "−" just looks like a rendering fault. */
  function animateIn(cell, id) {
    if (STATIC) { cell.paint(cell.to); return; }
    const t0 = performance.now();
    let half = false;
    cell.nodes.forEach((n, i) => {
      n.textContent = '';
      drawParticle(n, cell.from[i], cell.r);
      place(n, cell.from[i], cell.vb);
    });
    window.TICKER.add(id, (dt, now) => {
      const t = Math.min(1, (now - t0) / MORPH);
      const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      if (!half && t >= 0.5) {
        half = true;
        cell.nodes.forEach((n, i) => {
          n.textContent = '';
          drawParticle(n, cell.to[i], cell.r);
        });
      }
      cell.nodes.forEach((n, i) => {
        const a = cell.from[i], b = cell.to[i];
        const x = a.x + (b.x - a.x) * e, y = a.y + (b.y - a.y) * e;
        const s = 1 - 0.1 * Math.sin(Math.PI * t);
        n.setAttribute('transform',
          'translate(' + (cell.vb.w / 2 + x).toFixed(1) + ','
          + (cell.vb.h / 2 + y).toFixed(1) + ') scale(' + s.toFixed(3) + ')');
      });
      if (t >= 1) { window.TICKER.remove(id); cell.paint(cell.to); }
    });
  }

  /* ---------- mounting ---------- */
  function mount(sec) {
    const solo = sec.dataset.symmetry === 'solo';
    const base = solo ? SOLO : CROWD;
    const r = solo ? 34 : 30;
    const vb = solo ? VB.solo : VB.box;

    const cells = [];
    sec.querySelectorAll('[data-chain]').forEach(hostEl => {
      const art = hostEl.querySelector('.symart') || hostEl;
      const chain = hostEl.dataset.chain || '';
      // a cell may swap in its own population — #antiparticle's neutrino row
      const pop = hostEl.dataset.pop === 'nu' ? NU : base;
      const cell = buildCell(art, chain, pop, r, vb);
      cells.push({ el: hostEl, cell: cell, at: parseInt(hostEl.dataset.cellAt, 10) || 0 });
    });
    if (!cells.length) return null;

    const marks = Array.from(sec.querySelectorAll('[data-cell-at]:not([data-chain])'));
    const ops = Array.from(sec.querySelectorAll('[data-op-at]'));

    let shown = -1;
    function applyBeat(n) {
      cells.forEach((c, i) => {
        const on = c.at <= n;
        const was = c.el.classList.contains('on');
        c.el.classList.toggle('on', on);
        // animate only the transition into view, and only forwards
        if (on && !was && shown >= 0 && !STATIC && c.at === n && c.cell.from.length) {
          animateIn(c.cell, 'sym-' + sec.id + '-' + i);
        } else if (!on) {
          c.cell.paint(c.cell.to);
        }
      });
      marks.forEach(m => {
        m.classList.toggle('on', (parseInt(m.dataset.cellAt, 10) || 0) <= n);
      });
      /* The operator controls key off data-op-at, not data-cell-at. Leaving
         them out of this loop left every C/P/T button invisible while its own
         click handler still worked — the slide looked like it had lost its
         controls. */
      ops.forEach(o => {
        const at = parseInt(o.dataset.opAt, 10) || 0;
        o.classList.toggle('on', at <= n);
        o.classList.toggle('now', at === n);
      });
      shown = n;
    }

    /* The operator buttons are shortcuts INTO the beat machine, never a second
       one, so there is exactly one source of truth (data-at) and the clicker
       and the mouse land in the same place. <button> matters: steps.js's
       click-to-advance skips `a, button, [data-zoom], [tabindex]`, so anything
       else would fire a beat as well as its own action. */
    sec.querySelectorAll('.symop[data-op-at]').forEach(op => {
      op.addEventListener('click', () => {
        if (document.body.dataset.slide !== sec.id) return;
        const want = parseInt(op.dataset.opAt, 10) || 0;
        let now = parseInt(sec.dataset.at, 10) || 0;
        while (now < want && window.STEPS.advance()) now++;
        while (now > want && window.STEPS.retreat()) now--;
      });
    });

    return applyBeat;
  }

  window.SYMMETRY = {
    OPS: OPS, apply: apply, helicity: helicity, draw: drawParticle,
    init() {
      document.querySelectorAll('.slide[data-symmetry]').forEach(sec => {
        const applyBeat = mount(sec);
        if (!applyBeat) return;
        sec.addEventListener('deck:step', ev => applyBeat(ev.detail.at));
        /* Apply whatever data-at already says instead of waiting for an event.
           Under ?static, steps.js fills every section to its last beat during
           its own DOMContentLoaded handler — which runs BEFORE this one, since
           steps.js is loaded first — so the event has already been and gone. */
        applyBeat(parseInt(sec.dataset.at, 10) || 0);
      });
    },
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => window.SYMMETRY.init());
  } else {
    window.SYMMETRY.init();
  }
})();

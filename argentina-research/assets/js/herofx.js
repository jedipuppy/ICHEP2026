/* ============================================================
 * herofx.js — pair production on the title slide
 *
 * The outreach deck opens on cosmic rays raining onto a mountain range, drawn
 * by the shared ../assets/js/particles.js. That is that talk's subject, not
 * this one's. This deck opens on the thing it is actually about: a particle and
 * its antiparticle, born together out of nothing, curling away from each other
 * in opposite directions.
 *
 * It is also how antimatter was found. Anderson identified the positron in 1932
 * from a single cloud-chamber photograph — a track that curved the wrong way.
 * Two arcs of opposite curvature springing from one point IS antimatter, in one
 * image, with no caption.
 *
 * ── NOT TOUCHING THE SHARED FILES ───────────────────────────────────────────
 * `#hero`'s background image is set in ../assets/css/style.css:312-318, and
 * particles.js hardcodes that artwork's dimensions (1376x768) at its line 16.
 * Both are shared by all three decks. So instead:
 *   · assets/css/intro.css loads after style.css and overrides #hero's
 *     background for this deck only;
 *   · index.html simply stops loading particles.js (main.js:98 guards the call
 *     with `if (window.PARTICLES)`, so nothing errors);
 *   · the canvas is #herofx, not #sky, because #sky's CSS is shared too.
 *
 * ── DETERMINISM ─────────────────────────────────────────────────────────────
 * Seeded PRNG, and under ?static one fixed frame is composed and nothing is
 * scheduled — so the exported PDF is byte-identical between builds. That is the
 * same contract particles.js keeps with its own staticFrame().
 * ============================================================ */
(function () {
  'use strict';

  if (!window.XCHAR) { console.error('herofx.js: chars.js must load first'); return; }
  const { C } = window.XCHAR;

  const STATIC = /[?&](static|noanim)/.test(location.search)
    || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const MAX_EVENTS = 3;
  const GROW = 2600;      // ms for a track pair to draw itself
  const HOLD = 1700;      // ms it stays at full brightness
  const FADE = 2600;      // ms to go
  const GAP = 1500;       // ms between one event starting and the next
  const STEPS = 150;      // points per track

  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  let canvas, ctx, W = 0, H = 0, dpr = 1;
  let rnd = mulberry32(0xA17E5);
  const events = [];
  let t0 = 0, nextAt = 0;

  /* One track: an arc whose curvature TIGHTENS as it goes, which is what a
     charged particle losing energy in a magnetic field actually does — the
     radius shrinks and the track spirals in. Straight lines would read as
     light, not as matter. */
  function track(x, y, th, kappa, len) {
    const pts = [];
    let cx = x, cy = y, a = th;
    const ds = len / STEPS;
    for (let i = 0; i <= STEPS; i++) {
      pts.push([cx, cy]);
      const k = kappa * (1 + 1.9 * i / STEPS);
      a += k * ds;
      cx += Math.cos(a) * ds;
      cy += Math.sin(a) * ds;
    }
    return pts;
  }

  function spawn() {
    // Vertices sit in the TOP QUARTER and towards the edges. Measured at
    // 1920x1080 the headline occupies roughly y 0.26..0.46 and x 0.17..0.83,
    // and the first cut dropped vertices straight into it — thin bright arcs
    // crossing 90 px type is exactly the legibility problem this pass exists
    // to fix. The arcs still sweep down across the frame; only their origins
    // are kept out of the way.
    const side = rnd() < 0.5 ? 0 : 1;
    const x = W * (side ? 0.62 + rnd() * 0.30 : 0.08 + rnd() * 0.30);
    const y = H * (0.05 + rnd() * 0.18);
    const th = -Math.PI / 2 + (rnd() - 0.5) * 1.1;
    const k = (0.0016 + rnd() * 0.0022) * (rnd() < 0.5 ? 1 : -1);
    const len = Math.min(W, H) * (0.42 + rnd() * 0.30);
    return {
      born: performance.now(),
      // the two members of the pair differ ONLY in the sign of the curvature —
      // same origin, same energy, opposite charge
      a: track(x, y, th + 0.16, k, len),
      b: track(x, y, th - 0.16, -k, len * (0.86 + rnd() * 0.24)),
      x: x, y: y,
      hue: rnd() < 0.5 ? C.YELLOW : C.RED,
    };
  }

  function strokeTrack(pts, upto, alpha, colour, width) {
    if (upto < 2) return;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < upto; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    // halo under core — the same two-pass idiom exploded.js uses, and far
    // cheaper than a canvas shadow or an SVG blur
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = colour;
    ctx.globalAlpha = alpha * 0.22;
    ctx.lineWidth = width * 4.5;
    ctx.stroke();
    ctx.globalAlpha = alpha;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function draw(now) {
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';

    for (let i = events.length - 1; i >= 0; i--) {
      const ev = events[i];
      const age = now - ev.born;
      if (age > GROW + HOLD + FADE) { events.splice(i, 1); continue; }

      const grow = Math.min(1, age / GROW);
      const eased = 1 - Math.pow(1 - grow, 2);
      const upto = Math.max(2, Math.round(eased * STEPS));
      const alpha = age < GROW + HOLD ? 1
        : 1 - (age - GROW - HOLD) / FADE;

      strokeTrack(ev.a, upto, alpha * 0.95, ev.hue, 2.0);
      strokeTrack(ev.b, upto, alpha * 0.95, C.PALE, 2.0);

      // the vertex flashes as the pair is created, then settles to a point
      const f = Math.max(0, 1 - age / 620);
      ctx.globalAlpha = alpha * (0.25 + 0.75 * f);
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(ev.x, ev.y, 1.6 + 9 * f, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  function tick(dt, now) {
    if (now >= nextAt && events.length < MAX_EVENTS) {
      events.push(spawn());
      nextAt = now + GAP;
    }
    draw(now);
    void dt; void t0;
  }

  function resize() {
    if (!canvas) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (STATIC) staticFrame();
  }

  /* One composed frame, from a fixed seed, with the tracks part-drawn so the
     still reads as motion rather than as three finished arcs. */
  function staticFrame() {
    const keep = rnd;
    rnd = mulberry32(0x5EED2);
    events.length = 0;
    const now = performance.now();
    for (let i = 0; i < MAX_EVENTS; i++) {
      const ev = spawn();
      ev.born = now - (GROW * (0.55 + i * 0.2));
      events.push(ev);
    }
    draw(now);
    rnd = keep;
  }

  window.HEROFX = {
    init() {
      canvas = document.getElementById('herofx');
      if (!canvas) return;
      ctx = canvas.getContext('2d');
      if (!ctx) return;
      resize();
      window.addEventListener('resize', resize);
      if (STATIC) return;                       // nothing scheduled at all

      t0 = performance.now();
      nextAt = t0;
      const io = new IntersectionObserver(ents => {
        ents.forEach(en => {
          if (en.isIntersecting) window.TICKER.add('herofx', tick);
          else window.TICKER.remove('herofx');
        });
      }, { threshold: 0.05 });
      io.observe(canvas);
    },
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => window.HEROFX.init());
  } else {
    window.HEROFX.init();
  }
})();

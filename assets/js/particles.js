/* ============================================================
 * particles.js — the cosmic-ray air shower on the HERO canvas.
 * The background art is a plain night sky, so every filament
 * you see is drawn here. A shower is an *event*: it grows a
 * branching cascade from a vertex at the top of the frame,
 * holds, then dissipates; two or three overlap at any time.
 * Pauses when the hero is off-screen or the tab is hidden.
 * ============================================================ */
(function () {
  'use strict';

  /* Geometry of the background art, in image UV. Only the ridge line matters:
     the cascade has to die out in the sky, above the mountains, the way the
     painted one used to. The art is placed `center / cover`, so where that
     line lands on screen depends on the viewport — see measure(). */
  const ART = { w: 1376, h: 768, horizonV: 0.80 };

  const CORE = [124, 214, 255];   // turquoise — the dense core of the cascade
  const EDGE = [208, 224, 252];   // pale lavender-white — the outer twigs

  const MAX_EVENTS = 3;
  const STEP_PX = 11;             // spacing of recorded trail points
  const MAX_PTS = 130;            // per-branch point budget
  const DROOP = 0.040;            // rad/s pull back toward vertical — tips sag.
                                  // Much above this and the whole fan collapses
                                  // into a vertical broom.
  const WOBBLE = 0.14;            // rad/s of meander; above ~0.2 branches coil
  const TWINKLES = 26;            // the background carries the real starfield

  let canvas, ctx, W, H, dpr;
  let horizonY = 0, ridgeBand = 1, ridgeGrad = null, reach = 1;
  let showers = [];
  let twinkles = [];
  let nextSpawn = 0.4;
  let last = 0, clock = 0;
  let running = false;
  let visible = true;
  let raf = 0;
  let rnd = Math.random;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    || /[?&](static|noanim)/.test(location.search);

  /* seeded PRNG so the static frame is reproducible — it is the only thing on
     screen when motion is off, and a fixed seed also makes it diffable */
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function measure() {
    const s = Math.max(W / ART.w, H / ART.h);
    const dh = ART.h * s;
    horizonY = (H - dh) / 2 + ART.horizonV * dh;
    ridgeBand = Math.max(60, H * 0.13);
    reach = Math.max(160, Math.hypot(W * 0.55, horizonY));
    ridgeGrad = ctx.createLinearGradient(0, horizonY - ridgeBand, 0, horizonY);
    ridgeGrad.addColorStop(0, 'rgba(0,0,0,0)');
    ridgeGrad.addColorStop(1, 'rgba(0,0,0,1)');
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    measure();
    seedTwinkles();
    /* trails are absolute pixel paths, so they cannot follow a resize — throw
       them away and seed a fresh sky rather than leave filaments stranded */
    if (reduced) staticFrame();
    else seedSky();
  }

  /* open on a sky that is already alive, instead of one that fills in slowly */
  function seedSky() {
    const a = makeShower(0.8, W * 0.55);
    fastForward(a, 2.2);
    const b = makeShower(0.35);
    fastForward(b, 0.9);
    showers = [a, b];
    nextSpawn = 1.4;
  }

  function seedTwinkles() {
    twinkles = [];
    for (let i = 0; i < TWINKLES; i++) {
      twinkles.push({
        x: rnd() * W,
        y: rnd() * Math.max(1, horizonY - ridgeBand),
        r: 0.5 + rnd() * 0.9,
        base: 0.1 + rnd() * 0.26,
        rate: 0.4 + rnd() * 0.9,
        phase: rnd() * Math.PI * 2,
      });
    }
  }

  /* ---------------- one branch of a cascade ---------------- */

  function forkGap(gen) {
    return reach * (0.05 + rnd() * 0.07) / (1 + gen * 0.55);
  }

  /* Split a finished branch into body + tip so the filament tapers away
     instead of stopping dead. Sub-pixel widths land as reduced alpha, which
     is exactly the soft ending the painted branches had. */
  function seal(b) {
    b.pt.push(b.x, b.y);
    const n = b.pt.length / 2;
    /* below ~half a pixel the taper is invisible, so thin twigs — the bulk of
       a big cascade — stay a single path and cost one stroke instead of two */
    if (n >= 5 && b.width > 0.55) {
      const cut = Math.floor(n * 0.66);
      const body = new Path2D(), tip = new Path2D();
      body.moveTo(b.pt[0], b.pt[1]);
      for (let i = 1; i <= cut; i++) body.lineTo(b.pt[i * 2], b.pt[i * 2 + 1]);
      tip.moveTo(b.pt[cut * 2], b.pt[cut * 2 + 1]);
      for (let i = cut + 1; i < n; i++) tip.lineTo(b.pt[i * 2], b.pt[i * 2 + 1]);
      b.path = body;
      b.tip = tip;
    } else {
      b.path.lineTo(b.x, b.y);
    }
    b.pt = null;
  }

  function branch(sh, parent, angle, gen) {
    /* hue runs from the turquoise trunk out to pale twigs, following both the
       generation and how far off vertical the branch is heading */
    const m = Math.min(1, gen / (sh.maxGen + 1) * 0.72
      + Math.abs(angle - Math.PI / 2) / 1.7 * 0.45);
    const b = {
      x: parent ? parent.x : sh.apex.x,
      y: parent ? parent.y : sh.apex.y,
      a: angle,
      gen,
      speed: sh.speed * Math.pow(0.93, gen) * (0.85 + rnd() * 0.3),
      travel: 0,
      /* a child can only spend what its parent had left, so the cascade
         naturally runs out of reach instead of sprawling forever */
      maxTravel: (parent ? Math.max(reach * 0.06, parent.maxTravel - parent.travel) : sh.span)
        * (parent ? 0.34 + rnd() * 0.48 : 0.6 + rnd() * 0.45),
      acc: 0,
      nPts: 1,
      wob: 0.0016 + rnd() * 0.0026,
      phase: rnd() * Math.PI * 2,
      width: Math.max(0.4, sh.width * Math.pow(0.74, gen) * (0.85 + rnd() * 0.3)),
      alpha: sh.alpha0 * Math.pow(0.87, gen) * (0.8 + rnd() * 0.4),
      col: 'rgba(' + Math.round(CORE[0] + (EDGE[0] - CORE[0]) * m) + ','
        + Math.round(CORE[1] + (EDGE[1] - CORE[1]) * m) + ','
        + Math.round(CORE[2] + (EDGE[2] - CORE[2]) * m) + ',',
      nextFork: forkGap(gen),
      alive: true,
      path: new Path2D(),
      tip: null,
      pt: [],
      lx: 0, ly: 0,
    };
    b.lx = b.x; b.ly = b.y;
    b.pt.push(b.x, b.y);
    b.path.moveTo(b.x, b.y);
    return b;
  }

  function grow(sh, dt) {
    const born = [];
    for (const b of sh.branches) {
      if (!b.alive) continue;
      const d = b.speed * dt;
      b.a += (Math.PI / 2 - b.a) * DROOP * dt;
      b.a += Math.sin(b.travel * b.wob + b.phase) * WOBBLE * dt;
      b.x += Math.cos(b.a) * d;
      b.y += Math.sin(b.a) * d;
      b.travel += d;
      b.acc += d;
      if (b.acc >= STEP_PX) {
        b.acc = 0;
        b.nPts++;
        b.path.lineTo(b.x, b.y);
        b.pt.push(b.x, b.y);
        b.lx = b.x; b.ly = b.y;
      }
      /* a fork keeps the primary going and peels one or two secondaries off it,
         which is both what the cascade does and what the old artwork drew */
      if (b.travel >= b.nextFork && b.gen < sh.maxGen
          && sh.branches.length + born.length < sh.cap) {
        b.nextFork = b.travel + forkGap(b.gen);
        /* wide splits early, tighter ones deep in the cascade: that is what
           opens the fan out to the sides the way the painted shower did */
        const spread = () => Math.max(0.12, 0.3 - b.gen * 0.03) + rnd() * 0.3;
        const side = rnd() < 0.5 ? -1 : 1;
        born.push(branch(sh, b, b.a + side * spread(), b.gen + 1));
        if (rnd() < 0.34) born.push(branch(sh, b, b.a - side * spread(), b.gen + 1));
        b.a += (rnd() - 0.5) * 0.08;
      }
      if (b.travel >= b.maxTravel || b.nPts >= MAX_PTS || b.y > horizonY
          || b.x < -100 || b.x > W + 100) {
        b.alive = false;
        seal(b);
      }
    }
    for (const b of born) sh.branches.push(b);
  }

  /* ---------------- one shower event ---------------- */

  function makeShower(energy, apexX) {
    /* a steep power law: most showers are small and faint, the big bright one
       is worth waiting for — the same shape as the cosmic-ray spectrum */
    const E = energy != null ? energy : Math.pow(rnd(), 2.4);
    const sh = {
      apex: {
        x: apexX != null ? apexX : W * (0.2 + 0.6 * ((rnd() + rnd()) / 2)),
        y: H * (0.005 + rnd() * 0.03),
      },
      energy: E,
      maxGen: 4 + Math.round(E * 3),
      span: reach * (0.42 + E * 0.62),
      speed: 145 + E * 145,
      width: 0.8 + E * 1.15,
      alpha0: 0.26 + E * 0.3,
      cap: 34 + Math.round(E * 160),
      hold: 0.5 + rnd() * 0.9,
      fade: 2.4 + rnd() * 1.8,
      phase: 0,          // 0 growing · 1 holding · 2 fading
      timer: 0,
      alpha: 1,
      done: false,
      branches: [],
    };
    /* The vertex sprays a handful of primaries at once rather than one trunk
       that splits later — that is what gives the painted shower its wide fan
       and its dense, bright apex instead of a bare stem. */
    const n = 3 + Math.round(E * 3);
    const open = 0.34 + E * 0.5;
    for (let i = 0; i < n; i++) {
      const t = (i / (n - 1)) * 2 - 1;
      const root = branch(sh, null, Math.PI / 2 + t * open + (rnd() - 0.5) * 0.22, 0);
      root.nextFork *= 0.45;
      sh.branches.push(root);
    }
    return sh;
  }

  function update(sh, dt) {
    if (sh.phase === 0) {
      grow(sh, dt);
      let live = false;
      for (const b of sh.branches) { if (b.alive) { live = true; break; } }
      if (!live) { sh.phase = 1; sh.timer = sh.hold; }
    } else {
      sh.timer -= dt;
      if (sh.phase === 1) {
        if (sh.timer <= 0) { sh.phase = 2; sh.timer = sh.fade; }
      } else {
        const t = Math.max(0, sh.timer / sh.fade);
        sh.alpha = t * t * (3 - 2 * t);   // smoothstep: holds, then lets go
        if (sh.timer <= 0) sh.done = true;
      }
    }
  }

  /* run a shower forward without drawing, so the sky is never caught empty */
  function fastForward(sh, seconds) {
    const dt = 1 / 60;
    for (let i = 0; i < seconds * 60; i++) update(sh, dt);
  }

  /* ---------------- frame ---------------- */

  function tick(dt) {
    clock += dt;
    /* only count down while there is room, otherwise the timer runs deep
       negative under load and every freed slot refills instantly */
    if (showers.length < MAX_EVENTS) {
      nextSpawn -= dt;
      if (nextSpawn <= 0) {
        showers.push(makeShower());
        nextSpawn = 0.8 + rnd() * 2.2;
      }
    }
    for (const sh of showers) update(sh, dt);
    if (showers.some(s => s.done)) showers = showers.filter(s => !s.done);
  }

  function render() {
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (const s of twinkles) {
      const a = s.base * (0.55 + 0.45 * Math.sin(clock * s.rate + s.phase));
      ctx.fillStyle = 'rgba(206,228,255,' + a.toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const sh of showers) {
      for (const b of sh.branches) {
        const a = b.alpha * sh.alpha;
        if (a < 0.004) continue;
        ctx.strokeStyle = b.col + a.toFixed(3) + ')';
        ctx.lineWidth = b.width;
        ctx.stroke(b.path);
        if (b.tip) {
          ctx.strokeStyle = b.col + (a * 0.8).toFixed(3) + ')';
          ctx.lineWidth = Math.max(0.3, b.width * 0.55);
          ctx.stroke(b.tip);
        }
        if (b.alive) {
          /* the live tip: the segment since the last recorded point, drawn a
             shade hotter so a growing branch reads as happening now */
          ctx.strokeStyle = b.col + Math.min(1, a * 1.6).toFixed(3) + ')';
          ctx.lineWidth = b.width * 1.15;
          ctx.beginPath();
          ctx.moveTo(b.lx, b.ly);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }

    /* one gradient wipe instead of a per-branch horizon test: everything is
       erased into the ridge, so no filament ever touches the mountains */
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = ridgeGrad;
    ctx.fillRect(0, horizonY - ridgeBand, W, H - horizonY + ridgeBand);
    ctx.globalCompositeOperation = 'source-over';
  }

  /* the one frame shown when motion is off — with the shower gone from the
     background art, this drawing is the hero image, so it gets composed */
  function staticFrame() {
    const keep = rnd;
    rnd = mulberry32(0x5EED1);
    showers = [];
    clock = 6;
    seedTwinkles();
    const big = makeShower(0.95, W * 0.55);
    fastForward(big, 14);
    const far = makeShower(0.12, W * 0.2);
    fastForward(far, 14);
    showers = [big, far];
    for (const sh of showers) { sh.phase = 1; sh.timer = sh.hold; sh.alpha = 1; }
    render();
    rnd = keep;
  }

  function loop(now) {
    if (!running) return;
    /* honour the real frame time (120 Hz displays included), but fall back to a
       nominal step when the clock is degenerate — a paused tab, a first frame,
       or a headless renderer whose rAF timestamps barely advance */
    let dt = last ? (now - last) / 1000 : 0;
    if (!(dt > 0.004 && dt < 0.05)) dt = 1 / 60;
    last = now;
    tick(dt);
    render();
    raf = requestAnimationFrame(loop);
  }

  function setRunning(on) {
    if (reduced) on = false;
    if (on === running) return;
    running = on;
    if (running) { last = 0; raf = requestAnimationFrame(loop); }
    else cancelAnimationFrame(raf);
  }

  window.PARTICLES = {
    init() {
      canvas = document.getElementById('sky');
      if (!canvas) return;
      ctx = canvas.getContext('2d');
      resize();
      window.addEventListener('resize', resize);
      if (reduced) return;              // resize() already drew the static frame
      const io = new IntersectionObserver((es) => {
        visible = es[0].isIntersecting;
        setRunning(visible && !document.hidden);
      }, { threshold: 0.05 });
      io.observe(canvas);
      document.addEventListener('visibilitychange', () => {
        setRunning(visible && !document.hidden);
      });
      setRunning(true);
    },
  };
})();

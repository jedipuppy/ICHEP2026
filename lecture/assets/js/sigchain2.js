/* ============================================================
 * sigchain2.js — 1発のパルスから、スペクトルまで（画面②「信号処理」）
 *
 * 発表デッキの ../../assets/js/sigchain.js からの移植。
 * 信号モデル・波形・タイムラインは一字一句同じ。lecture2 向けの差分は:
 *   ・文言を window.CONTENT.T → I18N（window.T / I18N.num / I18N.onChange）へ
 *   ・起動を IntersectionObserver / 'xv:pulse' → DECK.onChange へ
 *     （3Dは別画面なので、この画面に入ったら自分で走り出す）
 *   ・右レールの4枚の解説カードを導入アニメと同期して光らせる
 *   ・↻ もう一度（#sig-replay）
 *   ・var(--muted-dark) は lecture2 に無いので var(--muted)
 *
 *   上段レーン — 1発のパルスを左から右へ:
 *               生波形 → 増幅（増幅率は可変）→ ピークホールド → しきい値判定
 *   下段      — 取れたピーク値が ADC カウントとして落ちてくる。パルスを重ねる
 *               ほどヒストグラムが埋まり、低エネルギーの γ/β の山と
 *               高エネルギーの宇宙線の山に分かれていく。
 * ============================================================ */
(function () {
  'use strict';

  const STATIC = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    || /[?&](static|noanim)/.test(location.search);
  const NS = 'http://www.w3.org/2000/svg';
  const SCREEN_ID = 's-sig';
  const T = k => (window.T ? window.T(k) : '');

  /* ---------- the instrument ----------
     10-bit ADC (an Arduino analogRead, and the plastic spectrum's axis),
     gain ×1..×50. ×12 is "nominal": at ×12 the histogram reproduces the real
     plastic spectrum. Everything else is a rescale of that. */
  const ADC_MAX = 1023;
  const ADC_SPAN = 1024;                 // binning span (matches scene-histogram)
  const GAIN = { min: 1, max: 50, def: 12 };
  const THR = { min: 0, max: 700, def: 40 };
  const adcAt = (a0, g) => Math.min(ADC_MAX, Math.max(0, Math.round(a0 * g / GAIN.def)));

  /* two populations, adapted from scene-histogram.js — γ/β a low peak, cosmic
     muons a broad high one. These are ADC-at-nominal-gain. The lecture's own
     histogram scene uses gammaFrac 0.85, which is realistic but buries the
     cosmic peak; here the fraction is softened and γ/β widened a touch so BOTH
     peaks read, because the point is that the two populations separate. */
  const POP = {
    gammaFrac: 0.58,
    gammaBase: 32, gammaMean: 52, gammaSpread: 20,
    muonBase: 330, muonMean: 95, muonSpread: 46,
  };
  const BINS = 128;
  const BINW = ADC_SPAN / BINS;          // 8
  const N = 900;                          // events in the settled spectrum

  /* colour bands track the peaks as the gain moves them (nominal, ×g/12) */
  const BAND = { gLo: 35, gHi: 180, cLo: 260, cHi: 720 };

  /* ---------- geometry (viewBox 0..300 both axes, stretched to the box) ----------
     Top lane: a scope, X = time, Y = ADC amplitude. Bottom: the histogram,
     X = ADC value, Y = count. A dropped peak travels from the lane's peak into
     its histogram bin — one SVG so that path lives in one coordinate space.
     Every stroke is vector-effect:non-scaling-stroke, so widths are real px at
     any box aspect and nothing round distorts under the non-uniform scale. */
  const PX0 = 10, PX1 = 292, PY_TOP = 18, PY_BOT = 138;
  const DIV_Y = 158;
  // baseline pulled up to 268 to leave a band below it for the γ/β · cosmic
  // labels and the ADC ticks
  const HX0 = 12, HX1 = 292, HY_TOP = 182, HY_BOT = 268;

  const Yproc = a => PY_BOT - Math.min(Math.max(a, 0), ADC_MAX) / ADC_MAX * (PY_BOT - PY_TOP);
  const Xhist = a => HX0 + Math.min(Math.max(a, 0), ADC_MAX) / ADC_MAX * (HX1 - HX0);
  let yMax = 10;
  const Yhist = c => HY_BOT - Math.min(c / yMax, 1) * (HY_BOT - HY_TOP);

  /* ---------- timeline (seconds) ----------
     One pulse is walked through the whole chain slowly, with each stage named
     as it is drawn (raw → amplified → peak-hold → detect). Then the stream
     takes over and fills the histogram, accelerating as it goes. */
  const INTRO = [0.20, 4.40];            // the slow, captioned first pulse
  const STREAM = 4.60;
  const END = 10.8;
  const C0 = 4.00;                       // the first pulse lands (its token drops)

  /* ---------- helpers ---------- */
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const easeOut = u => 1 - Math.pow(1 - u, 3);
  const flare = u => u <= 0 || u >= 1 ? 0 : (u < 0.2 ? u / 0.2 : Math.pow(1 - (u - 0.2) / 0.8, 1.8));

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function gauss(rnd) {                    // Box–Muller
    let u = 0, v = 0;
    while (!u) u = rnd(); while (!v) v = rnd();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  /* the two-population sampler, ported from scene-histogram.sampleADC */
  function sampleBase(rnd) {
    if (rnd() < POP.gammaFrac) {
      const a = POP.gammaBase - Math.log(1 - rnd()) * POP.gammaMean + gauss(rnd) * POP.gammaSpread;
      return Math.max(18, Math.min(300, a));
    }
    const m = POP.muonBase - Math.log(1 - rnd()) * POP.muonMean + gauss(rnd) * POP.muonSpread;
    return Math.max(220, Math.min(1010, m));
  }

  /* ---------- the three lane traces ----------
     All three are the SAME SiPM pulse — a near-instant rise and an exponential
     fall (drawn as a difference of two exponentials, τ_rise ≪ τ_fall). Raw and
     amplified differ only in height (amplifying does not change the width); the
     peak-hold uses the SAME rise but a much longer fall, so it is literally the
     same waveform stretched from µs out to ms — which is what gives the
     threshold, and the Arduino's slow ADC, time to act on it. */
  const X_ONSET = 44, X_END = 292;
  const TAU_RISE = 1.15;         // sharp: a real SiPM rises far faster than it falls
  const TAU_FALL_US = 10;        // raw / amplified — a µs pulse
  const TAU_FALL_MS = 80;        // peak-hold — the same pulse stretched to ms
  function frac(tauFall, x) {    // pulse height 0..1 at lane-x
    const s = x - X_ONSET;
    if (s <= 0) return 0;
    const xp = TAU_RISE * tauFall / (tauFall - TAU_RISE) * Math.log(tauFall / TAU_RISE);
    const pv = Math.exp(-xp / tauFall) - Math.exp(-xp / TAU_RISE);   // peak, for normalising
    return Math.max(0, (Math.exp(-s / tauFall) - Math.exp(-s / TAU_RISE)) / pv);
  }
  function shapeSamples(tauFall, x1, npts) {
    const xs = new Float64Array(npts), fr = new Float64Array(npts);
    for (let i = 0; i < npts; i++) {
      const x = X_ONSET + (x1 - X_ONSET) * i / (npts - 1);
      xs[i] = x; fr[i] = frac(tauFall, x);
    }
    return { xs, fr };
  }
  const NARROW = shapeSamples(TAU_FALL_US, X_ONSET + 52, 46);   // raw / amplified
  const WIDE = shapeSamples(TAU_FALL_MS, X_END, 132);           // peak-hold
  // the shared peak position (rise is the same for both; the peak sits a hair
  // later for the long fall, but close enough to share one dot / token origin)
  const X_PEAK = X_ONSET + TAU_RISE * TAU_FALL_US / (TAU_FALL_US - TAU_RISE) * Math.log(TAU_FALL_US / TAU_RISE);
  const TOKEN_X = X_PEAK;                       // the peak drops into the histogram
  const HOLD_COLOR = '#6ee7a8';                 // green — distinct from raw & amp

  /* deterministic events: [0] is the cosmic muon shown in the slow intro (and
     the settled frame), the rest a fixed random draw — so the page always shows
     the same pulse and the same spectrum every run */
  const base = new Float64Array(N);
  (function () {
    const rnd = mulberry32(0x51ac57);
    base[0] = 470;
    for (let i = 1; i < N; i++) base[i] = sampleBase(rnd);
  })();

  /* ---------- state ---------- */
  let root, svg, gainInput, thrInput, gainVal, thrVal, countOut, stateOut;
  let ovG, ovC, caps = {}, cardEls = {}, cardLit = {};
  let bars = [], P = {}, tokens = [];
  const counts = new Int32Array(BINS);
  let gain = GAIN.def, thr = THR.def;
  let t = 0, t0 = 0, raf = 0, running = false, ready = false, onScreen = false;
  let lastM = 0, lastState = '';

  /* how many events have been processed by time t (independent of the knobs, so
     the knobs can re-bin the same set live). Order is fixed: 0, then the stream,
     which accelerates (pow > 1) — slow at first, then faster. */
  function committed(tt) {
    if (tt >= END) return N;
    if (tt < C0) return 0;
    if (tt < STREAM) return 1;
    const u = clamp01((tt - STREAM) / (END - STREAM));
    return Math.min(N, 1 + Math.floor(Math.pow(u, 1.5) * (N - 1)));
  }

  /* re-bin the first m events at the current gain/threshold */
  function rebin(m) {
    counts.fill(0);
    let total = 0, sat = 0;
    for (let i = 0; i < m; i++) {
      const adc = adcAt(base[i], gain);
      if (adc < thr) continue;
      counts[Math.min(BINS - 1, Math.floor(adc / BINW))]++;
      total++;
      if (adc >= ADC_MAX) sat++;
    }
    let mx = 10;
    for (let i = 0; i < BINS; i++) if (counts[i] > mx) mx = counts[i];
    yMax = Math.ceil(mx * 1.12);
    return { total, sat };
  }

  const binCenter = i => (i + 0.5) * BINW;
  function binColor(i) {
    const c = binCenter(i), k = gain / GAIN.def;
    if (c >= BAND.gLo * k && c <= BAND.gHi * k) return 'var(--yellow)';
    if (c >= BAND.cLo * k && c <= Math.min(ADC_MAX, BAND.cHi * k)) return 'var(--blue-soft)';
    return '#7c88a4';
  }

  /* ---------- svg builders ---------- */
  function path(cls, extra) {
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('class', cls);
    p.setAttribute('fill', 'none');
    p.setAttribute('vector-effect', 'non-scaling-stroke');
    if (extra) for (const k in extra) p.setAttribute(k, extra[k]);
    svg.appendChild(p);
    return p;
  }
  const hline = (y, xa, xb) => `M${xa.toFixed(1)},${y.toFixed(1)}L${xb.toFixed(1)},${y.toFixed(1)}`;
  const vline = (x, ya, yb) => `M${x.toFixed(1)},${ya.toFixed(1)}L${x.toFixed(1)},${yb.toFixed(1)}`;
  const dot = (x, y) => `M${(x - 0.01).toFixed(2)},${y.toFixed(1)}L${(x + 0.01).toFixed(2)},${y.toFixed(1)}`;
  // draw a sampled pulse to a given amplitude; p = fraction drawn (left→right)
  function pathFor(sm, amp, p) {
    const n = Math.max(2, Math.round(sm.xs.length * clamp01(p)));
    let d = '';
    for (let i = 0; i < n; i++) d += (i ? 'L' : 'M') + sm.xs[i].toFixed(1) + ',' + Yproc(amp * sm.fr[i]).toFixed(1);
    return d;
  }
  function show(el, on, a) { if (!el) return; el.style.display = on ? '' : 'none'; if (on) el.style.opacity = (a == null ? 1 : a).toFixed(3); }
  function setCap(el, a, x, y, tr) {
    if (!el) return;
    el.style.opacity = a.toFixed(3);
    if (a > 0 && x != null) {
      el.style.left = clamp(x / 300 * 100, 0.5, 99.5).toFixed(1) + '%';
      el.style.top = clamp(y / 300 * 100, 0, 99).toFixed(1) + '%';
      el.style.transform = tr;
    }
  }

  /* ---------- the lane's current pulse ---------- */
  function currentEvent(tt) {
    // once settled, hold on the clean cosmic pulse (event 0) — the frame the
    // reader studies, and where the four captions sit
    if (tt >= END) return { i: 0, u: 1, intro: false };
    if (tt >= STREAM) { const m = committed(tt); return { i: Math.max(0, m - 1), u: 1, intro: false }; }
    if (tt < INTRO[0]) return null;
    return { i: 0, u: clamp01((tt - INTRO[0]) / (INTRO[1] - INTRO[0])), intro: true };
  }

  function drawLane(tt) {
    const ev = currentEvent(tt);
    if (!ev) {
      for (const k of ['raw', 'amp', 'hold', 'peak', 'thr']) show(P[k], false);
      for (const k in caps) setCap(caps[k], 0);
      syncCards(true, 0);
      return;
    }
    const intro = ev.intro, u = ev.u;
    const a0 = base[ev.i], ampA = adcAt(a0, gain);
    // Raw is the pre-amp input: it scales with the particle's energy but NOT with
    // the gain (turning the gain up grows the amplified trace, not this one). Its
    // absolute height is arbitrary (millivolts, never a number), so it is drawn a
    // bit taller than a literal 1/gain would be — else the first wave is
    // invisible — but always kept below the amplified trace.
    const rawA = Math.min(a0 * 0.18, ampA * 0.72);
    const over = ampA >= thr;

    // during the slow intro each stage is drawn in turn; afterwards all at once
    const pRaw = intro ? clamp01((u - 0.00) / 0.16) : 1;
    const pAmp = intro ? clamp01((u - 0.24) / 0.18) : 1;
    const pHold = intro ? clamp01((u - 0.48) / 0.22) : 1;
    const pThr = intro ? clamp01((u - 0.72) / 0.10) : 1;

    // 1 · raw µs pulse
    show(P.raw, pRaw > 0, 0.95);
    if (pRaw > 0) P.raw.setAttribute('d', pathFor(NARROW, rawA, pRaw));
    // 2 · amplified — the same pulse, taller
    show(P.amp, pAmp > 0);
    if (pAmp > 0) P.amp.setAttribute('d', pathFor(NARROW, ampA, pAmp));
    // 3 · peak-hold — the same pulse, stretched to ms
    const yPk = Yproc(ampA);
    show(P.hold, pHold > 0);
    show(P.peak, pHold > 0.12);
    if (pHold > 0) {
      P.hold.setAttribute('d', pathFor(WIDE, ampA, pHold));
      P.peak.setAttribute('d', dot(X_PEAK, yPk));
    }
    const dead = !over;
    P.hold.style.stroke = dead ? 'var(--muted)' : HOLD_COLOR;
    P.peak.style.stroke = dead ? 'var(--muted)' : '#fff3c4';
    P.peak.style.strokeWidth = '6.5';
    P.amp.style.opacity = dead ? '0.75' : '1';
    // 4 · threshold line — the "detect" stage
    show(P.thr, pThr > 0, 0.9);
    if (pThr > 0) {
      const f = over ? flare(intro ? clamp01((u - 0.74) / 0.16) : 0) : 0;
      P.thr.setAttribute('d', hline(Yproc(thr), PX0, PX0 + (PX1 - PX0) * (intro ? easeOut(pThr) : 1)));
      P.thr.style.strokeWidth = (1.8 + 1.8 * f).toFixed(2);
    }

    layoutCaptions(intro, u, STATIC || tt >= END, ampA, rawA);
    syncCards(intro, u);
  }

  /* Reveal the four captions one at a time as their stage is drawn; hide them
     during the fast stream (traces flicker), bring them back on the settled
     frame. Each rides beside its own trace. */
  const CAP_AT = { raw: 0.08, amp: 0.28, hold: 0.52, detect: 0.78 };
  function layoutCaptions(intro, u, settled, ampA, rawA) {
    const o = k => settled ? 1 : intro ? clamp01((u - CAP_AT[k]) / 0.06) : 0;
    const yTail = Yproc(ampA * frac(TAU_FALL_MS, 158));   // green tail height at x=158
    // "Raw signal" is wider than the gap left of the pulse, so it is left-aligned
    // and rides just above the small raw spike rather than clipping off the edge
    setCap(caps.raw, o('raw'), X_ONSET - 2, Yproc(rawA), 'translate(0,-135%)');
    setCap(caps.amp, o('amp'), X_PEAK + 3, Yproc(ampA), 'translate(0,-120%)');
    setCap(caps.hold, o('hold'), 158, yTail, 'translate(-50%,-130%)');
    setCap(caps.detect, o('detect'), 236, Yproc(thr), 'translate(-50%,-140%)');
  }

  /* The rail's four explanation cards light in step with the intro, so the
     student reads WHY each stage exists exactly as it is drawn. Once the intro
     is over every stage has happened, so all four stay lit. */
  function syncCards(intro, u) {
    for (const k in CAP_AT) {
      const el = cardEls[k];
      if (!el) continue;
      const on = STATIC ? true : intro === true ? u >= CAP_AT[k] : intro === false;
      if (cardLit[k] === on) continue;
      cardLit[k] = on;
      el.classList.toggle('is-on', on);
    }
  }

  /* ---------- tokens: the peak dropping into its bin ---------- */
  function spawnToken(i) {
    const adc = adcAt(base[i], gain);
    if (adc < thr) return;                 // rejected: nothing is written down
    if (tokens.length > 7) return;
    const bin = Math.min(BINS - 1, Math.floor(adc / BINW));
    tokens.push({ x0: TOKEN_X, y0: Yproc(adc), x1: Xhist(adc), y1: Yhist(counts[bin]) - 1, t: 0 });
  }
  function drawTokens(dt) {
    const DUR = 0.42;
    for (let k = tokens.length - 1; k >= 0; k--) {
      const tk = tokens[k];
      tk.t += dt;
      const el = P.tokens[k];
      if (!el) continue;
      const u = tk.t / DUR;
      if (u >= 1) { el.style.display = 'none'; tokens.splice(k, 1); continue; }
      const e = easeOut(u);
      const x = tk.x0 + (tk.x1 - tk.x0) * e;
      // a shallow arc: drop, then land — a straight line reads as a glitch
      const y = tk.y0 + (tk.y1 - tk.y0) * e - Math.sin(Math.PI * u) * 10;
      el.style.display = '';
      el.style.opacity = (1 - u * 0.3).toFixed(3);
      el.setAttribute('d', dot(x, y));
    }
    for (let k = tokens.length; k < P.tokens.length; k++) P.tokens[k].style.display = 'none';
  }

  /* ---------- overlay labels track the peaks as gain moves them ---------- */
  function layoutOverlays() {
    const k = gain / GAIN.def;
    const gC = Xhist(clamp((BAND.gLo + BAND.gHi) / 2 * k, 0, ADC_MAX));
    const cC = Xhist(clamp((BAND.cLo + BAND.cHi) / 2 * k, 0, ADC_MAX));
    const yb = (HY_BOT + 5) / 300 * 100;
    // keep the centred labels off both edges even when a high gain drives a band
    // center to the far right
    const pc = v => clamp(v / 300 * 100, 8, 92).toFixed(1) + '%';
    if (ovG) { ovG.style.left = pc(gC); ovG.style.top = yb.toFixed(1) + '%'; }
    if (ovC) { ovC.style.left = pc(cC); ovC.style.top = yb.toFixed(1) + '%'; }
  }

  /* ---------- draw ---------- */
  function render(dt) {
    const m = STATIC ? N : committed(t);
    const { total, sat } = rebin(m);

    for (let i = 0; i < BINS; i++) {
      const y = Yhist(counts[i]);
      bars[i].setAttribute('y', y.toFixed(1));
      bars[i].setAttribute('height', Math.max(0, HY_BOT - y).toFixed(1));
      bars[i].setAttribute('fill', binColor(i));
    }

    drawLane(STATIC ? END : t);

    if (!STATIC) {
      if (m > lastM) {                     // spawn a token for the newest few
        for (let i = Math.max(lastM, m - 3); i < m; i++) spawnToken(i);
        lastM = m;
      }
      drawTokens(dt || 0);
    }

    countOut.textContent = window.I18N ? window.I18N.num(total) : String(total);
    gainVal.textContent = String(gain);
    thrVal.textContent = String(thr);

    const state = (sat > total * 0.06 && total > 20) ? 'sat' : '';
    if (state !== lastState) {
      lastState = state;
      stateOut.textContent = state ? T('sig.state.' + state) : '';
      root.classList.toggle('is-sat', state === 'sat');
    }
    layoutOverlays();
  }

  /* ---------- run ---------- */
  let last = 0;
  function loop(now) {
    if (!running) return;
    const dt = last ? (now - last) / 1000 : 0;
    last = now;
    t = Math.min(END, (now - t0) / 1000);
    render(dt);
    if (t >= END) {                        // settle: drop any tokens still in flight
      running = false;
      tokens.length = 0;
      for (const el of P.tokens) el.style.display = 'none';
      render(0);
      return;
    }
    raf = requestAnimationFrame(loop);
  }
  function start() {
    if (!ready) return;
    if (STATIC) { render(0); return; }
    counts.fill(0); tokens.length = 0; lastM = 0; last = 0;
    for (const el of P.tokens) el.style.display = 'none';
    t = 0; t0 = performance.now();
    if (!running) { running = true; raf = requestAnimationFrame(loop); }
  }
  function stop() { running = false; cancelAnimationFrame(raf); }

  /* ---------- screen enter / leave ---------- */
  function enter() {
    onScreen = true;
    if (!ready) return;
    // re-entering replays the whole story from the first pulse
    stop();
    start();
  }
  function leave() {
    onScreen = false;
    stop();
    if (ready && !STATIC) { t = 0; render(0); }
  }

  /* dragging a knob abandons the fill and hands the spectrum over; jumping to
     END is what makes the slider feel immediate instead of racing the clock */
  function takeOver() { if (running) { stop(); t = END; } else if (t < END) t = END; }
  function bindSlider(input, apply, key) {
    input.setAttribute('aria-label', T(key));
    input.addEventListener('input', () => { takeOver(); apply(+input.value); render(0); });
    // give the keyboard back to the deck once the drag is over, so Shift+←/→
    // pages screens again instead of nudging the slider
    input.addEventListener('pointerup', () => input.blur());
    input.addEventListener('keydown', e => { if (e.key === 'Escape') input.blur(); });
    return () => input.setAttribute('aria-label', T(key));
  }

  function init() {
    root = document.getElementById('sigchain');
    if (!root) return;
    try {
      svg = root.querySelector('.sig-graph svg');
      gainInput = document.getElementById('sig-gain');
      thrInput = document.getElementById('sig-thr');
      gainVal = document.querySelector('.sig-gain-val');
      thrVal = document.querySelector('.sig-thr-val');
      countOut = document.querySelector('.sig-count');
      stateOut = document.querySelector('.sig-state');
      ovG = root.querySelector('.sig-ov-gamma');
      ovC = root.querySelector('.sig-ov-cosmic');
      caps = {
        raw: root.querySelector('.sig-cap-raw'),
        amp: root.querySelector('.sig-cap-amp'),
        hold: root.querySelector('.sig-cap-hold'),
        detect: root.querySelector('.sig-cap-detect'),
      };
      const screen = document.getElementById(SCREEN_ID);
      if (screen) {
        for (const el of screen.querySelectorAll('.ro.step[data-sg]')) cardEls[el.dataset.sg] = el;
      }
      if (!svg || !gainInput || !thrInput || !countOut) return;

      // histogram bars first, so the lane and its overlays draw on top
      for (let i = 0; i < BINS; i++) {
        const r = document.createElementNS(NS, 'rect');
        r.setAttribute('class', 'sg-bar');
        r.setAttribute('x', (Xhist(i * BINW) + 0.3).toFixed(1));
        r.setAttribute('width', Math.max(0.4, (HX1 - HX0) / BINS - 0.6).toFixed(2));
        r.setAttribute('y', HY_BOT); r.setAttribute('height', 0);
        svg.appendChild(r);
        bars.push(r);
      }
      // axes / divider
      path('sg-axis').setAttribute('d', hline(PY_BOT, PX0, PX1));         // lane baseline
      // the lane's ceiling. Without it the empty upper half reads as wasted
      // space rather than as what it is: the headroom the gain knob spends.
      path('sg-full').setAttribute('d', hline(PY_TOP, PX0, PX1));
      path('sg-axis').setAttribute('d', hline(HY_BOT, HX0, HX1));         // histogram baseline
      path('sg-div').setAttribute('d', hline(DIV_Y, PX0, PX1));
      for (const a of [0, 500, 1000]) {
        path('sg-tick').setAttribute('d', vline(Xhist(a), HY_BOT, HY_BOT + 4));
      }
      // histogram threshold (vertical) + lane threshold (horizontal, in drawLane)
      P.thrV = path('sg-thr-v');
      P.thr = path('sg-thr');
      P.raw = path('sg-raw');
      P.amp = path('sg-amp');
      P.hold = path('sg-hold');
      P.peak = path('sg-peak', { 'stroke-linecap': 'round' });
      P.tokens = [];
      for (let i = 0; i < 8; i++) { const p = path('sg-token', { 'stroke-linecap': 'round' }); p.style.display = 'none'; P.tokens.push(p); }

      gain = GAIN.def; thr = THR.def;
      gainInput.value = String(gain); thrInput.value = String(thr);
      const reGain = bindSlider(gainInput, v => { gain = clamp(v, GAIN.min, GAIN.max); }, 'sig.a11y.gain');
      const reThr = bindSlider(thrInput, v => { thr = clamp(v, THR.min, THR.max); updThrV(); }, 'sig.a11y.thr');
      updThrV();

      const replay = document.getElementById('sig-replay');
      if (replay) replay.addEventListener('click', start);

      ready = true;
      render(0);

      // language: the two aria labels and the saturation flag are the only
      // strings this module writes itself, so re-issue them on a switch
      if (window.I18N) {
        window.I18N.onChange(() => {
          reGain(); reThr();
          lastState = ' ';           // force the flag to be rewritten
          render(0);
        });
      }
      document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
      if (onScreen) enter();              // deep-linked straight to #s-sig
    } catch (err) {
      console.error('sigchain2.js:', err && err.message);
    }
  }

  function updThrV() { if (P.thrV) P.thrV.setAttribute('d', vline(Xhist(thr), HY_TOP, HY_BOT)); }

  window.SIGCHAIN2 = { init, enter, leave, replay: start };

  /* defer scripts run in order, before DOMContentLoaded, so DECK exists and
     main2.js's DECK.init() has not fired yet — registering here cannot be missed */
  init();
  if (window.DECK) {
    window.DECK.onChange(id => { if (id === SCREEN_ID) enter(); else leave(); });
  }
})();

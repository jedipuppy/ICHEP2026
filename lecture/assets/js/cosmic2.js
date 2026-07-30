/* ============================================================
 * cosmic2.js — 宇宙線とは（画面①「準備1」）
 *
 * 遠い宇宙で生まれた1個の粒子を、手のひらに届くまで**一度も切らずに**追う。
 *
 * 切れ目が無いことの仕掛けは2つだけ:
 *
 *   ① カメラは粒子を追い続ける。
 *      粒子の残り距離 |pY| から画角と視点を導くので、粒子はいつも画面の
 *      上から27%、地面(y=0)はいつも73%に来る。枠は動かず、世界のほうが
 *      20桁ぶんスケールしていく。場面の差し替えが存在しないので、
 *      切れ目も存在しない。
 *
 *   ② 地球は1つのオブジェクトのまま育つ。
 *      点 → 小さな円 → 画面いっぱいの球 → 平らな地面。同じ円を描き続ける
 *      だけで、宇宙と地上が地続きになる。大気も同じく、輪が帯に育つ。
 *
 * 世界座標は**メートル・y は下向き・原点は手のひら**。地球の中心は y = +Re。
 * 物理の数は physics2.js（PHYS2.cosmic）だけが持つ。ここには書かない。
 *
 * 章立て（レールの行程表と対応）:
 *   0 超新星で生まれる  1 銀河を旅する  2 太陽系に入る
 *   3 磁気圏に入る      4 大気で砕ける  5 手のひらを抜ける
 *
 * 山場は高度20kmの受け渡し。カメラがそこで一度止まり、空気シャワーが
 * 目の前で開く。追う対象が陽子からミュオン1本へ移るのはこの1回だけ。
 * ============================================================ */
(function () {
  'use strict';

  const STATIC = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    || /[?&](static|noanim)/.test(location.search);
  const NS = 'http://www.w3.org/2000/svg';
  const SCREEN_ID = 's-cosmic';
  const T = function () { return window.T ? window.T.apply(null, arguments) : ''; };
  const C = window.PHYS2 && window.PHYS2.cosmic;
  const J = C && C.JOURNEY;

  const COL = {
    p: '#9dbcfb', he: '#f0b810', z: '#ff8a8f',
    had: '#dfe7f8', em: '#f0b810', mu: '#8fb6ff', nu: '#55d8c4'
  };

  /* ---------- 小道具 ---------- */
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const clamp01 = v => clamp(v, 0, 1);
  const lerp = (a, b, u) => a + (b - a) * u;
  const easeInOut = u => u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
  /* 台形の窓。u が [a,b] のあいだ 1、その外側 fade ぶんで 0 に落ちる。
     どの飾りも「出てきて、消える」だけなので、これ1本で足りる。 */
  function win(u, a, b, fade) {
    fade = fade || 0.035;
    if (u <= a - fade || u >= b + fade) return 0;
    if (u < a) return (u - a + fade) / fade;
    if (u > b) return (b + fade - u) / fade;
    return 1;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function mk(tag, attrs, parent) {
    const n = document.createElementNS(NS, tag);
    if (attrs) for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function set(n, attrs) { for (const k in attrs) n.setAttribute(k, attrs[k]); }
  function show(n, on) { n.style.display = on ? '' : 'none'; }
  function op(n, v) { n.setAttribute('opacity', v.toFixed(3)); }

  /* ============================================================
   * 旅の目盛り —— u ∈ [0,1] が「超新星から手のひらまで」
   * ============================================================ */
  const LOG_TOP = 19, LOG_BOT = -1;          /* log10(残り距離[m]) */
  const distAt = u => Math.pow(10, lerp(LOG_TOP, LOG_BOT, u));
  const uAtDist = d => (LOG_TOP - Math.log10(d)) / (LOG_TOP - LOG_BOT);
  const pyAt = u => -distAt(u);              /* 粒子の世界y（負＝上空） */

  /* 高度[km] ↔ u（大気の中でだけ意味がある） */
  const kmAt = u => distAt(u) / 1000;

  /* ---------- テンポ ----------
     等速で降りると、何もない星間の8桁に4割の時間を使ってしまう。
     区間ごとに秒数を配り、見せ場（磁気圏・大気・地表）を長く取る。
     hold は「カメラを止めて時間だけ流す」区間 —— 衝突の瞬間に使う。 */
  let U_HIT = 0.735;                          /* 初回衝突。init で physics から出す */
  let U_MAG = 0.56;                           /* 磁気圏がいちばん大きく見える高さ */
  /* 区間の切れ目は名前で書き、物理から決まる3か所（超新星・磁気圏・衝突）は
     buildLegs で数値に直す。カメラを止める hold が「見せ場」。 */
  const SPEC = [
    ['sn', 'sn', 8.0, true],        /* ← 超新星。爆発と「衝撃波での加速」を見せきる */
    ['sn', 0.06, 3.0],
    [0.06, 0.34, 6.0],
    [0.34, 'sun', 2.0],
    ['sun', 'sun', 4.0, true],      /* ← 太陽。吹き出しとフレアを見せる */
    ['sun', 0.53, 4.0],
    [0.53, 'mag', 2.5],
    ['mag', 'mag', 3.5, true],      /* ← 磁気圏。弾かれる粒子とオーロラ */
    ['mag', 0.70, 6.0],
    [0.70, 'hit', 3.0],
    ['hit', 'hit', 3.5, true],      /* ← 衝突。空気シャワーが開く */
    ['hit', 0.90, 8.0],
    [0.90, 1.00, 6.0]
  ];
  let U_SUN = 0.395;                          /* 太陽がいちばん大きく見える高さ */
  let LEGS = [], TOTAL = 0;
  function buildLegs() {
    U_SUN = uAtDist(J.au * 0.85);
    U_MAG = uAtDist(J.magneto * 1.6);
    U_HIT = uAtDist(C.ATM.firstHit * 1000);
    const at = v => v === 'sn' ? 0 : v === 'sun' ? U_SUN
      : v === 'mag' ? U_MAG : v === 'hit' ? U_HIT : v;
    TOTAL = 0;
    LEGS = SPEC.map(sp => {
      const g = { u0: at(sp[0]), u1: at(sp[1]), s: sp[2], hold: !!sp[3], t0: TOTAL };
      TOTAL += sp[2];
      return g;
    });
  }
  function uAtTime(t) {
    if (t <= 0) return 0;
    if (t >= TOTAL) return 1;
    for (const g of LEGS) {
      if (t < g.t0 + g.s) return g.hold ? g.u0 : lerp(g.u0, g.u1, (t - g.t0) / g.s);
    }
    return 1;
  }
  function timeAtU(u) {
    /* hold は幅0なので、その手前の時刻を返す（掴んで動かしたとき用） */
    for (const g of LEGS) {
      if (g.hold) continue;
      if (u <= g.u1) return g.t0 + (u <= g.u0 ? 0 : (u - g.u0) / (g.u1 - g.u0) * g.s);
    }
    return TOTAL;
  }

  /* ---------- 章（レールの行程表と対応） ---------- */
  const CHAPS = [
    { u0: 0.00 }, { u0: 0.06 }, { u0: 0.34 },
    { u0: 0.53 }, { u0: 0.70 }, { u0: 0.90 }
  ];
  function chapAt(u) {
    let i = 0;
    for (let k = 0; k < CHAPS.length; k++) if (u >= CHAPS[k].u0) i = k;
    return i;
  }

  /* ============================================================
   * 状態
   * ============================================================ */
  let root = null, svg = null, chartSvg = null;
  let ready = false, onScreen = false, running = false, raf = 0, last = 0;
  let t = 0, u = 0, playing = true, bloom = 0, dragging = false;
  let fly = null;                       /* 行程表から飛んでいる最中 */
  let W = 0, H = 0, S = 0, laidOut = false;
  let camY = 0, zoom = 1, span = 1;
  let chapNow = -1;
  const caps = {};
  let trackRows = [], nowEl = null, roEl = null, uInput = null, playBtn = null;

  /* ---------- 世界の目印 ---------- */
  const SUN = { x: -0.62, y: -0.92 };   /* au 単位。軸から外して横切らせる */
  /* 太陽は 1au では本当は 0.5°（画面で2px）しかない。何も見えないので
     見かけを大きく描く。位置と距離は実寸のまま。 */
  const SUN_MAG = 30;

  /* ---------- 超新星でのフェルミ加速 ----------
     衝撃波の面を陽子が**何度も行き来**し、往復のたびに少しずつ速くなる。
     速くなりすぎると衝撃波に捕まえておけなくなり、飛び出す —— それが宇宙線。
     ここでは往復を6回だけ見せる（実際は何万回で、1回の増分はごくわずか）。 */
  const SN_HOLD = 8.0;      /* 出発点でカメラが止まっている秒数 */
  const SN_T0 = 1.7;        /* 爆発から、加速が見え始めるまで */
  const SN_PER = 0.78;      /* 往復1回 */
  const SN_N = 6;           /* 見せる往復の回数 */
  let snT = SN_HOLD;

  const shockR = tt => S * (0.105 + Math.min(tt, SN_HOLD) * 0.019);
  /* 何回目の往復まで済んだか（＝エネルギーの段数） */
  function fermiStep(tt) {
    return clamp(Math.floor((tt - SN_T0) / SN_PER) + 1, 0, SN_N);
  }
  /* 時刻 tt での陽子の位置。衝撃波の面を横切って内・外へ振れる */
  function fermiPos(tt, cx, cy, out) {
    /* 面に沿ってゆっくり流れながら横切る。流れが小さいと軌跡が自分に
       重なってただの落書きになるので、少しずつ横へ送る。 */
    const R = shockR(tt), th = -1.05 + tt * 0.16;
    let r;
    if (tt < SN_T0) r = R;
    else {
      const frac = (tt - SN_T0) / SN_PER, n = Math.floor(frac);
      if (n >= SN_N) {
        r = R + (tt - (SN_T0 + SN_N * SN_PER)) * S * 0.55;   /* 捕まえておけなくなって飛び出す */
      } else {
        const f = frac - n;
        /* 折り返しは三角波にする。sin だと山なりで「跳ね返された」に見えない。
           振れ幅は往復のたびに大きくなる ＝ 速くなっている。 */
        const tri = 1 - Math.abs(2 * f - 1);
        r = R + tri * R * (0.26 + n * 0.13) * (n % 2 ? 1 : -1);
      }
    }
    out[0] = cx + Math.cos(th) * r;
    out[1] = cy + Math.sin(th) * r;
    return out;
  }
  const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const sup = n => String(n).split('').map(c => SUP[+c]).join('');
  const tmp = [0, 0];
  /* シャワーの横幅のスケール [m]。本物の空気シャワーは高さ20kmに対して
     広がりが1〜2km、つまり10:1 の細長い糸で、そのまま描くと「シャワー」に
     見えない。ここは**横だけ 3〜4倍に誇張**している（縦＝高度は実寸）。 */
  const LAT_M = 8000;

  /* ============================================================
   * 空気シャワーの木（生成ロジックは据え置き。座標の意味だけ world へ）
   *   u1/u2 … 横位置（LAT_M 倍でメートル）   h1/h2 … 高度[km]
   * ============================================================ */
  const tree = [];
  let latOff = 0, muTrack = null;
  function seg(a, h1, b, h2, kind, w) {
    tree.push({ a: a, h1: h1, b: b, h2: h2, kind: kind, w: w });
  }
  function growShower() {
    tree.length = 0;
    const rnd = mulberry32(19121007);          /* ヘスの気球実験の日を種に */
    const TOP = C.ATM.top, HIT = C.ATM.firstHit;

    /* 一次陽子。追っている粒子そのものの通り道 */
    seg(0, TOP, 0, HIT, 'pri', 2.6);

    /* π⁰ → γγ → e⁺e⁻ の雪崩。横に広がりながら、下では吸われて止まる */
    function em(x, h, dir, len, depth) {
      if (depth > 2 || h < 2.0) return;
      const nh = Math.max(1.4, h - len * (2.4 + rnd() * 1.6));
      const nx = x + dir * len * (0.10 + rnd() * 0.10);
      seg(x, h, nx, nh, 'em', 1.5 - depth * 0.35);
      for (let i = 0; i < (depth < 2 ? 2 : 0); i++) {
        em(nx, nh, i === 0 ? dir : -dir * (0.5 + rnd() * 0.8), len * 0.62, depth + 1);
      }
    }
    /* π± → μ± + ν。μ はほとんど減らずに地表まで、ν はそのまま地面を抜ける */
    function muon(x, h, slope) {
      seg(x, h, x + slope * h * 0.028, 0, 'mu', 1.8);
      if (rnd() < 0.55) seg(x, h, x + slope * h * 0.05 + 0.06, -3.2, 'nu', 1.0);
    }

    /* ハドロン芯。ぶつかるたびに弱り、そのたびに π を撒く */
    let x = 0, h = HIT, w = 2.2;
    while (h > 4.5 && w > 0.55) {
      const nh = Math.max(3.0, h - (1.8 + rnd() * 1.6));
      const nx = x + (rnd() - 0.5) * 0.045;
      seg(x, h, nx, nh, 'had', w);
      for (let i = 0, n = rnd() < 0.55 ? 2 : 1; i < n; i++) em(nx, nh, i === 0 ? 1 : -1, 1.0, 0);
      if (rnd() < 0.8) muon(nx, nh, (rnd() - 0.5) * 2);
      x = nx; h = nh; w *= 0.72;
    }

    /* 手のひらまで追いかけるミュオンを1本選ぶ。地面での横位置がいちばん
       中心に近いものにして、木全体をずらし、その1本が原点に落ちるようにする。
       ずれは木のスケール（±2km）では誤差、手のひらのスケールでは正確。 */
    let best = null;
    for (const s of tree) {
      if (s.kind !== 'mu' || s.h2 !== 0) continue;
      if (!best || Math.abs(s.b) < Math.abs(best.b)) best = s;
    }
    if (best) { latOff = -best.b; muTrack = best; }
  }
  /* 追跡ミュオンの横位置（高度 h[km] のとき）[m] */
  function muX(h) {
    if (!muTrack) return 0;
    const s = muTrack;
    if (h >= s.h1) return (s.a + latOff) * LAT_M;
    if (h <= 0) return 0;
    return lerp((s.b + latOff) * LAT_M, (s.a + latOff) * LAT_M, h / s.h1);
  }

  /* ============================================================
   * 追っている粒子
   * ============================================================ */
  /* 世界x。銀河のうちは磁場でふらつき、磁気圏で曲げられ、
     衝突からあとは選んだミュオンに乗り換える。 */
  function trackX(uu) {
    const d = distAt(uu);
    if (uu >= U_HIT) return muX(kmAt(uu));
    /* ふらつきの振幅は距離に比例させる（見かけの角度が一定になる）。
       衝突点にきっちり収まるよう、大気に入るあたりで 0 へ絞る。 */
    const taper = clamp01((U_HIT - uu) / 0.16);
    const wig = Math.sin(uu * 31.0) * 0.22 + Math.sin(uu * 12.3 + 1.1) * 0.12;
    /* 磁気圏でひと曲げ（弾かれずに突き抜ける、その代わり進路は曲がる） */
    const bend = win(uu, 0.56, 0.72, 0.05) * 0.14;
    return d * (wig + bend) * taper;
  }

  /* ============================================================
   * 要素プール
   * ============================================================ */
  const P = {};
  /* 太陽風は 30 本＋フレアぶん 8 本（後ろの8本がフレア用）。
     まばらだと「太陽から出ている」ことが読めないので密度を持たせる。 */
  const STAR_N = 110, WIND_N = 38, FLARE_N = 8, DEFL_N = 14, SEG_N = 150, DROP_N = 36;
  const stars = [], wind = [], defl = [], drops = [];

  function seedBits() {
    const rnd = mulberry32(20260731);
    stars.length = 0;
    for (let i = 0; i < STAR_N; i++) {
      stars.push({
        x: rnd(), y: rnd(), r: 0.4 + rnd() * 1.5,
        far: rnd() < 0.55,                     /* 遠い層はゆっくり流れる */
        ph: rnd() * 6.28, sp: 0.6 + rnd() * 1.4
      });
    }
    wind.length = 0;
    for (let i = 0; i < WIND_N; i++) wind.push({ a: rnd(), ph: rnd(), sp: 0.5 + rnd() * 0.8 });
    defl.length = 0;
    for (let i = 0; i < DEFL_N; i++) {
      defl.push({ x: (rnd() - 0.5) * 2, ph: rnd(), sp: 0.30 + rnd() * 0.35, pole: rnd() < 0.45 });
    }
    drops.length = 0;
    for (let i = 0; i < DROP_N; i++) drops.push({ alive: false });
  }

  function buildStage() {
    P.gSky = mk('g', {}, svg);          /* 星・天の川（画面座標） */
    P.gFar = mk('g', {}, svg);          /* 超新星・銀河磁場・太陽 */
    P.gEarth = mk('g', {}, svg);        /* 地球と大気（世界座標） */
    P.gMag = mk('g', {}, svg);          /* 磁気圏 */
    P.gAtm = mk('g', {}, svg);          /* 高度目盛り・シャワー・雨・手のひら */
    P.gHud = mk('g', {}, svg);          /* 成分比の帯・追跡粒子 */

    /* 天の川。斜めの多角形にすると、縦グラデが辺と噛み合わず端が硬く出る。
       素直な矩形を傾けて置き、グラデは矩形の軸に沿わせる。 */
    P.milky = mk('rect', { class: 'cr-milky' }, P.gSky);
    P.stars = [];
    for (let i = 0; i < STAR_N; i++) P.stars.push(mk('circle', { class: 'cr-star' }, P.gSky));

    /* 超新星と、そこでの加速 */
    P.snGlow = mk('circle', { class: 'cr-sn-glow' }, P.gFar);
    P.snRing = [mk('circle', { class: 'cr-sn-ring' }, P.gFar), mk('circle', { class: 'cr-sn-ring' }, P.gFar),
      mk('circle', { class: 'cr-sn-ring' }, P.gFar)];
    P.shock = mk('circle', { class: 'cr-shock' }, P.gFar);       /* 加速の現場になる面 */
    P.fermi = mk('path', { class: 'cr-fermi' }, P.gFar);          /* 行ったり来たりの軌跡 */
    /* 面を横切った回数の印。これがあると「何度も」が数えられる */
    P.snHits = [];
    for (let i = 0; i < SN_N; i++) P.snHits.push(mk('circle', { class: 'cr-snhit' }, P.gFar));
    P.snCore = mk('circle', { class: 'cr-sn-core' }, P.gFar);
    /* エネルギーの目盛り。往復のたびに1段上がる */
    P.gauge = mk('g', { class: 'cr-gauge' }, P.gFar);
    P.gaugeBg = mk('rect', { class: 'cr-gauge-bg', rx: 3 }, P.gauge);
    P.gaugeFill = mk('rect', { class: 'cr-gauge-fill', rx: 3 }, P.gauge);
    P.gaugeT = mk('text', { class: 'cr-gauge-t' }, P.gauge);
    P.gaugeL = window.I18N.mark(mk('text', { class: 'cr-gauge-l' }, P.gauge), 'cr.sn.energy');
    /* 銀河磁場の線 */
    P.field = [];
    for (let i = 0; i < 5; i++) P.field.push(mk('path', { class: 'cr-field' }, P.gFar));
    /* 太陽。表面から吹き出す粒子（太陽風）と、ときどき起きるフレア */
    P.sunGlow = mk('circle', { class: 'cr-sun-glow' }, P.gFar);
    P.sun = mk('circle', { class: 'cr-sun' }, P.gFar);
    P.flareArc = mk('path', { class: 'cr-flare-arc' }, P.gFar);
    P.wind = [];
    for (let i = 0; i < WIND_N; i++) P.wind.push(mk('path', { class: 'cr-wind' }, P.gFar));

    /* 地球と大気。円のままでは大きくなりすぎるので、ある大きさから矩形に差し替える */
    P.atmC = mk('circle', { class: 'cr-atm' }, P.gEarth);
    P.atmR = mk('rect', { class: 'cr-atm' }, P.gEarth);
    P.earthC = mk('circle', { class: 'cr-earth' }, P.gEarth);
    P.earthR = mk('rect', { class: 'cr-ground' }, P.gEarth);
    P.limb = mk('path', { class: 'cr-limb' }, P.gEarth);

    /* 磁気圏 */
    P.bow = mk('path', { class: 'cr-bow' }, P.gMag);
    P.dip = [];
    for (let i = 0; i < 8; i++) P.dip.push(mk('path', { class: 'cr-dip' }, P.gMag));
    P.aur = [mk('path', { class: 'cr-aur' }, P.gMag), mk('path', { class: 'cr-aur' }, P.gMag)];
    P.defl = [];
    for (let i = 0; i < DEFL_N; i++) P.defl.push(mk('path', { class: 'cr-defl' }, P.gMag));

    /* 高度目盛り */
    P.axis = mk('g', { class: 'cr-axis' }, P.gAtm);
    P.marks = [];
    for (let i = 0; i < 10; i++) {
      P.marks.push({ line: mk('line', {}, P.axis), text: mk('text', { 'text-anchor': 'start' }, P.axis) });
    }
    /* シャワー */
    P.segs = [];
    for (let i = 0; i < SEG_N; i++) P.segs.push(mk('path', { class: 'cr-seg' }, P.gAtm));
    P.hit = mk('circle', { class: 'cr-hit' }, P.gAtm);
    /* 手のひらと検出器と雨 */
    P.palm = mk('rect', { class: 'cr-palm' }, P.gAtm);
    P.palmDim = mk('path', { class: 'cr-dim' }, P.gAtm);
    P.palmDimT = mk('text', { class: 'cr-dim-t', 'text-anchor': 'middle' }, P.gAtm);
    P.det = mk('use', { href: '#det-unit' }, P.gAtm);
    P.drops = [];
    for (let i = 0; i < DROP_N; i++) P.drops.push(mk('path', { class: 'cr-seg cr-k-mu' }, P.gAtm));
    P.flashes = [];
    for (let i = 0; i < 8; i++) P.flashes.push({ el: mk('circle', { class: 'cr-flash' }, P.gAtm), t: 0, x: 0, y: 0 });

    /* 成分比の帯（追っている粒子のところに出る）と、粒子そのもの */
    P.band = mk('g', { class: 'cr-cursor' }, P.gHud);
    P.bandR = [mk('rect', {}, P.band), mk('rect', {}, P.band), mk('rect', {}, P.band)];
    P.bandT = [mk('text', {}, P.band), mk('text', {}, P.band), mk('text', {}, P.band)];
    P.trail = mk('path', { class: 'cr-trail' }, P.gHud);
    P.head = mk('circle', { class: 'cr-head' }, P.gHud);
  }

  /* ============================================================
   * カメラ
   * ============================================================ */
  function camera() {
    const pY = pyAt(u);
    span = 2.2 * Math.abs(pY);
    camY = pY / 2;
    zoom = H / span;
  }
  const sxOf = wx => W / 2 + wx * zoom;
  const syOf = wy => H / 2 + (wy - camY) * zoom;
  /* 画面に出る範囲かどうか（線分の粗い間引き用） */
  const onScreenY = y => y > -H * 1.5 && y < H * 2.5;

  /* ============================================================
   * レイアウト
   * ============================================================ */
  const L = {};
  function layout() {
    /* 画面が hidden のあいだステージは 0×0。負の幅の矩形を作らないよう、
       見えるまで何もしない（見えたら enter か ResizeObserver が呼び直す）。 */
    if (!root || root.clientWidth < 2 || root.clientHeight < 2) { laidOut = false; return; }
    W = root.clientWidth | 0; H = root.clientHeight | 0; S = Math.min(W, H);
    set(svg, { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H });
    L.fs = clamp(S * 0.030, 9, 13);
    L.axisX = Math.max(8, W * 0.012);
    laidOut = true;
    for (let i = 0; i < STAR_N; i++) set(P.stars[i], { r: stars[i].r.toFixed(2) });
    P.marks.forEach(m => set(m.text, { 'font-size': L.fs.toFixed(1) }));
    P.bandT.forEach(x => set(x, { 'font-size': (L.fs * 0.92).toFixed(1), 'text-anchor': 'middle' }));
    set(P.palmDimT, { 'font-size': (L.fs * 0.92).toFixed(1) });
    placeCaps();
  }

  /* ============================================================
   * 描画
   * ============================================================ */

  /* ---------- 空（画面座標。視差で降下感を出す） ---------- */
  function drawSky() {
    /* 星は磁気圏に入るころまで残す。真っ黒の宇宙は「何も無い」ではなく
       「描き忘れ」に見えるので、薄くても置いておく。 */
    const a = win(u, 0, 0.60, 0.10);
    op(P.gSky, a);
    if (a <= 0) { show(P.gSky, false); return; }
    show(P.gSky, true);
    /* 遠い層はほとんど動かず、近い層は速く流れる。これが「落ちている」感覚 */
    for (let i = 0; i < STAR_N; i++) {
      const s = stars[i], k = s.far ? 0.25 : 1.0;
      const y = ((s.y + u * k * 2.4) % 1 + 1) % 1;
      set(P.stars[i], { cx: (s.x * W).toFixed(1), cy: (y * H).toFixed(1) });
      op(P.stars[i], (0.30 + 0.45 * (0.5 + 0.5 * Math.sin(t * s.sp + s.ph))) * (s.far ? 0.7 : 1));
    }
    /* 天の川。1000光年の地点ではまだ銀河の中にいるので、外から渦は見えない。
       太陽系に入るころには意味を失うので、そこで消す。 */
    const my = (0.30 + u * 0.9) * H, mh = H * 0.26;
    op(P.milky, win(u, 0, 0.34, 0.08));
    set(P.milky, {
      x: -W * 0.2, y: (my - mh / 2).toFixed(1), width: W * 1.4, height: mh.toFixed(1),
      transform: 'rotate(-7 ' + (W / 2).toFixed(0) + ' ' + my.toFixed(0) + ')'
    });
  }

  /* ---------- 超新星・銀河磁場・太陽 ---------- */
  function drawFar() {
    /* 超新星はすぐ後ろへ流れ去る（それが「離れていく」ということ）。
       出発点で一度カメラが止まるので、爆発と加速はそこで見せきる。 */
    const aSN = win(u, 0, 0.02, 0.012);
    const aF = win(u, 0.05, 0.36, 0.06);
    const aSun = win(u, 0.30, 0.58, 0.07);
    show(P.gFar, aSN + aF + aSun > 0);
    if (aSN + aF + aSun <= 0) return;

    /* ── 超新星と、そこでの加速 ──
       ①星が爆発する ②衝撃波が広がる ③陽子がその面を何度も行き来して
       少しずつ速くなる ④速くなりすぎて飛び出す、を順に見せる。 */
    [P.snCore, P.snGlow, P.shock, P.fermi, P.gauge].concat(P.snRing).forEach(e => op(e, aSN));
    show(P.shock, aSN > 0); show(P.fermi, aSN > 0); show(P.gauge, aSN > 0);
    if (aSN > 0) {
      const y = syOf(-J.snDist), x = sxOf(0);
      /* 爆発の閃光。最初の1秒だけ大きく光る */
      const burst = clamp01(1 - snT / 1.1);
      const r = S * (0.020 + burst * 0.055);
      set(P.snCore, { cx: x, cy: y, r: r.toFixed(1) });
      set(P.snGlow, { cx: x, cy: y, r: (r * 4.6).toFixed(1) });
      op(P.snGlow, aSN * (0.35 + burst * 0.65));

      /* 広がる衝撃波。いちばん外の1本を太くして「面」として見せ、
         その面のうえで加速が起きていることが分かるようにする */
      const R = shockR(snT);
      set(P.shock, { cx: x, cy: y, r: R.toFixed(1) });
      op(P.shock, aSN * clamp01((snT - 0.5) / 0.6));
      P.snRing.forEach((e, i) => {
        const k = ((snT * 0.20 + i / 3) % 1);
        set(e, { cx: x, cy: y, r: (r + k * R).toFixed(1) });
        op(e, aSN * (1 - k) * 0.45);
      });

      /* 陽子の軌跡。直近2.6秒ぶんを引き直す（毎フレーム解析的に出すので、
         つまみで戻しても同じ絵になる） */
      const n = fermiStep(snT);
      let d = '';
      for (let i = 0; i <= 72; i++) {
        const tt = Math.max(SN_T0 - 0.2, snT - 4.2 + 4.2 * i / 72);
        fermiPos(tt, x, y, tmp);
        d += (i ? 'L' : 'M') + tmp[0].toFixed(1) + ',' + tmp[1].toFixed(1);
      }
      set(P.fermi, { d: d });
      op(P.fermi, aSN * clamp01((snT - SN_T0 + 0.4) / 0.4));

      /* 横切った跡。1回ごとに1つ増え、そのたび一瞬ふくらむ */
      P.snHits.forEach((e, i) => {
        const th = SN_T0 + (i + 1) * SN_PER;      /* i+1 回目の折り返し */
        if (snT < th) { show(e, false); return; }
        show(e, true);
        fermiPos(th, x, y, tmp);
        const pop = clamp01(1 - (snT - th) / 0.45);
        set(e, { cx: tmp[0].toFixed(1), cy: tmp[1].toFixed(1), r: (S * (0.006 + pop * 0.011)).toFixed(1) });
        op(e, aSN * (0.45 + pop * 0.55));
      });

      /* エネルギーの目盛り。往復1回ごとに1段上がる */
      const gw = Math.min(W * 0.30, S * 0.34), gx = x + S * 0.10, gy = y - S * 0.20;
      const gh = Math.max(5, S * 0.017);
      set(P.gaugeBg, { x: gx.toFixed(1), y: gy.toFixed(1), width: gw.toFixed(1), height: gh.toFixed(1) });
      set(P.gaugeFill, { x: gx.toFixed(1), y: gy.toFixed(1), width: (gw * n / SN_N).toFixed(1), height: gh.toFixed(1) });
      set(P.gaugeL, { x: gx.toFixed(1), y: (gy - 5).toFixed(1), 'font-size': (L.fs * 0.92).toFixed(1) });
      set(P.gaugeT, { x: (gx + gw).toFixed(1), y: (gy - 5).toFixed(1), 'text-anchor': 'end', 'font-size': (L.fs * 1.05).toFixed(1) });
      P.gaugeT.textContent = '10' + sup(9 + n) + ' eV';
      op(P.gauge, aSN * clamp01((snT - SN_T0 + 0.2) / 0.5));
    }

    /* 銀河磁場。まっすぐ来ないことの理由をこの曲線で見せる */
    P.field.forEach((e, i) => {
      op(e, aF * 0.5);
      if (aF <= 0) return;
      const y0 = (i / 4) * H * 1.4 - H * 0.2 + (u * 90) % (H * 0.35);
      let d = 'M-20,' + y0.toFixed(0);
      for (let k = 1; k <= 5; k++) {
        const x = -20 + (W + 40) * k / 5;
        d += ' Q' + (x - (W + 40) / 10).toFixed(0) + ',' + (y0 + Math.sin(k * 1.7 + i) * H * 0.10).toFixed(0) +
          ' ' + x.toFixed(0) + ',' + (y0 + Math.sin(k * 1.7 + i + 0.9) * H * 0.07).toFixed(0);
      }
      set(e, { d: d });
    });

    /* ── 太陽 ──
       表面から**絶え間なく**粒子が吹き出している（太陽風）。ときどきフレアが
       起きて、そこから速い粒子がどっと出る。ただしエネルギーは銀河宇宙線より
       桁違いに低く、地表のミュオンにはならない。 */
    [P.sun, P.sunGlow, P.flareArc].concat(P.wind).forEach(e => op(e, aSun));
    show(P.flareArc, aSun > 0);
    if (aSun > 0) {
      const cx = sxOf(SUN.x * J.au), cy = syOf(SUN.y * J.au);
      const r = Math.max(3, 6.96e8 * zoom * SUN_MAG);
      set(P.sun, { cx: cx.toFixed(1), cy: cy.toFixed(1), r: r.toFixed(1) });
      set(P.sunGlow, { cx: cx.toFixed(1), cy: cy.toFixed(1), r: (r * 2.6).toFixed(1) });

      /* フレア。5秒ごとに縁が明るくなり、その向きへ速い粒子が噴き出す */
      const fc = t / 5.0, fk = fc - Math.floor(fc);
      const flare = fk < 0.34 ? Math.sin(fk / 0.34 * Math.PI) : 0;
      const fa = -0.55 + Math.floor(fc) * 2.1;          /* 噴き出す向き（毎回変わる） */
      set(P.flareArc, {
        d: 'M' + (cx + Math.cos(fa - 0.5) * r).toFixed(1) + ',' + (cy + Math.sin(fa - 0.5) * r).toFixed(1) +
          'A' + r.toFixed(1) + ',' + r.toFixed(1) + ' 0 0 1 ' +
          (cx + Math.cos(fa + 0.5) * r).toFixed(1) + ',' + (cy + Math.sin(fa + 0.5) * r).toFixed(1),
        'stroke-width': (r * 0.30).toFixed(1)
      });
      op(P.flareArc, aSun * flare);

      /* 吹き出す粒子。表面から出て画面の外まで流れていく。
         パーカー渦にならって、進むにつれて少しねじれる。 */
      const reach = S * 0.80;
      P.wind.forEach((e, i) => {
        const w = wind[i];
        const isF = i >= WIND_N - FLARE_N;
        if (isF && flare <= 0.02) { op(e, 0); return; }
        const k = ((t * w.sp * (isF ? 0.55 : 0.18) + w.ph) % 1);
        /* 進むほど少しねじれる（パーカー渦）。ねじり過ぎると
           太陽から出てきたようには見えなくなるので控えめに。 */
        const th = (isF ? fa + (w.a - 0.5) * 0.7 : w.a * Math.PI * 2) + k * 0.18;
        const r0 = r * 1.02 + k * reach;
        const r1 = r0 + (isF ? r * 2.4 : r * 1.3);
        set(e, {
          d: 'M' + (cx + Math.cos(th) * r0).toFixed(1) + ',' + (cy + Math.sin(th) * r0).toFixed(1) +
            'L' + (cx + Math.cos(th) * r1).toFixed(1) + ',' + (cy + Math.sin(th) * r1).toFixed(1)
        });
        e.setAttribute('class', isF ? 'cr-wind k-flare' : 'cr-wind');
        op(e, aSun * (1 - k * 0.85) * (isF ? flare : 0.55));
      });
    }
  }

  /* ---------- 地球と大気 ----------
     ここが「シームレス」の本体。同じ円を描き続け、大きくなりすぎたら
     たわみが1px を切るので矩形に差し替える（見た目は変わらない）。 */
  function drawEarth() {
    const cy = syOf(J.Re);                 /* 地球の中心 */
    const rE = J.Re * zoom;
    const rA = (J.Re + J.atmTop) * zoom;
    const flat = rE > H * 50;
    /* 大気の色は「輪」でも「帯」でも同じ縦グラデでつなぐ。
       端点をそのまま大気圏界面に取ると、地表近くでは y1 が −3億px になって
       描画が壊れる。そこで**画面に入る範囲だけ**にグラデを張り、
       濃さのほうを実際の大気の深さから決める。こうすると
       「上は薄く、下ほど濃い」が、どの倍率でも正しい濃さで出る。 */
    if (P.airGrad && P.airStops) {
      const gTop = Math.max(syOf(-J.atmTop), -H * 0.6), gBot = syOf(0);
      set(P.airGrad, { y1: gTop.toFixed(1), y2: Math.max(gTop + 1, gBot).toFixed(1) });
      for (let i = 0; i < 3; i++) {
        /* この画面yの高度での大気の深さ → 濃さ */
        const y = lerp(gTop, gBot, i / 2);
        const km = Math.max(0, -(camY + (y - H / 2) / zoom) / 1000);
        P.airStops[i].setAttribute('stop-opacity',
          (0.86 * C.depthAt(km) / C.ATM.X0).toFixed(3));
      }
    }

    show(P.earthC, !flat); show(P.earthR, flat);
    show(P.atmC, !flat); show(P.atmR, flat);

    if (!flat) {
      set(P.earthC, { cx: sxOf(0), cy: cy.toFixed(1), r: rE.toFixed(1) });
      /* 大気は輪。中心半径 (rE+rA)/2 の線を、厚み rA−rE で引く */
      set(P.atmC, {
        cx: sxOf(0), cy: cy.toFixed(1), r: ((rE + rA) / 2).toFixed(1),
        'stroke-width': Math.max(0.6, rA - rE).toFixed(2)
      });
    } else {
      const g = syOf(0), top = syOf(-J.atmTop);
      set(P.earthR, { x: -2, y: g.toFixed(1), width: W + 4, height: Math.max(1, H * 3 - g).toFixed(1) });
      set(P.atmR, { x: -2, y: top.toFixed(1), width: W + 4, height: Math.max(1, g - top).toFixed(1) });
      P.atmR.setAttribute('stroke-width', '0');
    }
    /* 地平線を1本入れると、球から地面への移り変わりが読みやすい */
    const g = syOf(0);
    show(P.limb, g > -H && g < H * 2 && rE > H * 0.8);
    if (rE > H * 0.8) {
      const sag = Math.min(H * 0.5, (W * W / 8) / Math.max(rE, 1));
      set(P.limb, { d: 'M-2,' + (g + sag).toFixed(1) + ' Q' + (W / 2) + ',' + (g - sag).toFixed(1) + ' ' + (W + 2) + ',' + (g + sag).toFixed(1) });
    }
    op(P.atmC, win(u, 0.60, 1.0, 0.08) * 0.85);
    op(P.atmR, win(u, 0.60, 1.0, 0.08) * 0.85);
  }

  /* ---------- 磁気圏 ----------
     地球の磁場が宇宙線を曲げる。弱いものは弾かれ、極へ流されてオーロラに。 */
  function drawMag() {
    const a = win(u, 0.50, 0.73, 0.06);
    show(P.gMag, a > 0);
    if (a <= 0) return;
    op(P.gMag, a);

    const cx = sxOf(0), cy = syOf(J.Re), Re = J.Re * zoom;
    const tilt = (90 - J.tiltDeg) * Math.PI / 180;   /* 観測点が中緯度に来る傾き */
    const cs = Math.cos(tilt), sn = Math.sin(tilt);

    /* 双極子の磁力線 r = L·Re·cos²λ */
    const Ls = [1.6, 2.4, 3.6, 5.5];
    P.dip.forEach((e, i) => {
      const Lv = Ls[i >> 1], side = (i & 1) ? 1 : -1;
      let d = '';
      for (let k = 0; k <= 26; k++) {
        const lam = (-1 + 2 * k / 26) * 1.32;
        const r = Lv * Re * Math.cos(lam) * Math.cos(lam);
        const ax = side * r * Math.cos(lam), ay = r * Math.sin(lam);
        d += (k ? 'L' : 'M') + (cx + ax * cs - ay * sn).toFixed(1) + ',' + (cy + ax * sn + ay * cs).toFixed(1);
      }
      set(e, { d: d });
      op(e, a * (0.5 - i * 0.03));
    });

    /* 昼側のバウショック */
    const bs = J.magneto * zoom;
    set(P.bow, {
      d: 'M' + (cx - bs * 1.5).toFixed(1) + ',' + (cy - bs * 0.35).toFixed(1) +
        ' Q' + cx.toFixed(1) + ',' + (cy - bs * 1.9).toFixed(1) +
        ' ' + (cx + bs * 1.5).toFixed(1) + ',' + (cy - bs * 0.35).toFixed(1)
    });
    op(P.bow, a * 0.45);

    /* オーロラ: 磁力線が地面に降りるあたり（磁気緯度 66°くらい）が光る */
    P.aur.forEach((e, i) => {
      const side = i ? 1 : -1, lam = 1.16 * side;
      const r = Re * 1.02;
      const ax = side * r * Math.cos(lam), ay = r * Math.sin(lam);
      const px = cx + ax * cs - ay * sn, py = cy + ax * sn + ay * cs;
      const w = Re * 0.30;
      set(e, { d: 'M' + (px - w).toFixed(1) + ',' + py.toFixed(1) + 'Q' + px.toFixed(1) + ',' + (py - w * 0.9).toFixed(1) + ' ' + (px + w).toFixed(1) + ',' + py.toFixed(1) });
      op(e, a * (0.45 + 0.3 * Math.sin(t * 1.6 + i)));
    });

    /* まわりの粒子。いったん地球へ向かってきて、磁場につかまると
       ①横へ弾き返される か ②磁力線に沿って極へ流されオーロラになる。
       地球に向かう2次ベジエで描く。制御点を地球の手前に置くと、
       「引き寄せられて、そばで曲げられる」に見える。 */
    const poleL = 1.16 * Math.PI / 180 * 0;   /* 極の位置は下で lam から出す */
    P.defl.forEach((e, i) => {
      const p = defl[i], k = ((t * p.sp + p.ph) % 1);
      const ax = cx + p.x * W * 0.6, ay = cy - Re * 6.5;
      let bx, by;
      if (p.pole) {
        const side = p.x > 0 ? 1 : -1, lam = 1.16 * side, r = Re * 1.05;
        const qx = side * r * Math.cos(lam), qy = r * Math.sin(lam);
        bx = cx + qx * cs - qy * sn; by = cy + qx * sn + qy * cs;
      } else {
        /* 弾かれるぶん。地球の脇をかすめて外へ抜けていく */
        bx = cx + p.x * W * 1.1; by = cy - Re * 0.6 + poleL;
      }
      const ccx = cx + p.x * Re * 0.6, ccy = cy - Re * 2.2;
      const q = 1 - k;
      const hx = q * q * ax + 2 * q * k * ccx + k * k * bx;
      const hy = q * q * ay + 2 * q * k * ccy + k * k * by;
      const k2 = Math.max(0, k - 0.08), q2 = 1 - k2;
      const tx = q2 * q2 * ax + 2 * q2 * k2 * ccx + k2 * k2 * bx;
      const ty = q2 * q2 * ay + 2 * q2 * k2 * ccy + k2 * k2 * by;
      set(e, { d: 'M' + tx.toFixed(1) + ',' + ty.toFixed(1) + 'L' + hx.toFixed(1) + ',' + hy.toFixed(1) });
      op(e, a * Math.sin(Math.PI * k) * 0.85);
      e.setAttribute('class', 'cr-defl' + (p.pole ? ' k-pole' : ''));
    });
  }

  /* ---------- 高度目盛り ---------- */
  const AXIS_KM = [100, 60, 40, 30, 25, 20, 15, 10, 5, 0];
  function drawAxis() {
    const a = win(u, 0.66, 0.93, 0.05);
    show(P.axis, a > 0);
    if (a <= 0) return;
    op(P.axis, a);
    AXIS_KM.forEach((h, i) => {
      const m = P.marks[i], y = syOf(-h * 1000);
      const vis = y > L.fs && y < H - 2;
      show(m.line, vis); show(m.text, vis);
      if (!vis) return;
      set(m.line, { x1: L.axisX, y1: y.toFixed(1), x2: W, y2: y.toFixed(1) });
      set(m.text, { x: L.axisX + 3, y: (y - 3).toFixed(1) });
      m.text.textContent = h + (h === 0 ? '' : ' km');
    });
  }

  /* ---------- 空気シャワー ---------- */
  function drawShower() {
    const a = win(u, U_HIT - 0.02, 1.0, 0.02);
    show(P.gAtm, true);
    let n = 0;
    for (let i = 0; i < tree.length && n < SEG_N; i++, n++) {
      const s = tree[i], node = P.segs[n];
      /* 一次陽子の道は、追っている粒子が通ったところまで */
      let f;
      if (s.kind === 'pri') f = clamp01((s.h1 - kmAt(u)) / (s.h1 - s.h2));
      else f = bloom <= 0 ? 0 : clamp01((bloom - clamp01((C.ATM.firstHit - s.h1) / C.ATM.firstHit) * 0.55) * 2.4);
      if (f <= 0.001) { show(node, false); continue; }
      const y1 = syOf(-s.h1 * 1000), y2 = syOf(-lerp(s.h1, s.h2, f) * 1000);
      if (!onScreenY(y1) && !onScreenY(y2)) { show(node, false); continue; }
      const x1 = sxOf((s.a + latOff) * LAT_M);
      const x2 = sxOf((lerp(s.a, s.b, f) + latOff) * LAT_M);
      /* 横も間引く。低いところまで降りると木の幅より画面のほうが狭くなり、
         切らないと画面外の枝を何十本も描き続けることになる。 */
      if ((x1 < -W && x2 < -W) || (x1 > W * 2 && x2 > W * 2)) { show(node, false); continue; }
      show(node, true);
      node.setAttribute('class', 'cr-seg cr-k-' + s.kind);
      set(node, {
        d: 'M' + x1.toFixed(1) + ',' + y1.toFixed(1) + 'L' + x2.toFixed(1) + ',' + y2.toFixed(1),
        'stroke-width': s.w.toFixed(1)
      });
      op(node, a);
    }
    for (; n < SEG_N; n++) show(P.segs[n], false);

    /* 衝突の閃光 */
    const fl = clamp01(1 - Math.abs(bloom - 0.12) / 0.30) * (bloom > 0 ? 1 : 0);
    show(P.hit, fl > 0.01);
    if (fl > 0.01) {
      set(P.hit, {
        cx: sxOf(latOff * LAT_M), cy: syOf(-C.ATM.firstHit * 1000),
        r: (S * 0.012 + fl * S * 0.05).toFixed(1)
      });
      op(P.hit, fl * 0.9);
    }
  }

  /* ---------- 手のひら・検出器・降ってくるミュオン ---------- */
  let hits = 0, gt = 0, acc = 0, gap = 0, primed = false, lastZoom = 0;
  const spawnRate = () => C.palmRate() * (L.spanM / J.palmM);
  function drawGround(dt) {
    const a = win(u, 0.88, 1.0, 0.05);
    const gy = syOf(0);
    show(P.palm, a > 0); show(P.palmDim, a > 0); show(P.palmDimT, a > 0); show(P.det, a > 0);
    if (a > 0) {
      /* 枠は地面の**上に**置く。ミュオンは枠の上端から入って地面で止まる */
      const pw = J.palmM * zoom, ph = Math.min(pw * 0.55, H * 0.16);
      const px = sxOf(-J.palmM / 2), py = gy - ph;
      set(P.palm, { x: px.toFixed(1), y: py.toFixed(1), width: pw.toFixed(1), height: ph.toFixed(1), rx: Math.min(9, pw * 0.07).toFixed(1) });
      op(P.palm, a);
      const dy = py + ph + 12;
      set(P.palmDim, {
        d: 'M' + px.toFixed(1) + ',' + (dy - 4) + 'V' + (dy + 4) + 'M' + px.toFixed(1) + ',' + dy + 'H' + (px + pw).toFixed(1) +
          'M' + (px + pw).toFixed(1) + ',' + (dy - 4) + 'V' + (dy + 4)
      });
      set(P.palmDimT, { x: (px + pw / 2).toFixed(1), y: (dy + 15).toFixed(1) });
      P.palmDimT.textContent = '10 cm';
      op(P.palmDim, a); op(P.palmDimT, a);
      /* 検出器は枠の隣。画面からはみ出さない幅にしておく */
      const dw = Math.min(J.palmM * 1.1 * zoom, W * 0.26), dh = dw * 0.4;
      L.det = { x: Math.min(sxOf(J.palmM * 0.85), W - dw - 6), y: gy - dh, w: dw, h: dh };
      set(P.det, { x: L.det.x.toFixed(1), y: L.det.y.toFixed(1), width: dw.toFixed(1), height: dh.toFixed(1) });
      op(P.det, a);
      L.palm = { x: px, y: py, w: pw, h: ph };
      L.landY = gy;
      L.spanM = (W * 0.9) / zoom;                 /* 画面幅ぶんの世界長 [m] */
      L.spanX = W * 0.05; L.spanW = W * 0.9;
    }

    /* 雨。手のひらの枠に入ったものだけ数える。率は面積比で割り増しする。
       ただし枠が小さいうちは湧かせない —— 手のひらが画面の 1% しかない高さでは
       「画面いっぱいに降らせて、そのうち 1% が枠に入る」ために本数が要りすぎ、
       プールが尽きて数え落とす。枠が十分大きくなってから数え始める。 */
    const rainOn = a > 0 && L.palm && L.palm.w > W * 0.10 && !STATIC;
    /* 数えるのは倍率が落ち着いてから。寄っている最中は、降りているあいだに
       枠のほうが育ってしまい（当たり判定は着地時に見るので）率が上振れする。
       絵は降らせたまま、数だけ止める。 */
    const steady = Math.abs(zoom - lastZoom) < zoom * 0.002;
    lastZoom = zoom;
    const counting = rainOn && steady;
    if (!rainOn && primed) primeGround();     /* 戻ったらやり直し */
    /* 着いた瞬間から降っている状態にしておく。待たせないためだけでなく、
       この「すでに落ちてくる途中のぶん」は直前の落下時間 τ に湧いたものなので、
       時計も τ から始めれば hits ÷ gt が最初から正しい率になる。 */
    if (rainOn && !primed && L.palm) {
      primed = true;
      const tau = (L.landY + H * 0.05) / (H * 0.63);
      const n = Math.min(DROP_N - 2, Math.round(spawnRate() * tau));
      for (let i = 0; i < n; i++) { const d = spawnDrop(); if (d) d.y = Math.random() * d.landY; }
      gt = tau;
    }
    if (counting) gt += dt;
    if (rainOn) {
      acc += dt;
      let guard = 0;
      while (acc >= gap && guard++ < 40) {
        acc -= gap;
        gap = -Math.log(1 - Math.random()) / spawnRate();
        spawnDrop();
      }
    }
    for (let i = 0; i < DROP_N; i++) {
      const d = drops[i], node = P.drops[i];
      if (!d.alive || !a) { show(node, false); continue; }
      if (rainOn) d.y += d.v * dt;
      if (d.y >= d.landY) {
        /* 当たり判定は「着いたとき」に見る。降りているあいだもカメラは寄り続けて
           枠が育つので、湧いた時点の判定では合わなくなる。 */
        d.hit = !!(L.palm && d.x > L.palm.x && d.x < L.palm.x + L.palm.w);
        d.onDet = !d.hit && !!(L.det && d.x > L.det.x && d.x < L.det.x + L.det.w);
        if (d.hit) { if (counting) hits++; flash(d.x, d.landY); }
        else if (d.onDet) flash(d.x, d.landY);
        d.alive = false; show(node, false); continue;
      }
      show(node, true);
      set(node, {
        d: 'M' + d.x.toFixed(1) + ',' + Math.max(-4, d.y - H * 0.14).toFixed(1) + 'L' + d.x.toFixed(1) + ',' + d.y.toFixed(1),
        'stroke-width': d.hit || d.onDet ? '2.6' : '1.8'
      });
      op(node, (d.hit || d.onDet ? 1 : 0.62) * a);
    }
    for (const f of P.flashes) {
      if (f.t <= 0) { show(f.el, false); continue; }
      f.t -= dt;
      const k = clamp01(f.t / 0.45);
      show(f.el, true);
      set(f.el, { cx: f.x, cy: f.y, r: (S * 0.006 + (1 - k) * S * 0.028).toFixed(1) });
      op(f.el, k);
    }
  }
  function spawnDrop() {
    for (const d of drops) {
      if (d.alive) continue;
      d.alive = true;
      d.x = L.spanX + Math.random() * L.spanW;
      d.y = -H * 0.05;
      /* ゆっくり落とす。数える率は湧く側が決めるので、遅くしても率は変わらない。
         同時に画面に居る本数が増えて「降っている」ことが見えるようになる。 */
      d.v = H * (0.52 + Math.random() * 0.22);
      d.hit = L.palm && d.x > L.palm.x && d.x < L.palm.x + L.palm.w;
      d.onDet = !d.hit && L.det && d.x > L.det.x && d.x < L.det.x + L.det.w;
      d.landY = d.onDet ? L.det.y + L.det.h * 0.5 : L.landY;
      return d;
    }
    return null;
  }
  function primeGround() {
    hits = 0; gt = 0; acc = 0; gap = 0; primed = false;
    for (const d of drops) d.alive = false;
  }
  function flash(x, y) {
    for (const f of P.flashes) if (f.t <= 0) { f.t = 0.45; f.x = x; f.y = y; return; }
  }

  /* ---------- 成分比の帯と、追っている粒子 ---------- */
  function drawHud() {
    /* 帯: 追っている粒子の高さに、その高度の成分比をそのまま敷く。
       レールのグラフが落ちる縦長画面でも、これがあるので情報は消えない。
       出すのは**ぶつかってから**。まだ一次陽子のうちに「e・γ が 87%」と
       出すと、この粒子の話としては嘘になる。 */
    const aB = win(u, U_HIT, 1.0, 0.02) * (u >= U_HIT ? clamp01(bloom * 2) : 0);
    show(P.band, aB > 0);
    if (aB > 0) {
      const h = clamp(kmAt(u), 0, C.ATM.top);
      const f = C.fractions(h);
      const y = H * 0.27 + Math.max(18, S * 0.05);
      const bh = Math.max(6, S * 0.026), w3 = [f.had, f.em, f.mu];
      let x = 0;
      ['had', 'em', 'mu'].forEach((k, i) => {
        const ww = w3[i] * W;
        set(P.bandR[i], { x: x.toFixed(1), y: (y - bh / 2).toFixed(1), width: Math.max(ww, 0.5).toFixed(1), height: bh.toFixed(1), fill: COL[k] });
        const tx = P.bandT[i];
        if (ww > L.fs * 2.6) {
          tx.textContent = Math.round(w3[i] * 100) + '%';
          set(tx, { x: (x + ww / 2).toFixed(1), y: (y + L.fs * 0.34).toFixed(1), fill: '#0e1424' });
        } else tx.textContent = '';
        x += ww;
      });
      op(P.band, aB * 0.92);
    }

    /* 粒子。衝突より前は陽子、あとはミュオン。
       出発点にいるあいだは、この粒子こそが衝撃波を行き来している当人なので、
       位置を加速の軌跡に預ける（尾も cr-fermi が兼ねる）。 */
    const isMu = u >= U_HIT;
    let px, py;
    if (u <= 0.02) {
      fermiPos(snT, sxOf(0), syOf(-J.snDist), tmp);
      px = tmp[0]; py = tmp[1];
      show(P.trail, false);
    } else {
      px = sxOf(trackX(u)); py = H * 0.27;
      const back = 0.004;
      const bx = sxOf(trackX(Math.max(0, u - back))), by = syOf(pyAt(Math.max(0, u - back)));
      set(P.trail, { d: 'M' + bx.toFixed(1) + ',' + by.toFixed(1) + 'L' + px.toFixed(1) + ',' + py.toFixed(1) });
      P.trail.setAttribute('stroke', isMu ? COL.mu : '#ffffff');
      show(P.trail, true);
      op(P.trail, 0.9);
    }
    set(P.head, { cx: px.toFixed(1), cy: py.toFixed(1), r: (S * 0.008).toFixed(1) });
    P.head.setAttribute('fill', isMu ? COL.mu : '#ffffff');
    op(P.head, 1);
  }

  /* ============================================================
   * キャプション（HTML の span を絵の上に置く）
   * ============================================================ */
  /* u で出し入れするのが基本。ただしカメラが止まっている出発点だけは
     u が動かないので、内輪の時計 snT で出し分ける（tw を持つもの）。 */
  const snAt = (dx, dy) => () => [sxOf(0) + S * dx, syOf(-J.snDist) + S * dy];
  const CAPS = {
    sn1: { tw: [0.15, 2.2], at: snAt(-0.06, 0.16) },
    sn2: { tw: [1.0, 3.4], at: snAt(-0.06, 0.26) },
    /* ③④は加速が起きている場所（面の右上）のすぐ横に置く */
    sn3: { tw: [2.4, 6.6], at: snAt(0.26, 0.06) },
    sn4: { tw: [3.6, 7.2], at: snAt(0.26, 0.16) },
    sn5: { tw: [6.6, SN_HOLD], at: snAt(-0.40, 0.20) },
    mag0: { u: [0.04, 0.30], at: () => [W * 0.10, H * 0.52] },
    sun: { u: [0.33, 0.44], at: () => [sxOf(SUN.x * J.au) + S * 0.13, syOf(SUN.y * J.au) + S * 0.02] },
    sunFlare: { u: [0.36, 0.47], at: () => [sxOf(SUN.x * J.au) + S * 0.13, syOf(SUN.y * J.au) + S * 0.11] },
    /* 太陽の章のいちばん大事な一言。止まっているあいだ必ず出るようにする */
    sunE: { u: [0.365, 0.52], at: () => [W * 0.06, H * 0.82] },
    geo: { u: [0.50, 0.63], at: () => [W * 0.06, H * 0.44] },
    aurora: { u: [0.545, 0.66], at: () => [W * 0.60, H * 0.60] },
    atm: { u: [0.655, 0.732], at: () => [W * 0.08, syOf(-J.atmTop) - S * 0.03] },
    hit: { u: [U_HIT - 0.005, U_HIT + 0.03], at: () => [sxOf(latOff * LAT_M) + S * 0.04, syOf(-C.ATM.firstHit * 1000) - S * 0.05] },
    em: { u: [U_HIT + 0.01, 0.80], at: () => [W * 0.66, syOf(-13000)] },
    mu: { u: [U_HIT + 0.02, 0.86], at: () => [W * 0.14, syOf(-7000)] },
    live: { u: [0.78, 0.90], at: () => [W * 0.56, H * 0.62] },
    palm: { u: [0.92, 1.00], at: () => [L.palm ? L.palm.x : 0, (L.palm ? L.palm.y : 0) - S * 0.10] },
    det: { u: [0.94, 1.00], at: () => [L.det ? L.det.x : 0, (L.det ? L.det.y : 0) - S * 0.09] }
  };
  function placeCaps() {
    for (const k in caps) {
      const el = caps[k], spec = CAPS[k];
      if (!el || !spec) continue;
      const p = spec.at();
      el.style.left = Math.round(clamp(p[0], 4, Math.max(4, W - 8))) + 'px';
      el.style.top = Math.round(clamp(p[1], 2, Math.max(2, H - 22))) + 'px';
    }
  }
  function paintCaps() {
    const atStart = u <= 0.02;
    for (const k in caps) {
      const el = caps[k], spec = CAPS[k];
      if (!el || !spec) continue;
      const on = spec.tw
        ? (atStart && snT >= spec.tw[0] && snT <= spec.tw[1])
        : (u >= spec.u[0] && u <= spec.u[1]);
      el.classList.toggle('on', on);
    }
  }

  /* ============================================================
   * レール — 行程表・いまの解説・距離・成分比グラフ
   * ============================================================ */
  function paintTrack() {
    const c = chapAt(u);
    trackRows.forEach((b, i) => {
      b.classList.toggle('done', i < c);
      b.classList.toggle('on', i === c);
      b.setAttribute('aria-current', i === c ? 'step' : 'false');
    });
    if (c !== chapNow) {
      chapNow = c;
      paintNow();
    }
  }
  function paintNow() {
    if (nowEl && chapNow >= 0) nowEl.innerHTML = T('cr.ch' + chapNow + '.d');
  }

  /* 距離の単位はしご。光年 → au → km → m → cm */
  function fmtDist(m) {
    let v, k;
    if (m >= 0.4 * J.ly) { v = m / J.ly; k = 'cr.u.ly'; }
    else if (m >= 0.05 * J.au) { v = m / J.au; k = 'cr.u.au'; }
    else if (m >= 1000) { v = m / 1000; k = 'cr.u.km'; }
    else if (m >= 1) { v = m; k = 'cr.u.m'; }
    else { v = m * 100; k = 'cr.u.cm'; }
    const s = v >= 100 ? window.I18N.num(Math.round(v)) : v >= 10 ? v.toFixed(0) : v.toFixed(1);
    return [s, T(k)];
  }
  let lastRO = 0;
  function readout(force) {
    const now = performance.now();
    if (!force && now - lastRO < 180) return;
    lastRO = now;
    if (roEl) {
      const d = fmtDist(distAt(u));
      /* 地表に降りたら、距離より「いくつ数えたか」のほうが知りたい情報になる */
      roEl.innerHTML = (u > 0.93 && !STATIC)
        ? T('cr.ro.count', hits, (gt > 3 ? hits / gt : C.palmRate()).toFixed(1))
        : T('cr.ro.dist', d[0], d[1]);
    }
    /* つまみの位置を追従させる。判定はフォーカスだけで見る —— dragging を
       条件に足すと、ウィンドウの外で指を離して pointerup を取り逃した時に
       二度と追従しなくなる。 */
    if (uInput && document.activeElement !== uInput) uInput.value = String(Math.round(u * 1000));
  }

  /* ---------- 成分比グラフ ---------- */
  const CH = { W: 560, H: 310, l: 46, r: 14, t: 40, b: 30 };
  const chart = { primary: null, depth: null, pcts: [] };
  function buildChart() {
    const host = document.getElementById('chart-cosmic');
    if (!host || host.dataset.built) return;
    host.dataset.built = '1';
    chartSvg = mk('svg', {
      viewBox: '0 0 ' + CH.W + ' ' + CH.H, class: 'cr-chart',
      role: 'img', 'data-i18n-attr': 'aria-label:cr.ch.depth'
    }, host);
    chartSvg.setAttribute('aria-label', T('cr.ch.depth'));

    /* 大気の外: 一次宇宙線の成分（横1本の積み上げ帯＋凡例） */
    const gp = mk('g', { class: 'cr-ch-primary' }, chartSvg);
    chart.primary = gp;
    window.I18N.mark(mk('text', { x: CH.l, y: 26, class: 'cr-ch-h' }, gp), 'cr.ch.primary');
    const barY = 56, barH = 46, barW = CH.W - CH.l - CH.r;
    let x = CH.l;
    C.PRIMARY.forEach((c, i) => {
      mk('rect', { x: x.toFixed(1), y: barY, width: Math.max(c.frac * barW, 2).toFixed(1), height: barH, fill: c.color, rx: i === 0 ? 6 : 0 }, gp);
      x += c.frac * barW;
    });
    C.PRIMARY.forEach((c, i) => {
      const y = barY + barH + 40 + i * 44;
      mk('rect', { x: CH.l, y: y - 17, width: 22, height: 22, rx: 5, fill: c.color }, gp);
      window.I18N.mark(mk('text', { x: CH.l + 32, y: y, class: 'cr-ch-l' }, gp), 'cr.n.' + c.key);
      mk('text', { x: CH.W - CH.r, y: y, class: 'cr-ch-v', 'text-anchor': 'end', fill: c.color }, gp)
        .textContent = Math.round(c.frac * 100) + '%';
    });

    /* 大気の中: 高度と成分（縦が高度、横が割合の積み上げ） */
    const gd = mk('g', { class: 'cr-ch-depth' }, chartSvg);
    chart.depth = gd;
    window.I18N.mark(mk('text', { x: CH.l, y: 26, class: 'cr-ch-h' }, gd), 'cr.ch.depth');
    const N = 56, px0 = CH.l, pw = CH.W - CH.l - CH.r;
    const yOfH = h => CH.t + (1 - h / C.ATM.top) * (CH.H - CH.t - CH.b);
    const band = { had: [], em: [], mu: [] };
    for (let i = 0; i < N; i++) {
      const h = C.ATM.top * (1 - i / (N - 1)), f = C.fractions(h), y = yOfH(h);
      band.had.push([px0, y, px0 + f.had * pw]);
      band.em.push([px0 + f.had * pw, y, px0 + (f.had + f.em) * pw]);
      band.mu.push([px0 + (f.had + f.em) * pw, y, px0 + pw]);
    }
    ['had', 'em', 'mu'].forEach(k => {
      const arr = band[k];
      let d = 'M';
      for (let i = 0; i < arr.length; i++) d += (i ? 'L' : '') + arr[i][0].toFixed(1) + ',' + arr[i][1].toFixed(1);
      for (let i = arr.length - 1; i >= 0; i--) d += 'L' + arr[i][2].toFixed(1) + ',' + arr[i][1].toFixed(1);
      mk('path', { d: d + 'Z', fill: COL[k], opacity: k === 'had' ? .85 : .8 }, gd);
    });
    [35, 25, 15, 5, 0].forEach(h => {
      const y = yOfH(h);
      mk('line', { x1: px0, y1: y, x2: px0 + pw, y2: y, class: 'cr-ch-grid' }, gd);
      mk('text', { x: px0 - 8, y: y + 6, class: 'cr-ch-t', 'text-anchor': 'end' }, gd)
        .textContent = h + (h === 35 ? ' km' : '');
    });
    [['had', 33, .5], ['em', 16, .55], ['mu', 2.5, .72]].forEach(d => {
      const f = C.fractions(d[1]);
      const cum = d[0] === 'had' ? f.had / 2 : d[0] === 'em' ? f.had + f.em / 2 : f.had + f.em + f.mu / 2;
      window.I18N.mark(mk('text', {
        x: (px0 + cum * pw).toFixed(1), y: yOfH(d[1]).toFixed(1), class: 'cr-ch-n', 'text-anchor': 'middle'
      }, gd), 'cr.n.' + d[0]);
    });
    chart.cursor = mk('g', { class: 'cr-ch-cur' }, gd);
    chart.curLine = mk('line', { x1: px0, x2: px0 + pw }, chart.cursor);
    chart.pcts = [mk('text', {}, chart.cursor), mk('text', {}, chart.cursor), mk('text', {}, chart.cursor)];
    chart.geom = { px0: px0, pw: pw, yOfH: yOfH };
  }

  function paintChart() {
    if (!chart.primary) return;
    /* 衝突の**直前まで**に入れ替えを終わらせる。衝突点ではカメラが3秒半
       止まるので、そこで半々に重なっていると、いちばん見られる瞬間に
       グラフが2枚重ねのまま固まってしまう。 */
    const k = clamp01((u - U_HIT + 0.025) / 0.025);
    chart.primary.style.opacity = (1 - k).toFixed(2);
    chart.depth.style.opacity = k.toFixed(2);
    if (k <= 0) return;
    const g = chart.geom, h = clamp(kmAt(u), 0, C.ATM.top), f = C.fractions(h), y = g.yOfH(h);
    set(chart.curLine, { y1: y.toFixed(1), y2: y.toFixed(1) });
    const cum = [0, f.had, f.had + f.em], w3 = [f.had, f.em, f.mu];
    for (let i = 0; i < 3; i++) {
      const el = chart.pcts[i];
      if (w3[i] < 0.06) { el.textContent = ''; continue; }
      el.textContent = Math.round(w3[i] * 100) + '%';
      set(el, { x: (g.px0 + (cum[i] + w3[i] / 2) * g.pw).toFixed(1), y: (y - 7).toFixed(1), 'text-anchor': 'middle', fill: '#0e1424' });
    }
  }

  /* ============================================================
   * 1フレーム
   * ============================================================ */
  function render(dt) {
    if (!laidOut) return;
    /* 出発点にいるあいだの内輪の時計。止めているときは加速し終えた姿を出す
       （つまみで戻ってきたときに、何も無い爆発前を見せても仕方がない） */
    snT = u > 0.02 ? SN_HOLD
      : (playing || fly) ? clamp(t, 0, SN_HOLD) : SN_HOLD;
    camera();
    drawSky();
    drawFar();
    drawEarth();
    drawMag();
    drawAxis();
    drawShower();
    drawGround(dt);
    drawHud();
    placeCaps();
    paintCaps();
    paintTrack();
    paintChart();
    readout();
  }

  function loop(now) {
    if (!running) return;
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    t += dt;

    if (fly) {
      /* 行程表から飛んでいる最中。瞬間移動はしない —— 切れ目を作らないため */
      fly.k += dt / fly.dur;
      if (fly.k >= 1) { u = fly.to; t = timeAtU(u); fly = null; }
      else u = lerp(fly.from, fly.to, easeInOut(fly.k));
      bloom = u >= U_HIT ? 1 : 0;
    } else if (playing && !dragging) {
      u = uAtTime(t);
      if (t >= TOTAL) { playing = false; syncPlay(); }
    }
    /* シャワーが開くのは時間の側。衝突を過ぎたら 3.2 秒かけて咲く */
    if (playing && !fly && !dragging) {
      const tHit = timeAtU(U_HIT);
      bloom = t < tHit ? 0 : clamp01((t - tHit) / 3.2);
    }
    render(dt);
    raf = requestAnimationFrame(loop);
  }

  function syncPlay() {
    if (!playBtn) return;
    playBtn.setAttribute('aria-pressed', playing ? 'true' : 'false');
    playBtn.textContent = T(playing ? 'cr.ctl.pause' : 'cr.ctl.play');
  }

  function start() {
    if (!ready) return;
    primeGround();
    if (STATIC) {
      /* 止まった1枚は「衝突の瞬間」。空気シャワーが丸ごと収まり、
         地平線・高度目盛り・成分比まで一度に読める唯一の高さ。 */
      u = U_HIT; t = timeAtU(U_HIT); bloom = 1; playing = false;
      syncPlay(); render(0);
      return;
    }
    t = 0; u = 0; bloom = 0; playing = true; fly = null;
    syncPlay();
    last = 0;
    if (!running) { running = true; raf = requestAnimationFrame(loop); }
  }
  function stop() { running = false; cancelAnimationFrame(raf); }

  function enter() {
    onScreen = true;
    if (!ready) return;
    layout(); stop(); start();
  }
  function leave() { onScreen = false; stop(); }

  function flyTo(i) {
    const target = CHAPS[clamp(i, 0, CHAPS.length - 1)].u0;
    if (STATIC) { u = target; bloom = u >= U_HIT ? 1 : 0; render(0); return; }
    fly = { from: u, to: target, k: 0, dur: 1.2 };
    if (target >= 0.88) primeGround();
  }

  /* ============================================================
   * 起動
   * ============================================================ */
  function init() {
    root = document.getElementById('cosmicray');
    if (!root || !C || !J) return;
    try {
      svg = root.querySelector('svg');
      if (!svg) return;
      for (const el of root.querySelectorAll('.cos-cap')) if (el.dataset.cap) caps[el.dataset.cap] = el;
      P.airGrad = document.getElementById('cr-air-grad');
      P.airStops = P.airGrad ? [].slice.call(P.airGrad.querySelectorAll('stop')) : null;

      const screen = document.getElementById(SCREEN_ID);
      if (screen) {
        trackRows = [].slice.call(screen.querySelectorAll('.cos-track [data-ch]'));
        nowEl = screen.querySelector('.cos-now');
        roEl = screen.querySelector('.cos-out');
        uInput = screen.querySelector('#cos-journey');
        playBtn = screen.querySelector('#cos-play');
      }

      buildLegs();
      seedBits();
      growShower();
      buildStage();
      buildChart();

      trackRows.forEach((b, i) => b.addEventListener('click', () => flyTo(i)));
      if (playBtn) {
        playBtn.addEventListener('click', () => {
          playing = !playing;
          if (playing) { if (u >= 0.999) { t = 0; u = 0; bloom = 0; primeGround(); } else t = timeAtU(u); }
          syncPlay();
        });
      }
      if (uInput) {
        uInput.setAttribute('aria-label', T('cr.a11y.journey'));
        const grab = () => { dragging = true; playing = false; fly = null; syncPlay(); };
        uInput.addEventListener('pointerdown', grab);
        uInput.addEventListener('keydown', e => {
          if (e.key === 'Escape') { uInput.blur(); return; }
          /* Tab で通り抜けるだけのときに止めない */
          if (e.key.indexOf('Arrow') === 0 || e.key === 'Home' || e.key === 'End' ||
            e.key === 'PageUp' || e.key === 'PageDown') grab();
        });
        uInput.addEventListener('input', () => {
          grab();
          u = clamp(+uInput.value / 1000, 0, 1);
          t = timeAtU(u);
          bloom = u >= U_HIT ? 1 : 0;
          if (u >= 0.88) primeGround();
          if (!running) render(0);
        });
        /* 指を離したらキーボードをデッキに返す（Shift+←/→ が画面送りに戻る） */
        const release = () => { dragging = false; uInput.blur(); };
        uInput.addEventListener('pointerup', release);
        uInput.addEventListener('pointercancel', release);
        uInput.addEventListener('change', release);
        uInput.addEventListener('blur', () => { dragging = false; });
      }
      const replay = document.getElementById('cos-replay');
      if (replay) replay.addEventListener('click', () => { stop(); start(); if (!STATIC && !running) { running = true; last = 0; raf = requestAnimationFrame(loop); } });

      ready = true;
      layout();
      chapNow = -1; paintTrack(); paintChart(); syncPlay();
      if (STATIC) start();

      /* 言語: 文字は data-i18n が貼り替える。ここが持つのは
         いまの解説・距離の単位・つまみの aria・再生ボタンの名前だけ。 */
      if (window.I18N) {
        window.I18N.onChange(() => {
          if (uInput) uInput.setAttribute('aria-label', T('cr.a11y.journey'));
          syncPlay(); paintNow(); readout(true); placeCaps();
        });
      }
      if ('ResizeObserver' in window) {
        new ResizeObserver(() => { if (ready) { layout(); if (!running) render(0); } }).observe(root);
      } else {
        window.addEventListener('resize', () => { layout(); if (!running) render(0); });
      }
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) stop();
        else if (onScreen && !STATIC && !running) { last = 0; running = true; raf = requestAnimationFrame(loop); }
      });
      if (onScreen) enter();          /* #s-cosmic に直リンクで来た場合 */
    } catch (err) {
      console.error('cosmic2.js:', err && err.message);
    }
  }

  window.COSMIC2 = { init: init, enter: enter, leave: leave, replay: start };

  /* defer は順番どおり・DOMContentLoaded より前に走るので、
     ここで登録しておけば main2.js の DECK.init() を取りこぼさない */
  init();
  if (window.DECK) {
    window.DECK.onChange(id => { if (id === SCREEN_ID) enter(); else leave(); });
  }
})();

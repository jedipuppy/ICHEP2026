/* ============================================================
 * physics2.js — lecture2 が使う物理モデル
 *
 * 値は lecture/assets/js/scene-*.js の PARAMS から **逐語コピー**。
 * どれも教材用の近似値で、実際の値は検出器や場所によって変わる。
 *
 * 片方だけ調整して食い違うのを防ぐため、tools のドリフト検査が
 * scene-*.js 側の PARAMS と突き合わせる。値を変えるときは両方直すこと。
 * ============================================================ */
(function () {
  'use strict';

  /* ── 課題A: フロア数 ───────────────────────────────
     R(n) = R0 · (1 + n/soft)^(-power)
     減るが、下に行くほど減り方はゆるやかになる
     （エネルギーの低いミュオンから先にいなくなるため） */
  var floors = {
    PARAMS: {
      R0: 0.30,      /* 屋上での同時計数レート [/秒] */
      soft: 1.8,     /* 減り方のゆるやかさ */
      power: 0.8
    },
    rateAt: function (n) {
      var p = floors.PARAMS;
      return p.R0 * Math.pow(1 + n / p.soft, -p.power);
    },
    /* n枚目の床を通り抜けられる確率 */
    survival: function (n) { return floors.rateAt(n) / floors.rateAt(n - 1); },
    LEVELS: [
      { name: '屋上', above: 0 },
      { name: '4F', above: 1 },
      { name: '3F', above: 2 },
      { name: '2F', above: 3 },
      { name: '1F', above: 4 }
    ]
  };

  /* ── 課題B: 天頂角 ─────────────────────────────────
     R(θ) = Rv · cos²θ + C
     斜めほど厚い大気を通るので減る。真横でも完全な0にはならない。 */
  var zenith = {
    PARAMS: {
      Rv: 0.28,      /* 真上（θ=0）での同時計数レート [/秒] */
      C: 0.015,      /* 真横でも残るぶん [/秒] */
      accept: 9      /* 検出器が受け入れる角度の広がり [度]（2台重ねの効果） */
    },
    rateAt: function (deg) {
      var p = zenith.PARAMS, c = Math.cos(deg * Math.PI / 180);
      return p.Rv * c * c + p.C;
    },
    /* 大気の通過距離。真上を1とした倍率 */
    pathRatio: function (deg) {
      return 1 / Math.max(Math.cos(deg * Math.PI / 180), 0.12);
    },
    PRESETS: [0, 15, 30, 45, 60, 75]
  };

  /* ── 課題C: アルミ遮へい ───────────────────────────
     R(n) = B + Ab·e^(−n/lamB) + Ag·e^(−n/lamG)     （板1枚 ≒ 1mm）
     β線は数mmでほぼ止まり、γ線はアルミではほとんど減らない。
     下げ止まる先はバックグラウンド B。 */
  var shield = {
    PARAMS: {
      B: 0.50,       /* バックグラウンド [/秒] */
      Ab: 3.00,      /* β線の成分 [/秒] */
      Ag: 1.50,      /* γ線の成分 [/秒] */
      lamB: 0.9,     /* β線が e分の1 になる板の枚数 */
      lamG: 60,      /* γ線が e分の1 になる板の枚数（アルミではほとんど減らない） */
      maxPlates: 3
    },
    beta: function (n) { var p = shield.PARAMS; return p.Ab * Math.exp(-n / p.lamB); },
    gamma: function (n) { var p = shield.PARAMS; return p.Ag * Math.exp(-n / p.lamG); },
    rateAt: function (n) { return shield.PARAMS.B + shield.beta(n) + shield.gamma(n); },
    survB: function () { return Math.exp(-1 / shield.PARAMS.lamB); },   /* 板1枚での生き残り率 */
    survG: function () { return Math.exp(-1 / shield.PARAMS.lamG); },
    /* β線が全体に占める割合（粒子の描き分けに使う） */
    betaFrac: function () { var p = shield.PARAMS; return p.Ab / (p.Ab + p.Ag); }
  };

  /* ── 課題D: 距離 ───────────────────────────────────
     R(r) = A / (r² + r0²) + B
     球の表面積が距離の2乗で増えるので 1/r²。
     r0 は検出器に大きさがあることによる近距離のやわらげ。 */
  var distance = {
    PARAMS: {
      A: 120,        /* 線源の強さ [/秒·cm²] */
      r0: 1.5,       /* 近距離のやわらげ [cm] */
      B: 0.40,       /* バックグラウンド [/秒] */
      rMin: 3, rMax: 30
    },
    rateAt: function (r) {
      var p = distance.PARAMS;
      return p.A / (r * r + p.r0 * p.r0) + p.B;
    },
    /* 線源由来のぶんだけ（背景を引いたもの） */
    signalAt: function (r) {
      var p = distance.PARAMS;
      return p.A / (r * r + p.r0 * p.r0);
    },
    /* 線源のぶんと背景がつり合う距離 */
    equalDistance: function () {
      var p = distance.PARAMS;
      return Math.sqrt(p.A / p.B - p.r0 * p.r0);
    },
    PRESETS: [3, 6, 12, 24]
  };

  /* ── はじめに: ADCヒストグラム ─────────────────────
     docx の実測図（γ線の鋭い山 ADC~50-150、宇宙線の広い山 ADC~300-650）に
     目で合わせた値。 */
  var histogram = {
    PARAMS: {
      gammaFrac: 0.85,      /* 全イベントに占めるγ線・β線の割合 */
      gammaBase: 32,        /* γβ: 立ち上がりのADC */
      gammaMean: 52,        /* γβ: 指数関数の平均（山の幅） */
      gammaSpread: 13,
      muonBase: 330,        /* 宇宙線: 山の立ち上がり */
      muonMean: 95,         /* 宇宙線: 右への裾 */
      muonSpread: 46,
      baseRate: 2.1,        /* 1秒あたりのイベント数（×1のとき） */
      adcMax: 1024,
      bins: 128
    },
    BANDS: {
      gb: { lo: 50, hi: 150, color: '#f0b810', name: 'γ線・β線' },
      mu: { lo: 300, hi: 650, color: '#9dbcfb', name: '宇宙線' }
    },
    /* rnd と gauss は呼び出し側から渡す（シード固定を可能にするため） */
    sampleADC: function (rnd, gauss) {
      var p = histogram.PARAMS;
      if (rnd() < p.gammaFrac) {
        var a = p.gammaBase - Math.log(1 - rnd()) * p.gammaMean + gauss(rnd) * p.gammaSpread;
        return Math.max(18, Math.min(300, a));
      }
      var m = p.muonBase - Math.log(1 - rnd()) * p.muonMean + gauss(rnd) * p.muonSpread;
      return Math.max(220, Math.min(1010, m));
    },
    /* 粒子アニメでミュオンを描く割合。
       統計上は 15% だが、それでは画面にほとんど出てこないので
       「見せる」ぶんだけ多めにする。数値の側は gammaFrac が支配する。 */
    visualMuonFrac: 0.30
  };

  window.PHYS2 = {
    floors: floors,
    zenith: zenith,
    shield: shield,
    distance: distance,
    histogram: histogram
  };
})();

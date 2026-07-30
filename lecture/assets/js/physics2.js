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

  /* ── 準備1: 宇宙線とは ─────────────────────────────
     「どこから来て、大気で何になり、地表にどれだけ届くか」の3点だけ。
     どれも教材用の近似で、桁と移り変わりの向きが合っていればよい。 */
  var cosmic = {

    /* 大気圏の外に降ってくる粒子の数の比（原子核を1個ずつ数えたとき）。
       核子の数で数えると陽子の割合はもっと下がる（ヘリウムは1個で4核子）。
       電子・陽電子はこれとは別に全体の1%ほど。 */
    PRIMARY: [
      { key: 'p',  frac: 0.87, color: '#9dbcfb' },   /* 陽子 */
      { key: 'he', frac: 0.12, color: '#f0b810' },   /* ヘリウム核 */
      { key: 'z',  frac: 0.01, color: '#ff8a8f' }    /* リチウムより重い原子核 */
    ],

    /* 大気。深さ X(h) = X0·e^(−h/H) [g/cm²]。
       海面の 1030 g/cm² は、水にすると 10m ぶんの厚み。
       陽子が空気の原子核とぶつかるまでの平均は 90 g/cm² ＝ 高度 20km あたり。 */
    ATM: {
      X0: 1030,      /* 海面での大気深さ [g/cm²] */
      H: 8.4,        /* 大気のスケールハイト [km] */
      top: 35,       /* この画面で扱う一番上 [km] */
      lamInt: 90,    /* 陽子が最初にぶつかるまでの平均の深さ [g/cm²] */
      firstHit: 20,  /* ↑を高度に直したもの [km] */
      pfotzer: 16    /* 粒子の数が最大になる高度 [km]（Pfotzer の極大） */
    },
    depthAt: function (h) {
      var a = cosmic.ATM;
      return a.X0 * Math.exp(-Math.max(h, 0) / a.H);
    },
    /* 深さ → 高度（スライダーと軸で行き来する） */
    heightAt: function (X) {
      var a = cosmic.ATM;
      return a.H * Math.log(a.X0 / Math.max(X, 1e-3));
    },

    /* シャワーの中身の移り変わり。深さ X の関数として3成分の「数」を返す。
         ハドロン  N = e^(−X/lamHad)                … ぶつかるたびに減る
         電磁 e・γ N = A·(1−e^(−X/rise))^pow·e^(−X/atten)
                      … π⁰→γγ から雪崩のように増え、16km 付近で最大、あとは吸収される
         ミュオン  N = (1−e^(−X/rise))·e^(−X/atten)
                      … π±→μ± で作られたあとは、ほとんど減らずに降りてくる
       amp は「地表で e・γ : μ ＝ 22 : 78 になる」ように決めた1つの数。 */
    SHOWER: {
      lamHad: 120,
      emRise: 55, emPow: 4, emAtten: 200, emAmp: 30.8,
      muRise: 110, muAtten: 2200
    },
    counts: function (h) {
      var s = cosmic.SHOWER, X = cosmic.depthAt(h);
      var had = Math.exp(-X / s.lamHad);
      var em = s.emAmp * Math.pow(1 - Math.exp(-X / s.emRise), s.emPow) * Math.exp(-X / s.emAtten);
      var mu = (1 - Math.exp(-X / s.muRise)) * Math.exp(-X / s.muAtten);
      return { had: had, em: em, mu: mu };
    },
    /* 上の3つを「割合」に直したもの（合計1）。グラフも粒子の描き分けもこれだけを見る。
       高度 35km:78/10/12 → 16km:2/92/6 → 0km:0/22/78 [%] */
    fractions: function (h) {
      var c = cosmic.counts(h), t = c.had + c.em + c.mu;
      if (t <= 0) return { had: 1, em: 0, mu: 0 };
      return { had: c.had / t, em: c.em / t, mu: c.mu / t };
    },
    /* グラフの目盛りに使う高度 [km] */
    MARKS: [35, 30, 25, 20, 15, 10, 5, 0],

    /* 旅の道のり [m]。y は下向き、原点は手のひら（地表）。地球の中心は y = +Re。
       超新星から手のひらまでは 1e19m 〜 0.1m の約20桁。画面はここを対数で降りる。 */
    JOURNEY: {
      Re: 6.371e6,         /* 地球半径 */
      au: 1.496e11,        /* 太陽まで */
      ly: 9.4607e15,       /* 1光年 */
      snDist: 1.0e19,      /* 超新星まで ≒ 1060 光年 */
      magneto: 6.4e7,      /* 磁気圏の外縁（昼側）≒ 10 Re */
      atmTop: 1.0e5,       /* 大気圏界面 100km */
      palmM: 0.10,         /* 手のひら 10cm 角 */
      /* 遮断剛性。これを下回る陽子は地球の磁場に弾かれて入って来られない。
         日本あたりは 10 GV ほどで、極ではほぼ 0（だから極は宇宙線が多い）。 */
      cutoffGV: 10,
      tiltDeg: 52          /* 観測点の磁気緯度。日本くらいの中緯度に置くための傾き */
    },

    /* 地表での目安。水平に置いた 1cm² を、1分に1個ほど通っていく。
       手のひら ≒ 10cm 角 ＝ 100cm² なので、毎秒 1〜2 個。 */
    GROUND: { perCm2PerMin: 1.0, palmCm2: 100, palmSideCm: 10 },
    palmRate: function () {
      var g = cosmic.GROUND;
      return g.palmCm2 * g.perCm2PerMin / 60;      /* → 個/秒 */
    }
  };

  window.PHYS2 = {
    floors: floors,
    zenith: zenith,
    shield: shield,
    distance: distance,
    histogram: histogram,
    cosmic: cosmic
  };
})();

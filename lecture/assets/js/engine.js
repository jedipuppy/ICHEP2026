/* ============================================================
 * engine.js — 全シーンで共有する道具箱
 *
 *   ENGINE.el / .h        SVG / HTML 要素ビルダー
 *   ENGINE.mulberry32     再現可能な乱数（装飾用は固定シード）
 *   ENGINE.poisson        ポアソン乱数 — 測定シミュのゆらぎはすべてここ由来
 *   ENGINE.Ticker         単一 rAF ループ（見えているシーンだけ動かす）
 *   ENGINE.REDUCED        prefers-reduced-motion / ?static
 *   ENGINE.Chart          モデル曲線 + 測定点 + エラーバーのグラフ
 *   ENGINE.ParticleField  プール式パーティクル（ノードを使い回す）
 *   ENGINE.dragX          Pointer Events のドラッグ + キーボード操作
 *   ENGINE.countUp        数値のカウントアップ
 *
 * 外部依存なし。file:// で動かすため fetch も module も使わない。
 * ============================================================ */
(function () {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';

  var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    || /[?&](static|noanim)/.test(location.search);

  /* ---------- 要素ビルダー ---------- */
  function el(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    if (attrs) for (var k in attrs) if (attrs[k] != null) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function h(tag, attrs, parent) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (attrs[k] == null) continue;
      if (k === 'text') n.textContent = attrs[k];
      else if (k === 'html') n.innerHTML = attrs[k];
      else if (k === 'class') n.className = attrs[k];
      else n.setAttribute(k, attrs[k]);
    }
    if (parent) parent.appendChild(n);
    return n;
  }
  function txt(parent, x, y, s, cls, anchor) {
    var t = el('text', { x: x, y: y, class: cls || 'axtxt', 'text-anchor': anchor || 'middle' }, parent);
    t.textContent = s;
    return t;
  }

  /* ---------- 乱数 ---------- */
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function gauss(rnd) {
    var u = 1 - rnd(), v = rnd();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  /* ポアソン乱数。λが小さいときは Knuth 法、大きいときは正規近似。
     放射線がランダムに来ることを表す唯一の乱数源。 */
  function poisson(lambda, rnd) {
    rnd = rnd || Math.random;
    if (lambda <= 0) return 0;
    if (lambda < 30) {
      var L = Math.exp(-lambda), k = 0, p = 1;
      do { k++; p *= rnd(); } while (p > L);
      return k - 1;
    }
    return Math.max(0, Math.round(lambda + Math.sqrt(lambda) * gauss(rnd)));
  }

  /* ---------- 単一 rAF ループ ---------- */
  var Ticker = (function () {
    var fns = {}, count = 0, raf = 0, last = 0;
    function frame(now) {
      var dt = Math.min(now - last, 50) / 1000;  /* タブ復帰時のワープ防止 */
      last = now;
      for (var id in fns) fns[id](dt, now);
      raf = count ? requestAnimationFrame(frame) : 0;
    }
    function start() {
      if (raf || !count || document.hidden) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { if (raf) cancelAnimationFrame(raf); raf = 0; }
      else start();
    });
    return {
      add: function (id, fn) { if (!fns[id]) count++; fns[id] = fn; start(); },
      remove: function (id) { if (fns[id]) { delete fns[id]; count--; } },
      has: function (id) { return !!fns[id]; },
      size: function () { return count; }
    };
  })();

  /* ---------- カウントアップ ---------- */
  function fmt(v, dec) {
    return dec ? v.toFixed(dec) : String(Math.round(v));
  }
  function countUp(node, value, opt) {
    opt = opt || {};
    var dec = opt.decimals || 0, dur = opt.dur || 420;
    var from = parseFloat(node.getAttribute('data-v') || '0') || 0;
    node.setAttribute('data-v', value);
    if (REDUCED || dur <= 0) { node.textContent = fmt(value, dec); return; }
    var t0 = performance.now(), id = 'cu' + (countUp._n = (countUp._n || 0) + 1);
    Ticker.add(id, function (dt, now) {
      var p = Math.min((now - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3);
      node.textContent = fmt(from + (value - from) * e, dec);
      if (p >= 1) Ticker.remove(id);
    });
  }

  /* ---------- ドラッグ（ポインタ + キーボード） ----------
     svg のスケールは viewBox 固定なので、外形比だけで座標変換できる。 */
  function dragX(svg, handle, opt) {
    var onMove = opt.onMove, step = opt.step || 8;
    function toView(clientX) {
      var r = svg.getBoundingClientRect();
      var vb = svg.viewBox.baseVal;
      return vb.x + (clientX - r.left) / r.width * vb.width;
    }
    handle.style.touchAction = 'none';
    handle.addEventListener('pointerdown', function (e) {
      handle.setPointerCapture(e.pointerId);
      handle.classList.add('dragging');
      e.preventDefault();
    });
    handle.addEventListener('pointermove', function (e) {
      if (!handle.hasPointerCapture || !handle.hasPointerCapture(e.pointerId)) return;
      onMove(toView(e.clientX));
    });
    ['pointerup', 'pointercancel'].forEach(function (t) {
      handle.addEventListener(t, function () { handle.classList.remove('dragging'); });
    });
    handle.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
      if (!d) return;
      e.preventDefault();
      if (opt.onKey) opt.onKey(d); else onMove(opt.current() + d);
    });
    if (!handle.hasAttribute('tabindex')) handle.setAttribute('tabindex', '0');
    handle.setAttribute('role', 'slider');
  }

  /* ---------- パーティクル（プール式） ----------
     ノードを作り直さず、transform / opacity だけ書き換える。 */
  function ParticleField(group, opt) {
    var max = opt.max || 36, make = opt.make, reset = opt.reset, step = opt.step;
    var pool = [], i;
    for (i = 0; i < max; i++) {
      var node = make(group, i);
      node.setAttribute('opacity', '0');
      pool.push({ node: node, alive: false });
    }
    return {
      pool: pool,
      spawn: function () {
        for (var j = 0; j < pool.length; j++) {
          if (!pool[j].alive) { pool[j].alive = true; reset(pool[j], Math.random); return pool[j]; }
        }
        return null;  /* 満杯のときは黙って捨てる（描画予算を守る） */
      },
      tick: function (dt) {
        for (var j = 0; j < pool.length; j++) {
          if (pool[j].alive && step(pool[j], dt) === false) {
            pool[j].alive = false;
            pool[j].node.setAttribute('opacity', '0');
          }
        }
      },
      clear: function () {
        for (var j = 0; j < pool.length; j++) { pool[j].alive = false; pool[j].node.setAttribute('opacity', '0'); }
      }
    };
  }

  /* ---------- グラフ ----------
     opts: { xLabel, yLabel, xRange:[a,b], yRange:[a,b], xTicks:[…], yTicks:[…],
             xFmt, yFmt, logY, w, hgt }
     測定点の誤差は必ず呼び出し側が √N/T として渡す。ここでは作らない。 */
  function Chart(host, opts) {
    opts = opts || {};
    var W = opts.w || 560, H = opts.hgt || 340;
    var M = opts.margins || { l: 66, r: 18, t: 20, b: 52 };
    var svg = el('svg', {
      viewBox: '0 0 ' + W + ' ' + H, class: 'chart',
      role: 'img', 'aria-label': opts.aria || 'measurement chart'
    }, host);

    var xr = opts.xRange, yr = opts.yRange, logY = !!opts.logY;
    var plot = el('g', {}, svg);
    var gGrid = el('g', {}, plot);
    var gCurve = el('g', {}, plot);
    var gPts = el('g', {}, plot);
    var gAnno = el('g', {}, plot);

    function X(v) { return M.l + (v - xr[0]) / (xr[1] - xr[0]) * (W - M.l - M.r); }
    function Y(v) {
      var a = yr[0], b = yr[1];
      if (logY) {
        a = Math.max(a, 1e-3);
        v = Math.max(v, a);
        return H - M.b - (Math.log(v / a) / Math.log(b / a)) * (H - M.t - M.b);
      }
      return H - M.b - (v - a) / (b - a) * (H - M.t - M.b);
    }

    function axes() {
      gGrid.textContent = '';
      var i, t;
      var yt = opts.yTicks || autoTicks(yr[0], yr[1], logY);
      for (i = 0; i < yt.length; i++) {
        t = yt[i];
        if (t < yr[0] - 1e-9 || t > yr[1] + 1e-9) continue;
        el('line', { x1: M.l, y1: Y(t), x2: W - M.r, y2: Y(t), class: 'grid' }, gGrid);
        txt(gGrid, M.l - 9, Y(t) + 4.5, (opts.yFmt ? opts.yFmt(t) : String(t)), 'axtxt', 'end');
      }
      var xt = opts.xTicks || autoTicks(xr[0], xr[1], false);
      for (i = 0; i < xt.length; i++) {
        t = xt[i];
        if (t < xr[0] - 1e-9 || t > xr[1] + 1e-9) continue;
        el('line', { x1: X(t), y1: H - M.b, x2: X(t), y2: H - M.b + 5, class: 'ax' }, gGrid);
        txt(gGrid, X(t), H - M.b + 21, (opts.xFmt ? opts.xFmt(t) : String(t)), 'axtxt');
      }
      el('line', { x1: M.l, y1: H - M.b, x2: W - M.r, y2: H - M.b, class: 'ax' }, gGrid);
      el('line', { x1: M.l, y1: M.t, x2: M.l, y2: H - M.b, class: 'ax' }, gGrid);
      if (opts.xLabel) txt(gGrid, (M.l + W - M.r) / 2, H - 9, opts.xLabel, 'axname');
      if (opts.yLabel) {
        var yl = txt(gGrid, 0, 0, opts.yLabel, 'axname');
        yl.setAttribute('transform', 'translate(15,' + (M.t + H - M.b) / 2 + ') rotate(-90)');
      }
    }
    function autoTicks(a, b, isLog) {
      var out = [], i;
      if (isLog) {
        for (i = Math.floor(Math.log10(Math.max(a, 1e-3))); i <= Math.ceil(Math.log10(b)); i++) {
          [1, 2, 5].forEach(function (m) {
            var v = m * Math.pow(10, i);
            if (v >= a && v <= b) out.push(v);
          });
        }
        return out;
      }
      var span = b - a, mag = Math.pow(10, Math.floor(Math.log10(span))), stepv = mag;
      if (span / stepv > 8) stepv *= 2; else if (span / stepv < 3) stepv /= 2;
      for (var v = Math.ceil(a / stepv) * stepv; v <= b + 1e-9; v += stepv) out.push(+v.toFixed(6));
      return out;
    }

    /* 線を「描かれていく」ように見せる（stroke-dash） */
    function drawIn(path, dur) {
      if (REDUCED) return;
      var L = path.getTotalLength();
      path.style.strokeDasharray = L; path.style.strokeDashoffset = L;
      path.getBoundingClientRect();
      path.style.transition = 'stroke-dashoffset ' + (dur || 1100) + 'ms cubic-bezier(.3,.7,.35,1)';
      path.style.strokeDashoffset = '0';
    }

    var api = {
      svg: svg, X: X, Y: Y,
      setYRange: function (a, b) { yr = [a, b]; axes(); },
      setLogY: function (on) { logY = on; api.redraw(); },
      curves: [], points: [],
      /* モデル曲線。fnは x→y。 */
      curve: function (fn, o) {
        o = o || {};
        var rec = { fn: fn, o: o, path: null };
        api.curves.push(rec);
        api.drawCurve(rec);
        return rec;
      },
      drawCurve: function (rec) {
        var o = rec.o, d = '', n = o.samples || 90, i, x, y, from = o.from != null ? o.from : xr[0], to = o.to != null ? o.to : xr[1];
        for (i = 0; i <= n; i++) {
          x = from + (to - from) * i / n;
          y = rec.fn(x);
          d += (i ? 'L' : 'M') + X(x).toFixed(2) + ' ' + Y(y).toFixed(2);
        }
        if (rec.path) rec.path.remove();
        rec.path = el('path', {
          d: d, fill: 'none',
          stroke: o.color || 'var(--blue-soft)',
          'stroke-width': o.width || 2.6,
          'stroke-dasharray': o.dash || null,
          'stroke-linecap': 'round',
          opacity: o.opacity != null ? o.opacity : 1
        }, gCurve);
        return rec.path;
      },
      hline: function (v, o) {
        o = o || {};
        var g = el('g', {}, gCurve);
        el('line', {
          x1: M.l, y1: Y(v), x2: W - M.r, y2: Y(v),
          stroke: o.color || 'rgba(255,255,255,.32)', 'stroke-width': 1.6, 'stroke-dasharray': '5 5'
        }, g);
        if (o.label) txt(g, W - M.r - 4, Y(v) - 7, o.label, 'hint', 'end');
        return g;
      },
      /* 測定点。yerr は呼び出し側が √N/T で計算して渡す。 */
      point: function (x, y, yerr, o) {
        o = o || {};
        var g = el('g', { opacity: REDUCED ? 1 : 0 }, gPts);
        var col = o.color || 'var(--yellow)';
        var px = X(x), py = Y(y);
        if (yerr > 0) {
          var yTop = Y(y + yerr), yBot = Y(Math.max(y - yerr, logY ? yr[0] : -1e9));
          el('line', { x1: px, y1: yTop, x2: px, y2: yBot, stroke: col, 'stroke-width': 1.8 }, g);
          el('line', { x1: px - 5, y1: yTop, x2: px + 5, y2: yTop, stroke: col, 'stroke-width': 1.8 }, g);
          el('line', { x1: px - 5, y1: yBot, x2: px + 5, y2: yBot, stroke: col, 'stroke-width': 1.8 }, g);
        }
        el('circle', { cx: px, cy: py, r: o.r || 5, fill: col, stroke: '#141b2e', 'stroke-width': 1.4 }, g);
        if (!REDUCED) {
          g.style.transition = 'opacity .32s';
          setTimeout(function () { g.setAttribute('opacity', '1'); }, o.delay || 20);
        }
        var rec = { g: g, x: x, y: y, yerr: yerr };
        api.points.push(rec);
        return rec;
      },
      dimPoints: function () {
        api.points.forEach(function (p) { p.g.setAttribute('opacity', '.28'); });
      },
      annotate: function (x, y, s, o) {
        o = o || {};
        var t = txt(gAnno, X(x), Y(y), s, 'hint', o.anchor || 'middle');
        return t;
      },
      clearPoints: function () { gPts.textContent = ''; api.points = []; },
      clearAnno: function () { gAnno.textContent = ''; },
      redraw: function () {
        axes();
        api.curves.forEach(api.drawCurve);
        var pts = api.points.slice();
        api.clearPoints();
        pts.forEach(function (p) { api.point(p.x, p.y, p.yerr, { delay: 0 }); });
      },
      drawIn: drawIn,
      setAria: function (s) { svg.setAttribute('aria-label', s); },
      /* 軸名だけ差し替える（言語切り替え）。目盛りと曲線はそのまま */
      setLabels: function (o) {
        if (o.xLabel != null) opts.xLabel = o.xLabel;
        if (o.yLabel != null) opts.yLabel = o.yLabel;
        if (o.aria != null) svg.setAttribute('aria-label', o.aria);
        axes();
      }
    };
    axes();
    return api;
  }

  /* ---------- 測定シミュレータ ----------
     課題A〜Dで共通の流れ:「条件を選ぶ → 測定時間を選ぶ → 測る」。
     カウント数は必ずポアソン乱数なので、同じ条件でも毎回少し違う。
     エラーバーは √N ÷ 測定時間。長く測るほど短くなる。

     opts = {
       conditions: [{label, x, rate}]   rate は「1秒あたりのカウント」
       durations : [{label, min}]
       color     : 測定点の色
       onPick    : function(condition, index)
     } */
  function Sim(host, chart, opts) {
    var conds = opts.conditions, durs = opts.durations || [
      { label: '10分', min: 10 }, { label: '60分', min: 60 }, { label: 'ひと晩', min: 600 }
    ];
    var ci = opts.startIndex || 0, di = 0, busy = false;

    var ctl = h('div', { class: 'ctl' }, host);
    h('span', { class: 'ctl-label', text: opts.condLabel || '測る条件' }, ctl);
    var condBox = h('div', { class: 'ctl-group' }, ctl);
    var condBtns = conds.map(function (c, i) {
      var b = h('button', { type: 'button', text: c.label, 'aria-pressed': i === ci ? 'true' : 'false' }, condBox);
      b.addEventListener('click', function () { pick(i); });
      return b;
    });

    var ctl2 = h('div', { class: 'ctl' }, host);
    h('span', { class: 'ctl-label', text: '測定時間' }, ctl2);
    var durBox = h('div', { class: 'ctl-group' }, ctl2);
    var durBtns = durs.map(function (d, i) {
      var b = h('button', { type: 'button', text: d.label, 'aria-pressed': i === 0 ? 'true' : 'false' }, durBox);
      b.addEventListener('click', function () {
        di = i;
        durBtns.forEach(function (o, j) { o.setAttribute('aria-pressed', i === j ? 'true' : 'false'); });
      });
      return b;
    });
    var btn = h('button', { class: 'btn-main', type: 'button', text: 'この条件で測定する' }, ctl2);
    var clearBtn = h('button', { class: 'btn-ghost', type: 'button', text: '測定点を消す' }, ctl2);

    var meter = h('div', { class: 'meter' }, host);
    var bar = h('i', {}, meter);
    var log = h('p', { class: 'ro-s' }, host);
    log.setAttribute('aria-live', 'polite');
    log.style.marginTop = '.6rem';
    log.textContent = '条件を選んで「測定する」を押すと、結果がグラフに増えていきます。同じ条件でも毎回少しズレます。';

    function pick(i) {
      ci = i;
      condBtns.forEach(function (b, j) { b.setAttribute('aria-pressed', i === j ? 'true' : 'false'); });
      if (opts.onPick) opts.onPick(conds[i], i);
    }

    function measure() {
      if (busy) return;
      var c = conds[ci], T = durs[di].min;
      var N = poisson(c.rate * 60 * T);          /* 実際に数えたカウント数 */
      var rate = N / T, err = Math.sqrt(N) / T;  /* レートと統計誤差 */
      chart.dimPoints();
      function land() {
        chart.point(c.x, rate, err, { color: opts.color });
        log.innerHTML = '<b>' + c.label + '</b> を ' + durs[di].label + '測定 → <b>' +
          N.toLocaleString('ja-JP') + ' カウント</b>　レート ' + rate.toFixed(1) + ' ± ' + err.toFixed(1) +
          ' /分（誤差 ±' + (N ? (100 / Math.sqrt(N)).toFixed(1) : '—') + '%）';
        busy = false; btn.disabled = false; bar.style.width = '0%';
      }
      if (REDUCED) { land(); return; }
      busy = true; btn.disabled = true;
      var t0 = performance.now(), id = 'sim' + (Sim._n = (Sim._n || 0) + 1);
      Ticker.add(id, function (dt, now) {
        var p = Math.min((now - t0) / 1100, 1);
        bar.style.width = (p * 100).toFixed(1) + '%';
        if (p >= 1) { Ticker.remove(id); land(); }
      });
    }
    btn.addEventListener('click', measure);
    clearBtn.addEventListener('click', function () {
      chart.clearPoints();
      log.textContent = '測定点を消しました。もう一度測ってみましょう。';
    });

    return { measure: measure, pick: pick, current: function () { return conds[ci]; } };
  }

  /* ---------- シーン登録 ----------
     scene-*.js は main.js より先に読み込まれるので、置き場はここに置く。
     main.js が registry を読んで、タブが開かれたときに生成する。 */
  window.LECTURE = {
    registry: {},
    built: {},
    registerScene: function (name, factory) { this.registry[name] = factory; },
    scene: function (name) { return this.built[name]; }
  };

  window.ENGINE = {
    NS: NS, el: el, h: h, txt: txt,
    mulberry32: mulberry32, gauss: gauss, poisson: poisson,
    Ticker: Ticker, REDUCED: REDUCED,
    countUp: countUp, dragX: dragX, ParticleField: ParticleField, Chart: Chart, Sim: Sim
  };
})();

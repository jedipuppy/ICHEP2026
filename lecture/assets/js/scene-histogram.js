/* ============================================================
 * scene-histogram.js — 「はじめに」タブの2つの体験
 *
 *   scene "histogram" : 検出器に粒子が入るたびにADCヒストグラムが
 *                       1カウントずつ積み上がる。範囲マーカーを動かして
 *                       γ線・β線の山と宇宙線の山を切り分ける。
 *   scene "stats"     : 「差がある」と言い切るのに必要な測定時間の逆算。
 *
 * PARAMS は教材用の近似値。docx の実測ヒストグラム
 * （γ線の鋭い山 ADC~50-150、宇宙線の広い山 ADC~300-650）に
 * 目で合わせてある。実際の値は検出器ごとに違う。
 * ============================================================ */
(function () {
  'use strict';

  var E = window.ENGINE;

  var PARAMS = {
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
  };

  /* ══════════════════ ADCヒストグラム ══════════════════ */
  window.LECTURE.registerScene('histogram', function (host) {
    var rnd = Math.random;
    var W = 640;

    E.h('p', { class: 'scene-title', text: '検出器とADCヒストグラム' }, host);

    /* ── 検出器ストリップ ── */
    var stripH = 150;
    var strip = E.el('svg', { viewBox: '0 0 ' + W + ' ' + stripH, class: 'stage', 'aria-hidden': 'true' }, host);
    strip.style.maxHeight = '22vh';
    var gPart = E.el('g', {}, strip);

    var DET = { x: 220, y: 66, w: 200, h: 80 };
    /* 検出器シンボル内のシンチレータ帯 (v: 8→30 / 48) を配置座標に写す */
    var SCINT = {
      x1: DET.x + 20 / 120 * DET.w, x2: DET.x + 104 / 120 * DET.w,
      y1: DET.y + 8 / 48 * DET.h, y2: DET.y + 30 / 48 * DET.h
    };
    E.el('use', { href: '#det-unit', x: DET.x, y: DET.y, width: DET.w, height: DET.h }, strip);
    var flash = E.el('rect', {
      x: SCINT.x1, y: SCINT.y1, width: SCINT.x2 - SCINT.x1, height: SCINT.y2 - SCINT.y1,
      rx: 3, fill: 'url(#g-flash)', opacity: 0
    }, strip);
    E.txt(strip, DET.x + DET.w / 2, DET.y + DET.h + 2, 'あなたの検出器', 'hint');
    E.txt(strip, 96, 30, '宇宙線ミュオン', 'hint', 'start')
      .setAttribute('fill', '#9dbcfb');
    E.el('line', { x1: 30, y1: 26, x2: 86, y2: 26, stroke: '#9dbcfb', 'stroke-width': 2.4, 'stroke-linecap': 'round' }, strip);
    E.txt(strip, 96, 52, 'γ線・β線', 'hint', 'start').setAttribute('fill', '#f0b810');
    E.el('line', { x1: 30, y1: 48, x2: 86, y2: 48, stroke: '#f0b810', 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-dasharray': '3 4' }, strip);

    var flashT = 0;
    var field = E.ParticleField(gPart, {
      max: 30,
      make: function (g) {
        return E.el('line', { 'stroke-width': 2, 'stroke-linecap': 'round', opacity: 0 }, g);
      },
      reset: function (p) {
        p.muon = rnd() < 0.35;
        /* シンチレータのどこかを狙って落とす */
        p.tx = SCINT.x1 + rnd() * (SCINT.x2 - SCINT.x1);
        p.ty = (SCINT.y1 + SCINT.y2) / 2;
        p.x = p.tx + (rnd() - .5) * (p.muon ? 90 : 260);
        p.y = -14;
        var dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy);
        var sp = p.muon ? 330 + rnd() * 120 : 150 + rnd() * 80;
        p.vx = dx / d * sp; p.vy = dy / d * sp;
        p.len = p.muon ? 26 : 12;
        p.node.setAttribute('stroke', p.muon ? '#9dbcfb' : (rnd() < .5 ? '#f0b810' : '#e85058'));
        p.node.setAttribute('stroke-dasharray', p.muon ? '' : '3 4');
      },
      step: function (p, dt) {
        p.x += p.vx * dt; p.y += p.vy * dt;
        var k = p.len / Math.hypot(p.vx, p.vy);
        p.node.setAttribute('x1', p.x.toFixed(1)); p.node.setAttribute('y1', p.y.toFixed(1));
        p.node.setAttribute('x2', (p.x - p.vx * k).toFixed(1)); p.node.setAttribute('y2', (p.y - p.vy * k).toFixed(1));
        p.node.setAttribute('opacity', p.y > p.ty ? Math.max(0, 1 - (p.y - p.ty) / 26) : .9);
        return p.y < p.ty + 30;
      }
    });

    /* ── ヒストグラム ── */
    var HW = 640, HH = 300, M = { l: 62, r: 16, t: 18, b: 46 };
    var hs = E.el('svg', { viewBox: '0 0 ' + HW + ' ' + HH, class: 'stage', role: 'img' }, host);
    hs.setAttribute('aria-label', 'ADC値のヒストグラム。低ADC側にγ線・β線の山、高ADC側に宇宙線の山ができる。');
    var gBands = E.el('g', {}, hs);
    var gBars = E.el('g', {}, hs);
    var gAxes = E.el('g', {}, hs);
    var gGrips = E.el('g', {}, hs);

    var counts = new Int32Array(PARAMS.bins);
    var total = 0, elapsed = 0, yMax = 10;
    var binW = PARAMS.adcMax / PARAMS.bins;

    function X(adc) { return M.l + adc / PARAMS.adcMax * (HW - M.l - M.r); }
    function Y(c) { return HH - M.b - Math.min(c / yMax, 1) * (HH - M.t - M.b); }

    var bars = [];
    for (var i = 0; i < PARAMS.bins; i++) {
      bars.push(E.el('rect', {
        x: X(i * binW) + .4, y: HH - M.b, width: (HW - M.l - M.r) / PARAMS.bins - .8, height: 0,
        fill: '#c9cfdd'
      }, gBars));
    }

    /* 範囲マーカー: γβ帯と宇宙線帯 */
    var band = {
      gb: { lo: 50, hi: 150, color: '#f0b810', name: 'γ線・β線' },
      mu: { lo: 300, hi: 650, color: '#9dbcfb', name: '宇宙線' }
    };
    var bandRects = {}, gripNodes = {};
    Object.keys(band).forEach(function (k) {
      var b = band[k];
      bandRects[k] = E.el('rect', {
        y: M.t, height: HH - M.t - M.b, fill: b.color, opacity: .1
      }, gBands);
      ['lo', 'hi'].forEach(function (side) {
        var g = E.el('g', { class: 'grip', tabindex: '0' }, gGrips);
        E.el('line', { y1: M.t, y2: HH - M.b, stroke: b.color, 'stroke-width': 1.6, 'stroke-dasharray': '4 4' }, g);
        /* 指でもつかめるように、見た目より大きい透明な当たり判定を重ねる */
        E.el('rect', { x: -22, y: M.t, width: 44, height: HH - M.t - M.b + 34, fill: 'transparent' }, g);
        E.el('rect', { class: 'grip-box', x: -11, y: HH - M.b + 3, width: 22, height: 26, rx: 6, fill: b.color }, g);
        E.el('path', {
          d: 'M-4 ' + (HH - M.b + 10) + 'v12M0 ' + (HH - M.b + 10) + 'v12M4 ' + (HH - M.b + 10) + 'v12',
          stroke: '#141b2e', 'stroke-width': 1.4, opacity: .55
        }, g);
        gripNodes[k + side] = g;
        E.dragX(hs, g, {
          current: function () { return X(b[side]); },
          onMove: function (vx) {
            var adc = Math.round((vx - M.l) / (HW - M.l - M.r) * PARAMS.adcMax / binW) * binW;
            setEdge(k, side, adc);
          },
          onKey: function (d) { setEdge(k, side, b[side] + Math.sign(d) * binW); }
        });
      });
    });

    function setEdge(k, side, adc) {
      var b = band[k];
      adc = Math.max(0, Math.min(PARAMS.adcMax, adc));
      if (side === 'lo') b.lo = Math.min(adc, b.hi - 3 * binW);
      else b.hi = Math.max(adc, b.lo + 3 * binW);
      layoutBands(); paintBars(); readout();
    }

    function layoutBands() {
      Object.keys(band).forEach(function (k) {
        var b = band[k];
        bandRects[k].setAttribute('x', X(b.lo));
        bandRects[k].setAttribute('width', Math.max(0, X(b.hi) - X(b.lo)));
        ['lo', 'hi'].forEach(function (side) {
          var g = gripNodes[k + side];
          g.setAttribute('transform', 'translate(' + X(b[side]).toFixed(1) + ',0)');
          g.setAttribute('aria-valuetext', b.name + 'の' + (side === 'lo' ? '下限' : '上限') + ' ' + Math.round(b[side]) + 'ch');
          g.setAttribute('aria-label', b.name + 'の範囲' + (side === 'lo' ? '下限' : '上限'));
        });
      });
    }

    function binColor(i) {
      var c = (i + .5) * binW;
      if (c >= band.gb.lo && c <= band.gb.hi) return '#f0b810';
      if (c >= band.mu.lo && c <= band.mu.hi) return '#9dbcfb';
      return '#7c88a4';
    }
    function paintBars() {
      for (var i = 0; i < PARAMS.bins; i++) {
        var y = Y(counts[i]);
        bars[i].setAttribute('y', y);
        bars[i].setAttribute('height', Math.max(0, HH - M.b - y));
        bars[i].setAttribute('fill', binColor(i));
      }
    }

    function axes() {
      gAxes.textContent = '';
      var t;
      for (t = 0; t <= PARAMS.adcMax; t += 200) {
        E.el('line', { x1: X(t), y1: HH - M.b, x2: X(t), y2: HH - M.b + 5, class: 'ax' }, gAxes);
        E.txt(gAxes, X(t), HH - M.b + 20, String(t), 'axtxt');
      }
      var step = niceStep(yMax);
      for (t = step; t <= yMax; t += step) {
        E.el('line', { x1: M.l, y1: Y(t), x2: HW - M.r, y2: Y(t), class: 'grid' }, gAxes);
        E.txt(gAxes, M.l - 8, Y(t) + 4.5, String(t), 'axtxt', 'end');
      }
      E.el('line', { x1: M.l, y1: HH - M.b, x2: HW - M.r, y2: HH - M.b, class: 'ax' }, gAxes);
      E.el('line', { x1: M.l, y1: M.t, x2: M.l, y2: HH - M.b, class: 'ax' }, gAxes);
      E.txt(gAxes, (M.l + HW - M.r) / 2, HH - 8, 'ADC値 [ch]  — 落としたエネルギー', 'axname');
      var yl = E.txt(gAxes, 0, 0, 'カウント数', 'axname');
      yl.setAttribute('transform', 'translate(15,' + (M.t + HH - M.b) / 2 + ') rotate(-90)');
    }
    function niceStep(max) {
      var raw = max / 4, mag = Math.pow(10, Math.floor(Math.log10(Math.max(raw, 1))));
      var n = raw / mag;
      var step = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * mag;
      while (max / step < 3) step /= 2;   /* 目盛りが1〜2本しか出ないのを防ぐ */
      return step;
    }

    /* ── イベント生成 ── */
    function sampleADC() {
      if (rnd() < PARAMS.gammaFrac) {
        var a = PARAMS.gammaBase - Math.log(1 - rnd()) * PARAMS.gammaMean + E.gauss(rnd) * PARAMS.gammaSpread;
        return Math.max(18, Math.min(300, a));
      }
      var m = PARAMS.muonBase - Math.log(1 - rnd()) * PARAMS.muonMean + E.gauss(rnd) * PARAMS.muonSpread;
      return Math.max(220, Math.min(1010, m));
    }
    function addEvent(showParticle) {
      var adc = sampleADC();
      var bin = Math.min(PARAMS.bins - 1, Math.floor(adc / binW));
      counts[bin]++; total++;
      if (counts[bin] > yMax) { yMax = Math.ceil(counts[bin] * 1.25); axes(); }
      if (showParticle) { field.spawn(); flashT = .16; }
    }

    /* ── コントロール ── */
    var ctl = E.h('div', { class: 'ctl' }, host);
    var btnRun = E.h('button', { class: 'btn-main', type: 'button', text: '▶ 測定スタート' }, ctl);
    var btnReset = E.h('button', { class: 'btn-ghost', type: 'button', text: 'リセット' }, ctl);
    E.h('span', { class: 'ctl-label', text: '測定スピード' }, ctl);
    var speedBox = E.h('div', { class: 'ctl-group' }, ctl);
    var speeds = [1, 20, 200], speed = 1, speedBtns = [];
    speeds.forEach(function (s) {
      var b = E.h('button', { type: 'button', text: '×' + s, 'aria-pressed': s === 1 ? 'true' : 'false' }, speedBox);
      b.addEventListener('click', function () {
        speed = s;
        speedBtns.forEach(function (o, i) { o.setAttribute('aria-pressed', speeds[i] === s ? 'true' : 'false'); });
      });
      speedBtns.push(b);
    });

    var ro = E.h('div', { class: 'readouts' }, host);
    function roCard(title, color) {
      var d = E.h('div', { class: 'ro' }, ro);
      d.style.setProperty('--roc', color);
      E.h('p', { class: 'ro-h', text: title }, d);
      var v = E.h('p', { class: 'ro-v' }, d);
      var s = E.h('p', { class: 'ro-s' }, d);
      return { v: v, s: s };
    }
    var roTime = roCard('測定時間 / 全カウント', '#ffffff');
    var roGB = roCard('γ線・β線の範囲', '#f0b810');
    var roMU = roCard('宇宙線の範囲', '#9dbcfb');
    ro.setAttribute('aria-live', 'polite');

    function bandCount(b) {
      var n = 0;
      for (var i = 0; i < PARAMS.bins; i++) {
        var c = (i + .5) * binW;
        if (c >= b.lo && c <= b.hi) n += counts[i];
      }
      return n;
    }
    function mmss(sec) {
      var m = Math.floor(sec / 60), s = Math.floor(sec % 60);
      if (m >= 60) return Math.floor(m / 60) + '時間' + (m % 60) + '分';
      return m + '分' + (s < 10 ? '0' : '') + s + '秒';
    }
    var lastRO = 0;
    function readout(force) {
      var now = performance.now();
      if (!force && now - lastRO < 450) return;
      lastRO = now;
      roTime.v.innerHTML = mmss(elapsed) + ' <small>／ ' + total.toLocaleString('ja-JP') + ' カウント</small>';
      roTime.s.textContent = total >= 10000 ? '1万カウント超え：統計誤差は約 ±1%'
        : total >= 100 ? '100カウント超え：統計誤差は約 ±' + (100 / Math.sqrt(total)).toFixed(0) + '%'
          : 'まだ少ない：山の形はこれから見えてきます';
      [[roGB, band.gb], [roMU, band.mu]].forEach(function (pair) {
        var card = pair[0], b = pair[1];
        var n = bandCount(b), min = Math.max(elapsed / 60, 1e-6);
        var rate = n / min, err = Math.sqrt(n) / min;
        card.v.innerHTML = Math.round(b.lo) + '–' + Math.round(b.hi) + ' ch <small>' + n.toLocaleString('ja-JP') + ' カウント</small>';
        card.s.textContent = n > 0
          ? 'レート ' + rate.toFixed(1) + ' ± ' + err.toFixed(1) + ' /分（誤差 ±' + (100 / Math.sqrt(n)).toFixed(1) + '%）'
          : 'まだカウントなし';
      });
    }

    /* ── ループ ── */
    var running = false, acc = 0, nextGap = 0, id = 'histo';
    function tick(dt) {
      var sdt = dt * speed;
      elapsed += sdt;
      if (speed >= 20) {
        /* 高速時はまとめて投入（1フレームあたりの上限つき） */
        acc += sdt * PARAMS.baseRate;
        var n = Math.min(Math.floor(acc), 90);
        acc -= n;
        for (var i = 0; i < n; i++) addEvent(i % 12 === 0 && speed < 200);
        if (n) { paintBars(); if (speed < 200) flashT = .1; }
      } else {
        acc += sdt;
        while (acc >= nextGap) {
          acc -= nextGap;
          nextGap = -Math.log(1 - Math.random()) / PARAMS.baseRate;  /* 指数分布＝ポアソン到来 */
          addEvent(true);
          paintBars();
        }
      }
      if (flashT > 0) {
        flashT -= dt;
        flash.setAttribute('opacity', Math.max(0, flashT / .16 * .75));
      }
      field.tick(dt);
      readout();
    }

    function setRunning(on) {
      running = on;
      btnRun.textContent = on ? '⏸ 一時停止' : '▶ 測定スタート';
      if (on) E.Ticker.add(id, tick); else E.Ticker.remove(id);
    }
    btnRun.addEventListener('click', function () { setRunning(!running); });
    btnReset.addEventListener('click', function () {
      counts.fill(0); total = 0; elapsed = 0; yMax = 10;
      field.clear(); axes(); paintBars(); readout(true);
    });

    layoutBands(); axes(); paintBars(); readout(true);

    if (E.REDUCED) {
      /* 動きを止める設定のときは、10分ぶんの形をいきなり描く */
      for (var k = 0; k < 1400; k++) addEvent(false);
      elapsed = 600; paintBars(); readout(true);
      return { start: function () {}, stop: function () {} };
    }

    return {
      start: function () { if (running) E.Ticker.add(id, tick); },
      stop: function () { E.Ticker.remove(id); }
    };
  });


  /* ══════════════════ 測定時間の逆算 ══════════════════ */
  window.LECTURE.registerScene('stats', function (host) {
    E.h('p', { class: 'scene-title', text: '「差がある」と言い切れる測定時間' }, host);

    var W = 560, H = 250, M = { l: 60, r: 20, t: 22, b: 46 };
    var svg = E.el('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'stage', role: 'img' }, host);
    var g = E.el('g', {}, svg);

    /* 10分の試し測定カウント / 見たい差(%) / 実際にかける測定時間(分) */
    var state = { n10: 200, delta: 10, minutes: 10 };

    var ctl = E.h('div', { class: 'ctl' }, host);
    function slider(label, min, max, step, val, unit, onInput) {
      var box = E.h('label', { class: 'ctl-toggle' }, ctl);
      box.style.flexDirection = 'column';
      box.style.alignItems = 'flex-start';
      box.style.gap = '.15rem';
      var head = E.h('span', { class: 'ctl-label', text: label }, box);
      var input = E.h('input', { type: 'range', min: min, max: max, step: step, value: val }, box);
      input.style.width = '13rem';
      input.style.accentColor = 'var(--blue-soft)';
      function upd(fire) {
        head.textContent = label + '：' + input.value + unit;
        if (fire) onInput(+input.value);
      }
      input.addEventListener('input', function () { upd(true); });
      upd(false);   /* 読み出しカードはまだ無いので、初回は render() を呼ばない */
      return input;
    }
    slider('10分の試し測定でのカウント', 20, 2000, 10, state.n10, ' カウント', function (v) { state.n10 = v; render(); });
    slider('見たい差', 2, 50, 1, state.delta, ' %', function (v) { state.delta = v; render(); });
    slider('実際にかける測定時間', 1, 600, 1, state.minutes, ' 分', function (v) { state.minutes = v; render(); });

    var ro = E.h('div', { class: 'readouts' }, host);
    function card(title) {
      var d = E.h('div', { class: 'ro' }, ro);
      E.h('p', { class: 'ro-h', text: title }, d);
      return { v: E.h('p', { class: 'ro-v' }, d), s: E.h('p', { class: 'ro-s' }, d) };
    }
    var roRate = card('レート');
    var roNeed = card('1点あたり必要なカウント');
    var roTime = card('1点あたり必要な測定時間');
    ro.setAttribute('aria-live', 'polite');

    function fmtTime(min) {
      if (min < 90) return Math.ceil(min) + ' 分';
      if (min < 60 * 40) return (min / 60).toFixed(1) + ' 時間';
      return (min / 60 / 24).toFixed(1) + ' 日';
    }

    function render() {
      var rate = state.n10 / 10;                 /* /分 */
      var d = state.delta / 100;
      /* 2つの点の差が「エラーバー2本ぶんより大きい」条件から
         δ·r > 2·√2·√(r/T) → 1点あたり N = r·T = 8/δ² */
      var need = 8 / (d * d);
      var time = need / rate;

      roRate.v.innerHTML = rate.toFixed(1) + ' <small>カウント/分</small>';
      roRate.s.textContent = '試し測定 ' + state.n10 + ' カウント ÷ 10分';
      roNeed.v.innerHTML = Math.ceil(need).toLocaleString('ja-JP') + ' <small>カウント</small>';
      roNeed.s.textContent = '差 ' + state.delta + '% を、エラーバー2本ぶんより大きくするため';
      roTime.v.innerHTML = fmtTime(time);
      roTime.s.textContent = 'いまの設定は ' + state.minutes + ' 分 → ' +
        (state.minutes >= time ? '足りている' : 'まだ足りない');

      /* ── 2本の棒 + エラーバー ──
         実際にかけた測定時間から N を出すので、時間が短いとバーが重なる。 */
      g.textContent = '';
      var rA = rate, rB = rate * (1 - d);
      var nA = Math.max(rA * state.minutes, 1), nB = Math.max(rB * state.minutes, 1);
      var eA = rA / Math.sqrt(nA), eB = rB / Math.sqrt(nB);
      var top = Math.max(rA + eA * 1.6, rA * 1.15);
      function Y(v) { return H - M.b - v / top * (H - M.t - M.b); }

      E.el('line', { x1: M.l, y1: H - M.b, x2: W - M.r, y2: H - M.b, class: 'ax' }, g);
      E.el('line', { x1: M.l, y1: M.t, x2: M.l, y2: H - M.b, class: 'ax' }, g);
      var yl = E.txt(g, 0, 0, 'レート [/分]', 'axname');
      yl.setAttribute('transform', 'translate(15,' + (M.t + H - M.b) / 2 + ') rotate(-90)');
      [0, top / 2, top].forEach(function (t) {
        E.el('line', { x1: M.l, y1: Y(t), x2: W - M.r, y2: Y(t), class: 'grid' }, g);
        E.txt(g, M.l - 8, Y(t) + 4.5, t.toFixed(t < 10 ? 1 : 0), 'axtxt', 'end');
      });

      [[200, rA, eA, '条件1（' + Math.round(nA) + 'カウント）', '#9dbcfb'],
       [370, rB, eB, '条件2（' + Math.round(nB) + 'カウント）', '#f0b810']].forEach(function (b) {
        var x = b[0], v = b[1], e = b[2], name = b[3], col = b[4];
        E.el('rect', { x: x - 34, y: Y(v), width: 68, height: H - M.b - Y(v), rx: 4, fill: col, opacity: .3 }, g);
        E.el('line', { x1: x, y1: Y(v + e), x2: x, y2: Y(Math.max(v - e, 0)), stroke: col, 'stroke-width': 2.4 }, g);
        E.el('line', { x1: x - 12, y1: Y(v + e), x2: x + 12, y2: Y(v + e), stroke: col, 'stroke-width': 2.4 }, g);
        E.el('line', { x1: x - 12, y1: Y(Math.max(v - e, 0)), x2: x + 12, y2: Y(Math.max(v - e, 0)), stroke: col, 'stroke-width': 2.4 }, g);
        E.el('circle', { cx: x, cy: Y(v), r: 4.5, fill: col }, g);
        E.txt(g, x, H - M.b + 20, name, 'axtxt');
      });

      /* エラーバー同士が離れているか（2σ基準を満たしているか） */
      var sep = (rA - eA) > (rB + eB);
      var msg = sep ? 'エラーバーが離れている → 「差がある」と言える'
        : 'エラーバーが重なっている → まだ「差がある」とは言えない';
      var t = E.txt(g, (W + M.l) / 2, M.t + 4, msg, 'hint');
      t.setAttribute('fill', sep ? '#7fd9a6' : '#f08e94');
      svg.setAttribute('aria-label', '2つの条件のレートとエラーバー。' + msg);
    }

    render();
    return { start: function () {}, stop: function () {} };
  });
})();

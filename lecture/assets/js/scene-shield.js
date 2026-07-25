/* ============================================================
 * scene-shield.js — 課題C：アルミ板による遮へい
 *
 *   scene "shield"       モナズ石から出たβ線（赤）とγ線（黄）が、
 *                        アルミ板を通り抜けられるかどうかを見る。
 *   scene "shield-chart" 板の枚数とレートのグラフ。内訳も見られる。
 *
 * モデル（教材用の近似値・アルミ板1枚 ≒ 1mm）:
 *   R(n) = B + Aβ·e^(−n/0.9) + Aγ·e^(−n/25)
 *   β線は数mmでほぼ止まり、γ線はなかなか減らない。
 *   減り続けても0にはならず、バックグラウンド B で下げ止まる。
 * ============================================================ */
(function () {
  'use strict';

  var E = window.ENGINE;

  var PARAMS = {
    B: 0.50,       /* バックグラウンド [/秒] */
    Ab: 3.00,      /* β線の成分 [/秒] */
    Ag: 1.50,      /* γ線の成分 [/秒] */
    lamB: 0.9,     /* β線が e分の1 になる板の枚数 */
    lamG: 60,      /* γ線が e分の1 になる板の枚数（アルミではほとんど減らない） */
    maxPlates: 3
  };
  function beta(n) { return PARAMS.Ab * Math.exp(-n / PARAMS.lamB); }
  function gamma(n) { return PARAMS.Ag * Math.exp(-n / PARAMS.lamG); }
  function rateAt(n) { return PARAMS.B + beta(n) + gamma(n); }
  function survB() { return Math.exp(-1 / PARAMS.lamB); }   /* 板1枚での生き残り率 */
  function survG() { return Math.exp(-1 / PARAMS.lamG); }

  window.LECTURE.registerScene('shield', function (host) {
    var W = 640, H = 380;
    E.h('p', { class: 'scene-title', text: 'モナズ石 → アルミ板 → 検出器' }, host);
    var svg = E.el('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'stage', role: 'img' }, host);

    var gBench = E.el('g', {}, svg);
    var gPlates = E.el('g', {}, svg);
    var gPart = E.el('g', {}, svg);
    var gDet = E.el('g', {}, svg);

    var SRC = { x: 320, y: 56 };
    var PLATE_Y0 = 150, PLATE_GAP = 15, PLATE_W = 210, PLATE_H = 9;
    var DET = { x: 320 - 100, y: 258, w: 200, h: 80 };
    /* 検出器のシンチレータ帯（det-unit の 8..30 / 48） */
    var SCINT = {
      x1: DET.x + 20 / 120 * DET.w, x2: DET.x + 104 / 120 * DET.w,
      y1: DET.y + 8 / 48 * DET.h, y2: DET.y + 30 / 48 * DET.h
    };

    /* ── 線源 ── */
    E.el('use', { href: '#src-monazite', x: SRC.x - 26, y: SRC.y - 22, width: 52, height: 44 }, gBench);
    E.txt(gBench, SRC.x, SRC.y - 32, 'モナズ石（線源）', 'hint');
    E.txt(gBench, 16, SRC.y - 8, 'α線も出ているが、検出器の遮光層で', 'hint', 'start')
      .setAttribute('opacity', '.75');
    E.txt(gBench, 16, SRC.y + 10, '止まるので、ここでは見えていない', 'hint', 'start')
      .setAttribute('opacity', '.75');

    /* ── 検出器 ── */
    E.el('use', { href: '#det-unit', x: DET.x, y: DET.y, width: DET.w, height: DET.h }, gDet);
    var flash = E.el('rect', {
      x: SCINT.x1, y: SCINT.y1, width: SCINT.x2 - SCINT.x1, height: SCINT.y2 - SCINT.y1,
      rx: 3, fill: 'url(#g-flash)', opacity: 0
    }, gDet);
    E.txt(gDet, SRC.x, DET.y + DET.h + 4, '検出器', 'hint');

    /* ── アルミ板 ── */
    var plates = [];
    for (var i = 0; i < PARAMS.maxPlates; i++) {
      var g = E.el('g', { opacity: 0 }, gPlates);
      E.el('rect', {
        x: SRC.x - PLATE_W / 2 + i * 3, y: PLATE_Y0 + i * PLATE_GAP,
        width: PLATE_W, height: PLATE_H, rx: 2, fill: 'url(#g-alu)'
      }, g);
      E.el('rect', {
        x: SRC.x - PLATE_W / 2 + i * 3, y: PLATE_Y0 + i * PLATE_GAP,
        width: PLATE_W, height: 2, fill: '#f2f5fa', opacity: .7
      }, g);
      plates.push({ g: g, y: PLATE_Y0 + i * PLATE_GAP + PLATE_H / 2 });
    }
    var plateLabel = E.txt(gPlates, SRC.x + PLATE_W / 2 + 14, PLATE_Y0 + 14, '', 'hint', 'start');

    var nPlates = 0;

    /* ── 粒子 ── */
    var arrivedB = 0, arrivedG = 0, stoppedB = 0, stoppedG = 0, flashT = 0;

    var field = E.ParticleField(gPart, {
      max: 36,
      make: function (g) {
        return E.el('line', { 'stroke-width': 2.2, 'stroke-linecap': 'round', opacity: 0 }, g);
      },
      reset: function (p, rnd) {
        /* β線とγ線を、モデルの強度比で出す */
        p.beta = rnd() < PARAMS.Ab / (PARAMS.Ab + PARAMS.Ag);
        p.crossed = 0; p.dead = 0; p.counted = 0;
        p.x = SRC.x; p.y = SRC.y + 16;
        var spread = (rnd() - .5) * 1.05;                 /* 検出器のほうへ広がって出る */
        var sp = p.beta ? 150 + rnd() * 50 : 210 + rnd() * 70;
        p.vx = Math.sin(spread) * sp; p.vy = Math.cos(spread) * sp;
        p.len = p.beta ? 13 : 18;
        p.node.setAttribute('stroke', p.beta ? '#e85058' : '#f0b810');
        p.node.setAttribute('stroke-dasharray', p.beta ? '' : '4 4');
      },
      step: function (p, dt) {
        var prevY = p.y;
        p.x += p.vx * dt; p.y += p.vy * dt;

        if (p.dead) {
          p.dead -= dt;
          p.node.setAttribute('opacity', Math.max(0, p.dead / .28) * .9);
          return p.dead > 0;
        }

        /* 板を通るたびに、生き残り確率で判定 */
        for (var i = 0; i < nPlates; i++) {
          var py = plates[i].y;
          if (prevY < py && p.y >= py && Math.abs(p.x - SRC.x) < PLATE_W / 2) {
            var s = p.beta ? survB() : survG();
            if (Math.random() > s) {
              p.dead = .28; p.y = py;
              if (p.beta) stoppedB++; else stoppedG++;
              readout();
              return true;
            }
          }
        }

        /* 検出器に届いたか */
        if (!p.counted && prevY < SCINT.y1 && p.y >= SCINT.y1 && p.x > SCINT.x1 && p.x < SCINT.x2) {
          p.counted = 1;
          if (p.beta) arrivedB++; else arrivedG++;
          flashT = .2;
          readout();
          p.dead = .2;
          return true;
        }

        var k = p.len / Math.hypot(p.vx, p.vy);
        p.node.setAttribute('x1', p.x.toFixed(1)); p.node.setAttribute('y1', p.y.toFixed(1));
        p.node.setAttribute('x2', (p.x - p.vx * k).toFixed(1)); p.node.setAttribute('y2', (p.y - p.vy * k).toFixed(1));
        p.node.setAttribute('opacity', .92);
        return p.y < H + 20 && p.x > -30 && p.x < W + 30;
      }
    });

    /* ── コントロール ── */
    var ctl = E.h('div', { class: 'ctl' }, host);
    E.h('span', { class: 'ctl-label', text: 'アルミ板の枚数' }, ctl);
    var box = E.h('div', { class: 'ctl-group' }, ctl);
    var btns = [0, 1, 2, 3].map(function (n) {
      var b = E.h('button', { type: 'button', text: n + ' 枚', 'aria-pressed': n === 0 ? 'true' : 'false' }, box);
      b.addEventListener('click', function () { setPlates(n); });
      return b;
    });

    var ro = E.h('div', { class: 'readouts' }, host);
    function card(title, color) {
      var d = E.h('div', { class: 'ro' }, ro);
      d.style.setProperty('--roc', color);
      E.h('p', { class: 'ro-h', text: title }, d);
      return { v: E.h('p', { class: 'ro-v' }, d), s: E.h('p', { class: 'ro-s' }, d) };
    }
    var roB = card('β線が届いた回数', '#e85058');
    var roG = card('γ線が届いた回数', '#f0b810');
    var roR = card('予想されるレート', '#9dbcfb');
    ro.setAttribute('aria-live', 'polite');

    var lastRO = 0;
    function readout(force) {
      var now = performance.now();
      if (!force && now - lastRO < 400) return;
      lastRO = now;
      roB.v.innerHTML = arrivedB + ' <small>回</small>';
      roB.s.textContent = '板で止まった: ' + stoppedB + ' 回（1枚で約' + Math.round((1 - survB()) * 100) + '%が止まる）';
      roG.v.innerHTML = arrivedG + ' <small>回</small>';
      roG.s.textContent = '板で止まった: ' + stoppedG + ' 回（1枚では約' + Math.round((1 - survG()) * 100) + '%しか止まらない）';
      roR.v.innerHTML = (rateAt(nPlates) * 60).toFixed(0) + ' <small>/分</small>';
      roR.s.textContent = '0枚のときの ' + Math.round(rateAt(nPlates) / rateAt(0) * 100) + '%';
      svg.setAttribute('aria-label', 'アルミ板' + nPlates + '枚のとき。β線は板で止まりやすく、γ線は通り抜ける。');
    }

    function setPlates(n) {
      nPlates = n;
      btns.forEach(function (b, j) { b.setAttribute('aria-pressed', j === n ? 'true' : 'false'); });
      plates.forEach(function (p, i) { p.g.setAttribute('opacity', i < n ? 1 : 0); });
      plateLabel.textContent = n ? 'アルミ板 ' + n + ' 枚' : '板なし';
      plateLabel.setAttribute('y', PLATE_Y0 + Math.max(n - 1, 0) * PLATE_GAP + 6);
      arrivedB = arrivedG = stoppedB = stoppedG = 0;
      field.clear();
      readout(true);
    }

    setPlates(0);

    if (E.REDUCED) {
      for (var q = 0; q < 10; q++) { var pp = field.spawn(); if (pp) pp.y = SRC.y + 20 + q * 20; }
      field.tick(0);
      return { start: function () {}, stop: function () {} };
    }

    var acc = 0, id = 'shield';
    function tick(dt) {
      acc += dt;
      while (acc > .06) { field.spawn(); acc -= .06; }
      field.tick(dt);
      if (flashT > 0) {
        flashT -= dt;
        flash.setAttribute('opacity', Math.max(0, flashT / .2 * .8));
      }
    }
    return {
      start: function () { E.Ticker.add(id, tick); },
      stop: function () { E.Ticker.remove(id); }
    };
  });


  /* ══════════════ 結果グラフ ══════════════ */
  window.LECTURE.registerScene('shield-chart', function (host) {
    E.h('p', { class: 'scene-title', text: '測定シミュレーション — 板の枚数とレート' }, host);

    function perMin(n) { return rateAt(n) * 60; }
    var yTop = perMin(0) * 1.15;
    var chart = E.Chart(host, {
      xRange: [-0.3, 6.3], yRange: [0, yTop],
      xTicks: [0, 1, 2, 3, 4, 5, 6], xLabel: 'アルミ板の枚数（1枚 ≒ 1mm）',
      yLabel: 'レート [/分]',
      aria: '板を増やすと最初は急に減り、そのあとはゆるやかになりバックグラウンドに近づくグラフ。'
    });

    E.Sim(host, chart, {
      conditions: [0, 1, 2, 3].map(function (n) {
        return { label: n + ' 枚', x: n, rate: rateAt(n) };
      }),
      condLabel: '板の枚数', color: '#e85058'
    });

    var extra = E.h('div', { class: 'ctl' }, host);
    var tLog = E.h('label', { class: 'ctl-toggle' }, extra);
    var cbLog = E.h('input', { type: 'checkbox' }, tLog);
    E.h('span', { text: '縦軸を対数にする' }, tLog);
    var tBreak = E.h('label', { class: 'ctl-toggle' }, extra);
    var cbBreak = E.h('input', { type: 'checkbox' }, tBreak);
    E.h('span', { text: '内訳（β線・γ線・バックグラウンド）を見る' }, tBreak);

    var parts = [];
    cbLog.addEventListener('change', function () {
      if (cbLog.checked) { chart.setYRange(PARAMS.B * 60 * .55, yTop); chart.setLogY(true); }
      else { chart.setLogY(false); chart.setYRange(0, yTop); }
    });
    cbBreak.addEventListener('change', function () {
      if (cbBreak.checked && !parts.length) {
        parts.push(chart.curve(function (n) { return beta(n) * 60; }, { color: '#e85058', width: 2, dash: '6 4' }));
        parts.push(chart.curve(function (n) { return gamma(n) * 60; }, { color: '#f0b810', width: 2, dash: '6 4' }));
        chart.annotate(1.5, beta(1.5) * 60 + 8, 'β線のぶん').setAttribute('fill', '#e85058');
        chart.annotate(4.4, gamma(4.4) * 60 + 8, 'γ線のぶん').setAttribute('fill', '#f0b810');
      } else if (!cbBreak.checked) {
        parts.forEach(function (p) { p.path.remove(); });
        chart.curves = chart.curves.filter(function (c) { return parts.indexOf(c) < 0; });
        parts = [];
        chart.clearAnno();
      }
    });

    var revealed = false;
    return {
      start: function () {}, stop: function () {},
      reveal: function () {
        if (revealed) return;
        revealed = true;
        var c = chart.curve(perMin, { color: '#9dbcfb', width: 2.8 });
        chart.drawIn(c.path, 1300);
        chart.hline(PARAMS.B * 60, { label: 'バックグラウンド（線源なし）' });
      }
    };
  });
})();

/* ============================================================
 * scene-zenith.js — 課題B：天頂角と宇宙線の到来頻度
 *
 *   scene "zenith"       検出器を傾けると、大気の通過距離が伸びる。
 *                        検出器の軸を貫く方向から来たものだけ数える。
 *   scene "zenith-chart" 天頂角とレートのグラフ（cos²θ）。
 *
 * モデル（教材用の近似値）:
 *   R(θ) = Rv · cos²θ + C
 *   斜めほど厚い大気を通るので減る。真横でも完全な0にはならない
 *   （偶発同時計数や横から来る成分が残るため）。
 * ============================================================ */
(function () {
  'use strict';

  var E = window.ENGINE;

  var PARAMS = {
    Rv: 0.28,      /* 真上（θ=0）での同時計数レート [/秒] */
    C: 0.015,      /* 真横でも残るぶん [/秒] */
    accept: 9      /* 検出器が受け入れる角度の広がり [度]（2台重ねの効果） */
  };
  function rateAt(deg) {
    var c = Math.cos(deg * Math.PI / 180);
    return PARAMS.Rv * c * c + PARAMS.C;
  }

  window.LECTURE.registerScene('zenith', function (host) {
    var W = 640, H = 430;
    E.h('p', { class: 'scene-title', text: '検出器を傾けて、来る方向を選ぶ' }, host);
    var svg = E.el('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'stage', role: 'img' }, host);

    var gAtm = E.el('g', {}, svg);
    var gPath = E.el('g', {}, svg);
    var gPart = E.el('g', {}, svg);
    var gDet = E.el('g', {}, svg);
    var gDial = E.el('g', {}, svg);

    var PIVOT = { x: 320, y: 336 };   /* 検出器の回転中心 */
    var GROUND = 366;
    var ATM_Y = 62;                   /* 大気の上端 */
    var L0 = PIVOT.y - ATM_Y;         /* 真上のときの通過距離 */

    /* ── 大気と地面 ── */
    E.el('rect', { x: 0, y: ATM_Y, width: W, height: GROUND - ATM_Y, fill: '#9dbcfb', opacity: .07 }, gAtm);
    E.el('line', { x1: 0, y1: ATM_Y, x2: W, y2: ATM_Y, stroke: '#9dbcfb', 'stroke-width': 1.4, 'stroke-dasharray': '7 6', opacity: .55 }, gAtm);
    E.txt(gAtm, 14, ATM_Y - 9, '大気の上のほう（ここでミュオンが生まれる）', 'hint', 'start');
    E.el('rect', { x: 0, y: GROUND, width: W, height: H - GROUND, fill: '#1b2740' }, gAtm);
    E.el('line', { x1: 0, y1: GROUND, x2: W, y2: GROUND, stroke: '#4a5a80', 'stroke-width': 2.5 }, gAtm);
    E.txt(gAtm, 14, GROUND + 22, '地面', 'hint', 'start');

    /* ── 通過距離のハイライト ── */
    var pathLine = E.el('line', {
      stroke: '#f0b810', 'stroke-width': 9, 'stroke-linecap': 'round', opacity: .3
    }, gPath);
    /* ラベルは分度器や粒子と重ならないよう、左上に固定して出す */
    var pathLabel = E.txt(gPath, 16, ATM_Y + 28, '', 'hint', 'start');
    pathLabel.setAttribute('fill', '#f0b810');
    pathLabel.setAttribute('font-size', '14');

    /* ── 分度器 ── */
    var R = 116;
    E.el('path', {
      d: 'M ' + PIVOT.x + ' ' + (PIVOT.y - R) + ' A ' + R + ' ' + R + ' 0 0 1 ' + (PIVOT.x + R) + ' ' + PIVOT.y,
      fill: 'none', stroke: 'rgba(255,255,255,.22)', 'stroke-width': 1.3
    }, gDial);
    [0, 15, 30, 45, 60, 75, 90].forEach(function (a) {
      var r = a * Math.PI / 180;
      var x1 = PIVOT.x + Math.sin(r) * (R - 7), y1 = PIVOT.y - Math.cos(r) * (R - 7);
      var x2 = PIVOT.x + Math.sin(r) * R, y2 = PIVOT.y - Math.cos(r) * R;
      E.el('line', { x1: x1, y1: y1, x2: x2, y2: y2, stroke: 'rgba(255,255,255,.34)', 'stroke-width': 1.4 }, gDial);
      /* 0°の目盛りは真上の経路線と重なるので、少し左にずらす */
      var t = E.txt(gDial, PIVOT.x + Math.sin(r) * (R + 18) + (a === 0 ? -20 : 0),
        PIVOT.y - Math.cos(r) * (R + 18) + 4, a + '°', 'hint');
      t.setAttribute('font-size', '11.5');
    });
    var angleArc = E.el('path', { fill: 'none', stroke: '#e85058', 'stroke-width': 2.4 }, gDial);
    E.el('line', {
      x1: PIVOT.x, y1: PIVOT.y, x2: PIVOT.x, y2: PIVOT.y - R - 4,
      stroke: 'rgba(255,255,255,.3)', 'stroke-width': 1.2, 'stroke-dasharray': '4 4'
    }, gDial);

    /* ── 検出器（2台重ね、傾く） ── */
    var DW = 118, DH = 90;
    var det = E.el('g', {}, gDet);
    E.el('use', { href: '#det-stack', x: -DW / 2, y: -DH, width: DW, height: DH }, det);
    var SC = [
      { y1: -DH + 8 / 92 * DH, y2: -DH + 30 / 92 * DH },
      { y1: -DH + 52 / 92 * DH, y2: -DH + 74 / 92 * DH }
    ];
    var flashes = SC.map(function (s) {
      return E.el('rect', {
        x: -DW / 2 + 20 / 120 * DW, y: s.y1, width: 84 / 120 * DW, height: s.y2 - s.y1,
        rx: 3, fill: 'url(#g-flash)', opacity: 0
      }, det);
    });
    /* 傾けても倒れないように台を描く */
    E.el('path', { d: 'M-26 0 L26 0 L18 26 L-18 26 Z', fill: '#3a4870', opacity: .8 }, gDet)
      .setAttribute('transform', 'translate(' + PIVOT.x + ',' + PIVOT.y + ')');

    var theta = 0;
    function axisVec() {   /* 検出器の軸（上向き）の単位ベクトル */
      var r = theta * Math.PI / 180;
      return { x: Math.sin(r), y: -Math.cos(r) };
    }
    function place() {
      det.setAttribute('transform', 'translate(' + PIVOT.x + ',' + PIVOT.y + ') rotate(' + theta + ')');
      var v = axisVec();
      var L = L0 / Math.max(Math.cos(theta * Math.PI / 180), .12);
      var ex = PIVOT.x + v.x * L, ey = PIVOT.y + v.y * L;
      pathLine.setAttribute('x1', PIVOT.x); pathLine.setAttribute('y1', PIVOT.y);
      pathLine.setAttribute('x2', ex); pathLine.setAttribute('y2', ey);
      pathLabel.textContent = '検出器が向いている方向の、大気の通過距離：真上の ' + (L / L0).toFixed(2) + ' 倍';

      var r = theta * Math.PI / 180, ar = 44;
      angleArc.setAttribute('d',
        'M ' + PIVOT.x + ' ' + (PIVOT.y - ar) +
        ' A ' + ar + ' ' + ar + ' 0 0 1 ' + (PIVOT.x + Math.sin(r) * ar) + ' ' + (PIVOT.y - Math.cos(r) * ar));
      readout();
    }

    /* ── 降ってくるミュオン ──
       空全体から cos²θ の重みで降ってくる。検出器の軸に近い方向のものだけが
       2台を貫き、「同時ヒット」になる。 */
    var hitCount = 0, missCount = 0, flashT = [0, 0];
    function sampleSkyAngle(rnd) {
      for (var i = 0; i < 12; i++) {                 /* 棄却法で cos²θ 分布を作る */
        var a = (rnd() * 2 - 1) * 85;
        var c = Math.cos(a * Math.PI / 180);
        if (rnd() < c * c) return a;
      }
      return 0;
    }

    var field = E.ParticleField(gPart, {
      max: 34,
      make: function (g) {
        return E.el('line', { stroke: '#9dbcfb', 'stroke-width': 2.1, 'stroke-linecap': 'round', opacity: 0 }, g);
      },
      reset: function (p, rnd) {
        p.counted = 0;
        /* 4回に1回は「検出器の軸に沿う方向」を狙って撃つ（見ていて分かりやすくする） */
        p.aimed = rnd() < .45;
        p.ang = p.aimed ? theta + (rnd() - .5) * PARAMS.accept * 2 : sampleSkyAngle(rnd);
        var r = p.ang * Math.PI / 180;
        var sp = 330 + rnd() * 130;
        p.vx = Math.sin(r) * sp; p.vy = Math.cos(r) * sp;
        /* 検出器の少し手前を通るように、上端から逆算して置く */
        var tx = PIVOT.x + (rnd() - .5) * (p.aimed ? 40 : 460);
        var ty = PIVOT.y - DH * .5;
        var t = (ty - ATM_Y) / p.vy;
        p.x = tx - p.vx * t; p.y = ATM_Y;
        p.len = 28;
      },
      step: function (p, dt) {
        var prevX = p.x, prevY = p.y;
        p.x += p.vx * dt; p.y += p.vy * dt;

        /* 検出器の軸に沿っているか（角度差）＋ 検出器の位置を通ったか */
        if (!p.counted) {
          var v = axisVec();
          var cx = PIVOT.x + v.x * DH * .5, cy = PIVOT.y + v.y * DH * .5;
          var d = Math.hypot(p.x - cx, p.y - cy);
          if (d < 26 && Math.hypot(prevX - cx, prevY - cy) >= d) {
            p.counted = 1;
            if (Math.abs(p.ang - theta) <= PARAMS.accept) {
              hitCount++; flashT[0] = .25; flashT[1] = .25;
            } else {
              missCount++; flashT[0] = .18;
            }
            readout();
          }
        }

        var k = p.len / Math.hypot(p.vx, p.vy);
        p.node.setAttribute('x1', p.x.toFixed(1)); p.node.setAttribute('y1', p.y.toFixed(1));
        p.node.setAttribute('x2', (p.x - p.vx * k).toFixed(1)); p.node.setAttribute('y2', (p.y - p.vy * k).toFixed(1));
        var on = p.counted && Math.abs(p.ang - theta) <= PARAMS.accept;
        p.node.setAttribute('stroke', on ? '#ffffff' : '#9dbcfb');
        p.node.setAttribute('opacity', on ? 1 : .55);
        return p.y < GROUND + 10 && p.x > -60 && p.x < W + 60;
      }
    });

    /* ── コントロール ── */
    var ctl = E.h('div', { class: 'ctl' }, host);
    E.h('span', { class: 'ctl-label', text: '天頂角' }, ctl);
    var presetBox = E.h('div', { class: 'ctl-group' }, ctl);
    var PRESETS = [0, 15, 30, 45, 60, 75];
    var presetBtns = PRESETS.map(function (a) {
      var b = E.h('button', { type: 'button', text: a + '°', 'aria-pressed': a === 0 ? 'true' : 'false' }, presetBox);
      b.addEventListener('click', function () { setTheta(a); });
      return b;
    });
    var slider = E.h('input', { type: 'range', min: 0, max: 90, step: 1, value: 0 }, ctl);
    slider.style.width = '12rem';
    slider.style.accentColor = 'var(--yellow)';
    slider.setAttribute('aria-label', '天頂角（度）');
    slider.addEventListener('input', function () { setTheta(+slider.value, true); });

    var ro = E.h('div', { class: 'readouts' }, host);
    function card(title, color) {
      var d = E.h('div', { class: 'ro' }, ro);
      d.style.setProperty('--roc', color);
      E.h('p', { class: 'ro-h', text: title }, d);
      return { v: E.h('p', { class: 'ro-v' }, d), s: E.h('p', { class: 'ro-s' }, d) };
    }
    var roAng = card('天頂角', '#e85058');
    var roPath = card('大気の通過距離', '#f0b810');
    var roHit = card('同時ヒット（この向きから）', '#9dbcfb');
    ro.setAttribute('aria-live', 'polite');

    var lastRO = 0;
    function readout(force) {
      var now = performance.now();
      if (!force && now - lastRO < 400) return;
      lastRO = now;
      var c = Math.cos(theta * Math.PI / 180);
      roAng.v.innerHTML = theta + '<small>°</small>';
      roAng.s.textContent = theta === 0 ? '真上（天頂）を向いている' : theta >= 85 ? 'ほぼ真横を向いている' : '';
      roPath.v.innerHTML = (1 / Math.max(c, .12)).toFixed(2) + ' <small>倍</small>';
      roPath.s.textContent = '真上のときと比べた、大気の厚さ';
      roHit.v.innerHTML = hitCount + ' <small>回</small>';
      roHit.s.textContent = '軸から±' + PARAMS.accept + '°以内のものだけ2台を貫く（' + missCount + ' 回は素通り）';
      svg.setAttribute('aria-label', '天頂角' + theta + '度に傾けた検出器。大気の通過距離は真上の' +
        (1 / Math.max(c, .12)).toFixed(2) + '倍。');
    }

    function setTheta(a, fromSlider) {
      theta = Math.max(0, Math.min(90, Math.round(a)));
      if (!fromSlider) slider.value = theta;
      presetBtns.forEach(function (b, i) {
        b.setAttribute('aria-pressed', PRESETS[i] === theta ? 'true' : 'false');
      });
      hitCount = 0; missCount = 0;
      field.clear();
      place();
    }

    place(); readout(true);

    if (E.REDUCED) {
      for (var q = 0; q < 9; q++) { var pp = field.spawn(); if (pp) pp.y = ATM_Y + q * 32; }
      field.tick(0);
      return { start: function () {}, stop: function () {} };
    }

    var acc = 0, id = 'zenith';
    function tick(dt) {
      acc += dt;
      while (acc > .1) { field.spawn(); acc -= .1; }
      field.tick(dt);
      for (var i = 0; i < 2; i++) {
        if (flashT[i] > 0) {
          flashT[i] -= dt;
          flashes[i].setAttribute('opacity', Math.max(0, flashT[i] / .25 * .85));
        }
      }
    }
    return {
      start: function () { E.Ticker.add(id, tick); },
      stop: function () { E.Ticker.remove(id); }
    };
  });


  /* ══════════════ 結果グラフ ══════════════ */
  window.LECTURE.registerScene('zenith-chart', function (host) {
    E.h('p', { class: 'scene-title', text: '測定シミュレーション — 天頂角とレート' }, host);

    function perMin(deg) { return rateAt(deg) * 60; }
    var chart = E.Chart(host, {
      xRange: [0, 90], yRange: [0, perMin(0) * 1.18],
      xTicks: [0, 15, 30, 45, 60, 75, 90], xFmt: function (v) { return v + '°'; },
      xLabel: '天頂角 θ（0°＝真上、90°＝真横）', yLabel: 'レート [/分]',
      aria: '天頂角が大きくなるほどレートが下がるグラフ。cos²θ に沿う。'
    });

    E.Sim(host, chart, {
      conditions: [0, 15, 30, 45, 60, 75].map(function (a) {
        return { label: a + '°', x: a, rate: rateAt(a) };
      }),
      condLabel: '測る角度', color: '#f0b810'
    });

    /* 「cosθ だったら？」の比較曲線 */
    var extra = E.h('div', { class: 'ctl' }, host);
    var toggle = E.h('label', { class: 'ctl-toggle' }, extra);
    var cb = E.h('input', { type: 'checkbox' }, toggle);
    E.h('span', { text: 'cos θ だったらどうなるか重ねてみる' }, toggle);

    var cosCurve = null;
    cb.addEventListener('change', function () {
      if (cb.checked && !cosCurve) {
        cosCurve = chart.curve(function (d) {
          return (PARAMS.Rv * Math.cos(d * Math.PI / 180) + PARAMS.C) * 60;
        }, { color: '#e85058', width: 2, dash: '6 5' });
        chart.annotate(58, (PARAMS.Rv * Math.cos(58 * Math.PI / 180) + PARAMS.C) * 60 + 1.4, 'cos θ の場合')
          .setAttribute('fill', '#e85058');
      } else if (!cb.checked && cosCurve) {
        cosCurve.path.remove();
        chart.curves = chart.curves.filter(function (c) { return c !== cosCurve; });
        cosCurve = null;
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
        chart.hline(PARAMS.C * 60, { label: '真横でも残るぶん' });
      }
    };
  });
})();

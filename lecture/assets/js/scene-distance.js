/* ============================================================
 * scene-distance.js — 課題D：線源との距離と放射線の強さ
 *
 *   scene "distance"       線源を定規の上で動かす。線源はどの向きにも
 *                          同じだけ出しているのに、離すほど検出器に
 *                          「当たるぶん」が減っていく。
 *   scene "distance-chart" 距離とレートのグラフ（1/r² ＋ 背景）。
 *
 * 配置: 検出器を横倒しにして受光面を右（線源のほう）へ向け、
 *       定規の上を線源が左右に動く。検出器の受光面は x = APER_X の
 *       縦線分なので、そこを横切った粒子だけが「届いた」ことになる。
 *
 * モデル（教材用の近似値）:
 *   R(r) = A / (r² + r0²) + B
 *   球の表面積が距離の2乗で増えるので 1/r²。r0 は検出器に大きさが
 *   あることによる近距離のやわらげ。B は自然放射線のバックグラウンド。
 * ============================================================ */
(function () {
  'use strict';

  var E = window.ENGINE;

  var PARAMS = {
    A: 120,        /* 線源の強さ [/秒·cm²] */
    r0: 1.5,       /* 近距離のやわらげ [cm] */
    B: 0.40,       /* バックグラウンド [/秒] */
    rMin: 3, rMax: 30
  };
  function rateAt(r) { return PARAMS.A / (r * r + PARAMS.r0 * PARAMS.r0) + PARAMS.B; }

  window.LECTURE.registerScene('distance', function (host) {
    var W = 640, H = 320;
    E.h('p', { class: 'scene-title', text: '線源を遠ざけると、届く放射線はどうなる？' }, host);
    var svg = E.el('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'stage', role: 'img' }, host);

    var gWedge = E.el('g', {}, svg);
    var gPart = E.el('g', {}, svg);
    var gDet = E.el('g', {}, svg);
    var gRuler = E.el('g', {}, svg);
    var gSrc = E.el('g', {}, svg);

    var RULER_Y = 262, X0 = 108, X1 = 604;      /* 0cm と 32cm の位置 */
    var CM = (X1 - X0) / 32;
    var CY = 150;                               /* 検出器と線源の高さ */
    function xOf(r) { return X0 + r * CM; }

    /* ── 検出器：横倒しにして受光面を右へ向ける ── */
    var DW = 150, DH = 62;
    var SCINT_OFF = -DH / 2 + 8 / 48 * DH;      /* det-unit 内の受光面（ローカルy） */
    var APER_X = xOf(0);
    var det = E.el('g', {}, gDet);
    det.setAttribute('transform', 'translate(' + (APER_X + SCINT_OFF) + ',' + CY + ') rotate(90)');
    E.el('use', { href: '#det-unit', x: -DW / 2, y: -DH / 2, width: DW, height: DH }, det);
    /* rotate(90) で ローカル(x,y) → 全体(-y, x)。受光面はローカル y = SCINT_OFF の線分。 */
    var APER_Y1 = CY + (-DW / 2 + 20 / 120 * DW);
    var APER_Y2 = CY + (-DW / 2 + 104 / 120 * DW);
    var flash = E.el('rect', {
      x: -DW / 2 + 20 / 120 * DW, y: SCINT_OFF, width: 84 / 120 * DW, height: (30 - 8) / 48 * DH,
      rx: 3, fill: 'url(#g-flash)', opacity: 0
    }, det);
    E.txt(gDet, APER_X - 26, CY - DW / 2 - 12, '検出器（動かさない）', 'hint', 'middle');

    /* ── 定規 ── */
    E.el('rect', { x: X0 - 16, y: RULER_Y, width: X1 - X0 + 32, height: 26, rx: 4, fill: '#e8e6d2', opacity: .9 }, gRuler);
    for (var c = 0; c <= 32; c++) {
      var big = c % 5 === 0;
      E.el('line', {
        x1: xOf(c), y1: RULER_Y, x2: xOf(c), y2: RULER_Y + (big ? 13 : 7),
        stroke: '#5b6274', 'stroke-width': big ? 1.6 : 1
      }, gRuler);
      if (big) {
        var t = E.txt(gRuler, xOf(c), RULER_Y + 24, String(c), 'axtxt');
        t.setAttribute('fill', '#4a5163'); t.setAttribute('font-size', '11');
      }
    }
    E.txt(gRuler, W - 8, RULER_Y + 18, 'cm', 'hint', 'end');

    /* ── 立体角のくさび（線源から受光面へ広がる三角形） ── */
    var wedge = E.el('path', { fill: '#f0b810', opacity: .13 }, gWedge);
    var dropLine = E.el('line', {
      stroke: '#f0b810', 'stroke-width': 1.2, 'stroke-dasharray': '4 4', opacity: .55
    }, gWedge);

    /* ── 線源（ドラッグできる） ── */
    var srcG = E.el('g', { class: 'grip', tabindex: '0' }, gSrc);
    E.el('circle', { cx: 0, cy: 0, r: 27, fill: 'rgba(240,184,16,.13)' }, srcG);
    E.el('use', { href: '#src-monazite', x: -22, y: -19, width: 44, height: 38 }, srcG);
    E.el('rect', { class: 'grip-box', x: -21, y: 23, width: 42, height: 17, rx: 8, fill: '#f0b810' }, srcG);
    E.el('path', {
      d: 'M-7 31.5h14M-4 28.5l-3 3 3 3M4 28.5l3 3-3 3',
      stroke: '#141b2e', 'stroke-width': 1.5, fill: 'none', 'stroke-linecap': 'round'
    }, srcG);
    var srcLabel = E.txt(gSrc, 0, 0, '', 'hint');
    srcLabel.setAttribute('fill', '#f0b810');
    srcLabel.setAttribute('font-size', '14');

    var r = 10;   /* cm */
    function place() {
      var sx = xOf(r);
      srcG.setAttribute('transform', 'translate(' + sx + ',' + CY + ')');
      srcG.setAttribute('aria-valuetext', '線源までの距離 ' + r + 'センチメートル');
      srcG.setAttribute('aria-label', '線源の位置（左右キーで動かせます）');
      srcLabel.setAttribute('x', sx); srcLabel.setAttribute('y', CY - 36);
      srcLabel.textContent = r + ' cm';
      wedge.setAttribute('d',
        'M ' + sx + ' ' + CY + ' L ' + APER_X + ' ' + APER_Y1 + ' L ' + APER_X + ' ' + APER_Y2 + ' Z');
      dropLine.setAttribute('x1', sx); dropLine.setAttribute('y1', CY + 40);
      dropLine.setAttribute('x2', sx); dropLine.setAttribute('y2', RULER_Y);
      readout();
    }

    E.dragX(svg, srcG, {
      current: function () { return xOf(r); },
      onMove: function (vx) { setR((vx - X0) / CM); },
      onKey: function (d) { setR(r + Math.sign(d)); }
    });

    /* ── 粒子 ──
       線源からは全方向に同じだけ出る。受光面に当たったものだけ「届いた」。
       それとは別に、距離によらないバックグラウンドが四方から来る。 */
    var arrived = 0, emitted = 0, flashT = 0;

    var field = E.ParticleField(gPart, {
      max: 44,
      make: function (g) {
        return E.el('line', { 'stroke-width': 2, 'stroke-linecap': 'round', opacity: 0 }, g);
      },
      reset: function (p, rnd) {
        p.counted = 0; p.dead = 0;
        p.bg = rnd() < .16;
        if (p.bg) {
          /* 検出器のまわりから、受光面に向かって飛んでくる自然放射線 */
          var a0 = rnd() * Math.PI * 2;
          p.x = APER_X + Math.cos(a0) * 230;
          p.y = CY + Math.sin(a0) * 190;
          var ty = APER_Y1 + rnd() * (APER_Y2 - APER_Y1);
          var dx = APER_X - p.x, dy = ty - p.y, d = Math.hypot(dx, dy) || 1;
          var sp0 = 150 + rnd() * 60;
          p.vx = dx / d * sp0; p.vy = dy / d * sp0;
          p.len = 11;
          p.node.setAttribute('stroke', '#8fa2c8');
          p.node.setAttribute('stroke-dasharray', '2 5');
        } else {
          var ang = rnd() * Math.PI * 2;              /* 等方に放射 */
          var sp = 180 + rnd() * 70;
          p.x = xOf(r); p.y = CY;
          p.vx = Math.cos(ang) * sp; p.vy = Math.sin(ang) * sp;
          p.beta = rnd() < .6;
          p.len = 12;
          p.node.setAttribute('stroke', p.beta ? '#e85058' : '#f0b810');
          p.node.setAttribute('stroke-dasharray', p.beta ? '' : '4 4');
          emitted++;
        }
      },
      step: function (p, dt) {
        var prevX = p.x;
        p.x += p.vx * dt; p.y += p.vy * dt;

        if (p.dead) {
          p.dead -= dt;
          p.node.setAttribute('opacity', Math.max(0, p.dead / .2) * .9);
          return p.dead > 0;
        }
        /* 受光面（x = APER_X の縦線分）を左向きに横切ったか */
        if (!p.counted && prevX > APER_X && p.x <= APER_X && p.y > APER_Y1 && p.y < APER_Y2) {
          p.counted = 1; p.dead = .2;
          if (!p.bg) arrived++;
          flashT = .18;
          readout();
          return true;
        }

        var k = p.len / Math.hypot(p.vx, p.vy);
        p.node.setAttribute('x1', p.x.toFixed(1)); p.node.setAttribute('y1', p.y.toFixed(1));
        p.node.setAttribute('x2', (p.x - p.vx * k).toFixed(1)); p.node.setAttribute('y2', (p.y - p.vy * k).toFixed(1));
        p.node.setAttribute('opacity', p.bg ? .4 : .9);
        return p.x > -20 && p.x < W + 20 && p.y > -20 && p.y < RULER_Y - 4;
      }
    });

    /* ── コントロール ── */
    var ctl = E.h('div', { class: 'ctl' }, host);
    E.h('span', { class: 'ctl-label', text: '線源までの距離' }, ctl);
    var box = E.h('div', { class: 'ctl-group' }, ctl);
    var PRESETS = [3, 5, 10, 20, 30];
    var btns = PRESETS.map(function (d) {
      var b = E.h('button', { type: 'button', text: d + ' cm', 'aria-pressed': d === 10 ? 'true' : 'false' }, box);
      b.addEventListener('click', function () { setR(d); });
      return b;
    });
    var slider = E.h('input', { type: 'range', min: PARAMS.rMin, max: PARAMS.rMax, step: 1, value: 10 }, ctl);
    slider.style.width = '11rem';
    slider.style.accentColor = 'var(--yellow)';
    slider.setAttribute('aria-label', '線源までの距離（cm）');
    slider.addEventListener('input', function () { setR(+slider.value); });

    var ro = E.h('div', { class: 'readouts' }, host);
    function card(title, color) {
      var d = E.h('div', { class: 'ro' }, ro);
      d.style.setProperty('--roc', color);
      E.h('p', { class: 'ro-h', text: title }, d);
      return { v: E.h('p', { class: 'ro-v' }, d), s: E.h('p', { class: 'ro-s' }, d) };
    }
    var roR = card('距離', '#f0b810');
    var roHit = card('検出器に届いた割合', '#e85058');
    var roRate = card('予想されるレート', '#9dbcfb');
    ro.setAttribute('aria-live', 'polite');

    var lastRO = 0;
    function readout(force) {
      var now = performance.now();
      if (!force && now - lastRO < 400) return;
      lastRO = now;
      roR.v.innerHTML = r + ' <small>cm</small>';
      roR.s.textContent = '検出器から見える「立体角」は 3cm のときの ' +
        (9 / (r * r) * 100).toFixed(1) + '%';
      roHit.v.innerHTML = (emitted ? (arrived / emitted * 100).toFixed(1) : '0.0') + ' <small>%</small>';
      roHit.s.textContent = '線源から出た ' + emitted + ' 個のうち ' + arrived + ' 個が受光面に当たった';
      roRate.v.innerHTML = (rateAt(r) * 60).toFixed(0) + ' <small>/分</small>';
      roRate.s.textContent = 'うちバックグラウンドが ' + (PARAMS.B * 60).toFixed(0) + ' /分';
      svg.setAttribute('aria-label', '線源までの距離' + r + 'センチメートル。離れるほど検出器に届く割合が減る。');
    }

    function setR(v) {
      r = Math.max(PARAMS.rMin, Math.min(PARAMS.rMax, Math.round(v)));
      slider.value = r;
      btns.forEach(function (b, i) { b.setAttribute('aria-pressed', PRESETS[i] === r ? 'true' : 'false'); });
      arrived = 0; emitted = 0;
      field.clear();
      place();
      readout(true);
    }

    place(); readout(true);

    if (E.REDUCED) {
      for (var q = 0; q < 14; q++) field.spawn();
      field.tick(.25);
      return { start: function () {}, stop: function () {} };
    }

    var acc = 0, id = 'distance';
    function tick(dt) {
      acc += dt;
      while (acc > .035) { field.spawn(); acc -= .035; }
      field.tick(dt);
      readout();
      if (flashT > 0) {
        flashT -= dt;
        flash.setAttribute('opacity', Math.max(0, flashT / .18 * .8));
      }
    }
    return {
      start: function () { E.Ticker.add(id, tick); },
      stop: function () { E.Ticker.remove(id); }
    };
  });


  /* ══════════════ 結果グラフ ══════════════ */
  window.LECTURE.registerScene('distance-chart', function (host) {
    E.h('p', { class: 'scene-title', text: '測定シミュレーション — 距離とレート' }, host);

    function perMin(r) { return rateAt(r) * 60; }
    var yTop = perMin(3) * 1.12;
    var chart = E.Chart(host, {
      xRange: [0, 32], yRange: [0, yTop],
      xTicks: [0, 5, 10, 15, 20, 25, 30], xLabel: '線源から検出器までの距離 [cm]',
      yLabel: 'レート [/分]',
      aria: '距離が離れるほどレートが急に下がり、遠くではバックグラウンドに近づくグラフ。'
    });

    E.Sim(host, chart, {
      conditions: [3, 5, 10, 20, 30].map(function (d) {
        return { label: d + ' cm', x: d, rate: rateAt(d) };
      }),
      condLabel: '測る距離', color: '#e85058', startIndex: 2
    });

    var extra = E.h('div', { class: 'ctl' }, host);
    var tLog = E.h('label', { class: 'ctl-toggle' }, extra);
    var cbLog = E.h('input', { type: 'checkbox' }, tLog);
    E.h('span', { text: '縦軸を対数にする' }, tLog);
    var tBg = E.h('label', { class: 'ctl-toggle' }, extra);
    var cbBg = E.h('input', { type: 'checkbox' }, tBg);
    E.h('span', { text: 'もしバックグラウンドが無かったら（純粋な 1/r²）' }, tBg);

    var pure = null;
    cbLog.addEventListener('change', function () {
      if (cbLog.checked) { chart.setYRange(PARAMS.B * 60 * .5, yTop); chart.setLogY(true); }
      else { chart.setLogY(false); chart.setYRange(0, yTop); }
    });
    cbBg.addEventListener('change', function () {
      if (cbBg.checked && !pure) {
        pure = chart.curve(function (d) {
          return PARAMS.A / (d * d + PARAMS.r0 * PARAMS.r0) * 60;
        }, { color: '#f0b810', width: 2, dash: '6 5', from: 1.5 });
      } else if (!cbBg.checked && pure) {
        pure.path.remove();
        chart.curves = chart.curves.filter(function (c) { return c !== pure; });
        pure = null;
      }
    });

    var revealed = false;
    return {
      start: function () {}, stop: function () {},
      reveal: function () {
        if (revealed) return;
        revealed = true;
        var c = chart.curve(perMin, { color: '#9dbcfb', width: 2.8, from: 1.5 });
        chart.drawIn(c.path, 1300);
        chart.hline(PARAMS.B * 60, { label: 'バックグラウンド（線源なし）' });
        var rEq = Math.sqrt(PARAMS.A / PARAMS.B - PARAMS.r0 * PARAMS.r0);  /* 信号＝背景 になる距離 */
        chart.annotate(Math.min(rEq, 27), perMin(rEq) + yTop * .08, 'この辺りから背景に埋もれていく');
      }
    };
  });
})();

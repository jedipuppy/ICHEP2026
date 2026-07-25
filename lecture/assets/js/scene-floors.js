/* ============================================================
 * scene-floors.js — 課題A：フロア数と宇宙線の到来頻度
 *
 *   scene "floors"       校舎の断面。階を選ぶと検出器が移動し、
 *                        ミュオンがコンクリート床を通るたびに減る。
 *                        2台が「同時に」光ったときだけカウントされる。
 *   scene "floors-chart" 上にある床の枚数とレートのグラフ。
 *
 * モデル（教材用の近似値）:
 *   R(n) = R0 · (1 + n/1.8)^(-0.8)      n = 上にあるコンクリート床の枚数
 *   減るが、下に行くほど減り方はゆるやかになる
 *   （エネルギーの低いミュオンから先にいなくなるため）。
 * ============================================================ */
(function () {
  'use strict';

  var E = window.ENGINE;

  var PARAMS = {
    R0: 0.30,      /* 屋上での同時計数レート [/秒] */
    soft: 1.8,     /* 減り方のゆるやかさ */
    power: 0.8
  };
  function rateAt(n) { return PARAMS.R0 * Math.pow(1 + n / PARAMS.soft, -PARAMS.power); }
  /* n枚目の床を通り抜けられる確率 */
  function survival(n) { return rateAt(n) / rateAt(n - 1); }

  /* 建物のレイアウト（SVG座標）
     階高 ROOM は検出器（高さ78）が中に収まるように取ってある。 */
  var BX = 150, BW = 340;                 /* 建物の左端・幅 */
  var SLAB = 12, ROOM = 86, TOP = 132;    /* 床の厚み・階高・屋上面 */
  var LEVELS = [                          /* 上から順に。above = 上にある床の枚数 */
    { name: '屋上', above: 0 },
    { name: '4F', above: 1 },
    { name: '3F', above: 2 },
    { name: '2F', above: 3 },
    { name: '1F', above: 4 }
  ];
  function slabY(i) { return TOP + i * (SLAB + ROOM); }             /* i番目の床の上端 */
  function levelFloorY(k) { return k === 0 ? TOP : slabY(k - 1) + SLAB + ROOM; }

  window.LECTURE.registerScene('floors', function (host) {
    var W = 640, H = 570;
    E.h('p', { class: 'scene-title', text: '校舎の断面 — どの階で測る？' }, host);
    var svg = E.el('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'stage', role: 'img' }, host);
    svg.setAttribute('aria-label', '校舎の断面図。宇宙線ミュオンが上から降り、コンクリートの床を通るたびに数が減っていく。');

    var gBld = E.el('g', {}, svg);
    var gPart = E.el('g', {}, svg);
    var gDet = E.el('g', {}, svg);

    var groundY = levelFloorY(4);

    /* ── 建物 ── */
    E.el('line', { x1: 0, y1: groundY, x2: W, y2: groundY, stroke: '#4a5a80', 'stroke-width': 2 }, gBld);
    E.el('rect', {
      x: BX, y: TOP, width: BW, height: groundY - TOP,
      fill: 'rgba(255,255,255,.045)', stroke: 'rgba(255,255,255,.16)', 'stroke-width': 1.4
    }, gBld);

    var rndDeco = E.mulberry32(7);
    for (var i = 0; i < 4; i++) {
      var sy = slabY(i);
      E.el('rect', { x: BX, y: sy, width: BW, height: SLAB, fill: '#5d6580' }, gBld);
      E.el('rect', { x: BX, y: sy, width: BW, height: 2.5, fill: '#79839f' }, gBld);
      for (var s = 0; s < 14; s++) {   /* コンクリートらしい粒 */
        E.el('circle', {
          cx: BX + 8 + rndDeco() * (BW - 16), cy: sy + 3 + rndDeco() * (SLAB - 6),
          r: (.7 + rndDeco() * 1.1).toFixed(1), fill: '#8992ab', opacity: .5
        }, gBld);
      }
    }
    E.txt(gBld, 14, groundY + 26, 'コンクリートの床を通るたびに、ミュオンは少しずつ減っていく', 'hint', 'start');

    /* 階のラベル（クリックでもその階に移動できる） */
    var levelBtns = [];
    LEVELS.forEach(function (lv, k) {
      var fy = levelFloorY(k);
      var top = k === 0 ? TOP - 86 : fy - ROOM;
      var g = E.el('g', { class: 'grip', tabindex: '0', role: 'button' }, gBld);
      g.setAttribute('aria-label', lv.name + 'で測る');
      g.style.cursor = 'pointer';
      var hit = E.el('rect', { x: BX, y: top, width: BW, height: k === 0 ? 86 : ROOM, fill: 'transparent' }, g);
      var ly = k === 0 ? TOP - 12 : fy - ROOM / 2 + 5;
      var label = E.txt(g, BX - 12, ly, lv.name, 'axtxt', 'end');
      label.setAttribute('font-size', '15');
      var badge = E.txt(g, BX - 12, ly + 17, lv.above === 0 ? '上に床なし' : '上に床 ' + lv.above + ' 枚', 'hint', 'end');
      g.addEventListener('click', function () { setLevel(k); });
      g.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setLevel(k); }
      });
      levelBtns.push({ hit: hit, label: label, badge: badge });
    });

    /* ── 検出器（2台重ね） ── */
    var DW = 102, DH = 78;
    var detX = BX + BW / 2 - DW / 2;
    var det = E.el('g', {}, gDet);
    E.el('use', { href: '#det-stack', x: 0, y: 0, width: DW, height: DH }, det);
    /* det-stack(92単位) の中のシンチレータ位置 */
    var SC = [
      { y1: 8 / 92 * DH, y2: 30 / 92 * DH },
      { y1: 52 / 92 * DH, y2: 74 / 92 * DH }
    ];
    var flashes = SC.map(function (s) {
      return E.el('rect', {
        x: 20 / 120 * DW, y: s.y1, width: 84 / 120 * DW, height: s.y2 - s.y1,
        rx: 3, fill: 'url(#g-flash)', opacity: 0
      }, det);
    });
    /* 「2台同時に光ったときだけ数える」ことを示すタグ。検出器の右側に出す。 */
    var tag = E.el('g', {}, det);
    E.el('rect', { x: DW + 8, y: DH / 2 - 13, width: 136, height: 26, rx: 13, fill: 'rgba(232,80,88,.92)' }, tag);
    var tagT = E.txt(tag, DW + 76, DH / 2 + 4.5, '同時ヒット＝ミュオン', 'hint');
    tagT.setAttribute('fill', '#fff'); tagT.setAttribute('font-size', '12');

    var level = 0;
    function detTopY() { return levelFloorY(level) - DH; }
    function placeDetector() {
      det.setAttribute('transform', 'translate(' + detX + ',' + detTopY() + ')');
      levelBtns.forEach(function (b, k) {
        b.label.setAttribute('fill', k === level ? '#e85058' : '#9db0d6');
        b.hit.setAttribute('fill', k === level ? 'rgba(232,80,88,.10)' : 'transparent');
      });
    }

    /* ── 降ってくる粒子 ── */
    var hitCount = 0, singleCount = 0, flashT = [0, 0];

    var field = E.ParticleField(gPart, {
      max: 34,
      make: function (g) {
        return E.el('line', { 'stroke-width': 2.1, 'stroke-linecap': 'round', opacity: 0 }, g);
      },
      reset: function (p, rnd) {
        p.counted = 0; p.dead = 0;
        p.gamma = rnd() < .28;              /* γ線・β線は検出器の近くだけに描く */
        if (p.gamma) {
          p.x = detX + DW / 2 + (rnd() - .5) * 170;
          p.y = detTopY() - 55 - rnd() * 35;
          p.vx = (rnd() - .5) * 60; p.vy = 95 + rnd() * 60;
          p.len = 11; p.slabs = -1;
          p.node.setAttribute('stroke', rnd() < .5 ? '#f0b810' : '#e85058');
          p.node.setAttribute('stroke-dasharray', '3 4');
        } else {
          p.x = BX - 30 + rnd() * (BW + 60);
          p.y = -16;
          p.vx = (rnd() - .5) * 40; p.vy = 300 + rnd() * 140;
          p.len = 30; p.slabs = 0;
          p.node.setAttribute('stroke', '#9dbcfb');
          p.node.setAttribute('stroke-dasharray', '');
        }
      },
      step: function (p, dt) {
        var prevY = p.y;
        p.x += p.vx * dt; p.y += p.vy * dt;

        if (p.dead) {                        /* 吸収された粒子はその場で消える */
          p.dead -= dt;
          p.node.setAttribute('opacity', Math.max(0, p.dead / .3) * .8);
          return p.dead > 0;
        }

        if (p.slabs >= 0 && p.x > BX && p.x < BX + BW) {
          for (var i = 0; i < 4; i++) {
            var my = slabY(i) + SLAB / 2;
            if (prevY < my && p.y >= my) {
              p.slabs++;
              if (Math.random() > survival(p.slabs)) { p.dead = .3; p.y = my; break; }
            }
          }
          if (p.dead) return true;
        }

        /* 2枚目のシンチレータを抜けたら「同時ヒット」 */
        if (!p.counted && p.x > detX + 20 / 120 * DW && p.x < detX + 104 / 120 * DW) {
          var yEnd = detTopY() + (p.gamma ? SC[0].y2 : SC[1].y2);
          if (prevY < yEnd && p.y >= yEnd) {
            p.counted = 1;
            if (p.gamma) { singleCount++; flashT[0] = .2; p.dead = .25; }
            else { hitCount++; flashT[0] = .25; flashT[1] = .25; }
            readout();
          }
        }

        var k = p.len / Math.hypot(p.vx, p.vy);
        p.node.setAttribute('x1', p.x.toFixed(1)); p.node.setAttribute('y1', p.y.toFixed(1));
        p.node.setAttribute('x2', (p.x - p.vx * k).toFixed(1)); p.node.setAttribute('y2', (p.y - p.vy * k).toFixed(1));
        p.node.setAttribute('opacity', .9);
        return p.y < H + 20;
      }
    });

    /* ── コントロールと読み出し ── */
    var ctl = E.h('div', { class: 'ctl' }, host);
    E.h('span', { class: 'ctl-label', text: '検出器を置く階' }, ctl);
    var box = E.h('div', { class: 'ctl-group' }, ctl);
    var btns = LEVELS.map(function (lv, k) {
      var b = E.h('button', { type: 'button', text: lv.name, 'aria-pressed': k === 0 ? 'true' : 'false' }, box);
      b.addEventListener('click', function () { setLevel(k); });
      return b;
    });

    var ro = E.h('div', { class: 'readouts' }, host);
    function card(title, color) {
      var d = E.h('div', { class: 'ro' }, ro);
      d.style.setProperty('--roc', color);
      E.h('p', { class: 'ro-h', text: title }, d);
      return { v: E.h('p', { class: 'ro-v' }, d), s: E.h('p', { class: 'ro-s' }, d) };
    }
    var roPos = card('いま測っている場所', '#e85058');
    var roHit = card('同時ヒット（ミュオン）', '#9dbcfb');
    var roSingle = card('1台だけの反応', '#f0b810');
    ro.setAttribute('aria-live', 'polite');

    var lastRO = 0;
    function readout(force) {
      var now = performance.now();
      if (!force && now - lastRO < 400) return;
      lastRO = now;
      var lv = LEVELS[level];
      roPos.v.innerHTML = lv.name + ' <small>上にある床 ' + lv.above + ' 枚</small>';
      roPos.s.textContent = '屋上を100%とすると、届くミュオンは約 ' +
        Math.round(rateAt(lv.above) / rateAt(0) * 100) + '%';
      roHit.v.innerHTML = hitCount + ' <small>回</small>';
      roHit.s.textContent = '2台を貫いた粒子。これがミュオン';
      roSingle.v.innerHTML = singleCount + ' <small>回</small>';
      roSingle.s.textContent = 'γ線・β線は1台目で止まるので数えない';
    }

    function setLevel(k) {
      level = k;
      btns.forEach(function (b, j) { b.setAttribute('aria-pressed', j === k ? 'true' : 'false'); });
      hitCount = 0; singleCount = 0;
      field.clear();
      placeDetector();
      readout(true);
    }

    placeDetector(); readout(true);

    if (E.REDUCED) {
      for (var q = 0; q < 8; q++) { var pp = field.spawn(); if (pp) pp.y = 60 + q * 45; }
      field.tick(0);
      return { start: function () {}, stop: function () {} };
    }

    var acc = 0, id = 'floors';
    function tick(dt) {
      acc += dt;
      while (acc > .085) { field.spawn(); acc -= .085; }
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
  window.LECTURE.registerScene('floors-chart', function (host) {
    E.h('p', { class: 'scene-title', text: '測定シミュレーション — 床の枚数とミュオンのレート' }, host);

    function perMin(n) { return rateAt(n) * 60; }
    var chart = E.Chart(host, {
      xRange: [-0.3, 4.3], yRange: [0, perMin(0) * 1.2],
      xTicks: [0, 1, 2, 3, 4], xLabel: '検出器の上にあるコンクリート床の枚数',
      yLabel: 'レート [/分]',
      aria: '上にある床の枚数が増えるほどミュオンのレートが下がるグラフ。'
    });

    E.Sim(host, chart, {
      conditions: LEVELS.map(function (lv) {
        return { label: lv.name, x: lv.above, rate: rateAt(lv.above) };
      }),
      condLabel: '測る階', color: '#f0b810'
    });

    var revealed = false;
    return {
      start: function () {}, stop: function () {},
      reveal: function () {
        if (revealed) return;
        revealed = true;
        var c = chart.curve(perMin, { color: '#9dbcfb', width: 2.8 });
        chart.drawIn(c.path, 1200);
        chart.annotate(2.1, perMin(0) * 1.09, '床が増えるほど減る。ただし減り方はだんだんゆるやかに');
      }
    };
  });
})();

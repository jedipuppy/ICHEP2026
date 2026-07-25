/* ============================================================
 * scene3d-floors.js — 課題A：フロア数
 *
 * 見せたいこと:
 *   「同じ検出器を、階だけ変えて置く」。階を選ぶと検出器がバネで移動する。
 *   この移動そのものが証明になる。
 *   ミュオンはコンクリート床を通るたびに確率的に消え、
 *   2台とも貫いたときだけ数える。
 *
 * 1世界単位 = 1メートル。
 * 検出器は誇張して大きく描く（実寸だと20cmで数十ピクセルにしかならない）。
 * そのぶん、人型・1mスケールバー・実寸ワイヤーフレームを並べて正直さを保つ。
 * ============================================================ */
(function () {
  'use strict';

  var E = window.ENGINE;
  var I = window.I18N, T = I.t;
  var F = window.PHYS2.floors;

  /* 階の呼び名だけは辞書側に持つ（物理モデルの LEVELS は言語を持たない） */
  function levelName(k) { return T('f.level.' + k); }

  /* 建物（メートル）。奥行きと幅は「断面の一部を切り出した」ぶんだけ。
     全幅を描くと検出器と人型が豆粒になる。 */
  var STOREY = 3.0, SLAB = 0.42, BW = 2.4, BD = 1.5;
  var LEVELS = F.LEVELS;
  function slabTopY(i) { return -i * STOREY; }      /* i番目のスラブ上面 */
  function floorY(k) { return -k * STOREY; }        /* レベル k の床面 */
  var GROUND = floorY(4) - 0.9;

  var DET_SCALE = 0.62;    /* 誇張倍率（実機20cm → 画面上は約1.2m相当） */
  var TRUE_H = 0.20;       /* 実寸の高さ */
  var DET_X = 0.85, FIG_X = -1.35, GAP = 0.95;

  window.LECTURE.registerScene('s3-floors', {

    world: function (b) {
      var w = { slabs: [], hi: [] };
      for (var i = 0; i < 4; i++) {
        var y = slabTopY(i) - SLAB / 2;
        w.slabs.push(b.box(0, y, 0, BW, SLAB / 2, BD));
        /* 「上にある床」を光らせるための、ほんの少し大きい同形状 */
        w.hi.push(b.box(0, y, 0, BW * 1.006, SLAB / 2 * 1.03, BD * 1.006));
      }
      var midY = floorY(4) / 2, halfH = (STOREY * 4 + SLAB) / 2;
      w.backWall = b.box(0, midY, -BD, BW, halfH, 0.06);
      w.frontPane = b.box(0, midY, BD, BW, halfH, 0.02);
      w.sideWall = b.box(-BW, midY, 0, 0.06, halfH, BD);
      w.ground = b.box(0, GROUND, 0, BW * 2.2, 0.25, BD * 2.4);
      w.figure = b.figure(0, 0, 0, 1.7);
      w.scaleBar = b.bar(0, 0, 0, 0, 1, 0, 0.035);
      w.scaleCapA = b.box(0, 0, 0, 0.10, 0.02, 0.035);
      w.scaleCapB = b.box(0, 1, 0, 0.10, 0.02, 0.035);
      w.trueGhost = b.wire(0, TRUE_H / 2, 0, 0.11, TRUE_H / 2, 0.13, 0.008);
      return w;
    },

    build: function (ctx, W) {
      var GL = window.GL3, M = GL.mat;
      var scint = null;
      GL.detModel().groups.forEach(function (g) { if (g.id === 'scint') scint = g; });
      var rnd = GL.seed ? E.mulberry32(GL.seed) : Math.random;

      var level = 0, detY = floorY(0), goalY = floorY(0);
      var flashA = 0, flashB = 0, hits = 0, singles = 0;

      var mLow = new Float32Array(16), mUp = new Float32Array(16);
      var TINT = [0.42, 0.60, 0.92];
      var detLow = { m: mLow, lod: 'auto', scale: DET_SCALE, flash: 0, scintTint: TINT, scintAlpha: 0.62 };
      var detUp = { m: mUp, lod: 'auto', scale: DET_SCALE, flash: 0, scintTint: TINT, scintAlpha: 0.62 };
      var mFig = new Float32Array(16), mBar = new Float32Array(16), mGhost = new Float32Array(16);

      function scintBox(baseY, off) {
        return {
          x: DET_X + scint.centroid[0] * DET_SCALE,
          y: baseY + (scint.centroid[1] + off) * DET_SCALE,
          z: scint.centroid[2] * DET_SCALE,
          hx: scint.half[0] * DET_SCALE, hy: scint.half[1] * DET_SCALE, hz: scint.half[2] * DET_SCALE
        };
      }
      function place() {
        M.trs(mLow, DET_X, detY, 0, 0, 0, 0, DET_SCALE);
        M.trs(mUp, DET_X, detY + GAP * DET_SCALE, 0, 0, 0, 0, DET_SCALE);
        M.trs(mFig, FIG_X, floorY(level), 0.2, 0, 0, 0, 1);
        M.trs(mBar, FIG_X - 0.55, floorY(level), 0.2, 0, 0, 0, 1);
        M.trs(mGhost, FIG_X + 0.5, floorY(level), 0.2, 0, 0, 0, 1);
      }
      place();

      /* ── 粒子 ── */
      var CAP = GL.lowend ? 40 : 90;
      var pool = [], out = [];
      for (var i = 0; i < CAP; i++) pool.push({ alive: false });

      function spawn() {
        for (var j = 0; j < pool.length; j++) if (!pool[j].alive) { reset(pool[j]); return pool[j]; }
        return null;
      }
      function reset(p) {
        p.alive = true;
        var aimed = rnd() < 0.45;     /* 当たりが見えないと何も起きていないように見える */
        var th = Math.acos(Math.pow(rnd(), 1 / 3)) * 0.5;
        var ph = rnd() * Math.PI * 2;
        var dx = Math.sin(th) * Math.cos(ph), dy = -Math.cos(th), dz = Math.sin(th) * Math.sin(ph);
        var tx = aimed ? DET_X + (rnd() - 0.5) * 0.5 : (rnd() - 0.5) * BW * 1.9;
        var tz = aimed ? (rnd() - 0.5) * 0.5 : (rnd() - 0.5) * BD * 1.6;
        var L = 4.0 + rnd() * 1.5;
        p.x = tx - dx * L; p.y = detY - dy * L; p.z = tz - dz * L;
        var sp = 9 + rnd() * 4;
        p.vx = dx * sp; p.vy = dy * sp; p.vz = dz * sp;
        p.slabs = 0; p.dead = 0; p.inSlab = false;
        p.hitLow = false; p.hitUp = false; p.counted = false;
        p.trail = 0.055;
      }
      function inBox(p, bx) {
        return Math.abs(p.x - bx.x) < bx.hx && Math.abs(p.y - bx.y) < bx.hy && Math.abs(p.z - bx.z) < bx.hz;
      }

      /* ── HUD（L2SIM は main2.js が用意する。build は起動後に呼ばれる） ── */
      var hud = document.getElementById('hud-floors');
      var ctl = document.getElementById('ctl-floors');
      var chartHost = document.getElementById('chart-floors2');
      var ro = {}, chart = null, sim = null, grp = null;
      function card(key, tkey, color) {
        var d = E.h('div', { class: 'ro' }, hud);
        d.style.setProperty('--roc', color);
        I.mark(E.h('p', { class: 'ro-h' }, d), tkey);
        ro[key] = { v: E.h('p', { class: 'ro-v' }, d), s: E.h('p', { class: 'ro-s' }, d) };
      }
      card('pos', 'f.card.pos', '#ff7a80');
      card('exp', 'card.exp', '#9dbcfb');
      card('hit', 'f.card.hit', '#f0b810');
      card('single', 'f.card.single', '#8fa2c8');
      hud.setAttribute('aria-live', 'polite');

      chart = E.Chart(chartHost, {
        w: 300, hgt: 205, margins: { l: 56, r: 12, t: 12, b: 46 },
        xRange: [-0.3, 4.3], yRange: [0, F.rateAt(0) * 60 * 1.2],
        xTicks: [0, 1, 2, 3, 4], xLabel: T('f.chart.x'), yLabel: T('unit.perMin'),
        aria: T('f.chart.aria')
      });
      chart.drawIn(chart.curve(function (n) { return F.rateAt(n) * 60; },
        { color: '#9dbcfb', width: 2.4 }).path, 1000);

      var row = E.h('div', { class: 'ctl-row' }, ctl);
      I.mark(E.h('span', { class: 'ctl-label' }, row), 'f.ctl.level');
      grp = E.h('div', { class: 'ctl-group' }, row);
      LEVELS.forEach(function (lv, k) {
        var b = E.h('button', { type: 'button', 'aria-pressed': k === 0 ? 'true' : 'false' }, grp);
        I.mark(b, 'f.level.' + k);
        b.addEventListener('click', function () { setLevel(k); });
      });
      sim = window.L2SIM(ctl, chart, {
        color: '#f0b810',
        rateOf: function () { return F.rateAt(LEVELS[level].above); },
        xOf: function () { return LEVELS[level].above; },
        snapLabel: function () { var k = level; return function () { return levelName(k); }; }
      });

      /* 言語切り替え: 見出しとボタンは data-i18n、軸名と読み出しはここ */
      I.onChange(function () {
        chart.setLabels({ xLabel: T('f.chart.x'), yLabel: T('unit.perMin'), aria: T('f.chart.aria') });
        readout(true);
      });

      var lastRO = 0;
      function readout(force) {
        var now = performance.now();
        if (!force && now - lastRO < 380) return;
        lastRO = now;
        var lv = LEVELS[level];
        ro.pos.v.innerHTML = T('f.ro.pos', levelName(level), lv.above);
        ro.pos.s.textContent = T('f.ro.posSub', Math.round(F.rateAt(lv.above) / F.rateAt(0) * 100));
        ro.exp.v.innerHTML = (F.rateAt(lv.above) * 60).toFixed(1) + ' <small>' + T('unit.perMin') + '</small>';
        ro.exp.s.textContent = T('f.ro.expSub');
        ro.hit.v.innerHTML = T('f.ro.times', hits);
        ro.hit.s.textContent = T('f.ro.hitSub');
        ro.single.v.innerHTML = T('f.ro.times', singles);
        ro.single.s.textContent = T('f.ro.singleSub');
      }

      /* 階を変えるたびに書き換わるチップ。初回の組み立てと言語切り替えでも
         同じ関数を通す（step が回らない ?static でも空にならない） */
      function aboveText() {
        var n = LEVELS[level].above;
        return n ? T('f.chip.above', n) : T('f.chip.roof');
      }

      function setLevel(k) {
        level = Math.max(0, Math.min(4, k));
        goalY = floorY(level);
        hits = 0; singles = 0;
        pool.forEach(function (p) { p.alive = false; });
        [].forEach.call(grp.children, function (o, i) {
          o.setAttribute('aria-pressed', i === level ? 'true' : 'false');
        });
        readout(true);
      }

      var acc = 0, gap = 0;

      return {
        azim: 0.28, elev: 0.16, fov: 0.62, fitPad: 1.05,
        azMin: -0.9, azMax: 0.9,

        fitPoints: function () {
          return [
            -BW * 1.15, 1.4, -BD, BW * 1.15, 1.4, BD,
            -BW * 1.15, GROUND - 0.2, -BD, BW * 1.15, GROUND - 0.2, BD
          ];
        },

        objects: function () {
          var list = [
            { r: W.ground, c: [0.055, 0.08, 0.14] },
            { r: W.backWall, c: [0.13, 0.16, 0.25] },
            { r: W.sideWall, c: [0.11, 0.14, 0.22] },
            { r: W.figure, m: mFig, c: [0.30, 0.37, 0.52] },
            { r: W.scaleBar, m: mBar, c: [0.94, 0.72, 0.06] },
            { r: W.scaleCapA, m: mBar, c: [0.94, 0.72, 0.06] },
            { r: W.scaleCapB, m: mBar, c: [0.94, 0.72, 0.06] },
            { r: W.trueGhost, m: mGhost, c: [0.94, 0.72, 0.06] }
          ];
          for (var i = 0; i < 4; i++) {
            list.push({ r: W.slabs[i], c: [0.36, 0.39, 0.50] });
            if (i < LEVELS[level].above) {
              /* 検出器の上にある床だけ黄色く光らせる */
              list.push({ r: W.hi[i], c: [0.94, 0.72, 0.06], alpha: 0.16, sortBias: -0.4 });
            }
          }
          /* 手前のガラス面。これがあると「断面図」に見える */
          list.push({ r: W.frontPane, c: [0.55, 0.68, 0.95], alpha: 0.06, sortBias: 8 });
          return list;
        },

        detectors: function () {
          detLow.flash = flashA; detUp.flash = flashB;
          return [detLow, detUp];
        },

        tracks: function () {
          out.length = 0;
          for (var j = 0; j < pool.length; j++) {
            var p = pool[j];
            if (!p.alive) continue;
            var a = p.dead > 0 ? Math.max(0, p.dead / 0.3) : 1;
            var inside = p.inSlab ? 0.28 : 1;   /* コンクリの中は暗く＝通り抜けたと分かる */
            out.push({
              ax: p.x - p.vx * p.trail, ay: p.y - p.vy * p.trail, az: p.z - p.vz * p.trail,
              bx: p.x, by: p.y, bz: p.z,
              r: 0.62, g: 0.74, b: 0.99,
              a0: 0, a1: 0.95 * a * inside, dot: false
            });
          }
          return out;
        },

        chips: [
          { id: 'same', text: function () { return T('f.chip.same'); }, priority: 0, kind: 'warn', side: 'R',
            anchor: function () { return [DET_X, detY + 1.0, 0]; } },
          { id: 'coin', text: function () { return T('f.chip.coin'); }, priority: 1, kind: 'cool', side: 'R',
            anchor: function () { return [DET_X, detY + 0.35, 0]; } },
          { id: 'above', text: aboveText, priority: 2, kind: 'hot', side: 'L',
            anchor: function () {
              var n = LEVELS[level].above;
              return [-BW * 0.5, n ? slabTopY(n - 1) - SLAB / 2 : 0.6, 0];
            } },
          { id: 'scale', text: function () { return T('f.chip.scale'); }, priority: 3, side: 'L',
            anchor: function () { return [FIG_X + 0.5, floorY(level) + TRUE_H, 0.2]; } },
          { id: 'exagg', text: function () { return T('f.chip.exagg'); }, priority: 4, side: 'L',
            anchor: function () { return [DET_X - 0.6, detY - 0.3, 0]; } }
        ],

        step: function (dt) {
          /* 階の移動はバネ。この動きが「同じ検出器を動かした」証明になる */
          if (Math.abs(goalY - detY) > 1e-4) {
            detY += (goalY - detY) * (1 - Math.exp(-8 * dt));
            place();
          }

          acc += dt;
          var guard = 0;
          while (acc >= gap && guard++ < 40) {
            acc -= gap;
            gap = -Math.log(1 - rnd()) / 26;
            spawn();
          }

          var boxLow = scintBox(detY, 0), boxUp = scintBox(detY, GAP);

          for (var j = 0; j < pool.length; j++) {
            var p = pool[j];
            if (!p.alive) continue;
            if (p.dead > 0) { p.dead -= dt; if (p.dead <= 0) p.alive = false; continue; }

            var prevY = p.y;
            p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;

            p.inSlab = false;
            if (Math.abs(p.x) < BW && Math.abs(p.z) < BD) {
              for (var s = 0; s < 4; s++) {
                var top = slabTopY(s), bot = top - SLAB;
                if (p.y < top && p.y > bot) p.inSlab = true;
                if (prevY > bot && p.y <= bot) {           /* このスラブを抜け切った */
                  p.slabs++;
                  if (rnd() > F.survival(p.slabs)) {       /* 吸収されて止まる */
                    p.dead = 0.3;
                    p.y = bot + SLAB * 0.5;
                    break;
                  }
                }
              }
              if (p.dead) continue;
            }

            if (!p.hitUp && inBox(p, boxUp)) { p.hitUp = true; flashB = 1; }
            if (!p.hitLow && inBox(p, boxLow)) {
              p.hitLow = true; flashA = 1;
              if (!p.counted) {
                p.counted = true;
                if (p.hitUp) hits++; else singles++;
                readout();
              }
            }
            if (p.y < GROUND - 0.5) p.alive = false;
          }

          if (flashA > 0) flashA = Math.max(0, flashA - dt * 3.2);
          if (flashB > 0) flashB = Math.max(0, flashB - dt * 3.2);

          GL.setChipText('above', aboveText());
          readout();
        },

        nudge: function (d) { setLevel(level + d); },
        measure: function () { sim.measure(); },

        staticFrame: function () {
          for (var j = 0; j < 14; j++) {
            var p = spawn();
            if (p) { var t = rnd() * 0.5; p.x += p.vx * t; p.y += p.vy * t; p.z += p.vz * t; }
          }
          readout(true);
        },
        onEnter: function () { readout(true); }
      };
    }
  });
})();

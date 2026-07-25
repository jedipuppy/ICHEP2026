/* ============================================================
 * scene3d-zenith.js — 課題B：天頂角
 *
 * 見せたいこと:
 *   2台を重ねて傾けると、その軸の方向から来たミュオンだけが2台を貫く。
 *   角度を上げると軸が鉛直から外れ、真上から降る大多数が
 *   「2台とも」には当たらなくなるのが目で見える。
 *   貫いた飛跡だけ白く光らせて、素通りと区別する。
 *
 * カメラはほぼ正面固定（azMin/azMax）。斜めから見ると傾き角が
 * 短縮されて嘘に見えるため。
 * ============================================================ */
(function () {
  'use strict';

  var E = window.ENGINE;
  var I = window.I18N, T = I.t;
  var Z = window.PHYS2.zenith;

  var DOME_R = 9, GAP = 0.95, PIVOT_Y = 1.35;

  window.LECTURE.registerScene('s3-zenith', {

    world: function (b) {
      var w = {};
      w.ground = b.box(0, -0.35, 0, 12, 0.22, 9);
      w.dome = b.dome(0, 0, 0, DOME_R, window.GL3.lowend ? 16 : 26, window.GL3.lowend ? 8 : 13);
      w.tripod = b.box(0, PIVOT_Y / 2 - 0.2, 0, 0.34, PIVOT_Y / 2, 0.34);
      w.base = b.box(0, -0.14, 0, 0.7, 0.1, 0.7);
      /* 経路長の帯。線ではなく箱で描く（gl.lineWidth が効かないため） */
      w.pathBar = b.bar(0, 0, 0, 0, DOME_R * 0.92, 0, 0.06);
      /* 掴めることを常設で示すリング。箱で囲うと検出器が見えなくなるので、
         2台の間に薄い輪を1枚だけ置く */
      w.grip = b.cyl(0, 0, 0, 0.95, 0.03, 16);
      w.ticks = [];
      for (var a = 0; a <= 90; a += 15) {
        var r = a * Math.PI / 180, R0 = 2.2, R1 = 2.65;
        w.ticks.push(b.bar(Math.sin(r) * R0, PIVOT_Y + Math.cos(r) * R0, 0,
          Math.sin(r) * R1, PIVOT_Y + Math.cos(r) * R1, 0, 0.024));
      }
      return w;
    },

    build: function (ctx, W) {
      var GL = window.GL3, M = GL.mat;
      var scint = null;
      GL.detModel().groups.forEach(function (g) { if (g.id === 'scint') scint = g; });
      var rnd = GL.seed ? E.mulberry32(GL.seed) : Math.random;

      var theta = 0, goalTheta = 0;
      var flashA = 0, flashB = 0, hits = 0, miss = 0;

      var mLow = new Float32Array(16), mUp = new Float32Array(16);
      var mPath = new Float32Array(16), mGrip = new Float32Array(16);
      var TINT = [0.42, 0.60, 0.92];
      var detLow = { m: mLow, lod: 'auto', scale: 1, flash: 0, scintTint: TINT, scintAlpha: 0.62 };
      var detUp = { m: mUp, lod: 'auto', scale: 1, flash: 0, scintTint: TINT, scintAlpha: 0.62 };

      function rad() { return theta * Math.PI / 180; }
      function axis() { var r = rad(); return [Math.sin(r), Math.cos(r), 0]; }

      function place() {
        var r = rad(), half = GAP / 2, a = axis();
        /* 中点まわりに Rz(−θ)。Z軸まわりなら正面カメラから角度が正しく見える */
        M.trs(mLow, -a[0] * half, PIVOT_Y - a[1] * half, 0, 0, 0, -r, 1);
        M.trs(mUp, a[0] * half, PIVOT_Y + a[1] * half, 0, 0, 0, -r, 1);
        M.trs(mPath, 0, PIVOT_Y, 0, 0, 0, -r, 1);
        M.trs(mGrip, 0, PIVOT_Y, 0, 0, 0, -r, 1);
      }
      place();

      /* ── 粒子 ── */
      var CAP = GL.lowend ? 40 : 100;
      var pool = [], out = [];
      for (var i = 0; i < CAP; i++) pool.push({ alive: false });

      function spawn() {
        for (var j = 0; j < pool.length; j++) if (!pool[j].alive) { reset(pool[j]); return pool[j]; }
        return null;
      }
      function reset(p) {
        p.alive = true;
        /* 空全体から cos²θ の重みで降ってくる（棄却法） */
        var th = 0;
        for (var k = 0; k < 12; k++) {
          var a = rnd() * 80 * Math.PI / 180;
          if (rnd() < Math.pow(Math.cos(a), 2)) { th = a; break; }
        }
        var sign = rnd() < 0.5 ? -1 : 1;
        var ang = th * sign;
        /* 3回に1回は軸方向へ寄せる（当たりが出ないと何も起きていないように見える） */
        if (rnd() < 0.35) ang = rad() + (rnd() - 0.5) * Z.PARAMS.accept * 2.4 * Math.PI / 180;
        var dx = -Math.sin(ang), dy = -Math.cos(ang), dz = (rnd() - 0.5) * 0.22;
        var dl = Math.hypot(dx, dy, dz); dx /= dl; dy /= dl; dz /= dl;
        var tx = (rnd() - 0.5) * 2.6, tz = (rnd() - 0.5) * 1.4;
        var L = DOME_R * 0.95;
        p.x = tx - dx * L; p.y = PIVOT_Y - dy * L; p.z = tz - dz * L;
        var sp = 12 + rnd() * 5;
        p.vx = dx * sp; p.vy = dy * sp; p.vz = dz * sp;
        p.hitLow = false; p.hitUp = false; p.counted = false; p.on = false;
        p.trail = 0.045;
      }

      /* 傾いた検出器の中かどうか。軸に沿った座標へ回してから判定する */
      var _c = [0, 0, 0];
      function inScint(p, m) {
        M.apply(m, scint.centroid[0], scint.centroid[1], scint.centroid[2], _c);
        var r = rad();
        var dx = p.x - _c[0], dy = p.y - _c[1], dz = p.z - _c[2];
        var lx = dx * Math.cos(r) - dy * Math.sin(r);
        var ly = dx * Math.sin(r) + dy * Math.cos(r);
        return Math.abs(lx) < scint.half[0] && Math.abs(ly) < scint.half[1] * 1.7
          && Math.abs(dz) < scint.half[2];
      }

      /* ── HUD ── */
      var hud = document.getElementById('hud-zenith');
      var ctl = document.getElementById('ctl-zenith');
      var chartHost = document.getElementById('chart-zenith2');
      var ro = {}, chart, sim, grp;
      function card(key, tkey, color) {
        var d = E.h('div', { class: 'ro' }, hud);
        d.style.setProperty('--roc', color);
        I.mark(E.h('p', { class: 'ro-h' }, d), tkey);
        ro[key] = { v: E.h('p', { class: 'ro-v' }, d), s: E.h('p', { class: 'ro-s' }, d) };
      }
      card('ang', 'z.card.ang', '#ff7a80');
      card('path', 'z.card.path', '#f0b810');
      card('exp', 'card.exp', '#9dbcfb');
      card('hit', 'z.card.hit', '#55d8c4');
      hud.setAttribute('aria-live', 'polite');

      chart = E.Chart(chartHost, {
        w: 300, hgt: 205, margins: { l: 56, r: 12, t: 12, b: 46 },
        xRange: [0, 90], yRange: [0, Z.rateAt(0) * 60 * 1.2],
        xTicks: [0, 30, 60, 90], xFmt: function (v) { return v + '°'; },
        xLabel: T('z.chart.x'), yLabel: T('unit.perMin'),
        aria: T('z.chart.aria')
      });
      chart.drawIn(chart.curve(function (d) { return Z.rateAt(d) * 60; },
        { color: '#9dbcfb', width: 2.4 }).path, 1000);
      var hl = chart.hline(Z.PARAMS.C * 60, { label: T('z.chart.hline') });

      var row = E.h('div', { class: 'ctl-row' }, ctl);
      I.mark(E.h('span', { class: 'ctl-label' }, row), 'z.ctl.angle');
      grp = E.h('div', { class: 'ctl-group' }, row);
      Z.PRESETS.forEach(function (a, i) {
        var b = E.h('button', { type: 'button', text: a + '°', 'aria-pressed': i === 0 ? 'true' : 'false' }, grp);
        b.addEventListener('click', function () { setTheta(a); });
      });
      sim = window.L2SIM(ctl, chart, {
        color: '#f0b810',
        rateOf: function () { return Z.rateAt(theta); },
        xOf: function () { return theta; },
        snapLabel: function () { var a = Math.round(theta); return function () { return a + '°'; }; }
      });

      /* 言語切り替え: 軸名・基準線のラベル・読み出しを引き直す */
      I.onChange(function () {
        chart.setLabels({ xLabel: T('z.chart.x'), yLabel: T('unit.perMin'), aria: T('z.chart.aria') });
        var lab = hl.querySelector('text');
        if (lab) lab.textContent = T('z.chart.hline');
        readout(true);
      });

      function syncButtons() {
        [].forEach.call(grp.children, function (o, i) {
          o.setAttribute('aria-pressed', Z.PRESETS[i] === Math.round(goalTheta) ? 'true' : 'false');
        });
      }

      var lastRO = 0;
      function readout(force) {
        var now = performance.now();
        if (!force && now - lastRO < 380) return;
        lastRO = now;
        var c = Math.cos(rad());
        ro.ang.v.innerHTML = Math.round(theta) + '<small>°</small>';
        ro.ang.s.textContent = theta < 5 ? T('z.ro.up')
          : theta > 80 ? T('z.ro.side') : 'cos²θ = ' + (c * c).toFixed(2);
        ro.path.v.innerHTML = T('z.ro.path', Z.pathRatio(theta).toFixed(2));
        ro.path.s.textContent = T('z.ro.pathSub');
        ro.exp.v.innerHTML = (Z.rateAt(theta) * 60).toFixed(1) + ' <small>' + T('unit.perMin') + '</small>';
        ro.exp.s.textContent = 'R = 0.28 cos²θ + 0.015';
        ro.hit.v.innerHTML = T('z.ro.times', hits);
        ro.hit.s.textContent = T('z.ro.hitSub', miss);
      }

      /* 傾けるたびに書き換わるチップ。組み立て・言語切り替え・毎フレームの
         いずれも同じ関数を通す（?static でも空にならない） */
      function angText() { return 'θ = ' + Math.round(theta) + '°'; }
      function pathText() { return T('z.chip.path', Z.pathRatio(theta).toFixed(2)); }

      function setTheta(a) {
        goalTheta = Math.max(0, Math.min(90, a));
        hits = 0; miss = 0;
        pool.forEach(function (p) { p.alive = false; });
        syncButtons();
        readout(true);
      }

      var acc = 0, gap = 0, tmp = [0, 0];

      return {
        azim: 0.05, elev: 0.10, fov: 0.62, fitPad: 1.04,
        azMin: -0.35, azMax: 0.35,

        fitPoints: function () {
          return [-5.4, -0.5, -2.4, 5.4, -0.5, 2.4, -5.4, 6.6, -2.4, 5.4, 6.6, 2.4];
        },

        objects: function () {
          var list = [
            { r: W.ground, c: [0.07, 0.10, 0.17] },
            { r: W.base, c: [0.22, 0.27, 0.40] },
            { r: W.tripod, c: [0.18, 0.23, 0.36] },
            { r: W.pathBar, m: mPath, c: [0.94, 0.72, 0.06], alpha: 0.30, sortBias: -1.5 },
            { r: W.grip, m: mGrip, c: [0.94, 0.72, 0.06] }
          ];
          W.ticks.forEach(function (t) { list.push({ r: t, c: [0.5, 0.57, 0.75] }); });
          /* 大気ドームは全体を包むので重心ソートでは必ず手前に来てしまう。
             大きな負のバイアスで必ず最初に描く。 */
          list.push({ r: W.dome, c: [0.55, 0.68, 0.95], alpha: 0.055, inside: true, sortBias: -50 });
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
            out.push({
              ax: p.x - p.vx * p.trail, ay: p.y - p.vy * p.trail, az: p.z - p.vz * p.trail,
              bx: p.x, by: p.y, bz: p.z,
              r: p.on ? 1 : 0.62, g: p.on ? 1 : 0.74, b: p.on ? 1 : 0.99,
              a0: 0, a1: p.on ? 1 : 0.45, dot: false
            });
          }
          return out;
        },

        chips: [
          { id: 'axis', text: function () { return T('z.chip.axis'); }, priority: 0, kind: 'hot', side: 'R',
            anchor: function () { var a = axis(); return [a[0] * 2.6, PIVOT_Y + a[1] * 2.6, 0]; } },
          { id: 'ang', text: angText, priority: 1, kind: 'warn', side: 'L',
            anchor: function () { return [-1.0, PIVOT_Y + 1.4, 0]; } },
          { id: 'path', text: pathText, priority: 2, side: 'R',
            anchor: function () { var a = axis(); return [a[0] * 6.2, PIVOT_Y + a[1] * 6.2, 0]; } },
          { id: 'pair', text: function () { return T('z.chip.pair'); }, priority: 3, kind: 'cool', side: 'L',
            anchor: function () { return [0, PIVOT_Y, 0]; } }
        ],

        /* 検出器そのものを掴んで傾ける。これが一番強い「動かせる」合図 */
        hitTest: function (x, y) {
          if (!GL.project(0, PIVOT_Y, 0, tmp)) return false;
          return Math.hypot(x - tmp[0], y - tmp[1]) < 80;
        },
        onDrag: function (dx, dy) {
          goalTheta = Math.max(0, Math.min(90, goalTheta + dx * 0.35 - dy * 0.2));
          syncButtons();
          readout();
        },

        step: function (dt) {
          if (Math.abs(goalTheta - theta) > 1e-3) {
            theta += (goalTheta - theta) * (1 - Math.exp(-9 * dt));
            place();
          }

          acc += dt;
          var guard = 0;
          while (acc >= gap && guard++ < 40) {
            acc -= gap;
            gap = -Math.log(1 - rnd()) / 30;
            spawn();
          }

          for (var j = 0; j < pool.length; j++) {
            var p = pool[j];
            if (!p.alive) continue;
            p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;

            if (!p.hitUp && inScint(p, mUp)) p.hitUp = true;
            if (!p.hitLow && inScint(p, mLow)) {
              p.hitLow = true;
              if (!p.counted) {
                p.counted = true;
                /* 傾けた2台を両方貫いたか。幾何そのままで判定できる */
                if (p.hitUp) { hits++; flashA = 1; flashB = 1; p.on = true; }
                else { miss++; flashA = 0.4; }
                readout();
              }
            }
            if (p.y < -0.6 || Math.abs(p.x) > 11 || Math.abs(p.z) > 6) p.alive = false;
          }

          if (flashA > 0) flashA = Math.max(0, flashA - dt * 3.2);
          if (flashB > 0) flashB = Math.max(0, flashB - dt * 3.2);

          GL.setChipText('ang', angText());
          GL.setChipText('path', pathText());
          readout();
        },

        nudge: function (d) { setTheta(Math.round(goalTheta / 15) * 15 + d * 15); },
        measure: function () { sim.measure(); },

        staticFrame: function () {
          for (var j = 0; j < 18; j++) {
            var p = spawn();
            if (p) { var t = rnd() * 0.55; p.x += p.vx * t; p.y += p.vy * t; p.z += p.vz * t; }
          }
          readout(true);
        },
        onEnter: function () { readout(true); }
      };
    }
  });
})();

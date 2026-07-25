/* ============================================================
 * scene3d-shield.js — 課題C：アルミ遮へい
 *
 * 見せたいこと:
 *   線源から出たβ線（赤）とγ線（黄）が、アルミ板でどう違うか。
 *   β線は1枚目でほぼ死に、γ線は通り抜ける。絵が自分で説明する。
 *   板を増やすときは +X から滑り込ませる（＝遮蔽を入れている動き）。
 *   「線源を外す」を押すとバックグラウンドだけが残る＝下げ止まりの正体。
 * ============================================================ */
(function () {
  'use strict';

  var E = window.ENGINE;
  var I = window.I18N, T = I.t;
  var S = window.PHYS2.shield;

  var SRC_Y = 2.6, PLATE_Y0 = 1.55, PLATE_DY = 0.17;
  var PLATE_HX = 1.15, PLATE_HZ = 0.85, PLATE_HY = 0.028;

  window.LECTURE.registerScene('s3-shield', {

    world: function (b) {
      var w = { plates: [] };
      w.bench = b.box(0, -0.55, 0, 3.0, 0.11, 2.0);
      w.benchTop = b.box(0, -0.44, 0, 3.0, 0.012, 2.0);
      for (var i = 0; i < S.PARAMS.maxPlates; i++) {
        w.plates.push(b.box(0, 0, 0, PLATE_HX, PLATE_HY, PLATE_HZ));
      }
      w.plateEdge = b.box(0, PLATE_HY, 0, PLATE_HX, PLATE_HY * 0.3, PLATE_HZ);
      w.pellet = b.cyl(0, 0, 0, 0.20, 0.26, 8);
      w.pelletTop = b.cyl(0, 0.15, 0, 0.13, 0.08, 8);
      w.guide = b.bar(0, 0.05, 0, 0, SRC_Y, 0, 0.012);
      return w;
    },

    build: function (ctx, W) {
      var GL = window.GL3, M = GL.mat;
      var scint = null;
      GL.detModel().groups.forEach(function (g) { if (g.id === 'scint') scint = g; });
      var rnd = GL.seed ? E.mulberry32(GL.seed) : Math.random;

      var nPlates = 0, plateX = [], plateGoal = [];
      var srcOn = true;
      var flash = 0, arrB = 0, arrG = 0, stopB = 0, stopG = 0;

      var IDENT = M.ident(new Float32Array(16));
      var det = { m: IDENT, lod: 'auto', scale: 1, flash: 0, scintTint: [0.42, 0.60, 0.92], scintAlpha: 0.55 };
      var mPlate = [], mSrc = new Float32Array(16), mHalo = new Float32Array(16);
      for (var i = 0; i < S.PARAMS.maxPlates; i++) {
        mPlate.push(new Float32Array(16));
        plateX.push(4.5);            /* 画面外から滑り込む */
        plateGoal.push(4.5);
      }
      M.trs(mSrc, 0, SRC_Y, 0, 0, 0, 0, 1);
      M.trs(mHalo, 0, SRC_Y, 0, 0, 0, 0, 1);

      function plateY(i) { return PLATE_Y0 - i * PLATE_DY; }
      function place() {
        for (var i = 0; i < S.PARAMS.maxPlates; i++) M.trs(mPlate[i], plateX[i], plateY(i), 0, 0, 0, 0, 1);
      }
      place();

      /* ── 粒子 ── */
      var CAP = GL.lowend ? 45 : 110;
      var pool = [], out = [];
      for (i = 0; i < CAP; i++) pool.push({ alive: false });

      function spawn() {
        for (var j = 0; j < pool.length; j++) if (!pool[j].alive) { reset(pool[j]); return pool[j]; }
        return null;
      }
      function reset(p) {
        p.alive = true;
        p.bg = !srcOn || rnd() < 0.16;
        p.dead = 0; p.counted = false;
        if (p.bg) {
          /* 自然放射線。線源に関係なく四方から来る */
          var a = rnd() * Math.PI * 2, e = 0.3 + rnd() * 1.1, r0 = 3.2;
          p.x = Math.cos(a) * Math.cos(e) * r0;
          p.y = 0.4 + Math.sin(e) * r0;
          p.z = Math.sin(a) * Math.cos(e) * r0;
          var dx = -p.x, dy = 0.25 - p.y, dz = -p.z, dl = Math.hypot(dx, dy, dz) || 1;
          var sp = 2.0 + rnd() * 0.6;
          p.vx = dx / dl * sp; p.vy = dy / dl * sp; p.vz = dz / dl * sp;
          p.col = [0.55, 0.62, 0.78]; p.beta = false; p.trail = 0.06;
        } else {
          /* 線源から下半球へ等方に */
          var th = Math.acos(rnd());
          var ph = rnd() * Math.PI * 2, spread = 0.85;
          p.x = 0; p.y = SRC_Y; p.z = 0;
          var ux = Math.sin(th) * Math.cos(ph) * spread;
          var uy = -Math.cos(th);
          var uz = Math.sin(th) * Math.sin(ph) * spread;
          var ul = Math.hypot(ux, uy, uz), sp2 = 2.6 + rnd() * 0.9;
          p.vx = ux / ul * sp2; p.vy = uy / ul * sp2; p.vz = uz / ul * sp2;
          p.beta = rnd() < S.betaFrac();
          p.col = p.beta ? [0.91, 0.31, 0.35] : [0.94, 0.72, 0.06];
          p.trail = p.beta ? 0.05 : 0.075;
        }
      }

      var SC = {
        x: scint.centroid[0], y: scint.centroid[1], z: scint.centroid[2],
        hx: scint.half[0], hy: scint.half[1], hz: scint.half[2]
      };

      /* ── HUD ── */
      var hud = document.getElementById('hud-shield');
      var ctl = document.getElementById('ctl-shield');
      var chartHost = document.getElementById('chart-shield2');
      var ro = {}, chart, sim, grp, srcBtn;
      function card(key, tkey, color) {
        var d = E.h('div', { class: 'ro' }, hud);
        d.style.setProperty('--roc', color);
        I.mark(E.h('p', { class: 'ro-h' }, d), tkey);
        ro[key] = { v: E.h('p', { class: 'ro-v' }, d), s: E.h('p', { class: 'ro-s' }, d) };
      }
      card('n', 's.card.n', '#f0b810');
      card('exp', 'card.exp', '#9dbcfb');
      card('mix', 's.card.mix', '#ff7a80');
      card('arr', 's.card.arr', '#55d8c4');
      hud.setAttribute('aria-live', 'polite');

      var yTop = S.rateAt(0) * 60 * 1.12;
      chart = E.Chart(chartHost, {
        w: 300, hgt: 205, margins: { l: 56, r: 12, t: 12, b: 46 },
        xRange: [-0.3, 6.3], yRange: [0, yTop],
        xTicks: [0, 2, 4, 6], xLabel: T('s.chart.x'), yLabel: T('unit.perMin'),
        aria: T('s.chart.aria')
      });
      chart.drawIn(chart.curve(function (n) { return S.rateAt(n) * 60; },
        { color: '#9dbcfb', width: 2.4 }).path, 1000);
      /* β線とγ線の内訳。急に消えるのと、ほぼ減らないのの対比 */
      chart.curve(function (n) { return S.beta(n) * 60; }, { color: '#e85058', width: 1.5, dash: '5 4' });
      chart.curve(function (n) { return S.gamma(n) * 60; }, { color: '#f0b810', width: 1.5, dash: '5 4' });
      var hl = chart.hline(S.PARAMS.B * 60, { label: T('chart.bg') });

      var row = E.h('div', { class: 'ctl-row' }, ctl);
      I.mark(E.h('span', { class: 'ctl-label' }, row), 's.ctl.plates');
      grp = E.h('div', { class: 'ctl-group' }, row);
      [0, 1, 2, 3].forEach(function (n) {
        var b = E.h('button', {
          type: 'button', text: T('s.btn.plates', n), 'aria-pressed': n === 0 ? 'true' : 'false'
        }, grp);
        b.addEventListener('click', function () { setPlates(n); });
      });
      srcBtn = E.h('button', { class: 'btn-ghost', type: 'button', text: T('s.ctl.srcOff') }, row);
      srcBtn.addEventListener('click', function () {
        srcOn = !srcOn;
        srcBtn.textContent = T(srcOn ? 's.ctl.srcOff' : 's.ctl.srcOn');
        arrB = arrG = stopB = stopG = 0;
        pool.forEach(function (p) { p.alive = false; });
        readout(true);
      });
      sim = window.L2SIM(ctl, chart, {
        color: '#e85058',
        rateOf: function () { return srcOn ? S.rateAt(nPlates) : S.PARAMS.B; },
        xOf: function () { return nPlates; },
        snapLabel: function () {
          var n = nPlates, on = srcOn;
          return function () { return on ? T('s.lab.plates', n) : T('s.lab.noSrc'); };
        }
      });

      /* 言語切り替え: 枚数ボタンと「線源を外す」は状態で文言が変わるので手で引き直す */
      I.onChange(function () {
        chart.setLabels({ xLabel: T('s.chart.x'), yLabel: T('unit.perMin'), aria: T('s.chart.aria') });
        var lab = hl.querySelector('text');
        if (lab) lab.textContent = T('chart.bg');
        [].forEach.call(grp.children, function (o, i) { o.textContent = T('s.btn.plates', i); });
        srcBtn.textContent = T(srcOn ? 's.ctl.srcOff' : 's.ctl.srcOn');
        readout(true);
      });

      var lastRO = 0;
      function readout(force) {
        var now = performance.now();
        if (!force && now - lastRO < 380) return;
        lastRO = now;
        var R = srcOn ? S.rateAt(nPlates) : S.PARAMS.B;
        ro.n.v.innerHTML = T('s.ro.n', srcOn ? nPlates : 0);
        ro.n.s.textContent = T(srcOn ? 's.ro.nSub' : 's.ro.nSubOff');
        ro.exp.v.innerHTML = (R * 60).toFixed(0) + ' <small>' + T('unit.perMin') + '</small>';
        ro.exp.s.textContent = srcOn ? T('s.ro.expSub', Math.round(R / S.rateAt(0) * 100))
          : T('s.ro.expSubOff');
        ro.mix.v.innerHTML = srcOn
          ? (S.beta(nPlates) * 60).toFixed(0) + ' / ' + (S.gamma(nPlates) * 60).toFixed(0) + ' / ' + (S.PARAMS.B * 60).toFixed(0)
          : '0 / 0 / ' + (S.PARAMS.B * 60).toFixed(0);
        ro.mix.s.textContent = T('s.ro.mixSub', Math.round((1 - S.survB()) * 100));
        ro.arr.v.innerHTML = T('s.ro.arr', arrB, arrG);
        ro.arr.s.textContent = T('s.ro.arrSub', stopB, stopG);
      }

      function setPlates(n) {
        nPlates = Math.max(0, Math.min(S.PARAMS.maxPlates, n));
        for (var i = 0; i < S.PARAMS.maxPlates; i++) plateGoal[i] = i < nPlates ? 0 : 4.5;
        arrB = arrG = stopB = stopG = 0;
        pool.forEach(function (p) { p.alive = false; });
        [].forEach.call(grp.children, function (o, i) {
          o.setAttribute('aria-pressed', i === nPlates ? 'true' : 'false');
        });
        readout(true);
      }

      var acc = 0, gap = 0;

      return {
        azim: 0.55, elev: 0.20, fov: 0.62, fitPad: 1.06,

        fitPoints: function () {
          return [-1.9, -0.7, -1.5, 1.9, -0.7, 1.5, -1.9, SRC_Y + 0.7, -1.5, 1.9, SRC_Y + 0.7, 1.5];
        },

        objects: function () {
          var list = [
            { r: W.bench, c: [0.09, 0.12, 0.20] },
            { r: W.benchTop, c: [0.15, 0.19, 0.29] },
            { r: W.guide, c: [0.4, 0.46, 0.62], alpha: 0.30, sortBias: -0.2 }
          ];
          if (srcOn) {
            list.push({ r: W.pellet, m: mSrc, c: [0.60, 0.46, 0.31] });
            list.push({ r: W.pelletTop, m: mSrc, c: [0.74, 0.58, 0.40] });
          }
          for (var i = 0; i < S.PARAMS.maxPlates; i++) {
            if (plateX[i] > 4.4) continue;
            list.push({ r: W.plates[i], m: mPlate[i], c: [0.72, 0.76, 0.84] });
            list.push({ r: W.plateEdge, m: mPlate[i], c: [0.92, 0.95, 0.99] });
          }
          return list;
        },

        detectors: function () { det.flash = flash; return [det]; },

        tracks: function () {
          out.length = 0;
          for (var j = 0; j < pool.length; j++) {
            var p = pool[j];
            if (!p.alive) continue;
            var a = p.dead > 0 ? Math.max(0, p.dead / 0.28) : 1;
            out.push({
              ax: p.x - p.vx * p.trail, ay: p.y - p.vy * p.trail, az: p.z - p.vz * p.trail,
              bx: p.x, by: p.y, bz: p.z,
              r: p.col[0], g: p.col[1], b: p.col[2],
              a0: 0, a1: (p.bg ? 0.45 : 0.95) * a, dot: p.dead > 0
            });
          }
          return out;
        },

        chips: [
          { id: 'beta', text: function () { return T('s.chip.beta'); }, priority: 0, kind: 'warn', side: 'L',
            anchor: function () { return [-0.6, nPlates ? plateY(0) : SRC_Y - 0.9, 0]; } },
          { id: 'gamma', text: function () { return T('s.chip.gamma'); }, priority: 1, kind: 'hot', side: 'R',
            anchor: function () { return [0.55, 0.85, 0]; } },
          { id: 'src', text: function () { return T('s.chip.src'); }, priority: 2, side: 'R',
            anchor: function () { return [0, SRC_Y + 0.3, 0]; } },
          { id: 'bg', text: function () { return T('s.chip.bg'); }, priority: 3, side: 'L',
            anchor: function () { return [-1.7, 1.9, 0.9]; } },
          { id: 'det', text: function () { return T('s.chip.det'); }, priority: 4, side: 'R',
            anchor: function () { return [0.7, 0.05, 0]; } }
        ],

        step: function (dt) {
          /* 板は +X から滑り込む。この動きが「遮蔽を入れた」ことを示す */
          var k = 1 - Math.exp(-9 * dt), moved = false;
          for (var i = 0; i < S.PARAMS.maxPlates; i++) {
            if (Math.abs(plateGoal[i] - plateX[i]) > 1e-4) {
              plateX[i] += (plateGoal[i] - plateX[i]) * k; moved = true;
            }
          }
          if (moved) place();

          acc += dt;
          var guard = 0;
          while (acc >= gap && guard++ < 60) {
            acc -= gap;
            gap = -Math.log(1 - rnd()) / 34;
            spawn();
          }

          for (var j = 0; j < pool.length; j++) {
            var p = pool[j];
            if (!p.alive) continue;
            if (p.dead > 0) { p.dead -= dt; if (p.dead <= 0) p.alive = false; continue; }

            var prevY = p.y;
            p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;

            /* 板を通るたびに生存判定。β 0.33 / γ 0.98 の差が絵に出る */
            if (!p.bg) {
              for (var s = 0; s < nPlates; s++) {
                if (plateX[s] > 0.2) continue;           /* まだ滑り込み中 */
                var py = plateY(s);
                if (prevY > py && p.y <= py && Math.abs(p.x) < PLATE_HX && Math.abs(p.z) < PLATE_HZ) {
                  if (rnd() > (p.beta ? S.survB() : S.survG())) {
                    p.dead = 0.28; p.y = py;
                    if (p.beta) stopB++; else stopG++;
                    readout();
                    break;
                  }
                }
              }
              if (p.dead) continue;
            }

            if (!p.counted && prevY > SC.y && p.y <= SC.y
              && Math.abs(p.x - SC.x) < SC.hx && Math.abs(p.z - SC.z) < SC.hz) {
              p.counted = true; p.dead = 0.2; flash = 1;
              if (!p.bg) { if (p.beta) arrB++; else arrG++; }
              readout();
              continue;
            }
            if (p.y < -0.5 || Math.abs(p.x) > 4 || Math.abs(p.z) > 4) p.alive = false;
          }

          if (flash > 0) flash = Math.max(0, flash - dt * 3.4);
          readout();
        },

        nudge: function (d) { setPlates(nPlates + d); },
        measure: function () { sim.measure(); },

        staticFrame: function () {
          for (var j = 0; j < 20; j++) {
            var p = spawn();
            if (p) { var t = rnd() * 0.6; p.x += p.vx * t; p.y += p.vy * t; p.z += p.vz * t; }
          }
          readout(true);
        },
        onEnter: function () { readout(true); }
      };
    }
  });
})();

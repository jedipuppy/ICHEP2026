/* ============================================================
 * scene3d-distance.js — 課題D：距離
 *
 * 見せたいこと:
 *   線源はどの向きにも同じだけ出している（等方バーストは距離を変えても
 *   一切変わらない）。変わるのは「検出器に当たるぶん」＝立体角だけ。
 *   縮んでいくくさびの横に、6cm のときのくさびをワイヤーで残しておくので、
 *   「2倍離すと1/4」が並べて見比べられる。
 *
 * カメラは定規の全長に固定する。線源に追従させると 1/r² の縮小が
 * 打ち消されて何も分からなくなる。
 * ============================================================ */
(function () {
  'use strict';

  var E = window.ENGINE;
  var I = window.I18N, T = I.t;
  var D = window.PHYS2.distance;

  var CM = 0.32;                   /* 1cm = 0.32 世界単位 */
  var REF_R = 6;                   /* 比較用に残す距離 */
  var BENCH_Y = -0.42;

  window.LECTURE.registerScene('s3-distance', {

    world: function (b) {
      var w = { ticks: [] };
      var L = D.PARAMS.rMax * CM;
      w.bench = b.box(L / 2, BENCH_Y - 0.08, 0, L / 2 + 1.2, 0.09, 1.1);
      w.ruler = b.box(L / 2, BENCH_Y + 0.03, 0.55, L / 2 + 0.25, 0.02, 0.16);
      for (var c = 0; c <= D.PARAMS.rMax; c++) {
        var big = c % 5 === 0;
        w.ticks.push(b.box(c * CM, BENCH_Y + 0.05, 0.55 - (big ? 0.02 : 0.06),
          0.008, 0.006, big ? 0.10 : 0.055));
      }
      w.pellet = b.cyl(0, 0, 0, 0.15, 0.19, 8);
      w.pelletTop = b.cyl(0, 0.10, 0, 0.09, 0.06, 8);
      w.halo = b.dome(0, 0, 0, 0.30, 10, 5);
      /* 掴めることを示す常設のリング。台座の上に薄く敷くだけにする
         （箱で囲うと線源そのものが見えなくなる） */
      w.grip = b.cyl(0, -0.16, 0, 0.30, 0.02, 14);
      /* 寸法線と端のキャップ */
      w.dimBar = b.bar(0, 0, 0, 1, 0, 0, 0.014);
      w.dimCap = b.box(0, 0, 0, 0.01, 0.09, 0.09);
      return w;
    },

    build: function (ctx, W) {
      var GL = window.GL3, M = GL.mat;
      var scint = null;
      GL.detModel().groups.forEach(function (g) { if (g.id === 'scint') scint = g; });
      var rnd = GL.seed ? E.mulberry32(GL.seed) : Math.random;

      var r = 12, goalR = 12;
      var flash = 0, emitted = 0, arrived = 0;

      /* 検出器は横倒しにして受光面を +X（線源のほう）へ向ける。
         鏡像は使わない（負のスケール禁止）。Z軸まわりに −90° 回すだけ。 */
      var mDet = new Float32Array(16);
      M.trs(mDet, 0, 0, 0, 0, 0, -Math.PI / 2, 1);
      var det = { m: mDet, lod: 'auto', scale: 1, flash: 0, scintTint: [0.42, 0.60, 0.92], scintAlpha: 0.55 };

      /* 回した後の受光面の中心と法線（+X向き）。
         元のシンチ上面（ローカル +Y 側）が回転後 +X を向く。 */
      var _c = [0, 0, 0];
      M.apply(mDet, scint.centroid[0], scint.centroid[1], scint.centroid[2], _c);
      var APER = {
        x: _c[0] + scint.half[1], y: _c[1], z: _c[2],
        hy: scint.half[0], hz: scint.half[2]      /* 回転で x半径↔y半径 が入れ替わる */
      };

      var mSrc = new Float32Array(16), mGrip = new Float32Array(16);
      var mDim = new Float32Array(16), mCapA = new Float32Array(16), mCapB = new Float32Array(16);
      var mWedge = new Float32Array(16), mRefWedge = new Float32Array(16);
      var IDENT = M.ident(new Float32Array(16));

      function srcX(rr) { return rr * CM; }
      function place() {
        var sx = srcX(r);
        M.trs(mSrc, sx, 0.12, 0, 0, 0, 0, 1);
        M.trs(mGrip, sx, 0.12, 0, 0, 0, 0, 1);
        /* 寸法線は受光面から線源まで */
        var len = sx - APER.x;
        M.trs(mDim, APER.x, BENCH_Y + 0.28, 0, 0, 0, 0, 1);
        mDim[0] = len; mDim[5] = 1; mDim[10] = 1;      /* X方向だけ伸ばす */
        M.trs(mCapA, APER.x, BENCH_Y + 0.28, 0, 0, 0, 0, 1);
        M.trs(mCapB, sx, BENCH_Y + 0.28, 0, 0, 0, 0, 1);
      }
      place();

      /* 立体角のくさび。線源を頂点、受光面を底面とする四角錐。
         毎フレーム作り直せないので、単位くさびをモデル行列で伸縮する。 */
      var wedgeRange = null, refWedgeRange = null;

      /* ── 粒子 ── */
      var CAP = GL.lowend ? 50 : 130;
      var pool = [], out = [];
      for (var i = 0; i < CAP; i++) pool.push({ alive: false });

      /* 等方バースト: 距離を変えても本数も向きも変えない。それが要点 */
      var BURST = [];
      (function () {
        var n = 40, ga = Math.PI * (3 - Math.sqrt(5));
        for (var k = 0; k < n; k++) {
          var y = 1 - (k / (n - 1)) * 2;
          var rad2 = Math.sqrt(Math.max(0, 1 - y * y));
          var th = ga * k;
          BURST.push([Math.cos(th) * rad2, y, Math.sin(th) * rad2]);
        }
      })();

      function spawn() {
        for (var j = 0; j < pool.length; j++) if (!pool[j].alive) { reset(pool[j]); return pool[j]; }
        return null;
      }
      function reset(p) {
        p.alive = true; p.dead = 0; p.counted = false;
        p.bg = rnd() < 0.14;
        if (p.bg) {
          var a = rnd() * Math.PI * 2, e = 0.3 + rnd() * 1.0, r0 = 2.6;
          p.x = APER.x + Math.cos(a) * Math.cos(e) * r0;
          p.y = Math.sin(e) * r0;
          p.z = Math.sin(a) * Math.cos(e) * r0;
          var dx = APER.x - p.x, dy = APER.y - p.y, dz = APER.z - p.z;
          var dl = Math.hypot(dx, dy, dz) || 1, sp = 1.9 + rnd() * 0.5;
          p.vx = dx / dl * sp; p.vy = dy / dl * sp; p.vz = dz / dl * sp;
          p.col = [0.55, 0.62, 0.78]; p.trail = 0.06;
        } else {
          /* 完全な等方のままだと、12cm では受光面に入るのが 1% 未満で
             「何も起きない」画面になってしまう。そこで半分は検出器側の
             一定の円錐（半頂角30°）へ向けて撃つ。円錐は距離によらず
             一定なので、そこに占める受光面の割合＝1/r² はそのまま残る。
             「どの向きにも同じだけ出ている」ことは、変化しない等方バースト
             （BURST）が受け持つ。 */
          var dx, dy, dz;
          if (rnd() < 0.5) {
            var ca = Math.cos(30 * Math.PI / 180);
            var cz = ca + (1 - ca) * rnd();               /* 円錐内で一様 */
            var sr = Math.sqrt(Math.max(0, 1 - cz * cz));
            var ph2 = rnd() * Math.PI * 2;
            dx = -cz; dy = sr * Math.cos(ph2); dz = sr * Math.sin(ph2);
          } else {
            var d = BURST[(rnd() * BURST.length) | 0];
            dx = d[0]; dy = d[1]; dz = d[2];
          }
          var sp2 = 2.4 + rnd() * 0.7;
          p.x = srcX(r); p.y = 0.12; p.z = 0;
          p.vx = dx * sp2; p.vy = dy * sp2; p.vz = dz * sp2;
          p.beta = rnd() < 0.6;
          p.col = p.beta ? [0.91, 0.31, 0.35] : [0.94, 0.72, 0.06];
          p.trail = 0.055;
          emitted++;
        }
      }

      /* ── HUD ── */
      var hud = document.getElementById('hud-distance');
      var ctl = document.getElementById('ctl-distance');
      var chartHost = document.getElementById('chart-distance2');
      var ro = {}, chart, sim, grp;
      function card(key, tkey, color) {
        var dv = E.h('div', { class: 'ro' }, hud);
        dv.style.setProperty('--roc', color);
        I.mark(E.h('p', { class: 'ro-h' }, dv), tkey);
        ro[key] = { v: E.h('p', { class: 'ro-v' }, dv), s: E.h('p', { class: 'ro-s' }, dv) };
      }
      card('r', 'd.card.r', '#f0b810');
      card('exp', 'card.exp', '#9dbcfb');
      card('rr', 'd.card.rr', '#55d8c4');
      card('hit', 'd.card.hit', '#ff7a80');
      hud.setAttribute('aria-live', 'polite');

      var yTop = D.rateAt(D.PARAMS.rMin) * 60 * 1.1;
      chart = E.Chart(chartHost, {
        w: 300, hgt: 205, margins: { l: 56, r: 12, t: 12, b: 46 },
        xRange: [0, 32], yRange: [0, yTop],
        xTicks: [0, 10, 20, 30], xLabel: T('d.chart.x'), yLabel: T('unit.perMin'),
        aria: T('d.chart.aria')
      });
      chart.drawIn(chart.curve(function (d) { return D.rateAt(d) * 60; },
        { color: '#9dbcfb', width: 2.4, from: 1.5 }).path, 1000);
      var hl = chart.hline(D.PARAMS.B * 60, { label: T('chart.bg') });
      /* 注記は背景線のラベルと重ならないよう、左寄せで高めに置く */
      var anno = chart.annotate(13, yTop * 0.36, T('d.chart.anno'), { anchor: 'start' });

      var row = E.h('div', { class: 'ctl-row' }, ctl);
      I.mark(E.h('span', { class: 'ctl-label' }, row), 'd.ctl.dist');
      grp = E.h('div', { class: 'ctl-group' }, row);
      D.PRESETS.forEach(function (d, i) {
        var b = E.h('button', { type: 'button', text: d + 'cm', 'aria-pressed': d === 12 ? 'true' : 'false' }, grp);
        b.addEventListener('click', function () { setR(d); });
      });
      sim = window.L2SIM(ctl, chart, {
        color: '#e85058',
        rateOf: function () { return D.rateAt(r); },
        xOf: function () { return r; },
        snapLabel: function () { var v = Math.round(r); return function () { return v + 'cm'; }; }
      });

      /* 言語切り替え: 軸名・基準線・注記・読み出しを引き直す */
      I.onChange(function () {
        chart.setLabels({ xLabel: T('d.chart.x'), yLabel: T('unit.perMin'), aria: T('d.chart.aria') });
        var lab = hl.querySelector('text');
        if (lab) lab.textContent = T('chart.bg');
        anno.textContent = T('d.chart.anno');
        readout(true);
      });

      var lastRO = 0;
      function readout(force) {
        var now = performance.now();
        if (!force && now - lastRO < 380) return;
        lastRO = now;
        ro.r.v.innerHTML = T('d.ro.r', Math.round(r));
        ro.r.s.textContent = T('d.ro.rSub', REF_R, (REF_R * REF_R / (r * r) * 100).toFixed(0));
        ro.exp.v.innerHTML = (D.rateAt(r) * 60).toFixed(0) + ' <small>' + T('unit.perMin') + '</small>';
        ro.exp.s.textContent = T('d.ro.expSub', (D.PARAMS.B * 60).toFixed(0));
        ro.rr.v.innerHTML = (D.signalAt(r) * r * r * 60).toFixed(0);
        ro.rr.s.textContent = T('d.ro.rrSub');
        ro.hit.v.innerHTML = T('d.ro.times', arrived);
        ro.hit.s.textContent = T('d.ro.hitSub', emitted);
      }

      /* 線源を動かすたびに書き換わるチップ。組み立て・言語切り替え・毎フレーム
         のいずれも同じ関数を通す（?static でも空にならない） */
      function rText() { return 'r = ' + Math.round(r) + ' cm'; }

      function setR(v) {
        goalR = Math.max(D.PARAMS.rMin, Math.min(D.PARAMS.rMax, Math.round(v)));
        emitted = 0; arrived = 0;
        pool.forEach(function (p) { p.alive = false; });
        [].forEach.call(grp.children, function (o, i) {
          o.setAttribute('aria-pressed', D.PRESETS[i] === goalR ? 'true' : 'false');
        });
        readout(true);
      }

      var acc = 0, gap = 0, tmp = [0, 0];

      return {
        azim: 0.10, elev: 0.28, fov: 0.62, fitPad: 1.06,
        azMin: -0.50, azMax: 0.50,

        /* 定規の全長に固定。線源に追従させると 1/r² の縮小が打ち消される */
        fitPoints: function () {
          var L = D.PARAMS.rMax * CM;
          /* 横倒しの検出器は −X 側へ張り出すので、左に余白を多めに取る */
          return [-1.5, BENCH_Y - 0.3, -1.0, L + 0.7, BENCH_Y - 0.3, 1.0,
            -1.5, 1.5, -1.0, L + 0.7, 1.5, 1.0];
        },

        objects: function () {
          var list = [
            { r: W.bench, c: [0.08, 0.11, 0.19] },
            { r: W.ruler, c: [0.82, 0.81, 0.72] },
            { r: W.pellet, m: mSrc, c: [0.54, 0.42, 0.29] },
            { r: W.pelletTop, m: mSrc, c: [0.66, 0.52, 0.37] },
            { r: W.grip, m: mGrip, c: [0.94, 0.72, 0.06] },
            { r: W.dimBar, m: mDim, c: [0.94, 0.72, 0.06] },
            { r: W.dimCap, m: mCapA, c: [0.94, 0.72, 0.06] },
            { r: W.dimCap, m: mCapB, c: [0.94, 0.72, 0.06] },
            { r: W.halo, m: mSrc, c: [0.94, 0.72, 0.06], alpha: 0.10, sortBias: -0.6 }
          ];
          W.ticks.forEach(function (t) { list.push({ r: t, c: [0.36, 0.38, 0.42] }); });
          return list;
        },

        detectors: function () { det.flash = flash; return [det]; },

        tracks: function () {
          out.length = 0;
          var j, p;
          /* 等方バースト。距離を変えても本数も向きも変わらない＝「同じだけ出ている」 */
          var sx = srcX(r);
          for (j = 0; j < BURST.length; j++) {
            var d = BURST[j];
            out.push({
              ax: sx + d[0] * 0.18, ay: 0.12 + d[1] * 0.18, az: d[2] * 0.18,
              bx: sx + d[0] * 0.44, by: 0.12 + d[1] * 0.44, bz: d[2] * 0.44,
              r: 0.94, g: 0.72, b: 0.06, a0: 0.05, a1: 0.30, dot: false
            });
          }
          for (j = 0; j < pool.length; j++) {
            p = pool[j];
            if (!p.alive) continue;
            var a = p.dead > 0 ? Math.max(0, p.dead / 0.2) : 1;
            out.push({
              ax: p.x - p.vx * p.trail, ay: p.y - p.vy * p.trail, az: p.z - p.vz * p.trail,
              bx: p.x, by: p.y, bz: p.z,
              r: p.col[0], g: p.col[1], b: p.col[2],
              a0: 0, a1: (p.bg ? 0.4 : 0.9) * a, dot: false
            });
          }
          return out;
        },

        chips: [
          { id: 'iso', text: function () { return T('d.chip.iso'); }, priority: 0, kind: 'hot', side: 'R',
            anchor: function () { return [srcX(r), 0.65, 0]; } },
          { id: 'r', text: rText, priority: 1, kind: 'warn', side: 'R',
            anchor: function () { return [(APER.x + srcX(r)) / 2, BENCH_Y + 0.4, 0]; } },
          { id: 'det', text: function () { return T('d.chip.det'); }, priority: 2, kind: 'cool', side: 'L',
            anchor: function () { return [APER.x, 0.35, 0]; } },
          { id: 'bg', text: function () { return T('d.chip.bg'); }, priority: 3, side: 'L',
            anchor: function () { return [APER.x + 0.6, 1.1, 0.7]; } }
        ],

        /* 線源をドラッグして動かす */
        hitTest: function (x, y) {
          if (!GL.project(srcX(r), 0.12, 0, tmp)) return false;
          return Math.hypot(x - tmp[0], y - tmp[1]) < 46;
        },
        onDrag: function (dx) {
          goalR = Math.max(D.PARAMS.rMin, Math.min(D.PARAMS.rMax, goalR + dx * 0.13));
          [].forEach.call(grp.children, function (o, i) {
            o.setAttribute('aria-pressed', D.PRESETS[i] === Math.round(goalR) ? 'true' : 'false');
          });
          readout();
        },

        step: function (dt) {
          if (Math.abs(goalR - r) > 1e-3) {
            r += (goalR - r) * (1 - Math.exp(-9 * dt));
            place();
          }

          acc += dt;
          var guard = 0;
          while (acc >= gap && guard++ < 60) {
            acc -= gap;
            gap = -Math.log(1 - rnd()) / 42;
            spawn();
          }

          for (var j = 0; j < pool.length; j++) {
            var p = pool[j];
            if (!p.alive) continue;
            if (p.dead > 0) { p.dead -= dt; if (p.dead <= 0) p.alive = false; continue; }
            var prevX = p.x;
            p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;

            /* 受光面（x = APER.x の縦面）を −X 向きに横切ったか。
               ここで 1/r² が幾何そのままで出る */
            if (!p.counted && prevX > APER.x && p.x <= APER.x
              && Math.abs(p.y - APER.y) < APER.hy && Math.abs(p.z - APER.z) < APER.hz) {
              p.counted = true; p.dead = 0.2; flash = 1;
              if (!p.bg) arrived++;
              readout();
              continue;
            }
            if (p.x < -1.2 || p.x > 12 || p.y < -0.6 || p.y > 3 || Math.abs(p.z) > 3) p.alive = false;
          }

          if (flash > 0) flash = Math.max(0, flash - dt * 3.4);
          GL.setChipText('r', rText());
          readout();
        },

        /* 定規の数字はオーバーレイのSVGで描く（3D文字は使わない） */
        onFrame2D: function (project, w, h) {
          if (!this._nums) {
            this._nums = [];
            var svg = GL.svg();
            for (var c = 0; c <= D.PARAMS.rMax; c += 5) {
              var t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
              t.setAttribute('fill', '#93a3c4');
              t.setAttribute('font-size', '10.5');
              t.setAttribute('text-anchor', 'middle');
              t.textContent = c;
              svg.appendChild(t);
              this._nums.push({ el: t, cm: c });
            }
          }
          var q = [0, 0];
          for (var i = 0; i < this._nums.length; i++) {
            var n = this._nums[i];
            if (project(n.cm * CM, BENCH_Y + 0.06, 0.78, q)) {
              n.el.setAttribute('x', q[0].toFixed(1));
              n.el.setAttribute('y', (q[1] + 12).toFixed(1));
              n.el.style.opacity = '1';
            } else n.el.style.opacity = '0';
          }
        },

        nudge: function (d) { setR(goalR + d); },
        measure: function () { sim.measure(); },

        staticFrame: function () {
          for (var j = 0; j < 22; j++) {
            var p = spawn();
            if (p) { var t = rnd() * 0.7; p.x += p.vx * t; p.y += p.vy * t; p.z += p.vz * t; }
          }
          readout(true);
        },
        onEnter: function () { readout(true); },
        onLeave: function () {
          if (this._nums) { this._nums.forEach(function (n) { n.el.remove(); }); this._nums = null; }
        }
      };
    }
  });
})();

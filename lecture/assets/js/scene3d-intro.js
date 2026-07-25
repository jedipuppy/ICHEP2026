/* ============================================================
 * scene3d-intro.js — 「はじめに」画面
 *
 * 見せたいこと（本文なしで伝えること）:
 *   検出器に粒子が入る → 中のプラスチックが光る → その光の大きさが
 *   ヒストグラムの1本になる。
 *
 * そのために、ヒットのたびに **3Dの発光点からヒストグラムの該当ビンへ
 * 線を1本走らせる**。この線がこの画面の全て。
 * ヒストグラムはステージの中（キャンバス上のSVG）に置く。レールに置くと
 * 座標系が分かれて線が引けないため。
 * ============================================================ */
(function () {
  'use strict';

  var E = window.ENGINE;
  var I = window.I18N, T = I.t;
  var H = window.PHYS2.histogram;
  var NS = 'http://www.w3.org/2000/svg';

  window.LECTURE.registerScene('s3-intro', {

    /* 手続きジオメトリ。全シーンぶんを1本のバッファに入れるので一度だけ呼ばれる */
    world: function (b) {
      /* 机は「浮いて見えない」ための小さな台に留める。
         大きく敷くと画面の下半分を占めてヒストグラムを圧迫する。 */
      return {
        pad: b.box(0, -0.74, 0, 1.15, 0.035, 1.35),
        padTop: b.box(0, -0.705, 0, 1.15, 0.006, 1.35)
      };
    },

    build: function (ctx, W) {
      var model = window.GL3.detModel();
      var scint = null, sipm = null, nano = null;
      model.groups.forEach(function (g) {
        if (g.id === 'scint') scint = g;
        if (g.id === 'sipm') sipm = g;
        if (g.id === 'nano') nano = g;
      });

      var rnd = window.GL3.seed ? E.mulberry32(window.GL3.seed) : Math.random;
      var IDENT = window.GL3.mat.ident(new Float32Array(16));

      /* ── 状態 ── */
      var speed = 1;
      var counts = new Int32Array(H.PARAMS.bins);
      var total = 0, elapsed = 0, yMax = 8;
      var binW = H.PARAMS.adcMax / H.PARAMS.bins;
      var flash = 0;
      var det = {
        m: IDENT, lod: 'auto', scale: 1, flash: 0,
        scintTint: [0.42, 0.60, 0.92], scintAlpha: 0.5
      };

      /* ── 粒子プール ── */
      var CAP = window.GL3.lowend ? 40 : 90;
      var pool = [];
      for (var i = 0; i < CAP; i++) pool.push({ alive: false });
      var out = [];

      /* シンチのAABB（世界座標＝モデル座標。検出器は単位行列） */
      var SC = {
        x: scint.centroid[0], y: scint.centroid[1], z: scint.centroid[2],
        hx: scint.half[0], hy: scint.half[1], hz: scint.half[2]
      };

      function spawn() {
        for (var j = 0; j < pool.length; j++) if (!pool[j].alive) { reset(pool[j]); return pool[j]; }
        return null;
      }
      function reset(p) {
        p.alive = true;
        p.muon = rnd() < H.visualMuonFrac;
        /* シンチのどこかを狙って落とす */
        var tx = SC.x + (rnd() - 0.5) * SC.hx * 1.6;
        var tz = SC.z + (rnd() - 0.5) * SC.hz * 1.6;
        if (p.muon) {
          /* ミュオンはほぼ真上から、速く、貫通する */
          var th = Math.acos(Math.pow(rnd(), 1 / 3)) * 0.55;   /* cos²θ 寄りの浅い角度 */
          var ph = rnd() * Math.PI * 2;
          var d = [Math.sin(th) * Math.cos(ph), -Math.cos(th), Math.sin(th) * Math.sin(ph)];
          var L = 3.4;
          p.x = tx - d[0] * L; p.y = SC.y - d[1] * L; p.z = tz - d[2] * L;
          p.vx = d[0] * 7.5; p.vy = d[1] * 7.5; p.vz = d[2] * 7.5;
          p.col = [0.62, 0.74, 0.99];
          p.trail = 0.09;
          p.stop = false;
        } else {
          /* γ線・β線は四方から来て、シンチで止まる */
          var a = rnd() * Math.PI * 2, e = 0.25 + rnd() * 1.1;
          var r0 = 3.0;
          p.x = tx + Math.cos(a) * Math.cos(e) * r0;
          p.y = SC.y + Math.sin(e) * r0;
          p.z = tz + Math.sin(a) * Math.cos(e) * r0;
          var dx = tx - p.x, dy = SC.y - p.y, dz = tz - p.z;
          var dl = Math.hypot(dx, dy, dz) || 1;
          var sp = 3.0 + rnd() * 1.0;
          p.vx = dx / dl * sp; p.vy = dy / dl * sp; p.vz = dz / dl * sp;
          p.col = rnd() < 0.5 ? [0.94, 0.72, 0.06] : [0.91, 0.31, 0.35];
          p.trail = 0.055;
          p.stop = true;
        }
        p.hit = false;
        p.fade = 0;
      }

      function inScint(p) {
        return Math.abs(p.x - SC.x) < SC.hx && Math.abs(p.y - SC.y) < SC.hy && Math.abs(p.z - SC.z) < SC.hz;
      }

      /* ── ヒストグラム（キャンバス上のSVG） ── */
      var svg = window.GL3.svg();
      var gHist = document.createElementNS(NS, 'g');
      var bars = [], bandRects = {}, axisG = null, connectors = [];
      var HL = { x: 0, y: 0, w: 0, h: 0, spark: false };

      function buildHist() {
        while (gHist.firstChild) gHist.removeChild(gHist.firstChild);
        bars = [];
        var bg = document.createElementNS(NS, 'rect');
        bg.setAttribute('rx', '10');
        bg.setAttribute('fill', 'rgba(11,17,32,.72)');
        gHist.appendChild(bg);
        gHist._bg = bg;

        ['gb', 'mu'].forEach(function (k) {
          var r = document.createElementNS(NS, 'rect');
          r.setAttribute('fill', H.BANDS[k].color);
          r.setAttribute('opacity', '.13');
          gHist.appendChild(r);
          bandRects[k] = r;
        });
        for (var i = 0; i < H.PARAMS.bins; i++) {
          var b = document.createElementNS(NS, 'rect');
          b.setAttribute('fill', '#7c88a4');
          gHist.appendChild(b);
          bars.push(b);
        }
        axisG = document.createElementNS(NS, 'g');
        gHist.appendChild(axisG);
        if (!gHist.parentNode) svg.appendChild(gHist);
      }

      function layoutHist() {
        /* 動き抑制・?static では setScene が onEnter より先に staticFrame を
           呼ぶので、ここに来た時点でまだ組み立てていないことがある。 */
        if (!gHist._bg) buildHist();
        var sz = window.GL3.size(), w = sz[0], h = sz[1];
        HL.spark = h < 300 || w < 420;
        HL.h = HL.spark ? 34 : Math.max(96, Math.min(h * 0.34, 190));
        HL.x = 10;
        HL.w = Math.max(60, w - 20);
        HL.y = h - HL.h - 8;
        gHist._bg.setAttribute('x', HL.x - 4);
        gHist._bg.setAttribute('y', HL.y - 4);
        gHist._bg.setAttribute('width', HL.w + 8);
        gHist._bg.setAttribute('height', HL.h + 8);

        ['gb', 'mu'].forEach(function (k) {
          var band = H.BANDS[k], r = bandRects[k];
          r.setAttribute('x', bx(band.lo));
          r.setAttribute('y', HL.y);
          r.setAttribute('width', Math.max(0, bx(band.hi) - bx(band.lo)));
          r.setAttribute('height', HL.h);
        });

        while (axisG.firstChild) axisG.removeChild(axisG.firstChild);
        if (!HL.spark) {
          [0, 200, 400, 600, 800, 1000].forEach(function (v) {
            var t = document.createElementNS(NS, 'text');
            t.setAttribute('x', bx(v)); t.setAttribute('y', HL.y + HL.h + 12);
            t.setAttribute('text-anchor', 'middle');
            t.setAttribute('fill', '#8fa2c8'); t.setAttribute('font-size', '10');
            t.textContent = v;
            axisG.appendChild(t);
          });
          [[T('i.band.gb'), H.BANDS.gb, '#f0b810'], [T('i.band.mu'), H.BANDS.mu, '#9dbcfb']].forEach(function (d) {
            var t = document.createElementNS(NS, 'text');
            t.setAttribute('x', (bx(d[1].lo) + bx(d[1].hi)) / 2);
            t.setAttribute('y', HL.y + 13);
            t.setAttribute('text-anchor', 'middle');
            t.setAttribute('fill', d[2]); t.setAttribute('font-size', '11');
            t.setAttribute('font-weight', '600');
            t.textContent = d[0];
            axisG.appendChild(t);
          });
          var lab = document.createElementNS(NS, 'text');
          lab.setAttribute('x', HL.x + HL.w); lab.setAttribute('y', HL.y - 6);
          lab.setAttribute('text-anchor', 'end');
          lab.setAttribute('fill', '#8fa2c8'); lab.setAttribute('font-size', '10.5');
          lab.textContent = T('i.axis');
          axisG.appendChild(lab);
        }
        paint();
      }
      function bx(adc) { return HL.x + adc / H.PARAMS.adcMax * HL.w; }

      function paint() {
        var bw = HL.w / H.PARAMS.bins;
        for (var i = 0; i < H.PARAMS.bins; i++) {
          var v = counts[i] / yMax;
          if (v > 1) v = 1;
          var hh = v * (HL.h - (HL.spark ? 2 : 16));
          var b = bars[i];
          b.setAttribute('x', (HL.x + i * bw).toFixed(2));
          b.setAttribute('y', (HL.y + HL.h - hh).toFixed(2));
          b.setAttribute('width', Math.max(bw - 0.6, 0.6).toFixed(2));
          b.setAttribute('height', hh.toFixed(2));
          var c = (i + 0.5) * binW;
          b.setAttribute('fill',
            (c >= H.BANDS.gb.lo && c <= H.BANDS.gb.hi) ? '#f0b810'
              : (c >= H.BANDS.mu.lo && c <= H.BANDS.mu.hi) ? '#9dbcfb' : '#6b7794');
        }
      }

      /* 発光点 → ビン への連結線。これがこの画面の主役 */
      function addConnector(adc, sx, sy) {
        if (window.ENGINE.REDUCED) return;
        var bin = Math.min(H.PARAMS.bins - 1, Math.floor(adc / binW));
        var bw = HL.w / H.PARAMS.bins;
        var tx = HL.x + (bin + 0.5) * bw;
        var v = Math.min(counts[bin] / yMax, 1);
        var ty = HL.y + HL.h - v * (HL.h - (HL.spark ? 2 : 16));
        var p = document.createElementNS(NS, 'path');
        p.setAttribute('fill', 'none');
        p.setAttribute('stroke', adc < 250 ? '#f0b810' : '#9dbcfb');
        p.setAttribute('stroke-width', '1.6');
        p.setAttribute('stroke-linecap', 'round');
        var midY = (sy + ty) / 2;
        p.setAttribute('d', 'M' + sx.toFixed(1) + ',' + sy.toFixed(1) +
          'C' + sx.toFixed(1) + ',' + midY.toFixed(1) + ' ' +
          tx.toFixed(1) + ',' + midY.toFixed(1) + ' ' +
          tx.toFixed(1) + ',' + ty.toFixed(1));
        svg.appendChild(p);
        connectors.push({ el: p, t: 0.42 });
      }

      /* ── HUD ── */
      var hud = document.getElementById('hud-intro');
      var ctl = document.getElementById('ctl-intro');
      var ro = {};
      function card(key, tkey, color) {
        var d = E.h('div', { class: 'ro' }, hud);
        d.style.setProperty('--roc', color);
        I.mark(E.h('p', { class: 'ro-h' }, d), tkey);
        ro[key] = { v: E.h('p', { class: 'ro-v' }, d), s: E.h('p', { class: 'ro-s' }, d) };
      }
      if (!hud.dataset.built) {
        hud.dataset.built = '1';
        card('total', 'i.card.total', '#ffffff');
        card('gb', 'i.card.gb', '#f0b810');
        card('mu', 'i.card.mu', '#9dbcfb');
        card('err', 'i.card.err', '#55d8c4');
        hud.setAttribute('aria-live', 'polite');

        var row = E.h('div', { class: 'ctl-row' }, ctl);
        I.mark(E.h('span', { class: 'ctl-label' }, row), 'i.ctl.speed');
        var grp = E.h('div', { class: 'ctl-group' }, row);
        [1, 8, 40].forEach(function (s) {
          var b = E.h('button', { type: 'button', text: '×' + s, 'aria-pressed': s === 1 ? 'true' : 'false' }, grp);
          b.addEventListener('click', function () {
            speed = s;
            [].forEach.call(grp.children, function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
          });
        });
        var rst = I.mark(E.h('button', { class: 'btn-ghost', type: 'button' }, row), 'i.ctl.reset');
        rst.addEventListener('click', function () {
          counts.fill(0); total = 0; elapsed = 0; yMax = 8;
          pool.forEach(function (p) { p.alive = false; });
          paint(); readout(true);
        });
      }

      /* 言語切り替え: カードの見出しは data-i18n が貼り替える。
         ヒストグラムの軸文字と読み出しはここで引き直す。 */
      I.onChange(function () {
        layoutHist();
        readout(true);
      });

      var lastRO = 0;
      function readout(force) {
        var now = performance.now();
        if (!force && now - lastRO < 400) return;
        lastRO = now;
        var gbN = bandCount(H.BANDS.gb), muN = bandCount(H.BANDS.mu);
        ro.total.v.innerHTML = T('i.ro.count', I.num(total));
        ro.total.s.textContent = T('i.ro.elapsed', Math.floor(elapsed / 60), Math.floor(elapsed % 60));
        ro.gb.v.innerHTML = T('i.ro.count', I.num(gbN));
        ro.gb.s.textContent = T('i.ro.gbSub');
        ro.mu.v.innerHTML = T('i.ro.count', I.num(muN));
        ro.mu.s.textContent = T('i.ro.muSub');
        ro.err.v.innerHTML = total ? '±' + (100 / Math.sqrt(total)).toFixed(1) + ' <small>%</small>' : '—';
        ro.err.s.textContent = total >= 10000 ? T('i.ro.errBig') : T('i.ro.errSub');
      }
      function bandCount(band) {
        var n = 0;
        for (var i = 0; i < H.PARAMS.bins; i++) {
          var c = (i + 0.5) * binW;
          if (c >= band.lo && c <= band.hi) n += counts[i];
        }
        return n;
      }

      function addEvent(sx, sy) {
        var adc = H.sampleADC(rnd, E.gauss);
        var bin = Math.min(H.PARAMS.bins - 1, Math.floor(adc / binW));
        counts[bin]++; total++;
        if (counts[bin] > yMax) { yMax = Math.ceil(counts[bin] * 1.3); }
        if (sx != null) addConnector(adc, sx, sy);
        return adc;
      }

      var acc = 0, gap = 0, projTmp = [0, 0];

      /* ── シーン本体 ── */
      var scene = {
        azim: 0.85, elev: 0.40, fov: 0.62, fitPad: 1.10,

        /* 検出器の外形（x±0.82 / y −0.63〜0.51 / z±1.0）に少し余白を足したもの */
        fitPoints: function () {
          return [
            -0.95, -0.72, -1.15, 0.95, -0.72, -1.15, -0.95, 0.62, -1.15, 0.95, 0.62, -1.15,
            -0.95, -0.72, 1.15, 0.95, -0.72, 1.15, -0.95, 0.62, 1.15, 0.95, 0.62, 1.15
          ];
        },

        /* ヒストグラムの帯ぶん、下に場所を空ける */
        fitInset: function () { return [8, HL.h + 22]; },

        objects: function () {
          return [
            { r: W.pad, c: [0.055, 0.075, 0.135] },
            { r: W.padTop, c: [0.10, 0.13, 0.21] }
          ];
        },

        detectors: function () {
          det.flash = flash;
          return [det];
        },

        tracks: function () {
          out.length = 0;
          for (var j = 0; j < pool.length; j++) {
            var p = pool[j];
            if (!p.alive) continue;
            var a = p.fade > 0 ? Math.max(0, p.fade / 0.25) : 1;
            out.push({
              ax: p.x - p.vx * p.trail, ay: p.y - p.vy * p.trail, az: p.z - p.vz * p.trail,
              bx: p.x, by: p.y, bz: p.z,
              r: p.col[0], g: p.col[1], b: p.col[2],
              a0: 0, a1: 0.95 * a, dot: !p.muon
            });
          }
          return out;
        },

        chips: [
          { id: 'scint', text: function () { return T('i.chip.scint'); }, priority: 0, kind: 'cool', side: 'R', anchor: function () { return scint.anchor; } },
          { id: 'sipm', text: function () { return T('i.chip.sipm'); }, priority: 1, side: 'L', anchor: function () { return sipm.anchor; } },
          { id: 'nano', text: function () { return T('i.chip.nano'); }, priority: 2, side: 'L', anchor: function () { return nano.anchor; } }
        ],

        step: function (dt) {
          var sdt = dt * speed;
          elapsed += sdt;

          /* 到来は指数分布（＝ポアソン）。まとまって来たり空いたりするのが自然 */
          acc += sdt;
          var guard = 0;
          while (acc >= gap && guard++ < 60) {
            acc -= gap;
            /* 実機のレートそのままだと画面に粒子が居ない時間ができて
               「止まっている」ように見える。見せる用に頻度だけ上げる。
               到来が指数分布であること（＝ポアソン）は保っている。 */
            gap = -Math.log(1 - rnd()) / (H.PARAMS.baseRate * 4);
            spawn();
          }

          for (var j = 0; j < pool.length; j++) {
            var p = pool[j];
            if (!p.alive) continue;
            if (p.fade > 0) { p.fade -= dt; if (p.fade <= 0) p.alive = false; continue; }
            var wasIn = inScint(p);
            p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
            if (!p.hit && !wasIn && inScint(p)) {
              p.hit = true;
              flash = 1;
              /* 発光点を画面座標に投影して、ヒストグラムへ線を引く */
              var sx = null, sy = null;
              if (window.GL3.project(p.x, p.y, p.z, projTmp)) { sx = projTmp[0]; sy = projTmp[1]; }
              addEvent(sx, sy);
              paint();
              readout();
              if (p.stop) { p.fade = 0.25; continue; }
            }
            if (Math.abs(p.x) > 4 || Math.abs(p.z) > 4 || p.y < -1.6 || p.y > 4) p.alive = false;
          }

          if (flash > 0) flash = Math.max(0, flash - dt * 3.2);

          for (var k = connectors.length - 1; k >= 0; k--) {
            var c = connectors[k];
            c.t -= dt;
            if (c.t <= 0) { c.el.remove(); connectors.splice(k, 1); }
            else c.el.setAttribute('opacity', Math.min(1, c.t / 0.42 * 1.6).toFixed(2));
          }
          readout();
        },

        /* ?static のとき: 10分ぶんの形をいきなり作る（空のシーンはバグに見える） */
        staticFrame: function () {
          for (var k = 0; k < 900; k++) addEvent(null, null);
          elapsed = 600;
          for (var j = 0; j < 14; j++) { var p = spawn(); if (p) { p.x += p.vx * 0.25; p.y += p.vy * 0.25; p.z += p.vz * 0.25; } }
          layoutHist(); paint(); readout(true);
        },

        onResize: layoutHist,

        onEnter: function () {
          buildHist();
          layoutHist();
          readout(true);
        },
        onLeave: function () {
          connectors.forEach(function (c) { c.el.remove(); });
          connectors.length = 0;
          if (gHist.parentNode) gHist.parentNode.removeChild(gHist);
        }
      };
      return scene;
    }
  });
})();

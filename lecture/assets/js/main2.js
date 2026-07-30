/* ============================================================
 * main2.js — 起動とつなぎ込み
 *
 *   ・WebGL を1つだけ立ち上げ、単一キャンバスを画面間で付け替える
 *   ・手続きジオメトリは全シーンぶんを1本のバッファにまとめて一度だけ作る
 *   ・見えている画面のシーンだけ動かす
 *   ・初回だけ「ドラッグで回せます」を出す（sessionStorage で記憶）
 *   ・WebGL が無いとき・画面が小さすぎるときの逃げ道
 * ============================================================ */
(function () {
  'use strict';

  var E = window.ENGINE;
  var REG = window.LECTURE.registry;
  var built = {};          /* 画面ID → シーン実体 */
  var worlds = {};         /* シーン名 → 手続きジオメトリのハンドル */
  var glOK = false;
  var currentScene = null;

  /* 画面ID → シーン名 */
  function sceneName(panel) { return panel.getAttribute('data-scene'); }

  /* ---------- 測定シミュレータ（レール下段） ----------
     ENGINE.Sim は legacy/lecture.html 向けに条件ボタン列まで作ってしまうが、
     lecture2 では条件はシーン側のボタン（階・角度・枚数・距離）が持つ。
     ここでは「測定時間 → 測る → 点が増える」だけに絞った版を作る。
     カウントは必ずポアソン、エラーバーは √N ÷ 測定時間。

     opts = { color, rateOf():cps, xOf():number, snapLabel():function }
     snapLabel は「測ったときの条件」を、あとから何語でも書き出せる
     関数として返す（言語を切り替えてもログが混ざらない）。
     シーンは build() の中でだけ呼ぶ（main2 の起動後に走るので安全）。 */
  var I = window.I18N;
  var DURATIONS = [
    { key: 'sim.dur.10', min: 10 }, { key: 'sim.dur.60', min: 60 }, { key: 'sim.dur.night', min: 600 }
  ];

  window.L2SIM = function (host, chart, opts) {
    var di = 0, busy = false;
    var logKind = 'hint';     /* 'hint' | 'cleared' | 'result' */
    var res = null;           /* 直近の測定。言語が変わったら刷り直す */

    var row = E.h('div', { class: 'ctl-row' }, host);
    I.mark(E.h('span', { class: 'ctl-label' }, row), 'sim.label');
    var grp = E.h('div', { class: 'ctl-group' }, row);
    var btns = DURATIONS.map(function (d, i) {
      var b = E.h('button', { type: 'button', 'aria-pressed': i === 0 ? 'true' : 'false' }, grp);
      I.mark(b, d.key);
      b.addEventListener('click', function () {
        di = i;
        btns.forEach(function (o, j) { o.setAttribute('aria-pressed', i === j ? 'true' : 'false'); });
      });
      return b;
    });
    var go = I.mark(E.h('button', { class: 'btn-main', type: 'button' }, row), 'sim.go');
    var clr = I.mark(E.h('button', { class: 'btn-ghost', type: 'button' }, row), 'sim.clear');
    var meter = E.h('div', { class: 'meter' }, host);
    var bar = E.h('i', {}, meter);
    var log = E.h('p', { class: 'simlog' }, host);
    log.setAttribute('aria-live', 'polite');

    function paintLog() {
      if (logKind === 'result' && res) {
        log.innerHTML = T('sim.result', res.label(), T(DURATIONS[res.di].key),
          I.num(res.n), res.rate, res.err);
      } else {
        log.textContent = T(logKind === 'cleared' ? 'sim.cleared' : 'sim.hint');
      }
    }
    paintLog();
    I.onChange(paintLog);

    function land() {
      var mins = DURATIONS[di].min;
      var N = E.poisson(opts.rateOf() * 60 * mins);
      var rate = N / mins, err = Math.sqrt(N) / mins;
      chart.dimPoints();
      chart.point(opts.xOf(), rate, err, { color: opts.color });
      logKind = 'result';
      res = { label: opts.snapLabel(), di: di, n: N, rate: rate.toFixed(1), err: err.toFixed(1) };
      paintLog();
      busy = false; go.disabled = false; bar.style.width = '0%';
    }
    function measure() {
      if (busy) return;
      if (E.REDUCED) { land(); return; }
      busy = true; go.disabled = true;
      var t0 = performance.now(), id = 'l2sim' + Math.random();
      E.Ticker.add(id, function (dt, now) {
        var p = Math.min((now - t0) / 900, 1);
        bar.style.width = (p * 100).toFixed(1) + '%';
        if (p >= 1) { E.Ticker.remove(id); land(); }
      });
    }
    go.addEventListener('click', measure);
    clr.addEventListener('click', function () {
      chart.clearPoints();
      logKind = 'cleared'; res = null;
      paintLog();
    });
    return { measure: measure };
  };

  /* ---------- 極小画面のガード ----------
     入りきらないぶんはステージが吸収する設計だが、それでも足りない
     ときは段階的に諦める。クリップされた画面より正直な案内の方がまし。 */
  function guard() {
    var deck = document.getElementById('deck');
    if (!deck) return;
    var root = document.documentElement;
    /* too-small 中は deck が display:none で高さ 0 に測れてしまい、
       一度出ると二度と戻れない。復帰だけは窓の高さからの概算
       （ヘッダー+ナビの最大 120px を引く）で判定し、外れたら実寸で測り直す。 */
    if (root.classList.contains('too-small')) {
      if (window.innerHeight - 120 < 140 || root.clientWidth < 280) return;
      root.classList.remove('too-small');
    }
    var h = deck.clientHeight, w = root.clientWidth;
    root.classList.toggle('too-small', h < 140 || w < 280);
    root.classList.toggle('tiny', h >= 140 && h < 200);
  }

  /* ---------- 初回ヒント ----------
     「見たかどうか」は文言ではなく画面IDで覚える（言語を変えても再掲しない）。 */
  function hint(stage, id, tkey) {
    if (window.ENGINE.REDUCED) return;
    var key = 'l2hint';
    var seen = {};
    try { seen = JSON.parse(sessionStorage.getItem(key) || '{}'); } catch (e) { seen = {}; }
    if (seen[id]) return;
    var el = E.h('div', { class: 'hintchip' }, stage);
    I.mark(el, tkey);
    setTimeout(function () { el.classList.add('on'); }, 900);
    var kill = function () {
      el.classList.remove('on');
      setTimeout(function () { if (el.parentNode) el.remove(); }, 600);
      seen[id] = 1;
      try { sessionStorage.setItem(key, JSON.stringify(seen)); } catch (e) { /* file:// では失敗しうる */ }
      window.__G3_HINT = null;
    };
    window.__G3_HINT = kill;
    setTimeout(function () { if (el.parentNode) kill(); }, 7000);
  }

  var HINTS = {
    's-cosmic': 'hint.cosmic',
    's-intro': 'hint.intro',
    's-floors': 'hint.floors',
    's-zenith': 'hint.zenith',
    's-shield': 'hint.shield',
    's-distance': 'hint.distance'
  };

  /* ---------- WebGL が無いときのフォールバック ----------
     ① legacy/lecture.html の 2D SVG シーンを動的に読み込んで表示する
     ② それが駄目でも必ずリンクカードは出す（真っ白にはしない） */
  var FALLBACK_SRC = {
    's-intro': ['assets/js/scene-histogram.js', 'histogram'],
    's-floors': ['assets/js/scene-floors.js', 'floors'],
    's-zenith': ['assets/js/scene-zenith.js', 'zenith'],
    's-shield': ['assets/js/scene-shield.js', 'shield'],
    's-distance': ['assets/js/scene-distance.js', 'distance']
  };
  var MANUAL = {
    's-intro': 'legacy/lecture.html#intro', 's-floors': 'legacy/lecture.html#task-a',
    's-zenith': 'legacy/lecture.html#task-b', 's-shield': 'legacy/lecture.html#task-c',
    's-distance': 'legacy/lecture.html#task-d'
  };
  var loaded = {};

  function fallback(panel) {
    var box = panel.querySelector('.stage-fallback');
    if (!box || box.dataset.built) return;   /* 扉には .stage-fallback が無い */
    box.dataset.built = '1';

    var note = E.h('div', { class: 'gl-note' }, box);
    I.mark(E.h('p', {}, note), 'fb.note');
    I.mark(E.h('a', { href: MANUAL[panel.id] || 'legacy/lecture.html' }, note), 'fb.link');

    var spec = FALLBACK_SRC[panel.id];
    if (!spec) return;
    var run = function () {
      var f = window.LECTURE.registry[spec[1]];
      if (!f) return;
      var holder = E.h('div', {}, box);
      holder.style.cssText = 'position:absolute;inset:0;overflow:hidden';
      try { f(holder); note.style.display = 'none'; } catch (e) { holder.remove(); }
    };
    if (loaded[spec[0]]) { run(); return; }
    var s = document.createElement('script');
    s.src = spec[0];
    s.onload = function () { loaded[spec[0]] = 1; run(); };
    s.onerror = function () { /* リンクカードだけ残る */ };
    document.head.appendChild(s);
  }

  /* ---------- 画面の切り替え ---------- */
  function activate(id, panel) {
    guard();
    if (!glOK) { fallback(panel); return; }

    var name = sceneName(panel);
    var reg = name && REG[name];
    if (!reg || !reg.build) {
      /* シーンを持たない画面（扉）。前のシーンを手放して描画も止める。
         こうしないと扉の上で Enter/矢印が隠れたシーンを動かしてしまう。 */
      if (currentScene && currentScene.onLeave) currentScene.onLeave();
      currentScene = null;
      if (window.GL3) window.GL3.stop();
      return;
    }

    if (currentScene && currentScene.onLeave) currentScene.onLeave();

    if (!built[id]) built[id] = reg.build({ panel: panel }, worlds[name]);
    currentScene = built[id];

    var stage = panel.querySelector('.stage');
    window.GL3.attach(stage);
    window.GL3.setScene(currentScene);
    if (currentScene.onEnter) currentScene.onEnter();
    /* attach 直後はレイアウト未確定なので、確定後にもう一度測らせる */
    var sc = currentScene;
    requestAnimationFrame(function () {
      if (currentScene !== sc) return;   /* rAF までに別画面（扉など）へ移った */
      window.GL3.resize(true);
      if (sc.onResize) sc.onResize();
      window.GL3.redraw();
    });
    if (HINTS[id]) hint(stage, id, HINTS[id]);
  }

  function onResize() {
    guard();
    window.GL3 && window.GL3.resize(true);
    if (currentScene && currentScene.onResize) currentScene.onResize();
    if (window.GL3) window.GL3.redraw();
  }

  /* ---------- 起動 ---------- */
  function boot() {
    glOK = !!(window.GL3 && window.GL3.available() && window.GL3.boot());
    document.documentElement.classList.toggle('no-gl', !glOK);
    /* ?static / 動き抑制では扉カードのCSSアニメも止める（素の配置が静止画） */
    document.documentElement.classList.toggle('no-anim', !!E.REDUCED);

    if (glOK) {
      /* 全シーンの手続きジオメトリを1本のバッファへ */
      var b = window.GL3.meshBuilder();
      Object.keys(REG).forEach(function (name) {
        if (name.indexOf('s3-') !== 0) return;      /* legacy/lecture.html 側の登録は無視 */
        if (REG[name].world) worlds[name] = REG[name].world(b);
      });
      window.GL3.setWorld(b.upload());
      if (/[?&]perf/.test(location.search)) {
        var pb = E.h('div', { text: '…' }, document.body);
        pb.style.cssText = 'position:fixed;right:6px;top:6px;z-index:99;background:#000a;' +
          'color:#8f8;font:11px monospace;padding:3px 7px;border-radius:6px';
        window.GL3.perfBox(pb);
      }
    }

    /* 言語が変わったら、出ているチップを引き直して1枚描き直す。
       レールの読み出しは各シーンが自分で刷り直す。 */
    I.onChange(function () {
      if (!glOK || !window.GL3) return;
      window.GL3.refreshChips();
      window.GL3.redraw();
    });

    window.DECK.onChange(activate);
    window.DECK.init();

    window.addEventListener('resize', onResize);
    if ('ResizeObserver' in window) new ResizeObserver(onResize).observe(document.getElementById('deck'));
    document.addEventListener('visibilitychange', function () {
      if (!window.GL3) return;
      if (document.hidden) window.GL3.stop(); else window.GL3.start();
    });

    /* 矢印キーは各シーンの主パラメータ。deck2 が Shift 付きを画面送りに使う */
    window.addEventListener('keydown', function (e) {
      if (e.shiftKey || !currentScene) return;
      var t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
      if (e.key === 'ArrowLeft' && currentScene.nudge) currentScene.nudge(-1);
      else if (e.key === 'ArrowRight' && currentScene.nudge) currentScene.nudge(1);
      else if ((e.key === ' ' || e.key === 'Enter') && currentScene.measure) currentScene.measure();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

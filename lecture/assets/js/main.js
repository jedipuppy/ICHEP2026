/* ============================================================
 * main.js — 起動とつなぎ込み
 *
 *   ・シーンの遅延生成（タブを開いたときに初めて組み立てる）
 *   ・見えているシーンだけ動かす（IntersectionObserver + タブ状態）
 *   ・予想ゲート（PredictGate）: 全部の設問に答えるとロックが外れ、
 *     対応するチャートシーンの reveal() が呼ばれる
 *   ・ヒーローの流れ星
 *
 * シーン側は scene-*.js で LECTURE.registerScene() しておく。
 * ============================================================ */
(function () {
  'use strict';

  var E = window.ENGINE;
  var registry = window.LECTURE.registry;   /* data-scene 名 → factory（engine.js が用意） */
  var built = window.LECTURE.built;         /* data-scene 名 → インスタンス */

  /* ---------- 予想ゲートの答え合わせ文 ----------
     「不正解」とは言わない。予想と違ったときは、なぜかを考える方へ促す。 */
  var GATES = {
    a: {
      truth: ['down', 'curve'],
      actual: '実際は、<b>下の階に行くほど減っていきます</b>。上の階から下の階までのコンクリートを通り抜けられたミュオンだけが届くからです。ただし減り方は一定ではなく、<b>下に行くほど差は小さく</b>なります（弱いミュオンから先にいなくなるため）。'
    },
    b: {
      truth: ['down', 'nonzero'],
      actual: '実際は、<b>傾けるほど減ります</b>。斜めから来るミュオンほど厚い大気を通ってくるからです。減り方はおおよそ <b>cos²θ</b>（真上に近いほど差が小さく、真横に近いほど差が大きい）。真横でも完全な0にはならず、わずかに残ります。'
    },
    c: {
      truth: ['down', 'plateau'],
      actual: '実際は、<b>1枚目で大きく減り、そのあとは減りにくくなります</b>。β線は数mmのアルミでほぼ止まるので最初の1〜2枚で消えてしまい、残るのは透過力の強いγ線。γ線はアルミではほとんど減らないので、そこから先はゆるやかにしか下がりません。さらに厚く・重い材質にしていけば、最後は<b>バックグラウンド</b>（線源がなくても常にある自然放射線）で下げ止まります。'
    },
    d: {
      truth: ['quarter', 'floor'],
      actual: '実際は、線源由来の成分は距離の2乗に反比例して減ります（<b>距離2倍で4分の1</b>）。放射線が球面状に広がり、球の表面積が距離の2乗で増えるからです。ただし遠くではバックグラウンドが残るので、<b>0にはならず一定値に近づき</b>ます。'
    }
  };

  function initGates() {
    Object.keys(GATES).forEach(function (key) {
      var gate = document.querySelector('.gate[data-gate="' + key + '"]');
      var lock = document.querySelector('.lock[data-lock="' + key + '"]');
      if (!gate || !lock) return;

      var rows = [].slice.call(gate.querySelectorAll('.gate-row'));
      var answers = new Array(rows.length).fill(null);

      rows.forEach(function (row, ri) {
        var btns = [].slice.call(row.querySelectorAll('button'));
        btns.forEach(function (b) {
          b.setAttribute('aria-pressed', 'false');
          b.addEventListener('click', function () {
            btns.forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
            row.classList.add('answered');
            answers[ri] = { val: b.getAttribute('data-val'), label: b.textContent.trim() };
            if (answers.every(Boolean)) open();
          });
        });
      });

      function open() {
        var box = lock.querySelector('.verdict');
        var g = GATES[key];
        var matched = answers.every(function (a, i) { return !g.truth[i] || a.val === g.truth[i]; });
        box.innerHTML =
          '<p class="v-you">あなたの予想 — <b>' +
          answers.map(function (a) { return a.label; }).join('</b> ／ <b>') + '</b></p>' +
          '<p>' + g.actual + '</p>' +
          '<p style="margin-top:.5rem;font-size:.9rem;color:var(--muted)">' +
          (matched
            ? '予想と同じ傾向です。<b>なぜ</b>そうなるのかを、下のシミュレーションと実際の測定で確かめてみましょう。'
            : '予想とは違う結果です。ここが探究のいちばん面白いところ。<b>どこが違ったのか</b>を下のシミュレーションで確かめて、考察に書いてみましょう。') +
          '</p>';
        var reset = E.h('button', { class: 'v-reset', type: 'button', text: 'もう一度、予想からやり直す' }, box);
        reset.addEventListener('click', function () {
          lock.classList.remove('open');
          box.hidden = true;
          answers = new Array(rows.length).fill(null);
          rows.forEach(function (row) {
            row.classList.remove('answered');
            [].forEach.call(row.querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', 'false'); });
          });
          gate.scrollIntoView({ behavior: E.REDUCED ? 'auto' : 'smooth', block: 'center' });
        });
        box.hidden = false;
        lock.classList.add('open');

        /* ロック内のチャートシーンを生成して結果を描く */
        var host = lock.querySelector('.scene[data-scene]');
        if (host) {
          var name = host.getAttribute('data-scene');
          ensure(name, host);
          var inst = built[name];
          if (inst && inst.reveal) inst.reveal();
          if (inst && inst.start && !E.REDUCED) inst.start();
        }
      }
    });
  }

  /* ---------- シーンの生成 / 開始 / 停止 ---------- */
  function ensure(name, host) {
    if (built[name] || !registry[name]) return built[name];
    built[name] = registry[name](host) || {};
    return built[name];
  }

  function buildPanel(panelId) {
    var panel = document.getElementById(panelId);
    if (!panel) return;
    [].forEach.call(panel.querySelectorAll('.scene[data-scene]'), function (host) {
      /* ロックされたままのチャートは、ゲートが開くまで作らない */
      var lock = host.closest('.lock');
      if (lock && !lock.classList.contains('open')) return;
      ensure(host.getAttribute('data-scene'), host);
    });
  }

  function visibleScenes() {
    var id = window.TABS.current();
    var panel = document.getElementById(id);
    var names = {};
    if (panel) {
      [].forEach.call(panel.querySelectorAll('.scene[data-scene]'), function (host) {
        names[host.getAttribute('data-scene')] = host;
      });
    }
    return names;
  }

  var onScreen = {};
  var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      var name = en.target.getAttribute('data-scene');
      onScreen[name] = en.isIntersecting;
      sync();
    });
  }, { threshold: .04 }) : null;

  function sync() {
    var vis = visibleScenes();
    Object.keys(built).forEach(function (name) {
      var inst = built[name];
      if (!inst) return;
      var active = !!vis[name] && (onScreen[name] !== false);
      if (active && inst.start) inst.start();
      else if (!active && inst.stop) inst.stop();
    });
  }

  /* ---------- ヒーローの流れ星 ----------
     宇宙線が降り注いでいる、という雰囲気だけの装飾。 */
  function heroArt(host, seed) {
    var svg = E.el('svg', { viewBox: '0 0 1200 400', preserveAspectRatio: 'xMidYMid slice' }, host);
    svg.style.width = '100%'; svg.style.height = '100%';
    var rnd = E.mulberry32(seed);
    var field = E.ParticleField(svg, {
      max: E.REDUCED ? 14 : 30,
      make: function (g) {
        return E.el('line', {
          stroke: ['#9dbcfb', '#e85058', '#f0b810', '#ffffff'][Math.floor(rnd() * 4)],
          'stroke-width': (.8 + rnd() * 1.2).toFixed(2), 'stroke-linecap': 'round'
        }, g);
      },
      reset: function (p) {
        p.x = rnd() * 1400 - 120; p.y = -30 - rnd() * 120;
        p.vx = 40 + rnd() * 60; p.vy = 320 + rnd() * 420;
        p.len = 34 + rnd() * 60; p.op = .22 + rnd() * .5;
      },
      step: function (p, dt) {
        p.x += p.vx * dt; p.y += p.vy * dt;
        var k = p.len / Math.hypot(p.vx, p.vy);
        p.node.setAttribute('x1', p.x.toFixed(1)); p.node.setAttribute('y1', p.y.toFixed(1));
        p.node.setAttribute('x2', (p.x - p.vx * k).toFixed(1)); p.node.setAttribute('y2', (p.y - p.vy * k).toFixed(1));
        p.node.setAttribute('opacity', p.op);
        return p.y < 470;
      }
    });
    if (E.REDUCED) {
      for (var i = 0; i < 14; i++) {
        var p = field.spawn();
        if (p) { p.y = rnd() * 400; p.x = rnd() * 1200; field.tick(0); }
      }
      return { start: function () {}, stop: function () {} };
    }
    var acc = 0, id = 'hero' + seed;
    return {
      start: function () {
        if (E.Ticker.has(id)) return;
        E.Ticker.add(id, function (dt) {
          acc += dt;
          while (acc > .12) { field.spawn(); acc -= .12; }
          field.tick(dt);
        });
      },
      stop: function () { E.Ticker.remove(id); }
    };
  }

  /* ---------- 起動 ---------- */
  function boot() {
    initGates();

    var heroes = {};
    [['hero-art', 11], ['hero-art-a', 22], ['hero-art-b', 33], ['hero-art-c', 44], ['hero-art-d', 55]]
      .forEach(function (pair) {
        var node = document.getElementById(pair[0]);
        if (node) heroes[node.closest('.panel').id] = heroArt(node, pair[1]);
      });

    window.TABS.onChange(function (id) {
      buildPanel(id);
      Object.keys(heroes).forEach(function (pid) {
        if (pid === id) heroes[pid].start(); else heroes[pid].stop();
      });
      /* 新しく生えたシーンを監視対象に */
      if (io) {
        [].forEach.call(document.querySelectorAll('.scene[data-scene]'), function (host) {
          if (!host.dataset.observed) { host.dataset.observed = '1'; io.observe(host); }
        });
      }
      sync();
    });

    window.TABS.init();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

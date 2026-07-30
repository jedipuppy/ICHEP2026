/* ============================================================
 * deck2.js — 9画面（扉＋宇宙線・しくみ・信号処理・はじめに＋課題A〜D）の切り替え
 *
 *   ・WAI-ARIA tabs パターン（ロービング tabindex、←/→、Home/End）
 *   ・ハッシュでディープリンク（#s-floors など）
 *   ・キー: Shift+←/→ で画面送り、0〜8 でジャンプ（0=扉）
 *   ・スクロールを起こしうるキー（Space / PageDown / 矢印）は握りつぶす
 *
 * 画面が切り替わったことは onChange で main2.js に伝える。
 * ============================================================ */
(function () {
  'use strict';

  var tabs = [].slice.call(document.querySelectorAll('.deckn [role="tab"]'));
  var panels = tabs.map(function (t) { return document.getElementById(t.getAttribute('aria-controls')); });
  var titleEl = document.getElementById('screen-title');
  var manualEl = document.getElementById('manual-link');
  var listeners = [];
  var current = null;

  /* 画面ID → 読み物版のアンカー */
  var MANUAL = {
    's-cover': 'legacy/lecture.html#intro-choose',
    's-cosmic': 'legacy/lecture.html#intro',
    's-det': 'legacy/lecture.html#intro-setup',
    's-sig': 'legacy/lecture.html#intro-histo',
    's-intro': 'legacy/lecture.html#intro',
    's-floors': 'legacy/lecture.html#task-a',
    's-zenith': 'legacy/lecture.html#task-b',
    's-shield': 'legacy/lecture.html#task-c',
    's-distance': 'legacy/lecture.html#task-d'
  };

  function indexOf(id) {
    for (var i = 0; i < panels.length; i++) if (panels[i].id === id) return i;
    return -1;
  }

  /* 見出しはタブの名前をそのまま映す。タブ側は data-i18n で貼り替わるので、
     言語が変わったらここも引き直す。 */
  function retitle() {
    var i = indexOf(current);
    if (i < 0 || !titleEl) return;
    var label = tabs[i].querySelector('span');
    titleEl.textContent = label ? label.textContent : '';
  }
  if (window.I18N) window.I18N.onChange(retitle);

  function show(id, opt) {
    opt = opt || {};
    var idx = indexOf(id);
    if (idx < 0) return;
    if (current === id) { if (opt.focusTab) tabs[idx].focus(); return; }

    panels.forEach(function (p, i) {
      var on = i === idx;
      p.hidden = !on;
      p.classList.toggle('on', on);
      tabs[i].setAttribute('aria-selected', on ? 'true' : 'false');
      tabs[i].tabIndex = on ? 0 : -1;
    });
    current = id;

    retitle();
    if (manualEl && MANUAL[id]) manualEl.href = MANUAL[id];
    if (opt.focusTab) tabs[idx].focus();
    listeners.forEach(function (fn) { fn(id, panels[idx]); });
  }

  function step(d) {
    var i = indexOf(current);
    if (i < 0) return;
    var j = (i + d + tabs.length) % tabs.length;
    go(panels[j].id, { focusTab: false });
  }

  function go(id, opt) {
    if (indexOf(id) < 0) return;
    history.replaceState(null, '', '#' + id);
    show(id, opt);
  }

  /* 扉のカード・CTA（[data-go] を持つボタン）から画面へ */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-go]');
    if (b) go(b.getAttribute('data-go'));
  });

  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () { go(tab.getAttribute('aria-controls')); });
    tab.addEventListener('keydown', function (e) {
      var d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      var j = d != null ? (i + d + tabs.length) % tabs.length
        : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : -1;
      if (j < 0) return;
      e.preventDefault();
      go(panels[j].id, { focusTab: true });
    });
  });

  /* ページ全体のキー操作。
     矢印・Space・PageUp/Down はブラウザのスクロールを誘発するので、
     テキスト入力中でない限り必ず preventDefault する。 */
  var SCROLLKEYS = {
    ' ': 1, Spacebar: 1, PageUp: 1, PageDown: 1, Home: 1, End: 1,
    ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1
  };
  window.addEventListener('keydown', function (e) {
    var t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;

    if (e.key >= '0' && e.key <= '9') {
      var n = +e.key;                       /* 0=扉、以降はタブの並び順 */
      if (n < panels.length) { e.preventDefault(); go(panels[n].id); }
      return;
    }
    if (e.shiftKey && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      e.preventDefault();
      step(e.key === 'ArrowRight' ? 1 : -1);
      return;
    }
    if (SCROLLKEYS[e.key]) {
      /* 扉のボタンは Space で押せるようにそのまま通す */
      if (t && t.closest && t.closest('.cover-card, .cover-start')) return;
      /* 矢印は各シーンの主パラメータに使う（main2 が拾う）。
         ここではスクロールだけ止めて、キー自体は通す。 */
      if (t === document.body || t === document.documentElement ||
          (t && t.closest && t.closest('.stage'))) e.preventDefault();
      else if (e.key === ' ' || e.key === 'PageUp' || e.key === 'PageDown') e.preventDefault();
    }
  });

  /* 念のため: 何かの拍子にスクロールしてしまっても即座に戻す */
  window.addEventListener('scroll', function () {
    if (window.scrollY || window.scrollX) window.scrollTo(0, 0);
  }, { passive: true });

  window.DECK = {
    show: show,
    go: go,
    step: step,
    current: function () { return current; },
    panel: function () { return document.getElementById(current); },
    onChange: function (fn) { listeners.push(fn); },
    init: function () {
      var id = (location.hash || '').replace(/^#/, '');
      show(indexOf(id) >= 0 ? id : panels[0].id);
    }
  };

  window.addEventListener('hashchange', function () {
    var id = (location.hash || '').replace(/^#/, '');
    if (indexOf(id) >= 0) show(id);
  });
})();

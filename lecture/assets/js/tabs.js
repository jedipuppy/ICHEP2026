/* ============================================================
 * tabs.js — タブ切り替え + ハッシュによるディープリンク
 *
 *   ・#task-c で直接その課題を開ける
 *   ・#a-measure のようなセクション内アンカーでも、その課題タブを
 *     開いてからスクロールする（授業中にリンクを配れる）
 *   ・WAI-ARIA tabs パターン（←/→、Home/End、ロービング tabindex）
 *
 * 表示中のパネルが変わったことは onChange で main.js に伝える。
 * ============================================================ */
(function () {
  'use strict';

  var tabs = [].slice.call(document.querySelectorAll('[role="tab"]'));
  var panels = tabs.map(function (t) { return document.getElementById(t.getAttribute('aria-controls')); });
  var listeners = [];
  var current = null;

  function show(id, opt) {
    opt = opt || {};
    var idx = panels.findIndex(function (p) { return p.id === id; });
    if (idx < 0 || current === id) {
      if (current === id && opt.focusTab) tabs[idx].focus();
      return;
    }
    panels.forEach(function (p, i) {
      var on = i === idx;
      p.hidden = !on;
      tabs[i].setAttribute('aria-selected', on ? 'true' : 'false');
      tabs[i].tabIndex = on ? 0 : -1;
    });
    current = id;
    if (opt.focusTab) tabs[idx].focus();
    listeners.forEach(function (fn) { fn(id); });
  }

  /* ハッシュを解決する。パネルIDそのものか、パネル内の要素IDか。 */
  function resolve(hash) {
    var id = (hash || '').replace(/^#/, '');
    if (!id) return { panel: panels[0].id, anchor: null };
    if (panels.some(function (p) { return p.id === id; })) return { panel: id, anchor: null };
    var node = document.getElementById(id);
    if (node) {
      var host = node.closest('.panel');
      if (host) return { panel: host.id, anchor: id };
    }
    return { panel: panels[0].id, anchor: null };
  }

  function applyHash(scroll) {
    var r = resolve(location.hash);
    show(r.panel);
    if (r.anchor && scroll) {
      var node = document.getElementById(r.anchor);
      /* パネルを表示した直後はレイアウトが確定していないので次フレームで */
      requestAnimationFrame(function () {
        node.scrollIntoView({ behavior: window.ENGINE.REDUCED ? 'auto' : 'smooth', block: 'start' });
      });
    } else if (scroll) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }

  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () {
      var id = tab.getAttribute('aria-controls');
      history.replaceState(null, '', '#' + id);
      show(id);
      window.scrollTo({ top: 0, behavior: window.ENGINE.REDUCED ? 'auto' : 'smooth' });
    });
    tab.addEventListener('keydown', function (e) {
      var d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      var j = d ? (i + d + tabs.length) % tabs.length
        : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : -1;
      if (j < 0) return;
      e.preventDefault();
      var id = tabs[j].getAttribute('aria-controls');
      history.replaceState(null, '', '#' + id);
      show(id, { focusTab: true });
    });
  });

  window.addEventListener('hashchange', function () { applyHash(true); });

  window.TABS = {
    show: show,
    current: function () { return current; },
    onChange: function (fn) { listeners.push(fn); },
    init: function () { applyHash(!!location.hash); }
  };
})();

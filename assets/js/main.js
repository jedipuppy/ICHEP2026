/* ============================================================
 * main.js — bootstrap
 *   · inject copy from content-en.js into [data-t]
 *   · reveal-on-scroll (.rv) with per-section stagger
 *   · count-up numbers ([data-count])
 *   · notify charts/particles when sections enter view
 * ============================================================ */
(function () {
  'use strict';

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    || /[?&](static|noanim)/.test(location.search);   // ?static = safety switch: no animations

  /* ---------- copy injection ---------- */
  function injectContent() {
    const T = window.CONTENT.T;
    document.querySelectorAll('[data-t]').forEach(elm => {
      const key = elm.getAttribute('data-t');
      if (key in T) elm.innerHTML = T[key];
      else console.warn('missing copy key:', key);
    });
    // alt text lives in the copy file too, so it stays translatable.
    // <video> has no alt attribute, so the film discs take the same string as
    // an aria-label instead — one copy key, either element.
    document.querySelectorAll('[data-t-alt]').forEach(elm => {
      const key = elm.getAttribute('data-t-alt');
      if (key in T) elm.setAttribute(elm.tagName === 'IMG' ? 'alt' : 'aria-label', T[key]);
      else console.warn('missing alt key:', key);
    });
  }

  /* ---------- count-up ---------- */
  function animateCount(elm) {
    if (elm.dataset.done) return;
    elm.dataset.done = '1';
    const target = Number(elm.dataset.count);
    const suffix = elm.dataset.suffix || '';
    if (reduced || !target) {
      elm.textContent = target.toLocaleString('en-US') + suffix;
      return;
    }
    const dur = 1100;
    const t0 = performance.now();
    function tick(now) {
      const p = Math.min(1, (now - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      elm.textContent = Math.round(target * eased).toLocaleString('en-US') + (p === 1 ? suffix : '');
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  /* ---------- reveal + section enter ---------- */
  function setupReveal() {
    const sections = document.querySelectorAll('.slide, .slide-footer');
    if (reduced) {
      document.documentElement.style.scrollBehavior = 'auto';
      sections.forEach(sec => {
        sec.querySelectorAll('.rv').forEach(elm => {
          elm.style.transition = 'none';
          elm.classList.add('on');
        });
        sec.querySelectorAll('[data-count]').forEach(animateCount);
        if (window.CHARTS) window.CHARTS.onEnter(sec.id);
      });
      return;
    }
    sections.forEach(sec => {
      sec.querySelectorAll('.rv').forEach((elm, i) => {
        elm.style.transitionDelay = Math.min(i * 0.09, 0.75).toFixed(2) + 's';
      });
    });
    const io = new IntersectionObserver((entries) => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        const sec = en.target;
        sec.querySelectorAll('.rv').forEach(elm => elm.classList.add('on'));
        sec.querySelectorAll('[data-count]').forEach(animateCount);
        if (window.CHARTS) window.CHARTS.onEnter(sec.id);
        io.unobserve(sec);                  // enter effects run once
      });
    }, { threshold: 0.22 });
    sections.forEach(s => io.observe(s));
  }

  /* ---------- boot ---------- */
  function boot() {
    // ?only=<sectionId> — debug/verification: render just one section
    const only = (location.search.match(/only=([\w-]+)/) || [])[1];
    if (only) {
      document.querySelectorAll('.slide, .slide-footer').forEach(sec => {
        if (sec.id !== only) sec.style.display = 'none';
      });
    }
    injectContent();
    if (window.CHARTS) window.CHARTS.init();
    setupReveal();
    if (window.PARTICLES) window.PARTICLES.init();
    if (window.PRESENTATION) window.PRESENTATION.init();
    if (window.INTERACTIVE) window.INTERACTIVE.init();
    // owns its own IntersectionObserver: it needs two thresholds, and it must
    // re-fire when a presenter steps back a slide and returns — the observer
    // above unobserves after one hit
    if (window.EXPLODED) window.EXPLODED.init();
    // same story: the film discs on #model must restart when the slide is
    // revisited, so it keeps its own observer too
    if (window.DISCVIDEO) window.DISCVIDEO.init();
    // listens for the 'xv:pulse' EXPLODED fires, so it must be subscribed
    // before the explode timeline can reach that stage
    if (window.SIGCHAIN) window.SIGCHAIN.init();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();

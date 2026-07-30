/* ============================================================
 * presentation.js — hybrid navigation
 *   · progress dots (right edge) track & jump to sections
 *   · keys: → / Space / PgDn next · ← / PgUp back
 *           Home / End · F fullscreen
 *   · sections with data-frags (the storm chart) consume →
 *     presses first, then navigation continues
 * ============================================================ */
(function () {
  'use strict';

  let sections = [];
  let dots = [];
  let current = 0;

  function goTo(i) {
    i = Math.max(0, Math.min(sections.length - 1, i));
    sections[i].scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function next() {
    const sec = sections[current];
    if (sec && sec.id === 'storm' && window.CHARTS && window.CHARTS.stormAdvance()) return;
    goTo(current + 1);
  }
  function prev() { goTo(current - 1); }

  function buildDots() {
    const nav = document.getElementById('dots');
    sections.forEach((sec, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', sec.dataset.label || sec.id);
      b.title = sec.dataset.label || sec.id;
      b.addEventListener('click', () => goTo(i));
      nav.appendChild(b);
      dots.push(b);
    });
  }

  function setActive(i) {
    current = i;
    dots.forEach((d, k) => d.classList.toggle('active', k === i));
    // published for CSS: the QR dock moves out of the way on the slides whose
    // top-right corner already carries type (see .qr-dock in style.css)
    if (sections[i]) document.body.dataset.slide = sections[i].id;
  }

  function observe() {
    const io = new IntersectionObserver((entries) => {
      for (const en of entries) {
        if (en.isIntersecting) setActive(sections.indexOf(en.target));
      }
    }, { threshold: 0.55 });
    sections.forEach(s => io.observe(s));
  }

  function onKey(e) {
    if (e.defaultPrevented) return;
    // a lightbox/popover owns the keyboard while it is open
    if (window.OVERLAY_OPEN && e.key !== 'f' && e.key !== 'F') return;
    const tag = (e.target && e.target.tagName) || '';
    const typing = tag === 'INPUT' || tag === 'TEXTAREA' || e.target.isContentEditable;
    if (typing) return;

    switch (e.key) {
      case 'ArrowRight':
      case 'PageDown':
        e.preventDefault(); next(); break;
      case ' ':
        if (tag === 'BUTTON' || tag === 'A') { e.target.blur(); }
        e.preventDefault(); next(); break;
      case 'ArrowLeft':
      case 'PageUp':
        e.preventDefault(); prev(); break;
      case 'Home':
        e.preventDefault(); goTo(0); break;
      case 'End':
        e.preventDefault(); goTo(sections.length - 1); break;
      case 'f':
      case 'F':
        if (document.fullscreenElement) document.exitFullscreen();
        else document.documentElement.requestFullscreen().catch(() => {});
        break;
    }
  }

  window.PRESENTATION = {
    init() {
      sections = Array.from(document.querySelectorAll('.slide, .slide-footer'));
      buildDots();
      observe();
      document.addEventListener('keydown', onKey);
    },
    currentSection() { return sections[current]; },
  };
})();

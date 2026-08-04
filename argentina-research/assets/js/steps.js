/* ============================================================
 * steps.js — build-in-stages, without touching the shared engine
 *
 * A 45–60 minute keynote needs slides that arrive in beats rather than all at
 * once. ../../assets/js/presentation.js has no general mechanism for that: its
 * only fragment gate is a hard-coded `sec.id === 'storm'` (line 23) calling
 * window.CHARTS.stormAdvance(). That file belongs to the ICHEP deck, which this
 * one shares rather than copies, so it must not be edited.
 *
 * The way in is the first line of its key handler:
 *
 *     function onKey(e) { if (e.defaultPrevented) return; ... }
 *
 * A listener registered on `document` in the CAPTURE phase runs before that
 * one, which is registered in the bubble phase. So this file consumes the
 * arrow key while a slide still has beats left and calls preventDefault(); the
 * shared handler then sees defaultPrevented and does nothing. When the beats
 * run out we simply do not preventDefault, the shared handler takes the same
 * keypress, and the deck advances. No shared file changes, and nothing here
 * knows anything about which slide it is driving.
 *
 * MARKUP
 *     <section class="slide" id="foo" data-steps="3">      how many beats
 *       <p data-step="1">…</p>                             appears at beat 1
 *       <p data-step="2">…</p>
 *     </section>
 * The section gets data-at="<current beat>", starting at 0. CSS does the rest
 * (see .rv/[data-step] in assets/css/intro.css); anything needing more than
 * opacity listens for the `deck:step` event.
 *
 * ?static — every beat open, immediately. tools/build_slides_pdf.py shoots one
 * page per slide with ?static, so this is what makes the exported PDF show the
 * finished slide instead of its first beat.
 * ============================================================ */
(function () {
  'use strict';

  const STATIC = /[?&](static|noanim)/.test(location.search);

  function stepped(sec) {
    return sec && sec.hasAttribute('data-steps');
  }

  function total(sec) {
    return parseInt(sec.getAttribute('data-steps'), 10) || 0;
  }

  function at(sec) {
    return parseInt(sec.dataset.at, 10) || 0;
  }

  /* Reveal by CLASS, not by an attribute-value selector.
     The alternative — styling [data-at="3"] [data-step="2"] and so on — needs
     one selector per (beat, step) pair, so a ten-beat slide costs 55 of them
     and every new beat is a chance to miss one. A single class costs two
     rules and cannot fall out of step with the markup. `spent` on the section
     lets the "there is more here" hint switch itself off. */
  function setAt(sec, n) {
    sec.dataset.at = String(n);
    sec.querySelectorAll('[data-step]').forEach(elm => {
      const k = parseInt(elm.getAttribute('data-step'), 10) || 0;
      elm.classList.toggle('on', k <= n);
      // .now = this beat and no other. Most things accumulate, but #universe
      // has one line of narration that has to be REPLACED each beat rather
      // than added to, and doing that in CSS otherwise needs a selector per
      // (beat, step) pair.
      elm.classList.toggle('now', k === n);
    });
    sec.classList.toggle('spent', n >= total(sec));
    sec.dispatchEvent(new CustomEvent('deck:step', {
      bubbles: true, detail: { at: n, total: total(sec) },
    }));
  }

  /* The slide the presenter is looking at. presentation.js publishes it on the
     body for CSS (line 46), which saves us running a second observer. Before it
     has done so — the very first keypress of a talk — fall back to the first
     stepped section. */
  function current() {
    const id = document.body.dataset.slide;
    const sec = id && document.getElementById(id);
    if (sec && stepped(sec)) return sec;
    return null;
  }

  function advance() {
    const sec = current();
    if (!sec) return false;
    const n = at(sec);
    if (n >= total(sec)) return false;
    setAt(sec, n + 1);
    return true;
  }

  function retreat() {
    const sec = current();
    if (!sec) return false;
    const n = at(sec);
    if (n <= 0) return false;
    setAt(sec, n - 1);
    return true;
  }

  /* Leaving a slide resets it, so stepping back to it starts its build again —
     the same decision exotic.js makes by replaying on re-entry. Without this a
     presenter who returns to a slide finds it already spent. */
  function reset(sec) {
    if (stepped(sec) && at(sec) !== 0) setAt(sec, 0);
  }

  function fill(sec) {
    if (stepped(sec)) setAt(sec, total(sec));
  }

  /* Without JS the beats never arrive, so every one of them would be invisible
     for good. Mark the document as driven so the CSS only hides beats when
     something is there to show them again — the same escape hatch the deck's
     <noscript> block gives .rv. */
  document.documentElement.classList.add('has-steps');

  document.addEventListener('keydown', function (e) {
    if (e.defaultPrevented) return;
    // a lightbox owns the keyboard while it is open — same test presentation.js
    // makes, and the reason interactive.js publishes the flag at all
    if (window.OVERLAY_OPEN) return;
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target && e.target.isContentEditable)) return;
    if (STATIC) return;

    const fwd = e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ';
    const back = e.key === 'ArrowLeft' || e.key === 'PageUp';
    if (!fwd && !back) return;
    if (fwd ? advance() : retreat()) e.preventDefault();
  }, true);   // capture: ahead of presentation.js's bubble-phase handler

  window.STEPS = {
    init() {
      const secs = Array.from(document.querySelectorAll('[data-steps]'));
      if (!secs.length) return;

      if (STATIC) { secs.forEach(fill); return; }
      secs.forEach(s => { s.dataset.at = '0'; });

      // A slide that scrolls away is rewound; a slide that arrives with no
      // beats yet shown stays at 0 and waits for the first keypress.
      const io = new IntersectionObserver(ents => {
        ents.forEach(en => { if (!en.isIntersecting) reset(en.target); });
      }, { threshold: 0.4 });
      secs.forEach(s => io.observe(s));

      // clicking anywhere on a stepped slide also advances it, so the deck
      // works from a handheld pointer that only sends clicks
      secs.forEach(sec => sec.addEventListener('click', (e) => {
        if (window.OVERLAY_OPEN) return;
        if (e.target.closest('a, button, [data-zoom], [tabindex]')) return;
        advance();
      }));
    },
    advance: advance,
    retreat: retreat,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => window.STEPS.init());
  } else {
    window.STEPS.init();
  }
})();

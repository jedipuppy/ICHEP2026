/* ============================================================
 * ticker.js — one requestAnimationFrame for the whole deck
 *
 * Ported from lecture/assets/js/engine.js:76-99 (`ENGINE.Ticker`). That deck
 * runs on a different engine which this one deliberately does not import — see
 * the note in chars.js about not reaching into a sibling's files — so the
 * twenty lines that are actually useful are copied here instead.
 *
 * WHY. Before the theory section this deck had two independent rAF loops
 * (universe.js, exotic.js). The new section adds four more animated slides,
 * and six loops each polling `document.hidden` and each clamping `dt` its own
 * way is six chances to get it subtly wrong. One loop, keyed by id, is both
 * smaller and better behaved:
 *
 *   · `dt` is clamped to 50 ms, so a slide that was off-screen for a minute
 *     resumes rather than warping a whole animation forward in one frame;
 *   · the rAF only exists while something is subscribed, so an idle deck costs
 *     nothing;
 *   · one visibilitychange handler instead of six.
 *
 * Modules stay in charge of WHEN they animate — they still own their own
 * IntersectionObserver and call Ticker.remove() on the way out. This only owns
 * the frame.
 *
 *     TICKER.add('entropy', (dt, now) => { … });   // dt in seconds
 *     TICKER.remove('entropy');
 *
 * Adding the same id twice replaces the callback rather than stacking, which
 * makes "restart on re-entry" a one-liner.
 * ============================================================ */
(function () {
  'use strict';

  const fns = Object.create(null);
  let count = 0, raf = 0, last = 0;

  function frame(now) {
    const dt = Math.min(now - last, 50) / 1000;   // no warp on tab return
    last = now;
    for (const id in fns) fns[id](dt, now);
    raf = count ? requestAnimationFrame(frame) : 0;
  }

  function start() {
    if (raf || !count || document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    } else {
      start();
    }
  });

  window.TICKER = {
    add(id, fn) { if (!fns[id]) count++; fns[id] = fn; start(); },
    remove(id) { if (fns[id]) { delete fns[id]; count--; } },
    has(id) { return !!fns[id]; },
    size() { return count; },
  };
})();

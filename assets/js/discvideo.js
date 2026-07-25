/* ============================================================
 * discvideo.js — the film discs on #model
 *   · play the four looping clips only while the slide is on screen
 *   · fall back to the poster frame when animation is switched off
 *
 * Owns its own IntersectionObserver and never unobserves: the reveal observer
 * in main.js drops each section after one hit, which is right for a one-shot
 * enter effect but would leave the discs frozen the second time a presenter
 * walks back to this slide. Same reason exploded.js keeps its own.
 * ============================================================ */
(function () {
  'use strict';

  // matches main.js — ?static is the safety switch before a live talk
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    || /[?&](static|noanim)/.test(location.search);

  function init() {
    const sec = document.getElementById('model');
    if (!sec) return;
    const vids = Array.prototype.slice.call(sec.querySelectorAll('.mdisc video'));
    if (!vids.length) return;

    /* On the stacked mobile layout the discs are small and four autoplaying
       videos are not worth the battery; the poster carries the slide. */
    if (reduced || window.matchMedia('(max-width: 700px)').matches) {
      vids.forEach(v => v.removeAttribute('preload'));
      return;
    }

    let timers = [];
    const io = new IntersectionObserver((entries) => {
      entries.forEach(en => {
        timers.forEach(clearTimeout);
        timers = [];
        if (!en.isIntersecting) { vids.forEach(v => v.pause()); return; }
        /* stagger the starts: four clips of nearly equal length started on the
           same frame beat in unison, which reads as one animation rather than
           four independent rooms */
        vids.forEach((v, i) => {
          timers.push(setTimeout(() => {
            const p = v.play();
            if (p && p.catch) p.catch(() => {});   // autoplay refused → poster stays
          }, i * 250));
        });
      });
    }, { threshold: 0.35 });

    io.observe(sec);
  }

  window.DISCVIDEO = { init };
})();

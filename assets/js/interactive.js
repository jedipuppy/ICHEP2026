/* ============================================================
 * interactive.js — click/hover affordances shared by every slide
 *   · lightbox      — [data-zoom] images enlarge on click
 *   · tooltip       — [data-src] statistics reveal their source
 *   · hover card    — map pins show name + blurb (driven by charts.js)
 *   · detail panel  — research-map labels open their images + caption
 *
 * While an overlay is open, window.OVERLAY_OPEN is true and
 * presentation.js stops consuming arrow keys, so the deck never
 * advances behind a lightbox. Esc always closes.
 * ============================================================ */
(function () {
  'use strict';

  const T = () => window.CONTENT.T;
  window.OVERLAY_OPEN = false;

  /* ────────────── lightbox ────────────── */
  let box, boxImg, boxPair, boxImgs, boxCap, lastFocus = null;
  /* images whose zoom view should be a different (or extra) file */
  let altSrc = null;

  function buildLightbox() {
    box = document.createElement('div');
    box.className = 'lightbox';
    box.hidden = true;
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    /* two <img> in a row: the second one only gets a src when the thumbnail
       carries data-zoom-pair (detector on the left, its measurement on the
       right). It stays in the DOM either way so opening a plain zoom does not
       have to rebuild the figure. */
    box.innerHTML =
      '<button class="lb-close" type="button" aria-label="' + T()['ui.close'] + '">&times;</button>' +
      '<figure class="lb-fig">' +
        '<div class="lb-imgs"><img alt=""><img class="lb-second" alt="" hidden></div>' +
        '<figcaption></figcaption>' +
      '</figure>';
    document.body.appendChild(box);
    boxImgs = box.querySelector('.lb-imgs');
    boxImg = boxImgs.querySelector('img');
    boxPair = boxImgs.querySelector('.lb-second');
    boxCap = box.querySelector('figcaption');

    box.addEventListener('click', (e) => {
      // clicking the backdrop (not an image) closes; clicking the image
      // swaps to the alternate view when one exists
      if (e.target === boxImg && altSrc) {
        const cur = boxImg.getAttribute('src');
        boxImg.setAttribute('src', cur === altSrc ? boxImg.dataset.primary : altSrc);
        return;
      }
      closeLightbox();
    });
  }

  function openLightbox(img) {
    const fig = img.closest('figure');
    const cap = fig && fig.querySelector('figcaption');
    lastFocus = document.activeElement;
    altSrc = img.dataset.zoomAlt || null;
    /* the film discs on #model are <video>: zoom to the full-resolution still
       they were cut from, not to a frame of the 640px loop */
    const src = img.dataset.zoomStill || img.getAttribute('src');
    boxImg.dataset.primary = src;
    boxImg.setAttribute('src', src);
    boxImg.setAttribute('alt', img.getAttribute('alt') || img.getAttribute('aria-label') || '');
    /* data-zoom-pair puts a second image alongside the first instead of behind
       a second click: the detector next to what it actually measured. Its alt
       comes from data-zoom-pair-alt (a copy key, so it translates). */
    const pair = img.dataset.zoomPair || null;
    boxPair.hidden = !pair;
    boxImgs.classList.toggle('is-pair', !!pair);
    if (pair) {
      boxPair.setAttribute('src', pair);
      const pk = img.dataset.zoomPairAlt;
      boxPair.setAttribute('alt', (pk && T()[pk]) || '');
      if (pk && !T()[pk]) console.warn('missing zoom pair alt:', pk);
    } else {
      /* clear the alt too — a stale one on a src-less <img> renders as the
         broken-image glyph with the previous description beside it */
      boxPair.removeAttribute('src');
      boxPair.setAttribute('alt', '');
    }
    /* data-zoom-note names a copy key with the longer explanation. On the slide
       the thumbnail keeps its one-line label; enlarging it is what asks for more,
       so the note only exists here. */
    const note = img.dataset.zoomNote ? T()[img.dataset.zoomNote] : '';
    if (img.dataset.zoomNote && !note) console.warn('missing zoom note:', img.dataset.zoomNote);
    boxCap.innerHTML = (cap ? cap.innerHTML : '') +
      (note ? '<span class="lb-note">' + note + '</span>' : '');
    boxCap.hidden = !cap && !note;
    box.hidden = false;
    window.OVERLAY_OPEN = true;
    box.querySelector('.lb-close').focus();
  }

  function closeLightbox() {
    if (!box || box.hidden) return;
    box.hidden = true;
    boxImg.removeAttribute('src');
    boxPair.removeAttribute('src');
    boxPair.setAttribute('alt', '');
    boxPair.hidden = true;
    boxImgs.classList.remove('is-pair');
    /* a latched map panel is still an open overlay — clearing this flat would
       hand the arrow keys back to the deck while the panel is on screen */
    window.OVERLAY_OPEN =
      !!(window.MAP_GRAPH_IS_LATCHED && window.MAP_GRAPH_IS_LATCHED());
    if (lastFocus && lastFocus.focus) lastFocus.focus();
    lastFocus = null;
  }

  function setupZoomables() {
    document.querySelectorAll('[data-zoom]').forEach(img => {
      img.tabIndex = 0;
      img.setAttribute('role', 'button');
      img.title = T()['ui.zoomHint'];
      img.addEventListener('click', () => openLightbox(img));
      img.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLightbox(img); }
      });
    });
  }

  /* ────────────── floating tip (stats + map pins) ────────────── */
  let tip;

  function buildTip() {
    tip = document.createElement('div');
    tip.className = 'tip';
    tip.hidden = true;
    document.body.appendChild(tip);
  }

  /** Show `html` anchored above the given element (or client rect). */
  function showTip(html, rect) {
    tip.innerHTML = html;
    tip.hidden = false;
    const t = tip.getBoundingClientRect();
    let left = rect.left + rect.width / 2 - t.width / 2;
    left = Math.max(10, Math.min(window.innerWidth - t.width - 10, left));
    let top = rect.top - t.height - 12;
    tip.classList.toggle('below', top < 8);
    if (top < 8) top = rect.bottom + 12;
    tip.style.left = left + 'px';
    tip.style.top = top + 'px';
  }
  function hideTip() { if (tip) tip.hidden = true; }

  function setupStatSources() {
    document.querySelectorAll('[data-src]').forEach(elm => {
      const key = elm.getAttribute('data-src');
      const show = () => {
        const text = T()[key];
        if (text) showTip('<span class="tip-src">' + text + '</span>', elm.getBoundingClientRect());
      };
      elm.addEventListener('mouseenter', show);
      elm.addEventListener('focus', show);
      elm.addEventListener('mouseleave', hideTip);
      elm.addEventListener('blur', hideTip);
    });
  }

  /* ────────────── research-map detail panels ──────────────
   * Twelve of the seventeen labels carry student work. Hover, click or
   * keyboard focus fills one shared panel with that topic's one or two images
   * side by side. Click latches it open; Esc or a second click closes it.
   *
   * PLACEMENT. The panel is parked in whichever corner of the frame clears the
   * label that opened it, tried in the order top-right → bottom-right →
   * bottom-left → top-left. Top-right first means the two original topics
   * (fuji, ceiling) stay exactly where they always were, and top-left is last
   * because it is the only corner that would cover the slide heading.
   *
   * A horizontal-only flip cannot work: "Muon lifetime in nuclei" sits at
   * --x:60% with its chip hanging to the LEFT, so the chip straddles the
   * midline and both left and right bands intersect it. Only a vertical flip
   * clears that one, which is why all four corners are needed.
   *
   * Everything is in cqw (1cqw = 1% of the frame's width) on BOTH axes, so the
   * chosen corner is scale-invariant — resizing or going fullscreen needs no
   * recompute and there is deliberately no resize handler. */
  const FRAME_H = 56.14;                          /* 768/1368 × 100, in cqw   */
  const PANEL = { w2: 52, w1: 38, h: 26.7 };      /* MUST match .rgraph in style.css */
  const INSET = 3, CLEARANCE = 1;

  function setupMapGraphs() {
    const panel = document.getElementById('rgraph');
    const map = document.querySelector('#research .rmap');
    if (!panel || !map) return;
    const wells = Array.from(panel.querySelectorAll('.rg-well'));
    const imgs = wells.map(w => w.querySelector('img'));
    const cap = panel.querySelector('figcaption');
    const tags = Array.from(document.querySelectorAll('#research .rtag.has-graph'));
    if (!tags.length || wells.length < 2) return;

    let latched = null, openTimer = 0, closeTimer = 0;
    /* touch/pen fires a synthetic mouseenter right before click; letting the
       hover path run there would double-handle every tap */
    const canHover = window.matchMedia('(hover: hover)').matches;

    const list = (tag, attr) =>
      (tag.dataset[attr] || '').split('|').map(s => s.trim()).filter(Boolean).slice(0, 2);

    /* the label's own footprint: chip ∪ pin. The pin marks the map feature
       being explained, so covering it defeats the point of the panel. */
    function tagRect(tag) {
      const m = map.getBoundingClientRect();
      if (!m.width) return null;                  /* frame not laid out yet */
      const k = 100 / m.width;                    /* px → cqw, both axes */
      const b = tag.querySelector('b').getBoundingClientRect();
      const px = parseFloat(tag.style.getPropertyValue('--x')) || 0;
      const py = (parseFloat(tag.style.getPropertyValue('--y')) || 0) / 100 * FRAME_H;
      return {
        x1: Math.min((b.left - m.left) * k, px - 1) - CLEARANCE,
        x2: Math.max((b.right - m.left) * k, px + 1) + CLEARANCE,
        y1: Math.min((b.top - m.top) * k, py - 1) - CLEARANCE,
        y2: Math.max((b.bottom - m.top) * k, py + 1) + CLEARANCE,
      };
    }

    function place(tag, twoUp) {
      const a = tagRect(tag);
      if (!a) return;                             /* keep the CSS default */
      const w = twoUp ? PANEL.w2 : PANEL.w1;
      const L = INSET, R = 100 - INSET - w;
      const top = INSET, bot = FRAME_H - INSET - PANEL.h;
      const candidates = [[R, top], [R, bot], [L, bot], [L, top]];
      let best = candidates[0], bestOverlap = Infinity;
      for (const [x, y] of candidates) {
        const overlap =
          Math.max(0, Math.min(x + w, a.x2) - Math.max(x, a.x1)) *
          Math.max(0, Math.min(y + PANEL.h, a.y2) - Math.max(y, a.y1));
        if (overlap === 0) { best = [x, y]; break; }
        /* nothing should reach here, but a longer label or a translation could
           make every corner overlap — pick the least bad rather than corner 0 */
        if (overlap < bestOverlap) { bestOverlap = overlap; best = [x, y]; }
      }
      panel.style.left = best[0] + 'cqw';
      panel.style.top = best[1] + 'cqw';
    }

    function show(tag) {
      const srcs = list(tag, 'graph');
      if (!srcs.length) return;
      const alts = list(tag, 'graphAlt');
      const fallback = tag.querySelector('b').textContent;
      srcs.forEach((src, i) => {
        /* assigning the same src is a no-op, so a re-show never re-decodes */
        imgs[i].src = src;
        imgs[i].alt = (alts[i] && T()[alts[i]]) || fallback;
        wells[i].hidden = false;
      });
      wells[1].hidden = srcs.length < 2;
      panel.classList.toggle('is-1up', srcs.length < 2);
      cap.innerHTML = T()[tag.dataset.graphCap] || '';
      panel.hidden = false;
      place(tag, srcs.length > 1);
    }

    function openNow(tag) { clearTimeout(closeTimer); show(tag); }
    function closeNow() {
      if (latched) return;                        /* a clicked label stays put */
      panel.hidden = true;
    }
    function hoverOpen(tag) {
      if (!canHover || latched) return;
      clearTimeout(closeTimer);
      clearTimeout(openTimer);
      /* the panel covers a quarter of the frame; without a delay a cursor
         crossing the map would strobe it across a dozen labels */
      openTimer = setTimeout(() => show(tag), 200);
    }
    function hoverClose() {
      if (!canHover || latched) return;
      clearTimeout(openTimer);
      closeTimer = setTimeout(closeNow, 120);
    }

    function setLatch(tag) {
      if (latched) latched.setAttribute('aria-expanded', 'false');
      latched = tag;
      if (tag) tag.setAttribute('aria-expanded', 'true');
      /* only while latched: a transient hover stealing the arrow keys would be
         more annoying than the deck advancing behind the panel */
      window.OVERLAY_OPEN = !!tag;
    }

    function toggle(tag) {
      clearTimeout(openTimer);
      clearTimeout(closeTimer);
      if (latched === tag) { setLatch(null); panel.hidden = true; }
      else { setLatch(tag); show(tag); }
    }

    tags.forEach((tag) => {
      tag.setAttribute('aria-expanded', 'false');
      tag.addEventListener('mouseenter', () => hoverOpen(tag));
      tag.addEventListener('mouseleave', hoverClose);
      tag.addEventListener('focus', () => { if (!latched) openNow(tag); });
      tag.addEventListener('blur', () => { if (!latched) closeNow(); });
      /* Toggle on the press, NOT on the click. Pressing a label focuses it,
         which opens the panel — and the panel can land under the cursor, so the
         button comes back up over the panel instead of over the label. mousedown
         and mouseup on different elements makes the browser fire `click` on the
         nearest ancestor they share, i.e. the artwork, so the label's own click
         listener never ran and the panel never latched. pointerdown is the one
         event that is guaranteed to reach the label the user actually pressed. */
      tag.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        toggle(tag);
      });
      tag.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(tag); }
      });
    });

    /* travelling from the label to the panel crosses a gap, so hold it open */
    panel.addEventListener('mouseenter', () => clearTimeout(closeTimer));
    panel.addEventListener('mouseleave', hoverClose);

    /* Where the press that produced the current click landed.
       A click only counts as "on" something if the press was on it too. Opening
       the panel puts it under the pointer, so a press on a LABEL can release
       over the panel — and the browser then reports that click against whatever
       the two share (the artwork), or, on a phone where the panel lands right
       under the thumb, against a panel IMAGE. Judging by the click target alone
       therefore both closes the panel on the press that opened it and zooms an
       image nobody aimed at. Every handler below asks where the press was. */
    let pressed = null;
    document.addEventListener('pointerdown', (e) => { pressed = e.target; }, true);

    const onPanel = (t) => !!(t instanceof Element &&
      t.closest('#rgraph, #research .rtag.has-graph, .lightbox'));

    /* Click away to dismiss. Esc and a second press on the label already closed
       it, but the panel parks in whichever corner clears that label, so "press
       the thing you pressed" means hunting back across the artwork for it —
       clicking away is the reflex, and on a touch screen it is the only one.
       Exempt: the labels, which own their toggle; and the lightbox, which is an
       overlay ON the panel, so dismissing a zoomed image has to drop you back
       on the panel rather than clear both at once. */
    document.addEventListener('click', (e) => {
      const from = pressed;
      pressed = null;
      if (!latched) return;
      /* no press at all means a keyboard click, which has Esc for this */
      if (!from || onPanel(from) || onPanel(e.target)) return;
      setLatch(null);
      panel.hidden = true;
    });

    /* the dense polar figure and the satellite render only really read at full
       size — one delegated handler rather than 24 per-image ones. Runs before
       the document handler above clears `pressed`, since it is bound closer in. */
    const wellsBox = panel.querySelector('.rgraph-wells');
    wellsBox.addEventListener('click', (e) => {
      if (!(pressed instanceof Element) || !wellsBox.contains(pressed)) return;
      if (e.target.tagName === 'IMG' && e.target.src) openLightbox(e.target);
    });
    imgs.forEach((img) => {
      img.tabIndex = 0;
      img.setAttribute('role', 'button');
      img.title = T()['ui.zoomHint'];
      img.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLightbox(img); }
      });
    });

    window.MAP_GRAPH_CLOSE = () => { setLatch(null); panel.hidden = true; };
    window.MAP_GRAPH_IS_LATCHED = () => !!latched;

    /* show() swallows a missing caption key as '' — better to hear about a
       typo at boot than to find a blank panel mid-talk */
    tags.forEach((tag) => {
      const k = tag.dataset.graphCap;
      if (!k || T()[k] === undefined) console.warn('rgraph: missing caption key', k, tag);
      list(tag, 'graphAlt').forEach((a) => {
        if (T()[a] === undefined) console.warn('rgraph: missing alt key', a, tag);
      });
    });

    preloadGraphs(tags);
  }

  /* Warm every panel image once the page is idle. Off local disk the fetch is
     instant, but decoding goes.png (1920×1080) or the polar figure on the main
     thread mid-sentence is a real stall in a live talk. Sequential so the boot
     itself never janks; the array keeps the bitmaps from being collected. */
  const warmed = [];
  function preloadGraphs(tags) {
    const urls = [...new Set(tags.flatMap(
      t => (t.dataset.graph || '').split('|').map(s => s.trim()).filter(Boolean)))];
    const run = () => urls.reduce((p, url) => p.then(() => {
      const im = new Image();
      im.decoding = 'async';
      im.src = url;
      warmed.push(im);
      return im.decode ? im.decode().catch(() => {}) : Promise.resolve();
    }), Promise.resolve());
    if ('requestIdleCallback' in window) requestIdleCallback(run, { timeout: 3000 });
    else setTimeout(run, 1500);
  }

  /* ────────────── global key handling ────────────── */
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeLightbox(); hideTip();
      if (window.MAP_GRAPH_CLOSE) window.MAP_GRAPH_CLOSE();
    }
  });
  window.addEventListener('scroll', hideTip, { passive: true });

  window.INTERACTIVE = {
    init() {
      buildLightbox();
      buildTip();
      setupZoomables();
      setupStatSources();
      setupMapGraphs();
    },
    showTip,
    hideTip,
    closeLightbox,
  };
})();

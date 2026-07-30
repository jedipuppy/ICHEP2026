/* ============================================================
 * lang.js — English ⇄ Spanish for the Neuquén deck, plus the one
 * piece of shared data this venue changes.
 *
 * WHY A RELOAD, NOT A LIVE SWAP
 * charts.js, interactive.js and sigchain.js each read copy through a lazy
 * `const T = () => window.CONTENT.T`, so swapping the dictionary does reach
 * anything they look up later — but the labels already baked into the chart
 * SVGs stay in the old language until those charts are rebuilt. A deck that is
 * half-translated mid-talk is the one outcome worth ruling out, so the flag
 * buttons store the choice and reload with ?lang=. Everything here is local,
 * so the reload is imperceptible, and the current slide is restored via the
 * hash so a presenter never loses their place.
 *
 * This also matches the convention the repo already documents in README.md
 * (`?lang=ja|en` for lecture/index.html).
 *
 * Load order matters: after the content files AND after the data files
 * (it re-flags the tour map), before main.js runs injectContent().
 * ============================================================ */
(function () {
  'use strict';

  const LANGS = ['en', 'es'];
  const STORE = 'ak-neuquen-lang';
  const DEFAULT = 'en';

  /* ---------- which language ---------- */
  function stored() {
    try { return localStorage.getItem(STORE); } catch (e) { return null; }   // file:// throws
  }
  function remember(l) {
    try { localStorage.setItem(STORE, l); } catch (e) { /* not fatal */ }
  }

  const asked = (location.search.match(/[?&]lang=(\w+)/) || [])[1];
  let lang = LANGS.indexOf(asked) >= 0 ? asked : null;
  if (!lang) {
    const s = stored();
    lang = LANGS.indexOf(s) >= 0 ? s : null;
  }
  if (!lang) {
    // Spanish for a Spanish browser, English for anything else
    lang = /^es\b/i.test(navigator.language || '') ? 'es' : DEFAULT;
  }

  /* ---------- apply ----------
     ES is a full override layer over the complete English dictionary, so a key
     missing from the Spanish simply stays English. On a projector that is the
     failure mode you want. */
  if (lang === 'es' && window.CONTENT && window.CONTENT.ES) {
    Object.assign(window.CONTENT.T, window.CONTENT.ES);
  }
  if (window.CONTENT) window.CONTENT.LANG = lang;
  document.documentElement.lang = lang;

  /* ---------- the tour map's "you are here" ----------
     The shared data file is written for ICHEP, where Natal is the current stop
     and Neuquén is still ahead. Shown in Neuquén, that reads wrong — so flip
     the two here. The data file itself is left alone: it belongs to the ICHEP
     deck and this folder does not get to edit it. */
  (function retarget() {
    const tours = window.TOURS;
    if (!Array.isArray(tours)) return;
    const t = tours.filter(x => x.id === '2026')[0];
    if (!t || !Array.isArray(t.stops)) return;
    t.stops.forEach(s => {
      if (s.id === 'natal' && s.state === 'here') s.state = 'done';
      else if (s.id === 'neuquen') s.state = 'here';
    });
  })();

  /* ---------- the flag buttons ----------
     Drawn as inline SVG, not emoji — for the same reason lecture/i18n.js does
     it: emoji flags do not render on Windows, which is what the venue laptop
     will most likely be. */
  const FLAGS = {
    // Union Jack, simplified to what reads at 40 px
    en: '<svg viewBox="0 0 60 40" aria-hidden="true">'
      + '<rect width="60" height="40" fill="#012169"/>'
      + '<path d="M0,0 60,40 M60,0 0,40" stroke="#fff" stroke-width="8"/>'
      + '<path d="M0,0 60,40 M60,0 0,40" stroke="#C8102E" stroke-width="4"/>'
      + '<path d="M30,0 V40 M0,20 H60" stroke="#fff" stroke-width="13"/>'
      + '<path d="M30,0 V40 M0,20 H60" stroke="#C8102E" stroke-width="8"/></svg>',
    // Argentina: sky blue / white / sky blue, with the sun
    es: '<svg viewBox="0 0 60 40" aria-hidden="true">'
      + '<rect width="60" height="40" fill="#fff"/>'
      + '<rect width="60" height="13.3" fill="#74ACDF"/>'
      + '<rect y="26.7" width="60" height="13.3" fill="#74ACDF"/>'
      + '<circle cx="30" cy="20" r="4.6" fill="#F6B40E" stroke="#85340A" stroke-width=".6"/></svg>',
  };

  function buildSwitch() {
    const nav = document.getElementById('langsw');
    if (!nav) return;
    const T = (window.CONTENT && window.CONTENT.T) || {};
    LANGS.forEach(l => {
      const b = document.createElement('button');
      b.type = 'button';
      b.innerHTML = FLAGS[l] || '';
      b.className = l === lang ? 'active' : '';
      const label = T['ui.lang.' + l] || l.toUpperCase();
      b.title = label;
      b.setAttribute('aria-label', label);
      b.setAttribute('aria-pressed', String(l === lang));
      b.addEventListener('click', () => switchTo(l));
      nav.appendChild(b);
    });
  }

  /* Reload in the other language, keeping every other switch (?static, ?only)
     and coming back to the slide that is on screen. */
  function switchTo(l) {
    if (l === lang) return;
    remember(l);

    const params = new URLSearchParams(location.search);
    params.set('lang', l);

    let hash = '';
    const nav = window.PRESENTATION && window.PRESENTATION.currentSection
      ? window.PRESENTATION.currentSection() : null;
    if (nav && nav.id) {
      hash = '#' + nav.id;
    } else {
      // presentation.js not up yet — find the section filling the viewport
      const mid = window.innerHeight / 2;
      const here = Array.from(document.querySelectorAll('.slide, .slide-footer'))
        .filter(s => {
          const r = s.getBoundingClientRect();
          return r.top <= mid && r.bottom >= mid;
        })[0];
      if (here && here.id) hash = '#' + here.id;
    }
    location.replace(location.pathname + '?' + params.toString() + hash);
  }

  /* Restore the slide named in the hash. The deck scroll-snaps, so this has to
     happen after layout has settled, and instantly — a smooth scroll from the
     top would look like the deck rewinding itself in front of an audience. */
  function restore() {
    const id = (location.hash || '').slice(1);
    if (!id) return;
    const sec = document.getElementById(id);
    if (!sec) return;
    const html = document.documentElement;
    const was = html.style.scrollBehavior;
    html.style.scrollBehavior = 'auto';
    sec.scrollIntoView({ block: 'start' });
    requestAnimationFrame(() => { html.style.scrollBehavior = was; });
  }

  function boot() {
    buildSwitch();
    restore();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  window.LANG = { current: lang, set: switchTo };
})();

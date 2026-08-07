/* ============================================================
 * lang.js — Japanese / English / Spanish for the collaboration-proposal deck.
 *
 * Copied from argentina-research/assets/js/lang.js. Four differences:
 *
 *   · Japanese FIRST and Japanese by default. The room this deck was written
 *     for is the Embassy of Japan in the Dominican Republic; the other two
 *     languages are for the UASD / ASTRODOM and Comahue meetings around it.
 *   · its own storage key, so choosing Spanish here does not silently change
 *     the language of the ICHEP or Neuquén decks;
 *   · it also swaps <title> and the meta description, because with three
 *     languages the tab and the exported PDF's metadata would otherwise stay
 *     in whichever language the markup happened to be written in;
 *   · no retarget() — that existed only to move the tour map's "you are here"
 *     pin, and this deck's map is built by its own reachmap.js.
 *
 * WHY A RELOAD, NOT A LIVE SWAP
 * Three of the five slides draw their text INTO generated SVG (the all-sky
 * figure on #network, the projected part labels on #detector, the pin and stop
 * labels on #reach). Swapping the dictionary reaches anything looked up later,
 * but text already baked into a graphic stays in the old language until that
 * graphic is rebuilt. A deck that is half translated mid-talk is the one
 * outcome worth ruling out, so the flag buttons store the choice and reload
 * with ?lang=. Everything is local, so the reload is imperceptible, and the
 * current slide comes back via the hash so a presenter never loses their place.
 *
 * It is also what makes `build_slides_pdf.py --lang es` work: that passes the
 * language as ?lang= on a cold load and never touches a button.
 *
 * Load order matters: after the content files, before main.js runs
 * injectContent().
 * ============================================================ */
(function () {
  'use strict';

  const LANGS = ['ja', 'en', 'es'];      // also the left-to-right button order
  const STORE = 'ak-proposal-lang';
  const DEFAULT = 'ja';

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
  /* NO browser sniff, unlike the other decks in this repo.
     They are English-base talks where matching navigator.language is a helpful
     guess. Here the default was chosen for a specific room — the Embassy of
     Japan in Santo Domingo — and sniffing would defeat exactly that: presented
     from a borrowed Dominican laptop, navigator.language is es-DO and the deck
     would come up in Spanish for a Japanese-speaking audience. ?lang= and the
     flag buttons are the only things that override the default, and both are
     deliberate acts. */
  if (!lang) lang = DEFAULT;

  /* ---------- apply ----------
     JA and ES are full override layers over the complete English dictionary, so
     a key missing from either simply stays English. On a projector that is the
     failure mode you want. */
  const LAYER = { es: 'ES', ja: 'JA' }[lang];
  if (LAYER && window.CONTENT && window.CONTENT[LAYER]) {
    Object.assign(window.CONTENT.T, window.CONTENT[LAYER]);
  }
  if (window.CONTENT) window.CONTENT.LANG = lang;
  document.documentElement.lang = lang;

  /* The tab title and the meta description are the two strings injectContent()
     cannot reach, because neither lives in the body. Both keys are plain text
     on purpose — no markup survives a <title>. */
  if (window.CONTENT && window.CONTENT.T) {
    const T = window.CONTENT.T;
    if (T['doc.title']) document.title = T['doc.title'];
    const meta = document.querySelector('meta[name="description"]');
    if (meta && T['doc.desc']) meta.setAttribute('content', T['doc.desc']);
  }

  /* ---------- the flag buttons ----------
     Drawn as inline SVG, not emoji — emoji flags do not render on Windows,
     which is what the venue laptop will most likely be.

     Spanish is the Argentine flag, not Spain's, matching every other deck in
     this repo: the Spanish speakers this material is written for are in
     Neuquén and Santo Domingo, not in Madrid. */
  const FLAGS = {
    // Japan: white with the disc. Drawn a touch small so it reads as a flag
    // and not as a plain red dot at 40 px.
    ja: '<svg viewBox="0 0 60 40" aria-hidden="true">'
      + '<rect width="60" height="40" fill="#fff"/>'
      + '<circle cx="30" cy="20" r="12" fill="#BC002D"/></svg>',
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

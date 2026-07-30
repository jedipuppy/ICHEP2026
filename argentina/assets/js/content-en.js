/* ============================================================
 * content-en.js (Neuquén) — English copy for THIS deck only.
 *
 * Layered on top of ../../assets/js/content-en.js, which has already run and
 * defined window.CONTENT.T with the whole ICHEP wording. Everything here is
 * either
 *   · a key for one of the two added slides (#origin, #branches), or
 *   · an override, where the ICHEP wording names the wrong venue.
 * Nothing is restated just to restate it — if a line is not below, it is the
 * ICHEP line, deliberately.
 *
 * PROJECTOR RULE, inherited: the smallest type on the site is --fs-floor
 * (~34 px at 1080p). Keep every string short. If a slide overflows, cut
 * words — do not shrink type.
 *
 * The Spanish of all of this lives in content-es.js.
 * ============================================================ */

(function () {
  'use strict';
  if (!window.CONTENT || !window.CONTENT.T) {
    console.error('content-en.js (Neuquén): the shared copy file must load first');
    return;
  }

  Object.assign(window.CONTENT.T, {

    /* ---------- overrides: this is Neuquén, not Natal ---------- */
    'hero.kicker': 'Universidad Nacional del Comahue · Neuquén · August 2026',
    'footer.credit': '© Accel Kitchen · Neuquén 2026',
    'footer.ack':
      'With thanks to Ana Prieto and Dr. Susana Ramos, and to MECEN and the Facultad de Ingeniería for the invitation. Supported by the Mitsubishi Mirai Ikusei Foundation · FY2025 MEXT Minister’s Commendation. Thanks to CYRIC, KEK, J-PARC, CERN, UVSOR, IPPOG, QuarkNet — and every school in the network.',

    /* ---------- 1 · ORIGIN — the exotic atoms ----------
       The hosts asked for a short account of the research behind the outreach.
       This is it: four atoms that had to be built before they could be
       measured. The point of the slide is the last line — what carried over
       was never the atom, it was the detector. */
    'xa.kicker': 'BEFORE ANY OF THIS',
    'xa.title':
      'For fifteen years I made atoms that <span class="hl-yellow">do not exist</span> in nature.',
    'xa.lead':
      'Each one had to be built before it could be measured — and every one of them needed a detector I built by hand.',

    'xa.a1.name': 'Antihydrogen',
    'xa.a1.place': 'CERN · 2010–13',
    'xa.a1.alt': 'The antiproton beamline at CERN seen from above: a blue bending magnet, gold electrodes and foil-wrapped vacuum vessels',

    'xa.a2.name': 'Muonium',
    'xa.a2.place': 'J-PARC · 2012–16',
    'xa.a2.alt': 'A copper-shielded laboratory at J-PARC with the muonium vacuum vessel and an oscilloscope being read out',

    'xa.a3.name': 'Francium',
    'xa.a3.place': 'CYRIC, Tohoku · 2016–21',
    'xa.a3.alt': 'Kazuo Tanaka in a white lab coat beside the francium laser-cooling beamline, optics and vacuum chambers behind',

    'xa.a4.name': 'Neutron',
    'xa.a4.place': 'PSI · 2021–22',
    'xa.a4.alt': 'The n2EDM coil assembly inside the magnetically shielded room at PSI',

    'xa.q1': 'Does antimatter mirror matter?',
    'xa.q2': 'Why is there any matter at all?',

    /* ---------- 2 · BRANCHES — one detector, three directions ----------
       Deliberately spatial: up, straight ahead, down. Three fields is a list;
       three directions is one idea — and the illustration behind the slide is
       what says it, so the words here are only labels. The sentences that used
       to sit on this slide are kept below, unused, in case a version of the
       talk wants them back; the speaker narrates them now. */
    'br.kicker': 'AND WHERE IT WENT',
    'br.title': 'One detector, pointed <span class="hl-red">three ways</span>.',
    'br.hub': 'the same detector',
    'br.alt.hub': 'Render of the palm-sized cosmic-ray detector: scintillator block, SiPM board and OLED display',
    'br.alt.bg': 'Cross-section illustration: outer space with a satellite above, a city street at ground level, and soil layers with sewer pipes below',

    /* Each label says what the work IS, not what it is credited with — the
       grant and journal tags that used to sit here were noise on a slide whose
       job is to show three directions. The arrow keeps the direction.
       The alt describes what is drawn, since that is what is on screen; the
       photograph behind data-zoom-alt is one click away. */
    'br.up.head': 'Gamma-ray survey of the Galaxy',
    'br.up.alt': 'Illustration: a satellite in space with its field of view opening out towards a spiral galaxy',

    'br.in.head': 'Radiation therapy',
    'br.in.alt': 'Illustration: a particle beam entering a patient on a treatment couch, scattered radiation spraying out from the stopping point and reaching a detector panel at the side',

    'br.down.head': 'Reading the strata from below',
    'br.down.alt': 'Illustration: a detector standing inside a large sewer pipe while a cosmic-ray muon comes down through the city, the soil and the pipe wall into it',

    /* not on the slide any more — see the note above */
    'br.up.chip': 'INSPIRE → GRAPHIUM',
    'br.in.chip': 'APL Featured · Scilight',
    'br.down.chip': 'JST FOREST 2026–32',
    'br.lead': 'Small enough to carry, and it stops being only a physics instrument.',
    'br.scale.up': '500 km up',
    'br.scale.mid': 'in your hand',
    'br.scale.down': '10 m down',
    'br.up.body': 'A 10 kg gamma-ray imager with the reach of a full-size satellite instrument.',
    'br.in.body': 'Checking where a proton beam really stops, and imaging alpha therapy in a living animal.',
    'br.down.body': 'Muography from a drone inside a sewer, finding the voids that become sinkholes.',

    /* ---------- language switch ---------- */
    'ui.lang.en': 'English',
    'ui.lang.es': 'Español',
  });
})();

/* ============================================================
 * content-en.js (Neuquén — research talk) — English copy for THIS deck.
 *
 * Layered on top of ../../assets/js/content-en.js, which has already run and
 * defined window.CONTENT.T with the shared wording. Everything here is either
 * a key for one of this deck's slides, or an override where the shared wording
 * names the wrong talk. Nothing is restated just to restate it.
 *
 * PROJECTOR RULE, inherited: the smallest type on the site is --fs-floor
 * (~34 px at 1080p). Keep every string short. If a slide overflows, cut words
 * — do not shrink type.
 *
 * NUMBERS. Every figure below is taken from the body of the paper cited on the
 * same slide, never from an abstract's rounding, a press release or a summary.
 * The sources are in assets/research/ (not in Git — see .gitignore). Checked
 * values, with the trap each one avoids:
 *
 *   muonium   4 463 301.61 ± 0.71 kHz (160 ppb); "1.8 times as precise as the
 *             previous experiment at zero magnetic field" — NOT than all prior
 *             work: Liu et al. is more precise still, but at high field.
 *   francium  Fr⁺ ≈ 2×10⁵/s inside 4×10⁷/s of everything else — about 200:1,
 *             and this is the number that is easy to get wrong. τ = 267(15) s
 *             from the CCD against 272(13) s from the reference detector.
 *   neutron   fields scanned 5 µT < B < 109 µT; anomalies excluded at 95% C.L.
 *             "in 99.98 % of the 4π solid angle" — the 99.98 % is a fraction
 *             of SOLID ANGLE, not of the parameter space, and saying the
 *             latter overclaims.
 *   satellite 7°.5 at 30 s and 2°.5 at 100 s against back projection's 13°.9 at
 *             100 s; 3°–5° is the stated practical threshold for follow-up.
 *             Area is ~1/20 of ONE of BATSE's eight scintillators, not of BATSE.
 *   therapy   4.22 ± 3.68 mm along the beam axis, 0.60 ± 1.03 mm across it.
 *   ComptonNet  the conventional pipeline keeps "about 0.1 % of all events".
 *
 * Cosmology on #universe is textbook, kept round and few. The captioned
 * reference PNG that came with the artwork is NOT a source — it prints
 * "380.000 years" against two different eras and calls dark energy
 * "antigravity".
 *
 * The Spanish of all of this lives in content-es.js.
 * ============================================================ */

(function () {
  'use strict';
  if (!window.CONTENT || !window.CONTENT.T) {
    console.error('content-en.js (research): the shared copy file must load first');
    return;
  }

  Object.assign(window.CONTENT.T, {

    /* ---------- 0 · HERO ---------- */
    'hero.kicker': 'Universidad Nacional del Comahue · Neuquén · August 2026',
    'hero.title': 'Building atoms that <span class="hl-yellow">should not exist</span>',
    /* not on the slide — cut on request; the title and speaker line carry it */
    'hero.subtitle':
      'Fifteen years spent asking why there is anything here at all — and what the instruments learned to do afterwards.',
    'hero.author': 'Dr. Kazuo S. Tanaka',
    'hero.affil': 'Waseda University · Accel Kitchen · IPPOG Global Cosmics',
    'hero.hint': 'Press → or Space',

    /* ---------- 1 · UNIVERSE ----------
       Ten beats. Nine are the history everyone half-remembers; the third is the
       one that matters, and the whole talk hangs off it. */
    'uni.kicker': 'WHERE THIS STARTS',
    'uni.title': 'Everything here is what was <span class="hl-yellow">left over</span>.',
    'uni.alt.bg':
      'Illustration of the history of the universe, left to right: a bright point at the Big Bang, expanding shells carrying quarks then atoms, a dark band, then a field of galaxies with the Solar System circled at the right',

    'uni.e1.h': 'Inflation',
    'uni.e1.b': 'Space swells beyond all reckoning. Quarks appear.',
    'uni.e2.h': 'First particles',
    'uni.e2.b': 'Protons and neutrons form — and just as many antiprotons and antineutrons.',
    'uni.e4.h': 'First nuclei',
    'uni.e4.b': 'Hydrogen and helium: the only elements the universe made by itself.',
    'uni.e5.h': 'First light',
    'uni.e5.b': 'Electrons are captured, the fog lifts, and light travels freely.',
    'uni.e6.h': 'The dark ages',
    'uni.e6.b': 'No stars yet. Gravity quietly gathers whatever survived.',
    'uni.e7.h': 'The first stars',
    'uni.e7.b': 'Matter falls together and begins to burn.',
    'uni.e8.h': 'Galaxies',
    'uni.e8.b': 'Stars gather into the shapes we still see.',
    'uni.e9.h': 'Today',
    'uni.e9.b': 'One ordinary star, one small planet, and an audience on it.',

    /* the beat this slide exists for */
    'uni.ann.note':
      'Matter and antimatter met, and annihilated. On this arithmetic <span class="hl-yellow">nothing should be left</span> — yet about one particle in a billion had no partner to meet. We are the remainder.',

    /* The TIME rail carries three ticks, not one per era. At --fs-floor
       "200 million years" is about 250px wide while neighbouring eras are
       150px apart, so a tick per era simply overprints itself; the era names
       across the top already say what happened, and the marker says where we
       are. t2/t4/t6/t7/t8 are therefore NOT on the slide — kept, per the
       repo's never-delete rule, in case the rail is ever redesigned. */
    'uni.rail': 'TIME',
    'uni.t1': '10<sup>−32</sup> s',
    'uni.t5': '380,000 years',
    'uni.t9': '13.8 billion years',

    /* not on the slide — see the note above */
    'uni.t2': '10 microseconds',
    'uni.t4': '3 minutes',
    'uni.t6': '150 million years',
    'uni.t7': '200 million years',
    'uni.t8': '1 billion years',

    'uni.ask': 'So why is there anything here <span class="hl-yellow">at all</span>?',
    /* not on the slide — it read as a riddle */
    'uni.ask.sub': 'Two questions. Four atoms. Fifteen years.',

    /* ══════════ THE THEORY SECTION ══════════
       Eight slides in front of the research half, so that #origin's two
       questions arrive earned rather than asserted.

       Citations checked against the papers themselves, because the 2019 lecture
       these are built from gets one of them wrong:
         Co-60 beta decay   Wu, Ambler, Hayward, Hoppes & Hudson,
                            Phys. Rev. 105, 1413 (1957)
         the muon           Garwin, Lederman & Weinrich, Phys. Rev. 105, 1415
         pion decay         Friedman & Telegdi, Phys. Rev. 105, 1681
       The 2019 slide credits the Co-60 result to Garwin. They were published
       back to back in the same volume, which is how that happens. */

    /* ---------- 1 · LAWS ---------- */
    'law.kicker': 'BEFORE ANY OF IT',
    'law.title': 'Is this world running on <span class="hl-yellow">laws</span>?',
    'law.sim.alt': 'Illustration: a human brain suspended in a tank of liquid, wired by a bundle of electrodes to a tall computer rack standing beside it',
    'law.sim.cap': 'The simulation hypothesis: what if the world were a program? Entertaining — but no experiment could refute it. Physics bets on something testable: laws.',
    'law.rig.a': 'Rig A',
    'law.rig.b': 'Rig B',
    'law.delta': 'difference in the first angle:',
    'law.rad': 'rad',
    'law.btn.same': 'Same start',
    'law.btn.nudge': 'Nudge B by 0.001',
    'law.b1': 'Two pendulums, one law, the same start: they move identically. That is all physics assumes about the world.',
    'law.b2': 'Nudge the second one by a twentieth of a degree: within seconds the paths separate completely. <b>Determined, but not predictable.</b>',
    'law.b3': 'Quantum mechanics goes further: the same preparation can give different outcomes. Even so, the <b>laws</b> themselves do not change.',

    /* ---------- 2b · POSITRON ----------
       The evidence, before the definition. Anderson's own numbers: 63 MeV
       below the 6 mm lead plate, 23 MeV above it, in 15 000 gauss — which is
       why the two radii in the drawing are in that ratio. The identification
       needs all three statements and in this order: direction of travel first
       (from the energy loss), then sign of charge, then mass. */
    'po.kicker': 'PREDICTED FIRST, THEN PHOTOGRAPHED',
    'po.title': 'One track curved <span class="hl-red">the wrong way</span>.',
    'po.btn': 'What an electron would have done',
    'po.b1': 'In 1928 Dirac’s equation for the electron had a second solution: <b>same mass, opposite charge</b>.',
    'po.b2': 'In 1932 Anderson was photographing cosmic rays in a cloud chamber — a magnetic field, a lead plate across the middle.',
    'po.b3': 'One track bends <b>harder above the plate</b>. Less momentum there means the lead took energy from it: it was going <b>up</b>.',
    'po.b4': 'Going up, bending that way, in that field, the charge is <b>positive</b>. An electron would have curved the other way.',
    'po.b5': 'And it is far too light to be a proton. The <b>positron</b> — antimatter as a photograph, four years after the algebra.',
    'po.ref': 'Dirac, <em>Proc. R. Soc. Lond. A</em> <b>117</b>, 610 (1928) · Anderson, <em>Phys. Rev.</em> <b>43</b>, 491 (1933)',

    /* ---------- 2c · PAIR PRODUCTION ----------
       The dial is energy AVAILABLE TO MAKE MASS, so both marks on it are just
       2mc²: 1.022 MeV and 1.876 GeV. The fixed-target arithmetic — 5.6 GeV of
       beam for an antiproton pair, which is why the Bevatron was built at
       6.2 GeV — belongs in b4, where it is about machines rather than about
       the threshold. See assets/js/pairprod.js and README. */
    'pp.kicker': 'AND NOW, MADE TO ORDER',
    'pp.title': 'Enough energy, and a pair <span class="hl-yellow">appears</span>.',
    'pp.btn.up': 'More energy',
    'pp.btn.down': 'Less',
    'pp.say.no': 'Not enough. Nothing is made.',
    'pp.say.e': 'An electron and a positron, together.',
    'pp.say.p': 'A proton and an antiproton, together.',
    'pp.b1': '<b>E = mc²</b> read backwards: energy becomes mass. And always for <b>two</b> — charge and baryon number are conserved.',
    'pp.b2': 'An electron and a positron cost <b>2m<sub>e</sub>c² = 1.022 MeV</b>. Below that line, keep firing all you like: nothing comes out.',
    'pp.b3': 'Above it the pair appears, curling <b>opposite ways</b> out of one point. Anderson’s photograph, on demand.',
    'pp.b4': 'A proton is 1836 times heavier: <b>1.88 GeV</b>. Fixed-target that means a 5.6 GeV beam — the Bevatron, built at 6.2 GeV, found it in 1955.',
    'pp.b5': 'CERN’s Antiproton Decelerator makes them by the million. <b>The antihydrogen later in this talk is built out of them.</b>',
    'pp.ref': 'Chamberlain, Segrè, Wiegand &amp; Ypsilantis, <em>Phys. Rev.</em> <b>100</b>, 947 (1955)',

    /* ---------- 3 · ANTIPARTICLE ---------- */
    'ap.kicker': 'THE OTHER HALF OF THE LEDGER',
    'ap.title': 'Every particle has an <span class="hl-red">opposite</span>.',
    'ap.op': 'flip the charge',
    /* the row that breaks C. Neutrino helicity is the textbook picture:
       only left-handed neutrinos (and only right-handed antineutrinos) have
       ever been observed — Goldhaber 1958 onward. */
    'ap.cell.nu': 'neutrino — observed only left-handed',
    'ap.cell.nubar': 'left-handed antineutrino: not observed',
    'ap.nu1': 'One particle does not fit: the neutrino. Every neutrino ever observed turns <b>against</b> its motion — left-handed.',
    'ap.nu2': 'C turns it into a left-handed antineutrino — a particle that has <b>never been observed</b>. In the weak interaction, C is not an exact symmetry.',
    'ap.cell.e': 'electron',
    'ap.cell.p': 'positron',
    'ap.t1.k': 'mass', 'ap.t1.v': 'identical',
    'ap.t2.k': 'charge', 'ap.t2.v': 'opposite',
    'ap.t3.k': 'spin', 'ap.t3.v': 'opposite',
    'ap.punch': 'So C alone is not the full matter–antimatter map: the <b>direction of the turning</b> has to come with it.',

    /* ---------- 4 · ANTIWORLD ---------- */
    'aw.kicker': 'SO — BUILD THE OTHER WORLD',
    'aw.title': 'Turn every charge around. Is <span class="hl-yellow">that</span> the antimatter world?',
    'aw.op': 'charge',
    'aw.cell.ours': 'our world',
    'aw.cell.c': 'every charge reversed',
    'aw.b1': 'Watch the two turning arrows: C moves neither. Only the charge changes; the turning stays as it was.',
    'aw.punch': 'Real antiparticles turn the other way from this. C alone does not reproduce the antimatter world.',

    /* ---------- 5 · CP ---------- */
    'cp.kicker': 'ADD A MIRROR',
    'cp.title': 'Charge, and then <span class="hl-yellow">left for right</span>.',
    'cp.op.c': 'charge',
    'cp.op.p': 'mirror',
    'cp.cell.ours': 'our world',
    'cp.cell.c': 'charge reversed',
    'cp.cell.cp': 'the antimatter world',
    /* beat 4 — the word the whole argument needs */
    'cp.b1': 'Turning measured along the motion is a particle’s “handedness” — its <b>helicity</b>. The mirror reverses it; C leaves it alone.',
    /* the 2x2 of what has actually been seen — only the diagonal */
    'nv.left': 'left-handed',
    'nv.right': 'right-handed',
    'nv.nu': 'neutrino',
    'nv.nubar': 'antineutrino',
    'nv.seen': 'observed',
    'nv.never': 'never seen',
    'nv.cap': 'Everything observed so far sits on the diagonal. C alone or P alone lands in an empty box; <b>C and P together</b> join the two real ones.',
    'cp.punch': 'Applied together, the left-handed neutrino becomes the right-handed antineutrino — the one that exists. The combined operation is called <b>CP</b>.',

    /* ---------- 6 · PARITY ---------- */
    'pa.kicker': 'BUT IS THE MIRROR EVEN A SYMMETRY?',
    'pa.title': 'Nature can tell <span class="hl-red">left from right</span>.',
    'pa.r1.h': 'Buildings',
    'pa.r1.b': 'A skyline is asymmetric by choice.',
    'pa.r1.alt': 'Illustration: a row of city buildings with a tall tower at one end and a low block at the other, so the skyline is clearly asymmetric',
    'pa.r2.h': 'Your heart',
    'pa.r2.b': 'On the left. Usually.',
    'pa.r2.alt': 'Illustration: a human torso seen from the front with the internal organs drawn, the heart clearly offset to one side',
    'pa.r2.v': 'Mirrored people exist — 1 in 10,000',
    'pa.r3.h': 'Alanine, an amino acid',
    'pa.r3.b': 'Two mirror forms — <b>chirality</b>. Chemically identical, yet every protein on Earth uses only the <b>left-handed</b> one.',
    'pa.r3.v': 'Proteins: L only',
    'pa.r4.h': 'Cobalt-60',
    'pa.r4.b': 'Spins aligned, the electrons leave <b>against the spin</b> — never along it. The mirror world would aim them the other way.',
    'pa.r4.v': 'Never observed',
    'pa.ok': 'Allowed — and built',
    'pa.punch': 'The first three are convention, accident and history. The last is a law of nature: <b>the weak interaction tells left from right</b>.',
    'pa.ref': 'Wu <em>et al.</em>, <em>Phys. Rev.</em> <b>105</b>, 1413 (1957) · Garwin, Lederman &amp; Weinrich, <em>ibid.</em> 1415',

    /* ---------- 6b · CP VIOLATION, MEASURED ----------
       δ_L = 3.3e-3 is the PDG world average of K_L's semileptonic charge
       asymmetry; R = 2e-3 is Christenson et al.'s own 1964 number for the
       forbidden 2π decay. NEITHER comes from assets/research/ — they are
       textbook values, cited like hydrogen's 21 cm line. See README. */
    'kv.kicker': 'SO IS CP THE PERFECT SYMMETRY?',
    'kv.title': 'One particle keeps <span class="hl-yellow">score</span>.',
    'kv.b1': 'The long-lived kaon is an almost exact 50:50 blend of a particle and its antiparticle — which makes it an impartial judge between the two.',
    'kv.b2': 'It has two mirror decays: one produces a positron, the other an electron. If CP were exact, the two would occur equally often.',
    'kv.b3': 'Counting ten million decays, the positron side comes out <b>3 per 1000 more often</b>. This has been measured since 1964, in kaons and in B mesons.',
    'kv.b4': 'So CP is broken — but this bias falls <b>orders of magnitude short</b> of explaining the matter in the universe. Additional sources are expected; <b>an EDM would be direct evidence of them</b>.',
    'kv.minus': 'electrons',
    'kv.plus': 'positrons',
    'kv.diff': 'lead',
    'kv.permil': 'per 1000',
    'kv.btn': '+1 000 000 decays',
    'kv.ref': 'Christenson, Cronin, Fitch &amp; Turlay, <em>PRL</em> <b>13</b>, 138 (1964) · PDG: δ<sub>L</sub> = 3.3 × 10<sup>−3</sup>',

    /* ---------- 7 · TIME REVERSAL ---------- */
    'tr.kicker': 'AND ONE MORE OPERATION',
    'tr.title': 'Run the film <span class="hl-yellow">backwards</span>.',
    'tr.op.t': 'time',
    'tr.op.c': 'charge',
    'tr.op.p': 'mirror',
    'tr.cell.ours': 'our world',
    'tr.cell.t': 'time reversed',
    'tr.cell.c': 'charge reversed',
    'tr.cell.cp': 'CP — the antimatter world',
    'tr.ask': 'the same?',
    'tr.punch': 'Not the same picture — T never touches charge. Same <b>physics</b>, though?',

    /* ---------- 8 · ENTROPY ---------- */
    'en.kicker': 'BUT SURELY TIME ONLY GOES ONE WAY',
    'en.title': 'Twenty-four particles, and <span class="hl-yellow">no arrow of time</span>.',
    'en.left': 'left',
    'en.right': 'right',
    'en.ways': 'arrangements out of',
    'en.strip': 'every split, by how many arrangements give it',
    'en.btn.play': 'Release',
    'en.btn.rev': 'Reverse time',
    'en.b1': 'Reverse every velocity and the same law walks them back. Nothing here is irreversible.',
    'en.b2': '1 arrangement in 16 million: <b>improbable, not forbidden</b> — the button just did it.',
    'en.b3': 'One particle, no crowd: reversed, it looks normal. <b>The arrow belongs to crowds, not the law.</b>',

    /* ---------- 9 · CPT ---------- */
    'ct.kicker': 'ALL THREE AT ONCE',
    'ct.title': 'C, then P, then T — and back to the <span class="hl-yellow">start</span>?',
    'ct.op.c': 'charge',
    'ct.op.p': 'mirror',
    'ct.op.t': 'time',
    'ct.cell.e': 'an electron',
    'ct.cell.c': 'charge reversed',
    'ct.cell.cp': 'a real positron',
    'ct.cell.cpt': 'still a positron',
    /* the flip ledger. ct.seal.* below are OFF the slide — the ledger
       DERIVES what the seal used to assert. */
    'ct.lg.net': 'net',
    'ct.lg.q': 'charge',
    'ct.lg.p': 'motion',
    'ct.lg.s': 'turning',
    'ct.lg.opp': 'opposite',
    'ct.lg.opp2': 'opposite',
    'ct.lg.same': 'same',
    /* what the theorem promises. NOT "the same particle" — it is a positron,
       and saying otherwise was the error this slide was built to avoid. */
    /* not on the slide — replaced by the ledger, which derives this */
    'ct.seal.h': 'identical',
    'ct.seal.1': 'mass',
    'ct.seal.2': 'lifetime',
    'ct.seal.3': 'decay rate',
    'ct.b1': 'Motion was flipped twice, so it ends up unchanged. Charge and turning were each flipped once: the result is exactly the antiparticle defined earlier — same mass, same lifetime.',
    /* the mirror-orientation subtlety. A head-on mirror reverses travel and
       keeps turning; a sideways mirror does the opposite; the two final states
       differ only by a rotation. What EVERY mirror flips is helicity. */
    'ct.conv': 'A head-on mirror reverses the travel; a sideways one would reverse the turning — the same result, seen rotated. Every mirror flips the <b>helicity</b>.',
    'ct.punch': 'C, P and CP are broken in experiments; CPT, so far, never. And the small breaking of CP is part of why matter survived.',
    'ct.ref': 'Christenson, Cronin, Fitch &amp; Turlay, <em>PRL</em> <b>13</b>, 138 (1964) · BaBar, <em>PRL</em> <b>109</b>, 211801 (2012)',

    /* ---------- 2 · ORIGIN — the exotic atoms (chapter opener) ---------- */
    'xa.kicker': 'HOW YOU ASK THAT QUESTION',
    'xa.title':
      'You build atoms that <span class="hl-yellow">do not exist</span> in nature.',
    'xa.lead':
      'Each one has to be made before it can be measured — and every one of them needed a detector built by hand. The next four slides are those four atoms.',

    'xa.a1.name': 'Antihydrogen',
    'xa.a1.place': 'CERN · 2010–13',
    'xa.a1.alt': 'The antiproton beamline at CERN seen from above: a blue bending magnet, gold electrodes and foil-wrapped vacuum vessels',

    'xa.a2.name': 'Muonium',
    'xa.a2.place': 'J-PARC · 2012–16',
    'xa.a2.alt': 'A copper-shielded laboratory at J-PARC with the muonium vacuum vessel and an oscilloscope being read out',

    'xa.a3.name': 'Francium',
    'xa.a3.place': 'CYRIC · 2016–21',
    'xa.a3.alt': 'Kazuo Tanaka in a white lab coat beside the francium laser-cooling beamline, optics and vacuum chambers behind',

    'xa.a4.name': 'Neutron',
    'xa.a4.place': 'PSI · 2021–22',
    'xa.a4.alt': 'The n2EDM coil assembly inside the magnetically shielded room at PSI',

    'xa.q1': 'Does antimatter mirror matter?',
    'xa.q2': 'Why is there any matter at all?',

    /* ---------- 3 · ANTIHYDROGEN ---------- */
    'ah.kicker': 'CERN · ANTIPROTON DECELERATOR · 2010',
    'ah.title':
      'One antiproton, one positron, and <span class="hl-yellow">nothing else in the universe like it</span>.',
    'ah.fig.alt': 'Animation: a hydrogen atom, then the same atom with its electron spin turned over so a tiny energy gap opens and a 21 cm photon leaves; below, antihydrogen built from an antiproton and a positron with an identical gap; finally both frequencies landing on the same tick of one axis',
    'ah.fig.cap': 'The same measurement on matter and on antimatter: if CPT holds, the two frequencies coincide exactly.',
    'ah.photo.alt': 'The antiproton beamline at CERN seen from above: a blue bending magnet, gold electrodes and foil-wrapped vacuum vessels',
    'ah.b1': 'A proton and an electron, each spinning: the simplest atom there is.',
    'ah.b2': 'Flip the electron’s spin: the energy shifts by a hair — the 21 cm line.',
    'ah.b3': 'Build the same atom from antimatter: CPT says the gap must be identical.',
    'ah.b4': 'Measure both: one confirmed difference would falsify the theorem.',
    'ah.b5': 'My part was the beam: I built the positron-plasma imager.',

    /* the strip of three. Names and subjects only — no figures, because three
       numbers at --fs-floor across a third of a column each will not fit, and
       the BASE and ALPHA-g papers are not in assets/research/. See README. */
    'ah.x1.h': 'Hyperfine',
    'ah.x1.b': 'ASACUSA · this work',
    'ah.x2.h': 'Magnetic moment',
    'ah.x2.b': 'BASE · the antiproton’s spin',
    'ah.x3.h': 'Gravity',
    'ah.x3.b': 'ALPHA-g · does it fall?',
    'ah.ref': 'Y. Enomoto <em>et al.</em> (ASACUSA), <em>Phys. Rev. Lett.</em> <b>105</b>, 243401 (2010)',

    /* ---------- 4 · MUONIUM ---------- */
    'mu.kicker': 'J-PARC · MATERIALS AND LIFE SCIENCE FACILITY',
    'mu.title':
      'A hydrogen atom with <span class="hl-yellow">no nucleus at all</span>.',
    'mu.fig.alt': 'Animation: on the left a hydrogen atom whose proton has three quarks moving inside it, on the right muonium built from a muon and an electron with nothing inside either; under each an energy gap, with a wide uncertainty band on the hydrogen side and a hairline one on the muonium side; then two chips, g minus 2 and EDM',
    'mu.fig.cap': 'A hydrogen-like atom with no internal structure to model — so theory and measurement can be compared exactly.',
    'mu.photo.alt': 'A copper-shielded laboratory at J-PARC with the muonium vacuum vessel and an oscilloscope being read out',
    'mu.b1': 'A proton has structure inside. A muon and an electron have <b>none</b>.',
    'mu.b2': 'So muonium’s gap can be calculated as exactly as it is measured.',
    'mu.b3': '4 463 301.61 ± 0.71 kHz — <b>160 ppb</b>. It fixes the muon’s magnetic moment.',
    'mu.b4': 'That same moment carries <b>g−2</b> and the muon’s EDM — where CP would show.',
    'mu.ref': 'S. Nishimura <em>et al.</em> (MuSEUM), <em>Phys. Rev. A</em> <b>104</b>, L020801 (2021)',

    /* ---------- 5 · FRANCIUM ---------- */
    'fr.kicker': 'CYRIC, TOHOKU UNIVERSITY · 2016–21',
    'fr.title':
      'Finding the one atom in two hundred that <span class="hl-yellow">glows in the dark</span>.',
    'fr.fig.alt': 'Animation: an electron with its spin drawn as a loop and a small plus and minus pulled apart along the spin axis; the time-reversal operator is applied and the spin loop turns over while the charge offset does not; below, the same electron inside a francium atom with the amplification marked, and a scatter of grey ions with one glowing',
    'fr.fig.cap': 'With time reversed, turning and charge stop agreeing — that mismatch is what an EDM would reveal.',
    'fr.photo.alt': 'Kazuo Tanaka in a white lab coat beside the francium laser-cooling beamline, optics and vacuum chambers behind',
    'fr.b1': 'An EDM is charge pulled apart <b>along the spin axis</b>. None has been detected so far, in any particle.',
    'fr.b2': 'Reverse time: the spin turns over, the charge offset does not — a nonzero EDM would break T.',
    'fr.b3': 'Too small on a bare electron. Francium magnifies it about <b>900 times</b>.',
    'fr.b4': 'Francium has to be made first: 2 × 10<sup>5</sup> a second inside 4 × 10<sup>7</sup> of gold.',
    'fr.ref': 'K. S. Tanaka <em>et al.</em>, <em>Nucl. Instrum. Methods A</em> <b>1017</b>, 165803 (2021)',

    /* ---------- 6 · NEUTRON ---------- */
    'nt.kicker': 'PAUL SCHERRER INSTITUT · ULTRACOLD NEUTRON SOURCE · 2021',
    'nt.title':
      'Is the neutron <span class="hl-yellow">lopsided</span> inside?',
    'nt.fig.alt': 'Animation: a neutron with quarks moving inside it and a small plus and minus pulled apart along its spin axis; the time-reversal operator turns the spin over while the charge offset stays; below, ultracold neutrons in a bottle between a magnetic and an electric field with the spin precessing, and a sphere the size of the Earth carrying a tiny caliper mark',
    'nt.fig.cap': 'The same question as francium, asked of a neutral particle.',
    'nt.photo.alt': 'The n2EDM coil assembly inside the magnetically shielded room at PSI',
    'nt.b1': 'Neutral outside — but there are quarks inside, and they could sit off-centre.',
    'nt.b2': 'Run T again: spin over, charge unmoved. <b>The same broken symmetry.</b>',
    'nt.b3': 'Hold ultracold neutrons in a bottle, let the spin precess, then <b>flip the field</b>.',
    'nt.b4': 'Nothing yet: below 1.8 × 10<sup>−26</sup> e·cm. <b>Earth-sized, that is a micrometre.</b>',
    'nt.ref': 'C. Abel <em>et al.</em> (nEDM), <em>Phys. Rev. Lett.</em> <b>124</b>, 081803 (2020) · successor: n2EDM',

    /* ---------- 7 · BRANCHES — three directions (chapter opener) ---------- */
    'br.kicker': 'AND THEN THE INSTRUMENTS LEFT THE LAB',
    'br.title': 'One detector, pointed <span class="hl-red">three ways</span>.',
    'br.alt.bg': 'Cross-section illustration: outer space with a satellite above, a city street at ground level, and soil layers with sewer pipes below',
    'br.up.head': 'Gamma-ray survey of the Galaxy',
    'br.up.alt': 'Illustration: a satellite in space with its field of view opening out towards a spiral galaxy',
    'br.in.head': 'Radiation therapy',
    'br.in.alt': 'Illustration: a particle beam entering a patient on a treatment couch, scattered radiation spraying out from the stopping point and reaching a detector panel at the side',
    'br.down.head': 'Reading the strata from below',
    'br.down.alt': 'Illustration: a detector standing inside a large sewer pipe while a cosmic-ray muon comes down through the city, the soil and the pipe wall into it',

    /* ---------- 8 · SATELLITE ---------- */
    'sat.kicker': 'GRAPHIUM SATELLITE · LAUNCH PLANNED 2027',
    'sat.title':
      'A gamma-ray camera that weighs <span class="hl-yellow">ten kilograms</span>.',
    'sat.fig.alt': 'Animation: a small satellite over the Earth’s limb; gamma photons arrive one by one from a distant burst and land as dots on a sky map, whose error circle tightens as the count grows. A button adds more photons.',
    'sat.fig.cap': 'Every photon that arrives draws one dot — with enough of them, the blank MeV sky starts to fill in.',
    'sat.photo.alt': 'CAD rendering of the microsatellite with its panels open, the Compton camera stack inside',
    'sat.b1': 'The MeV sky is still nearly blank: since COMPTEL (1991), about 30 steady sources. These rays never reach the ground.',
    'sat.b2': 'What shines there are the lines of element-making: gold’s <b>412 keV</b>, born in neutron-star mergers — <b>the same gold line as the mouse</b>.',
    'sat.b3': 'GRAPHIUM (50 kg, 550 km) surveys the galactic plane by night; inside, INSPIRE: ~10 kg, <b>30 keV–3 MeV</b>, the medical camera’s two windows.',
    'sat.b4': 'Below a few hundred keV it matches COSI’s planned sensitivity — a Crab-like source becomes an image in ~<b>10⁶ s</b>.',
    'sat.btn': 'more photons',
    'sat.ref': 'Tanaka, Kataoka <em>et al.</em>, Space Sci. &amp; Tech. Conf. 1X01 (2025) · GRAPHIUM / INSPIRE',

    /* ---------- 9 · THERAPY ---------- */
    'th.kicker': 'KOBE PROTON CENTER',
    'th.title':
      'Where did the beam <span class="hl-yellow">actually stop</span>?',
    'th.fig.alt': 'Animation: a body cross-section with a tumour; protons fly in from the left, slow down and stop on the tumour with a flash; secondary particles scatter back out to a corset of detectors on the skin, and a Bragg curve with a marker shows the reconstructed stopping depth. A button changes the beam depth.',
    'th.fig.cap': 'The beam stops at one depth — and what escapes the body carries that depth out with it.',
    'th.photo.alt': 'Fitting the 62-scintillator detector corset around a torso phantom at the proton centre',
    'th.b1': 'Protons drop almost all their energy at one depth and stop: the virtue and the risk at once.',
    'th.b2': 'Some particles scatter back out; the corset of 62 detectors on the skin catches them — each carries the depth.',
    'th.b3': 'From them the stopping point is reconstructed: <b>4.22 ± 3.68 mm along the beam</b>, with no extra dose.',
    'th.b4': 'Below the sketch, the real thing: the measured beam stopping in the CT slice. On the right, the corset itself.',
    'th.btn': 'change the depth',
    'th.real.alt': 'CT cross-section with the measured proton dose overlaid: the beam enters from the left and stops inside the body, marked by dashed lines',
    'th.ref': 'S. Sato <em>et al.</em>, <em>Appl. Phys. Lett.</em> <b>124</b>, 213701 (2024)',

    /* ---------- 9b · MOUSE — dual-nuclide drug imaging ----------
       Koshikawa et al., APL 126, 103702 (2025). All numbers are the paper's:
       At-211 79 keV x rays, half-life 7.2 h; Au-198 412 keV gammas, 2.7 days;
       one hybrid Compton camera imaging both windows simultaneously; the At
       no longer imageable 2 days after injection while the Au still is. */
    'ms.kicker': 'WASEDA · DRUG IMAGING · 2025',
    'ms.title': 'Two radioactive clocks, <span class="hl-yellow">one camera</span>.',
    'ms.fig.alt': 'Animation: a mouse with two tracers glowing inside it — astatine-211 in red and gold nanoparticles in yellow — each blinking as it decays; two half-life bars drain at different speeds while a camera below watches both energy windows; a button advances time by twelve hours',
    'ms.fig.cap': 'Above, the idea; here, the two real windows — and on the right, the mouse being measured.',
    'ms.b1': 'Targeted alpha therapy uses <sup>211</sup>At: it acts where it gathers, but its <b>7.2 h</b> half-life is too short to follow for days.',
    'ms.b2': 'So it rides on activated gold (<sup>198</sup>Au, <b>2.7 days</b>): the carrier itself is a label that cannot fall off.',
    'ms.b3': 'One hybrid camera watches both windows at once: <b>79 keV the At, 412 keV the gold</b> — the same moment.',
    'ms.b4': 'Two days on, the At has burned out; the gold still reports where the drug went. <b>Short to treat, long to follow.</b>',
    'ms.au.alt': 'Gamma-ray image of the mouse in the 412 keV window: the gold nanoparticles',
    'ms.at.alt': 'X-ray image of the mouse in the 79 keV window: the astatine-211',
    'ms.au.cap': '412 keV — the gold',
    'ms.at.cap': '79 keV — the <sup>211</sup>At',
    'ms.btn': '+12 hours',
    'ms.photo.alt': 'The actual measurement: the mouse on the imaging stage with the hybrid Compton camera beside it',
    'ms.ref': 'N. Koshikawa <em>et al.</em>, <em>Appl. Phys. Lett.</em> <b>126</b>, 103702 (2025)',

    /* ---------- 10 · MUOGRAPHY ---------- */
    'mg.kicker': 'JST FOREST · 2026–32',
    'mg.title':
      'Sending the detector <span class="hl-yellow">into the sewers</span>.',
    'mg.fig.alt': 'Illustration of a city block in cross-section: muons come down through the streets as bright tracks, a detector robot rides the sewer pipe, and a window of soil above it is rendered as a density map; animated muons keep falling along the drawn tracks',
    'mg.fig.cap': 'Muons arrive from the sky for free; the robot in the sewer counts them, and the soil above turns transparent.',
    'mg.photo.alt': 'The readout: a light guide over an 8 × 8 array of silicon photomultipliers wired in a resistor chain, read from four corners, beside a reconstruction resolving every scintillator pixel',
    'mg.b1': '17 % of Japan’s sewers are past their design life. In 2024 a road fell into one.',
    'mg.b2': 'Cameras see the pipe. Nothing sees the ground <b>around</b> it, where voids form.',
    'mg.b3': 'Muons do. Drive the detector along the pipe and map density from under the street.',
    'mg.b4': 'Under 10 kg, under 8 W — <b>1681 pixels read out through four wires</b>.',
    'mg.ref': 'JST FOREST 2026–32 · principal investigator',

    /* ---------- chrome ---------- */
    'ui.more': 'more',
    'ui.lang.en': 'English',
    'ui.lang.es': 'Español',
    'ui.lang.ja': '日本語',

    'footer.credit': '© Accel Kitchen · Neuquén 2026',
    'footer.ack':
      'With thanks to Ana Prieto and Dr. Susana Ramos, and to the Facultad de Ingeniería for the invitation. The work shown here was done with ASACUSA at CERN, MuSEUM at J-PARC, CYRIC at Tohoku University, the UCN group at PSI, and the Kataoka laboratory at Waseda — and belongs to all of them.',
  });
})();

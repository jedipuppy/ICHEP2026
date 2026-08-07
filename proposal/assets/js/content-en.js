/* ============================================================
 * content-en.js — every string on the proposal deck, in English.
 *
 * This is the BASE dictionary. assets/js/content-ja.js and content-es.js are
 * override layers on top of it (see lang.js), so a key missing from either of
 * those falls back to what is written here rather than to an empty slide.
 * Japanese is the deck's default language, but English is still the base,
 * matching every other deck in this repo.
 *
 * main.js injects these into [data-t] as innerHTML, so inline markup is
 * allowed and expected — <b>, <span class="hl-red">, &nbsp;. Alt text and
 * aria-labels come through [data-t-alt] and are plain text.
 *
 * PROJECTOR RULE (inherited from ../../assets/js/content-en.js):
 *   --fs-floor is ~34 px at 1080p and nothing is set below it. If a slide
 *   overflows, CUT WORDS — do not shrink type. That is why everything here is
 *   shorter than it wants to be.
 *
 * WHERE THE NUMBERS COME FROM. Every figure below is traceable, because this
 * deck is shown to an embassy and to a university faculty:
 *   · detector specs, 300+ units, ~300 students/year → proceedings/paper.tex
 *   · 200+ students now running, 19 countries        → ../assets/js/content-en.js
 *   · 112 groups / 28 countries                      → International Cosmic Day 2025
 *   · May 2024 storm seen from Japan and Chicago     → ../assets/img/forbush-goes.svg
 *
 * TWO THINGS DELIBERATELY NOT SAID:
 *   · No percentage for the Forbush dip. ../../assets/js/content-en.js:304-308
 *     records that the "~15 %" once used on #storm is not a confirmed
 *     measurement — the reconstruction in charts.js gives 4.4–6.4 %. A number
 *     this room could check is not worth guessing at.
 *   · Japan is NOT described as leading the whole field. It leads Telescope
 *     Array and the CTAO Large-Sized Telescope programme, and it participates
 *     in Auger. Naming the three separately is both accurate and stronger than
 *     a sweeping claim in front of people who know the field.
 * ============================================================ */

window.CONTENT = window.CONTENT || {};

window.CONTENT.T = {

  /* ---------- document chrome (plain text — lang.js puts these in <title>) ---------- */
  'doc.title': 'Cosmic rays as a shared classroom — a collaboration proposal',
  'doc.desc': 'A five-minute proposal: a student-built cosmic-ray detector, a '
    + 'global school observation network, and what Japan and the Dominican '
    + 'Republic could build together.',

  /* ---------- UI ---------- */
  'ui.lang.ja': '日本語',
  'ui.lang.en': 'English',
  'ui.lang.es': 'Español',
  'ui.openLink': 'Open the project site →',

  /* ══════════════ 1 · NETWORK — why it has to be global ══════════════ */
  'net.kicker': 'ONE SKY, TWO HEMISPHERES',
  'net.title': 'No single site can see the <span class="hl-yellow">whole sky</span>',
  /* "cannot see all of it", not "sees only half": a site does reach past its own
     hemisphere, it is just blind to a cap of sky around the far pole. The
     figure beside this line draws exactly that, so the wording has to match it. */
  'net.body': 'The highest-energy particles arrive from somewhere. To ask where, '
    + 'you need the whole sky — and no single site on Earth can see all of it.',

  /* per-site copy. Names and coordinates live in assets/js/skymap.js, because
     they are notation, not prose. */
  'net.o.ta.where': 'Utah, USA · 39°N',
  'net.o.ta.role': 'Led by Japan (ICRR, Univ. of Tokyo)',
  'net.o.auger.where': 'Malargüe, Argentina · 35°S',
  'net.o.auger.role': 'Japan is a participating country',
  'net.o.ctan.where': 'La Palma, Spain · 29°N',
  'net.o.ctan.role': 'Japan leads the Large-Sized Telescope',
  'net.o.ctas.where': 'Paranal, Chile · 25°S',
  'net.o.ctas.role': 'Japan leads the Large-Sized Telescope',

  'net.legend.uhecr': 'Highest-energy cosmic rays',
  'net.legend.gamma': 'Gamma rays',

  /* the all-sky figure beside the map */
  'net.sky.title': 'The oval is the whole sky',
  'net.mode.north': 'North only',
  'net.mode.south': 'South only',
  'net.mode.both': 'Both',
  'net.sky.blind': 'never observed',
  'net.sky.full': 'the whole sky',
  /* The figure never said in words what it is. index.html:246's aria-label is
     the clearest sentence about it anywhere in the project and only a screen
     reader ever gets it. Also disambiguates the ±60°/0° that skymap.js:275
     draws: those are DECLINATION, and they sit a few inches from the 39°N
     terrestrial latitudes on the map beside them.
     .net-hint is deliberately below --fs-floor (proposal.css:388-391), so it
     takes this at one line and charges the map nothing. */
  /* `degrees =` and `· click` were both cut after this wrapped to two lines at
     1440×900 (measured). The mode buttons directly above are self-evidently
     clickable; the JA hint keeps its click cue because it has the room. */
  'net.sky.hint': 'sky latitude (declination) · shaded = seen · hatched = never',

  'net.closing': 'Japan is inside <b>every</b> one of these — north and south. '
    + 'A network is the instrument.',

  /* ══════════════ 2 · WHY — cosmic rays as the teaching subject ══════════════ */
  'why.kicker': 'THE TEACHING PROBLEM',
  'why.title': 'Radiation is hard to teach. <span class="hl-red">Cosmic rays are not.</span>',
  /* THE ONLY PLACE ON THE DECK WHERE "cosmic ray" AND "muon" ARE DEFINED.
     Both are the subject of every slide and neither was defined anywhere,
     in any language, until this line. Wording is lifted from
     lecture/assets/js/i18n.js:66 (premise.cosmic) so the student course and
     this deck say the same sentence.
     Paid for by cutting `free, everywhere, all day` — the table directly
     beneath restates every one of those words a row at a time (why.r2.b
     `Free`, why.r4.b, why.r5.b `24 hours a day`). The lead was previewing
     its own table. */
  'why.body': 'Cosmic rays are particles from space; what reaches the ground '
    + 'is a muon. And it is coming through the roof right now.',

  'why.col.source': 'A sealed source',
  'why.col.cosmic': 'Cosmic rays',

  /* Every cell holds to ONE line. The columns are ~24 characters wide, and five
     rows each taking a second line is what pushes the table past the photograph
     beside it. */
  'why.r1.k': 'Licence',
  'why.r1.a': 'Regulated per country',
  'why.r1.b': 'None needed',
  'why.r2.k': 'Cost',
  'why.r2.a': 'Buy, store, dispose',
  'why.r2.b': 'Free',
  'why.r3.k': 'Safety',
  'why.r3.a': 'Custody and dose logs',
  /* Was `The dose you live in` — a statement about the AUDIENCE's dose, which
     a lay listener parses as "we put children in the radiation they are
     already in". This states a fact about the activity instead, and answers
     why.r3.a head-on: a source needs a dose log because it adds dose. */
  'why.r3.b': 'Adds no dose at all',
  'why.r4.k': 'Where',
  'why.r4.a': 'A controlled area',
  'why.r4.b': 'A roof, a bus, a hill',
  'why.r5.k': 'When',
  'why.r5.a': 'While the lab is open',
  'why.r5.b': 'Falling 24 hours a day',

  'why.count.label': 'muons through a palm',
  /* The ticker is NOT a measurement: whycosmic.js:36,67 runs a seeded Poisson
     at RATE = 1.6/s. It sits beside a photograph of a real detector and under
     ?static the handout prints a settled number, so unlabelled it reads as
     live data. .why-ticker is an absolutely-positioned scrim, so this extra
     line grows the gradient and moves nothing else on the slide. */
  'why.count.sub': 'about one or two every second — a simulation at the measured rate',
  'why.alt.photo': 'Students on the pavement reading out the counts themselves',
  'why.closing': 'The one particle-physics experiment a school can actually run.',

  /* ══════════════ 3 · DETECTOR — the 3D exploded view ══════════════
     Same keys as the shared ICHEP deck for the seven part labels and the four
     detection stages, so ../assets/js/exploded.js finds what it expects. */
  /* The most-reused hook in the repo (script.html:363, content-en.js:350-351
     on the ICHEP deck, PLIJ2026/fill_entrysheet.py:123) and it was absent
     here. It is the one line that tells a non-scientist WHY a palm-sized
     detector matters, before they see it. The old kicker was pure repetition
     of det.title (`assembled by the student`), so it pays for this in full. */
  'det.kicker': 'CHEMISTRY HAS BEAKERS. WHAT DOES PARTICLE PHYSICS HAVE?',
  'det.title': 'Palm-sized, and <span class="hl-yellow">assembled by the student</span>',
  /* The three verbs are now MAPPED onto the three named parts. Before, the
     verbs and the part names were in separate sentences, so `scintillator`,
     `SiPM` and `board` floated on the 3D rail attached to nothing. This makes
     the 12ch rail legible without touching it. The mapping is the one
     lecture/assets/js/i18n.js:206 (det.note) already makes.
     Paid for by `glue the sensor to the scintillator` → `glue`: the objects
     of those verbs are now stated one clause earlier, in the parentheses. */
  'det.body': 'Three jobs inside: <b>make light</b> (scintillator), '
    + '<b>count light</b> (SiPM), <b>write it down</b> (board). '
    + 'Students glue, light-tight and solder it themselves.',

  'det.g.scint': 'Plastic <span class="hl-blue">scintillator</span>',
  'det.g.sensor': 'Photosensor board',
  'det.g.sipm': '<span class="hl-yellow">SiPM</span>',
  'det.g.pcb': 'Main board',
  'det.g.oled': 'OLED counter',
  'det.g.jacks': 'Coincidence ports',
  'det.g.nano': 'ESP32 &amp; SD logger',

  'det.fx.muon': 'A muon arrives',
  'det.fx.light': 'Scintillation light',
  'det.fx.pulse': 'Electrical pulse',
  'det.fx.count': 'One more count',

  'det.alt': 'Exploded view of the cosmic-ray detector',
  'det.hint': 'drag to rotate',

  /* specs. Sourced from proceedings/paper.tex, not from the press release —
     the two disagree, and the published version is the one this room can look
     up. */
  /* Five chips on ONE line — they do not wrap, and a second row of chips comes
     straight off the height of the 3D above them. Keep each under ~26
     characters in every language. */
  'det.spec.1': 'Scintillator 5 × 5 × 1 cm',
  'det.spec.2': 'SiPM + ESP32',
  'det.spec.3': '4 units in coincidence',
  'det.spec.4': 'SD · Bluetooth · web app',
  'det.spec.5': 'Under 1,000 USD',
  /* Without knowing what CosmicWatch is, this was a sentence about an unnamed
     thing. `.det-origin` is the one item in .det-specs allowed to wrap. */
  'det.origin': 'From the CosmicWatch teaching detector, and a long way past it.',

  /* ══════════════ 4 · REACH — already delivered ══════════════ */
  'reach.kicker': 'ALREADY ON THE MOVE',
  'reach.title': 'The detector is <span class="hl-red">already travelling</span>',
  /* Two lines, hard limit. Everything in this header is charged against the
     map's own height, and the map is the slide. */
  /* IPPOG appears four times across the deck, once in bold, and was expanded
     nowhere. Opened once, here. Paid for by `coordinates`→`runs`, `trained`
     and `behind`. If this goes to a fourth line, drop `a team and` — the
     trained-team claim is restated by gcg.uasd and reach.closing. */
  'reach.body': 'Accel Kitchen runs Global Cosmics for <b>IPPOG</b>, particle '
    + 'physics’ outreach network. Every trip leaves a detector, a team and a '
    + 'faculty.',

  'reach.stat.countries': 'countries',
  'reach.stat.detectors': 'detectors lent',
  'reach.stat.students': 'students in Japan',
  /* Formal name is "Commendation for Science and Technology (Public
     Understanding), Minister of Education, Culture, Sports, Science and
     Technology" — far too long for the pill, so it rides src.award below.
     Wording matches proceedings/paper.tex:278 and ../assets/js/content-en.js:414;
     two decks naming the same award differently would be a real mistake. */
  'reach.stat.award': 'MEXT Minister’s Commendation',

  'reach.legend.network': 'IPPOG Global Cosmics',
  'reach.legend.partner': 'Accel Kitchen partner',
  'reach.legend.2026': '2026 delivery trip',
  'reach.legend.2025': '2025 delivery trip',

  'reach.closing': '<b>Santo Domingo is on this year’s route.</b> '
    + 'This is the next stop, not a new idea.',

  /* pin blurbs. Keys match the ids in ../assets/data/gcg-projects.js. */
  'gcg.accel': 'Lends detectors to 200+ students and mentors them online.',
  'gcg.elab': 'Students analyse shared muon data in the browser.',
  'gcg.teilchenwelt': 'School workshops: CosMO experiment and cloud chambers.',
  'gcg.cosmicweb': 'Analyse DESY’s long-term cosmic-ray data online.',
  'gcg.ocra': 'Masterclasses and camps across 21 INFN divisions.',
  'gcg.eee': 'Students build MRPC telescopes at CERN, then run them at school.',
  'gcg.credo': 'Citizen science: detect particles with a phone camera.',
  'gcg.cosmos': 'Teachers get a “cosmodétecteur” and training at CERN.',
  'gcg.eperon': 'Virtual lab on real Pic du Midi data.',
  'gcg.cosmix': '51 briefcase detectors, from recycled Fermi-LAT crystals.',
  'gcg.cazadores': 'Students analyse MAGIC telescope data.',
  'gcg.stockholm': 'Detectors flown on an annual weather balloon.',
  'gcg.aaart': 'Cosmic rays, neutrinos and Antarctic monitors.',
  'gcg.celeste': 'A detector network run by students and teachers.',
  'gcg.calliolab': 'Underground lab, 1444 m down a Finnish mine.',
  'gcg.ucad': 'Detector installation, summer 2026.',
  /* Rewritten for this deck: the Dominican side is UASD together with ASTRODOM,
     the national astronomy society, which the shared data file does not say. */
  'gcg.uasd': 'UASD with ASTRODOM, the Dominican astronomy society. '
    + 'Installation this summer.',
  'gcg.huechulafquen': 'Japan–Argentina muon-flux comparison.',
  'gcg.mexico': 'Workshop and measurements on site.',
  'gcg.australia': 'Measurements on site.',
  'gcg.langmuir': 'Thunderstorm measurements with the mountain-top laboratory.',
  'gcg.myanmar': 'Workshop and measurements on site.',
  'gcg.estonia': 'Detectors flown on a student balloon.',

  /* Delivery-trip stop states. `focus` is this deck's own: reachmap.js promotes
     Santo Domingo to it, because on this slide the room IS the next stop. */
  'tour.state.start': 'departure',
  'tour.state.done': 'delivered',
  'tour.state.here': 'now',
  'tour.state.next': 'coming up',
  'tour.state.focus': 'the next stop',
  'tour.state.return': 'home',

  /* source notes behind the [data-src] figures */
  'src.countries': 'Countries where Accel Kitchen has supported students, 2026',
  'src.detectors': '300+ detectors lent free of charge (Tanaka et al., PoS ICHEP2026)',
  'src.students': '200+ secondary-school students currently running a detector in Japan',
  'src.award': 'Commendation for Science and Technology (Public Understanding), '
    + 'Minister of Education, Culture, Sports, Science and Technology, April 2025',

  /* ══════════════ 5 · EXCHANGE — the proposal ══════════════ */
  'ex.kicker': 'WHAT WE PROPOSE',
  'ex.title': 'Two countries, <span class="hl-blue">one measurement</span>',
  /* Three lines at most. Everything this header, and the blue band at the foot,
     take is charged straight to the three asks in the right-hand column. */
  'ex.body': 'Students who share an instrument have something to say to each other. '
    + 'We have watched it happen.',

  'ex.ev.title': 'It already happened once',
  /* The hardest sentence on the deck. `Forbush decrease` is a physicist's
     surname used as a phenomenon name, and neither the mechanism nor the
     direction was stated — and the direction is counter-intuitive: a BIGGER
     storm makes the counter go DOWN. Plain clause first, name behind the dash.
     Mechanism sentence is script.html:633, unchanged in substance. NO
     PERCENTAGE.
     Paid for by cutting `and compared it on a call` — the thumbnail beside it
     (ex.ev.cap.zoom) and the photograph of the call itself already say it
     twice. It still costs one line, taken off .ex-shots. */
  'ex.ev.body': 'May 2024, the strongest solar storm in twenty years. A stormy '
    + 'Sun pushes cosmic rays away from us, so the ground count drops for days '
    + '— a <b>Forbush decrease</b>. Students in <b>Japan and Chicago</b> caught '
    + 'it on their own detectors.',
  'ex.ev.cap.zoom': 'Comparing results across the Pacific',
  /* ../assets/img/forbush-goes.svg has every axis label, tick and legend entry
     as an OUTLINED VECTOR PATH — no <text> elements at all. It renders in
     English whatever ?lang says and cannot be edited or regenerated (there is
     no generator in tools/). So this caption carries the figure's meaning:
     what GOES is, the counter-intuitive direction (DOWN), and the two curves
     in causal order — the order script.html:648 tells the speaker to point at
     them. The date is cut: ex.ev.body opens with `May 2024` and the plot sits
     directly beneath it. NO PERCENTAGE — see the header note. */
  'ex.ev.cap.forbush': 'The GOES weather satellite sees solar protons; the ground muon rate then drops for days.',
  'ex.ev.alt.zoom': 'A video call between Japanese and American high-school students',
  'ex.ev.alt.forbush': 'Ground muon count rate dipping after the solar flare, '
    + 'plotted with the GOES proton flux',

  /* Each `.b` is capped at TWO lines. Three asks, a heading and a hedge have to
     share one column beside the evidence; at three lines the list climbs over
     the heading above it.

     DELIBERATELY VENUE-NEUTRAL. The same three asks are made in Santo Domingo
     and in Neuquén, so no country, city, host institution or latitude is named
     here — "here" and "the university" are read by whichever room it is shown
     in. Everything upstream of this slide (#reach, footer.ack) still names the
     hosts; this one must not, or it has to be forked per stop. If you are
     tempted to put "UASD and ASTRODOM" or "18°N" back in, add it to the spoken
     script instead. */
  'ex.ask.title': 'Three concrete next steps',
  'ex.ask.1.h': 'Detectors in classrooms',
  'ex.ask.1.b': 'A first group of secondary schools, with the university and '
    + 'the local astronomy society.',
  'ex.ask.2.h': 'One measurement, two latitudes',
  /* WHY two latitudes differ was stated nowhere on the deck, though this is
     the central scientific ask. The lay form of geomagnetic cutoff comes from
     lecture/assets/js/i18n.js:120-121 (cr.ch3); replacing the term with the
     latitude statement follows practice/review.html:658.
     It claims a dependence only, never a magnitude, and names no place,
     institution or latitude value — this slide stays venue-neutral.
     Paid for by `same detector,`: slide 4 is entirely the detector and
     ex.ask.1 one line above puts detectors in the classrooms. */
  'ex.ask.2.b': 'Earth is a magnet; what gets in depends on latitude. '
    + 'Tokyo and here, same protocol.',
  'ex.ask.3.h': 'Students who actually meet',
  'ex.ask.3.b': 'Japanese students teaching on site, students from here in '
    + 'Japan — with the Embassy’s help.',

  /* the language-barrier argument, which is the real reason this works */
  /* Two lines. It runs the full width of the slide, so that is about 180
     characters — and it is the sentence to leave the room with, so it is the
     last thing that should be allowed to wrap into a paragraph. */
  'ex.lang': 'Japanese students are shy and Spanish is a high wall. But '
    + '<b>“let’s measure a cosmic ray” is a mission, not a conversation</b>, and '
    + 'a student with a job to do starts talking.',

  /* one line: it sits in the same box as the closing argument */
  'ex.note': 'School numbers and dates are still open.',

  /* ══════════════ FOOTER ══════════════ */
  'footer.thanks': 'Thank you.',
  'footer.ack': 'Accel Kitchen LLC · IPPOG Global Cosmic group · '
    + 'Universidad Autónoma de Santo Domingo · ASTRODOM · '
    + 'Universidad Nacional del Comahue',
  'footer.contact': 'info@accel-kitchen.com',
  'footer.link.site': 'accel-kitchen.com',
  'footer.link.ippog': 'IPPOG Global Cosmic Rays Portal',
  'footer.credit': 'Offline deck — arrows to move, F for fullscreen, flags to switch language.',
};

/* Count-up values, animated by ../assets/js/main.js ([data-count] elements).
   Kept here rather than in the markup so the three languages cannot drift
   apart on a number. */
window.CONTENT.STATS = {
  countries: 19,          /* countries where Accel Kitchen has supported students */
  detectors: 300,         /* units lent free of charge */
  students: 200,          /* secondary-school students currently running one in Japan */
};

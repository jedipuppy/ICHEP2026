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

  /* ══════════════ 1 · ME — the exotic atoms ══════════════
     Fifteen years before the outreach work, in one frame. Four atoms that do
     not occur in nature: each one has to be BUILT before it can be measured,
     and building the detector is what that turned into. */
  'me.kicker': 'WHERE THIS COMES FROM',
  /* TWO lines. The heading gets 56 % of the slide, which is about 22 characters
     per line at --fs-h2; a third line takes ~86 px straight off the height of
     the four photographs, and they are what carries this slide. */
  'me.title': 'Atoms <span class="hl-yellow">built before they could be measured</span>',
  'me.lead': 'Twenty years at accelerators, on four things nature does not hand you.',
  /* Name, affiliation, dates and the four alt texts are taken verbatim from
     proceedings/paper.tex:29-33 and argentina/assets/js/content-en.js:45-59
     rather than re-worded here — they describe the same person and the same
     four photographs, and two decks disagreeing about either would be a real
     mistake in front of this audience. */
  'me.author': 'Kazuo S. Tanaka',
  'me.affil': 'Waseda University · Accel Kitchen LLC · IPPOG Global Cosmics',

  'me.a1.name': 'Antihydrogen',
  'me.a1.place': 'CERN · 2010–13',
  'me.a1.alt': 'The antiproton beamline at CERN seen from above: a blue bending magnet, gold electrodes and foil-wrapped vacuum vessels',
  'me.a2.name': 'Muonium',
  'me.a2.place': 'J-PARC · 2012–16',
  'me.a2.alt': 'A copper-shielded laboratory at J-PARC with the muonium vacuum vessel and an oscilloscope being read out',
  'me.a3.name': 'Francium',
  'me.a3.place': 'CYRIC, Tohoku · 2016–21',
  'me.a3.alt': 'Kazuo Tanaka in a white lab coat beside the francium laser-cooling beamline, optics and vacuum chambers behind',
  'me.a4.name': 'Neutron',
  'me.a4.place': 'PSI · 2021–22',
  'me.a4.alt': 'The n2EDM coil assembly inside the magnetically shielded room at PSI',

  /* the one line that makes the other five slides follow from this one */
  'me.bridge': 'Every one of them needed a detector built from scratch first. '
    + '<b>That is the part that turned out to belong in schools.</b>',

  /* ══════════════ 2 · NETWORK — why it has to be global ══════════════ */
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
  'net.sky.title': 'What gets seen',
  'net.mode.north': 'North only',
  'net.mode.south': 'South only',
  'net.mode.both': 'Both',
  'net.sky.blind': 'never observed',
  'net.sky.full': 'the whole sky',
  'net.sky.hint': 'click to step through',

  'net.closing': 'Japan is inside <b>every</b> one of these — north and south. '
    + 'A network is the instrument.',

  /* ══════════════ 3 · WHY — cosmic rays as the teaching subject ══════════════ */
  'why.kicker': 'THE TEACHING PROBLEM',
  'why.title': 'Radiation is hard to teach. <span class="hl-red">Cosmic rays are not.</span>',
  'why.body': 'A school cannot keep a radioactive source. But radiation is '
    + 'already falling through the roof, free, everywhere, all day.',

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
  'why.r3.b': 'The dose you live in',
  'why.r4.k': 'Where',
  'why.r4.a': 'A controlled area',
  'why.r4.b': 'A roof, a bus, a hill',
  'why.r5.k': 'When',
  'why.r5.a': 'While the lab is open',
  'why.r5.b': 'Falling 24 hours a day',

  'why.count.label': 'muons through a palm',
  'why.count.sub': 'about one or two every second',
  'why.alt.photo': 'Students on the pavement reading out the counts themselves',
  'why.closing': 'The one particle-physics experiment a school can actually run.',

  /* ══════════════ 4 · DETECTOR — the 3D exploded view ══════════════
     Same keys as the shared ICHEP deck for the seven part labels and the four
     detection stages, so ../assets/js/exploded.js finds what it expects. */
  'det.kicker': 'WHAT THE STUDENTS BUILD',
  'det.title': 'Palm-sized, and <span class="hl-yellow">assembled by the student</span>',
  'det.body': 'Three jobs inside: make light, count light, write it down. '
    + 'Students glue the sensor to the scintillator, light-tight it, and solder the board.',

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
  'det.origin': 'Developed from the CosmicWatch concept, then taken a long way from it.',

  /* ══════════════ 5 · REACH — already delivered ══════════════ */
  'reach.kicker': 'ALREADY ON THE MOVE',
  'reach.title': 'The detector is <span class="hl-red">already travelling</span>',
  /* Two lines, hard limit. Everything in this header is charged against the
     map's own height, and the map is the slide. */
  'reach.body': 'Accel Kitchen coordinates <b>IPPOG’s Global Cosmic group</b>. '
    + 'Every trip leaves a detector, a trained team and a host faculty behind.',

  'reach.stat.countries': 'countries',
  'reach.stat.detectors': 'detectors lent',
  'reach.stat.students': 'students in Japan',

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

  /* ══════════════ 6 · EXCHANGE — the proposal ══════════════ */
  'ex.kicker': 'WHAT WE PROPOSE',
  'ex.title': 'Two countries, <span class="hl-blue">one measurement</span>',
  /* Three lines at most. Everything this header, and the blue band at the foot,
     take is charged straight to the three asks in the right-hand column. */
  'ex.body': 'Students who share an instrument have something to say to each other. '
    + 'We have watched it happen.',

  'ex.ev.title': 'It already happened once',
  'ex.ev.body': 'May 2024, the strongest solar storm in twenty years. '
    + 'Students in <b>Japan and Chicago</b> caught the <b>Forbush decrease</b> '
    + 'on their own detectors, and compared it on a call.',
  'ex.ev.cap.zoom': 'Comparing results across the Pacific',
  'ex.ev.cap.forbush': 'Muon rate against the GOES solar-proton flux, May 2024',
  'ex.ev.alt.zoom': 'A video call between Japanese and American high-school students',
  'ex.ev.alt.forbush': 'Ground muon count rate dipping after the solar flare, '
    + 'plotted with the GOES proton flux',

  /* Each `.b` is capped at TWO lines. Three asks, a heading and a hedge have to
     share one column beside the evidence; at three lines the list climbs over
     the heading above it. */
  'ex.ask.title': 'Three concrete next steps',
  'ex.ask.1.h': 'Detectors in Dominican classrooms',
  'ex.ask.1.b': 'A first group of secondary schools, with the UASD '
    + 'physics-education section and ASTRODOM.',
  'ex.ask.2.h': 'One measurement, two latitudes',
  'ex.ask.2.b': 'Tokyo at 36°N, Santo Domingo at 18°N — same detector, same '
    + 'protocol, comparable data.',
  'ex.ask.3.h': 'Students who actually meet',
  'ex.ask.3.b': 'Japanese students teaching on site, Dominican students in Japan '
    + '— with the Embassy’s help.',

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

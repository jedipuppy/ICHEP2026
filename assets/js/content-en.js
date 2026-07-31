/* ============================================================
 * content-en.js — all visible copy for the ICHEP 2026 talk site
 * Keys are injected into elements carrying data-t="<key>".
 * Values may contain inline HTML (b, em, span.hl-*).
 *
 * PROJECTOR RULE: the smallest type on the site is --fs-floor
 * (~34 px at 1080p), so every string here has to be short. Aim for
 * one line per caption, one sentence per lead. If a slide overflows,
 * cut words — do not shrink type.
 *
 * To add Japanese later: copy this file to content-ja.js,
 * translate values, and switch the script tag in index.html.
 * (Classic script — defines window.CONTENT — so the site also
 *  works when opened directly from file://.)
 * ============================================================ */

window.CONTENT = {};
window.CONTENT.LANG = 'en';

window.CONTENT.T = {
  /* ---------- HERO ---------- */
  'hero.kicker': 'ICHEP 2026 · Natal · July 31',
  'hero.title':
    '<span class="hl-blue">Student-built detectors</span>, and the <span class="hl-yellow">school network</span> growing around the world',
  'hero.author': 'Kazuo Tanaka',
  'hero.affil': 'Accel Kitchen · Waseda University · IPPOG Global Cosmics',
  'hero.hint': 'press <kbd>→</kbd>',

  /* ---------- always-on QR dock ---------- */
  'qr.talk': 'This talk',
  /* one line each: a second line makes the dock taller than the codes need */
  'qr.course': 'Programme',
  'qr.alt.talk': 'QR code linking to accel-kitchen.com/event/ICHEP2026, the page for this talk',
  'qr.alt.course': 'QR code linking to accel-kitchen.com/cosmicray, the Accel Kitchen cosmic-ray programme',

  /* ---------- 1 · ANYWHERE ---------- */
  'aw.kicker': 'WHY COSMIC RAYS',
  'aw.title':
    'Cosmic rays reach <span class="hl-yellow">everywhere</span>.<br>So <span class="hl-red">anyone</span> can measure them.',
  /* these two captions sat under the globe and under the photo. This deck
     dropped them on 2026-07-31 — the headline above already says both, and the
     globe took their space (.aw-nocap) — but the Neuquén deck reads this same
     file for its English mode and still shows them, so the keys stay. */
  'aw.globe': 'Arriving <b>ANYWHERE</b>',
  'aw.shot': 'Measured <b>BY YOURSELF</b>',
  'aw.s1': 'detectors in students’ hands',
  'aw.s2': 'students running their own study',
  'aw.s3': 'research projects they proposed',
  'aw.net': 'A network across <b>19 countries</b>',
  'aw.alt.bg': 'Illustration of the Earth with cosmic-ray air showers striking points all over its surface, and high-energy particle tracks crossing the whole frame',
  'aw.alt.shot': 'Four students crouched on the pavement around a detector and a laptop, reading out the counts themselves',

  /* ---------- 3 · SPECTRA (archived) ----------
     The slide these keys belong to was taken out of the deck on 2026-07-25 and
     kept in archive/2026-07-25-gap-spectra/. Nothing reads them right now; they
     stay so that restoring the slide is a paste, not a rewrite. */
  'gap.kicker': 'WHAT IT RETURNS',
  'gap.title':
    'And it gives back <span class="hl-red">real spectra</span>.',
  'gap.body':
    'Cosmic-ray muons on the plastic scintillator; swap in CsI and the natural decay lines resolve.',
  'gap.badge.top': 'TOP',
  'gap.badge.bottom': 'BACK',
  'gap.spec.plastic': 'Plastic scintillator',
  'gap.spec.csi': 'CsI scintillator',
  'gap.alt.plastic': 'Plastic-scintillator pulse-height spectrum: a gamma-ray peak at low ADC and a broad cosmic-ray muon population above it',
  'gap.alt.csi': 'CsI-scintillator spectrum with labelled X-ray, lead-212, actinium-228 and thallium-208 lines',
  'gap.alt.detector': 'CAD view of the detector from above: blue scintillator block over the SiPM board, with an OLED display',
  'gap.alt.detector.board': 'CAD view of the same detector from below: microcontroller, SD-card slot and USB connector on the board',

  /* ---------- 2 · THE MODEL ---------- */
  'model.kicker': 'THE MODEL',
  'model.title': 'A research lab in your <span class="hl-blue">living room</span>',
  /* the <span class="mstat"> second line is the number that makes each step
     concrete — kept inside the label so it tracks the disc automatically */
  /* the stat lines are broken by hand: at --fs-floor a single line runs wide
     enough to touch the next disc down the chain */
  'model.flow.1': 'Assemble it<span class="mstat">~300 students<br>a year</span>',
  'model.flow.2': 'Measure at home<span class="mstat">~100 students<br>a year</span>',
  /* the duration is the point of this step, so it rides above the disc as a pill
     (.mkey) instead of becoming a third stat line — at 1.8cqw it is readable
     from the back of the room, which a stat line at the same size would not be
     once three of them stack up. Keep it short: see the geometry note in
     index.html — anything longer runs into the mentoring arrow. */
  'model.flow.2.key': 'FOR 1+ YEAR',
  /* not "upgrade the kit" — students design and build a detector of their own,
     with the kit as the starting point */
  'model.flow.3': 'Design and build<br>their own detector',
  'model.flow.4a': 'Take it to a beamline',
  'model.flow.4b': 'Or fly it on a balloon',
  'model.flow.5': 'Present the results<span class="mstat">~100 conference talks<br>and ~3 papers a year</span>',
  'model.flow.6': 'Graduates come back as mentors',
  /* two-way partner of flow.2 — happens during the measuring, not after it.
     The stat line is the claim that makes the year above believable, and the
     reason the model travels: none of this support is on-site. */
  'model.flow.zoom': 'A mentor on Zoom<br>while you measure<span class="mstat">almost all of it online</span>',
  /* runs alongside the whole chain rather than after it */
  'model.flow.meet': 'Online all year —<br>we meet up nationwide',
  'model.flow.meet.tag': 'Throughout',
  'model.alt.assemble': 'A student soldering a cosmic-ray detector kit together at a workshop desk',
  'model.alt.measure': 'A student running a detector and reading out counts at home',
  'model.alt.build': 'A student at home turning over the detector she built herself, more of her boards spread across the table',
  'model.alt.beam': 'Students wiring up their own detector at the J-PARC beamline',
  'model.alt.balloon': 'A student detector payload rigged under a weather balloon',
  'model.alt.conf': 'A student presenting a cosmic-ray poster at the JpGU conference',
  'model.alt.mentors': 'Former students, now mentors, in Accel Kitchen shirts at a staff meeting',
  'model.alt.meet': 'The nationwide student community at an in-person progress meeting',
  'model.alt.zoom': 'A four-way Zoom call: a mentor and three students discussing a run from home',

  /* ---------- 3 · RESEARCH MAP (full-bleed) + BEYOND THE KIT ---------- */
  /* labels sit on the illustration — keep every one to a single short line */
  'rmap.kicker': 'ONE DETECTOR',
  'rmap.title': 'Various fields of<br>student research',
  'rmap.weather': 'Weather &amp; pressure',
  'rmap.lightning': 'Thundercloud gamma rays',
  'rmap.fuji': 'Up Mt. Fuji',
  'rmap.solar': 'Solar activity',
  'rmap.satellite': 'Satellite data',
  'rmap.airplane': 'From a plane',
  'rmap.muon': 'Muon lifetime in nuclei',
  'rmap.snow': 'Snow depth',
  'rmap.ceiling': 'Ceiling thickness',
  'rmap.medical': 'Particle-therapy detectors',
  'rmap.eastwest': 'Geomagnetic east–west effect',
  'rmap.tombs': 'Inside ancient tombs',
  'rmap.radon': 'Radon in groundwater',
  'rmap.cave': 'Cave rock analysis',
  'rmap.sewer': 'Sewer muography',
  'rmap.polar': 'Polar survey by icebreaker',
  'rmap.deepsea': 'Deep-sea chimneys',
  /* Detail panels behind the twelve labels that carry student work. The panel
     height is FIXED at three caption lines, so keep every string here under
     ~150 characters — a fourth line is clipped, and lengthening the panel
     breaks the placement geometry (see .rgraph in style.css). */
  'rgraph.fuji': '<b>Up Mt. Fuji.</b> Flux ×4 at the summit — logged every minute over two days of climbing.',
  'rgraph.ceiling': '<b>Ceiling thickness.</b> Measured floor by floor, 1F to 5F, of a school building — the attenuation gives the thickness of each ceiling.',
  'rgraph.lightning': '<b>Thundercloud gamma rays.</b> Watching for gamma-ray glows from the Langmuir Laboratory as a storm passes overhead.',
  'rgraph.muon': '<b>Muon lifetime in nuclei.</b> Muon capture shortens the lifetime in copper, iron and other metals — measured against atomic number.',
  'rgraph.snow': '<b>Snow depth.</b> A detector buried in the snow in Japan’s snow country, measuring how the snow piled above attenuates cosmic rays.',
  'rgraph.radon': '<b>Radon in groundwater.</b> Radon measured in river water and rock samples, tracing where the groundwater rises and which ores lie where.',
  'rgraph.polar': '<b>Polar survey by icebreaker.</b> Aboard an icebreaker working both poles, tracking how the geomagnetic cutoff rigidity shifts en route.',
  'rgraph.tombs': '<b>Inside ancient tombs.</b> Muography of a kofun burial mound, measured from a hut set against the mound itself.',
  'rgraph.airplane': '<b>From a plane.</b> Carried in the cabin — the count rate climbs with altitude and falls back on descent.',
  'rgraph.satellite': '<b>Satellite data.</b> GOES data fixes the timing of a solar flare; the ground counts then show the Forbush decrease that follows.',
  'rgraph.deepsea': '<b>Deep-sea chimneys.</b> Hydrothermal chimney samples from JAMSTEC, analysed for their elements with a home-built CsI detector.',
  'rgraph.medical': '<b>Particle-therapy detectors.</b> Scanning a detector past a body phantom to catch the beam’s scattered component and where protons stop.',

  /* one alt per panel image; `.a` is the photo, `.b` the plot */
  'rgraph.alt.fuji.a': 'A detector and a laptop logging data on a car roof, with the snow-capped Mount Fuji behind them at dawn',
  'rgraph.alt.fuji.b': 'Muon flux logged minute by minute while climbing Mount Fuji',
  'rgraph.alt.ceiling': 'Cosmic-ray rate against ceiling thickness, measured on each floor of a school building from 1F to 5F',
  'rgraph.alt.lightning.a': 'Two people watching a lightning storm through the windows of the Langmuir Laboratory',
  'rgraph.alt.lightning.b': 'Count-rate trace showing a gamma-ray glow while a thundercloud is overhead',
  'rgraph.alt.muon.a': 'Students wiring up a muon-lifetime detector in a classroom',
  'rgraph.alt.muon.b': 'Decay-time histogram of muons stopped in metal, fitted for the capture lifetime',
  'rgraph.alt.snow': 'A detector buried in deep snow with only its cable showing',
  'rgraph.alt.radon.a': 'A stack of detector boards mounted over a sealed metal sample canister',
  'rgraph.alt.radon.b': 'Alpha-particle pulse-height spectrum with fitted radon decay peaks',
  /* NB: alt values are plain text — no markup, unlike the captions above */
  'rgraph.alt.polar.a': 'The icebreaker ARAON working through polar pack ice',
  'rgraph.alt.polar.b': 'Cruise tracks on cutoff-rigidity contour maps, with count rate, latitude and pressure against day of year',
  'rgraph.alt.tombs': 'A small measurement hut set against the slope of a kofun burial mound',
  'rgraph.alt.airplane.a': 'A passenger holding a detector at an aircraft cabin window',
  'rgraph.alt.airplane.b': 'Count rate across a flight, rising at cruise altitude and falling on descent',
  'rgraph.alt.satellite.a': 'Rendering of a GOES weather satellite in orbit',
  'rgraph.alt.satellite.b': 'Ground count rate against GOES particle flux, showing a Forbush decrease after the flare',
  'rgraph.alt.deepsea.a': 'A student and a researcher at a JAMSTEC deep-sea research exhibit',
  'rgraph.alt.deepsea.b': 'CsI-scintillator spectrum with labelled X-ray, lead-212, actinium-228 and thallium-208 lines',
  'rgraph.alt.medical.a': 'A proton-therapy treatment room with the beam nozzle and a phantom',
  'rgraph.alt.medical.b': 'Detector response against depth in the phantom, showing where the protons stop',
  'research.map.alt':
    'Illustrated landscape — mountain, thundercloud, city, cave, river, pyramids, sea and sky — with a cosmic-ray air shower raining down on it, labelled with seventeen fields of student research',

  /* ---------- citizen-science row (archived) ----------
     The row these six belong to was taken off #research2 on 2026-07-30 and kept
     in archive/2026-07-30-research2-citizen-science/. Nothing reads them right
     now; they stay so that restoring the row is a paste, not a rewrite. */
  'research.cs.title': 'Citizen science, with real labs',
  'research.cs.1': 'Muography · Tokyo',
  'research.cs.2': 'Thunderclouds · Kyoto',
  'research.cs.3': 'Gold mine',
  'research.cs.4': 'Both poles · <i>ARAON</i>',
  'research.cs.5': 'Deep sea · JAMSTEC',
  'research.cs.6': 'Fibers · Kuraray',

  'research2.kicker': 'BEYOND THE KIT',
  'research2.title': 'Real labs — and detectors <span class="hl-blue">they design themselves</span>',
  'research.zoo.title': 'When the kit isn’t enough',
  'research.zoo.1': '<b>SAKURA</b>',
  'research.zoo.2': 'Cloud-chamber camera trigger',
  'research.zoo.3': 'γ-ray tracker',
  'research.zoo.4': 'Time-of-flight',
  'research.zoo.5': 'Cherenkov block',
  'research.zoo.6': 'Segmented detector',
  /* Shown only in the zoomed view (data-zoom-note), under the thumbnail's own
     caption — the label on the slide stays one short line, and the explanation
     waits until somebody enlarges the photo. Two sentences at most: the
     lightbox caption is centred and capped at 80ch. */
  'research.zoo.note.1':
    'Palm-sized, and an imaging detector rather than a counter: it maps <b>where</b> the radiation comes from, not just how much of it there is. Beside it, what it returns — counts binned by position in x and y, so a source reads as a place instead of a number.',
  'research.zoo.note.2':
    'A counter wired into a cloud chamber’s camera. When a particle crosses it, the shutter fires — so the photograph catches the track instead of an empty chamber.',
  'research.zoo.note.3':
    'Three scintillator arms in a triangle. Which arms light up together narrows down the direction the gamma ray came from.',
  'research.zoo.note.4':
    'Two counters a fixed distance apart, on a LEGO stand. The few nanoseconds between their pulses give the particle’s speed.',
  'research.zoo.note.5':
    'An acrylic block wrapped in foil. Only particles faster than light travels in acrylic make Cherenkov light in it, so the block picks out the fast ones and ignores the rest. Beside it, the pulse from the acrylic next to one from a plastic scintillator on the same time axis.',
  'research.zoo.note.6':
    'One block cut into layers, each wrapped in reflective tape and read out from both ends — so the detector shows how deep a particle got, not just that it passed. Beside it, the two readouts plotted against each other, one point per event.',

  /* alt text for the measurement shown alongside each detector (data-zoom-pair).
     Kept descriptive rather than interpretive — these say what is plotted, not
     what it proves. */
  'research.zoo.res.1':
    'Two-dimensional map of counts against position in x and y in millimetres, with the counts concentrated in one region of the frame',
  'research.zoo.res.5':
    'Two pulses on the same microsecond time axis, one labelled scintillator and one labelled acryl, plotted as voltage against time',
  'research.zoo.res.6':
    'Scatter of the two readout channels’ pulse heights against each other in volts, on a logarithmic colour scale',

  /* ---------- 5 · PUBLISHED ----------
     Where the student work ends up: two papers this year, with a school student
     as first author on each. Sits after #accel in the deck. Everything printed
     on the slide is taken from the papers themselves (assets/misc/), NOT from
     the press releases — the releases quote a draft's resolution and a yen
     price that the published versions do not.

     'papers.2.ref' is the one line here with a shelf life: the Physics
     Education paper is accepted but has no volume or DOI yet. When the version
     of record appears, that line is the only thing to change. */
  'papers.kicker': 'PEER-REVIEWED · 2026',
  'papers.title': 'Two papers in ten weeks — <span class="hl-yellow">both first-authored by school students</span>',

  'papers.1.title': 'A compact two-dimensional radiation detector for educational applications',
  'papers.1.auth': 'C. Matsushita <i>et al.</i><br><b>Joshigakuin Senior High School</b>, Tokyo',
  'papers.1.ref': 'Nucl. Instrum. Methods A <b>1090</b> (2026) 171664<br>May 2026 · doi:10.1016/j.nima.2026.171664',

  'papers.2.title': 'Using consumer cameras to observe scintillation light from radiation',
  'papers.2.auth': 'Y. Sasaki <i>et al.</i><br><b>Osaka Kitano High School</b> (now UWC Adriatic)',
  'papers.2.ref': 'Physics Education (IOP)<br>accepted 2026',

  /* Same idiom as research.zoo.note.*: the slide carries the citation, and the
     physics waits until somebody enlarges the sheet. Clicking again in the
     lightbox turns the page to the figures (data-zoom-alt). */
  'papers.note.1':
    'SAKURA: twenty-five CsI crystals read out by <b>four</b> SiPMs, under 1,000 USD. Its resolution — 16.5 mm in x, 7.93 mm in y — was measured on the 5 GeV/c muon beam in CERN’s T10.',
  'papers.note.2':
    'Scintillation light photographed directly, with an ordinary digital camera and a cheap cooled astronomy camera. <b>No SiPM, no photomultiplier</b> — and how far the light spreads tells you the energy of the source.',
  'papers.alt.1':
    'First page of the SAKURA paper in Nuclear Instruments and Methods in Physics Research A',
  'papers.alt.2':
    'First page of the consumer-camera scintillation paper, accepted by Physics Education',

  /* ---------- 4 · ACCELERATORS ---------- */
  'accel.kicker': 'KITCHEN TABLE TO BEAMLINE',
  'accel.title': 'Student-designed experiments at <span class="hl-red">real accelerators</span>',
  'accel.body': 'Every idea here was proposed by a school student — and run with a real beam.',
  'accel.t1.name': 'CYRIC', 'accel.t1.year': '2018–20', 'accel.t1.beam': 'heavy ions',
  'accel.t2.name': 'UVSOR', 'accel.t2.year': '2021', 'accel.t2.beam': 'X-rays',
  'accel.t3.name': 'KEK PF', 'accel.t3.year': '2024', 'accel.t3.beam': 'electrons',
  'accel.t4.name': 'CERN', 'accel.t4.year': '2024', 'accel.t4.beam': 'muons',
  'accel.t5.name': 'J-PARC', 'accel.t5.year': '2025–26', 'accel.t5.beam': 'muons',

  /* ---------- 5 · GOING GLOBAL ---------- */
  'global.kicker': 'GOING GLOBAL',
  'global.title': 'A worldwide network of <span class="hl-blue">cosmic-ray classrooms</span>',
  'global.body': 'Accel Kitchen coordinates <b>IPPOG’s Global Cosmic group</b> and has supported students in <b>19 countries</b> — detectors, data and students shared across borders. At <b>International Cosmic Day 2025</b>:',
  'global.stat.countries': 'countries',
  'global.stat.groups': 'groups',
  'global.map.cap': '· click a pin to open it',
  'global.legend.network': 'IPPOG Global Cosmics',
  'global.legend.partner': 'Accel Kitchen partner',

  /* one-line blurbs for the map pins (keys match gcg-projects.js ids) */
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
  'gcg.uasd': 'Detector installation, summer 2026.',
  'gcg.huechulafquen': 'Japan–Argentina muon-flux comparison.',

  /* ---------- 6 · THE STORM ---------- */
  'storm.kicker': 'MAY 2024',
  /* 2行に収まる長さで打ち止め。この見出しは3行を超えると .slide-head が伸びて
     下のチャートの高さを直接削る（4行だとチャートが 535 -> 428px まで縮む）。
     「students」は lead と closing の両方に出るので、見出しで背負わなくてよい。 */
  'storm.title': 'One solar storm, <span class="hl-red">two continents</span>',
  'storm.body':
    'The world watched auroras. Students in <b>Japan and Chicago</b> watched their detectors catch the <b>Forbush decrease</b> — on both sides of the Pacific.',

  /* チップ列は 2026-07-31 に #storm から撤去した。文言は archive/ の方針どおり
     残してある（消すと戻すのが「貼り直し」でなく「作り直し」になるため）。
     いま使っているのは archive/2026-07-31-storm-chips/ だけ。
     ⚠ 戻すなら storm.chip.2 の「~15 %」は先に実測値を確定させること —
     charts.js の再現図は 4.4–6.4 %、forbush-goes.svg の実データも 5〜6 % に見える。 */
  'storm.chip.1': 'G5 — strongest since 2003',
  'storm.chip.2': '~15 % dip',
  'storm.chip.3': '~4 days to recover',
  'storm.chart.title': 'Muon rate · May 2024',
  'storm.chart.goes': 'GOES · solar protons',
  'storm.chart.dip': 'cosmic-ray dip',
  'storm.chart.arrive': 'solar particles arrive',
  'storm.cap.zoom': 'Comparing results across the Pacific',
  'storm.closing': 'A free school experiment measured a solar eruption.',

  /* ---------- 7 · WORLD TOUR ----------
     'tour.body' carries the argument of the slide: a stop is not a hand-over,
     it is a node the host institution takes on. The institutional half of that
     claim is real and scheduled — the 2026 agendas put the visit in front of
     the faculty deans, the university international-relations offices (mobility
     agreements with Waseda) and the regional innovation agency, alongside the
     detector workshop. Details in argentina/private/tour-2026-notes.md.

     Deliberately says "deans", not "rectors": what the agendas actually book is
     the Dean of Engineering at Comahue and the Faculty of Sciences authorities
     at UASD. The Japanese embassy call is still pending confirmation, so it is
     not claimed here. */
  'tour.kicker': 'TWO SUMMERS, ONE LAP',
  'tour.title': 'We deliver detectors <span class="hl-yellow">around the world</span>',
  'tour.body': '<b>Dakar done. Natal today. Neuquén and Santo Domingo next.</b> Every stop leaves a detector, a trained team, and a faculty that signed up to host it.',
  'tour.legend.2026': '2026 · Dakar → Natal → Neuquén → Santo Domingo',
  'tour.legend.2025': '2025 · Hong Kong → Chiang Mai → Yangon',
  'tour.here': 'YOU ARE HERE',
  'tour.state.done': 'visited',
  'tour.state.here': 'here today',
  'tour.state.next': 'coming up',
  'tour.state.start': 'home base',
  'tour.state.return': 'home base',
  'tour.closing': 'Your school could be the <span class="hl-red">next pin</span>.',

  /* ---------- 2 · THE GAP (opens the detector story) ----------
     This slide poses the question and answers it with the detector itself;
     the spectra slide after it shows what the thing actually returns.
     Keep the lead to one line — the exploded view below is height-bound and
     every line here comes straight out of the 3D. */
  'demo.kicker': 'THE GAP',
  'demo.title':
    'Chemistry has beakers.<br><span class="hl-red">What does particle physics have?</span>',
  'demo.body':
    'So we built one — palm-sized, assembled by the students themselves, plugs into any laptop.',

  /* exploded view — projected beside the parts, so 1–3 words each.
     No 'det.g.case': the acrylic enclosure is left out of the explode. */
  'det.g.scint': 'Plastic <span class="hl-blue">scintillator</span>',
  'det.g.sensor': 'Photosensor board',
  'det.g.sipm': '<span class="hl-yellow">SiPM</span>',
  'det.g.pcb': 'Main board',
  'det.g.oled': 'OLED counter',
  'det.g.jacks': 'Coincidence ports',
  'det.g.nano': 'Arduino &amp; SD logger',
  'det.alt': 'Exploded CAD view of the cosmic-ray detector',

  /* detection animation — one short line per stage, shown as it happens */
  'det.fx.muon': 'A muon arrives',
  'det.fx.light': 'Scintillation light',
  'det.fx.pulse': 'Electrical pulse',
  'det.fx.count': 'One more count',

  /* signal chain (sigchain.js) — the column beside the exploded view.
     Top lane processes one pulse; the held peak drops into the ADC histogram
     below, which fills into a γ/β peak and a cosmic peak.
     --fs-floor is ~34px at 1080p and the column is ~26% of the slide, so
     nothing here may run past about 26 characters. Numbers (×12, counts) are
     written by the script, not from here. */
  'sig.kicker': 'PULSE &rarr; SPECTRUM',
  /* captions for the top lane. They appear one at a time during the slow intro,
     each riding beside the trace it names, as that trace is drawn:
     raw pulse → amplified → peak-hold (same pulse, stretched) → threshold. */
  'sig.raw': 'Raw signal',
  'sig.amp': 'Amplified',
  'sig.hold': 'Peak hold',
  'sig.detect': 'Detect',
  'sig.hist': 'ADC histogram',
  'sig.gamma': '&gamma;/&beta;',
  'sig.cosmic': 'cosmic &mu;',
  'sig.gainHint': 'you set this',
  'sig.thr': 'Threshold',
  'sig.counts': ' counts',
  'sig.state.sat': 'saturating',
  'sig.a11y.gain': 'Amplifier gain',
  'sig.a11y.thr': 'Trigger threshold',

  /* ---------- 9 · JOIN US ---------- */
  'join.kicker': 'JOIN US',
  'join.title': 'CONTACT&nbsp;ME!',
  'join.q1.head': 'Outreach in YOUR country',
  'join.q1.sub': 'Let’s build the next node together.',
  'join.q2.head': 'A detector for your class',
  'join.q2.sub': 'Palm-sized, USB, classroom-proof.',
  'join.q3.head': 'A building workshop',
  'join.q3.sub': 'Soldering to first muon in an afternoon.',
  'join.q4.head': 'Particle handmade goods',
  'join.q4.sub': 'Made by students.',
  'join.email': 'info@accel-kitchen.com',
  'join.links.title': 'Read more',
  'join.link.site': 'accel-kitchen.com',
  'join.link.ippog': 'IPPOG Global Cosmic Rays',

  /* ---------- FOOTER ---------- */
  'footer.ack':
    'Supported by the Mitsubishi Mirai Ikusei Foundation · FY2025 MEXT Minister’s Commendation. Thanks to CYRIC, KEK, J-PARC, CERN, UVSOR, IPPOG, QuarkNet — and every school in the network.',
  'footer.credit': '© Accel Kitchen · ICHEP 2026',
  'footer.help': '<kbd>→</kbd> next · <kbd>←</kbd> back · <kbd>F</kbd> fullscreen',

  /* ---------- interactive UI ---------- */
  'ui.close': 'Close',
  'ui.openLink': 'Open project site ↗',
  'ui.zoomHint': 'click to enlarge',

  /* sources shown on hover over the statistics (data-src) */
  'src.countries': 'International Cosmic Day 2025: 112 groups across 28 countries',
  'src.groups': 'International Cosmic Day 2025: 112 groups across 28 countries',
};

/* Count-up stat values, animated by main.js (data-count elements) */
window.CONTENT.STATS = {
  detectors: 300,
  students: 200,
  schools: 76,
  projects: 50,
  countries: 19,          /* countries where Accel Kitchen has supported students */
  icdGroups: 112,         /* International Cosmic Day 2025 */
  icdCountries: 28,       /* International Cosmic Day 2025 */
  visits: 3,
  overseasMentors: 5,
  reach: 200000,
};

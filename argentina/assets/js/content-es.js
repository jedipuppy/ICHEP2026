/* ============================================================
 * content-es.js — Spanish for the Neuquén deck.
 *
 * PARKED, NOT APPLIED. This file only fills window.CONTENT.ES; lang.js merges
 * it over window.CONTENT.T when the language is Spanish, before main.js runs
 * injectContent(). A key missing here therefore stays English rather than
 * going blank — which is the failure mode you want in front of an audience.
 *
 * Register: neutral Latin-American Spanish, with Argentine voseo ("vos",
 * "ajustás", "presioná") where the deck speaks directly to the reader. The
 * audience is teachers, trainee physics and chemistry teachers, and graduate
 * students in science education at the Universidad Nacional del Comahue.
 *
 * ⚠ Written by the author of the deck, not by a native speaker. Worth a read
 *   from the hosts before it goes on the projector. If anything is wrong,
 *   ?lang=en is always complete.
 *
 * Two constraints carry over from the English file and are easy to break in
 * Spanish, which runs ~20 % longer:
 *   · --fs-floor (~34 px at 1080p) is the smallest type anywhere. If a slide
 *     overflows, cut words — do not shrink type.
 *   · 'sig.*' is a ~26-character column, and 'rgraph.*' panels clip after
 *     three lines (~150 characters).
 * Inline markup (<b>, <br>, <span class="hl-*">, &amp;) must survive
 * translation intact — the styling hangs off it.
 * ============================================================ */

window.CONTENT = window.CONTENT || {};
window.CONTENT.ES = {

  /* ---------- HERO ---------- */
  'hero.kicker': 'Universidad Nacional del Comahue · Neuquén · Agosto 2026',
  'hero.title':
    '<span class="hl-blue">Los rayos cósmicos</span> están cayendo sobre <span class="hl-red">vos</span> — <span class="hl-yellow">ahora&nbsp;mismo</span>.',
  'hero.subtitle': 'Detectores construidos por estudiantes, y la red de escuelas que crece por todo el mundo',
  'hero.author': 'Kazuo Tanaka',
  'hero.affil': 'Accel Kitchen · Universidad de Waseda · IPPOG Global Cosmics',
  'hero.hint': 'presioná <kbd>→</kbd>',

  /* ---------- 1 · ORIGIN ---------- */
  'xa.kicker': 'ANTES DE TODO ESTO',
  'xa.title':
    'Durante quince años fabriqué átomos que <span class="hl-yellow">no existen</span> en la naturaleza.',
  'xa.lead':
    'Cada uno había que construirlo antes de poder medirlo — y todos necesitaron un detector hecho por mí a mano.',
  'xa.a1.name': 'Antihidrógeno',
  'xa.a1.place': 'CERN · 2010–13',
  'xa.a1.alt': 'La línea de antiprotones del CERN vista desde arriba: un imán azul, electrodos dorados y cámaras de vacío envueltas en papel metálico',
  'xa.a2.name': 'Muonio',
  'xa.a2.place': 'J-PARC · 2012–16',
  'xa.a2.alt': 'Un laboratorio blindado con cobre en J-PARC, con la cámara de vacío del muonio y un osciloscopio en uso',
  'xa.a3.name': 'Francio',
  'xa.a3.place': 'CYRIC, Tohoku · 2016–21',
  'xa.a3.alt': 'Kazuo Tanaka con guardapolvo blanco junto a la línea de enfriamiento láser de francio, con la óptica y las cámaras de vacío detrás',
  'xa.a4.name': 'Neutrón',
  'xa.a4.place': 'PSI · 2021–22',
  'xa.a4.alt': 'El conjunto de bobinas de n2EDM dentro de la sala blindada magnéticamente del PSI',
  'xa.q1': '¿La antimateria es el espejo de la materia?',
  'xa.q2': '¿Por qué existe materia, y no nada?',

  /* ---------- 2 · BRANCHES ----------
     La ilustración dice lo esencial; estas palabras son sólo rótulos. */
  'br.kicker': 'Y ADÓNDE FUE A PARAR',
  'br.title': 'Un detector, apuntado en <span class="hl-red">tres direcciones</span>.',
  'br.hub': 'el mismo detector',
  'br.alt.hub': 'Render del detector de rayos cósmicos de bolsillo: bloque centellador, placa con SiPM y pantalla OLED',
  'br.alt.bg': 'Ilustración en corte: el espacio con un satélite arriba, una calle de ciudad al nivel del suelo, y capas de tierra con caños cloacales abajo',
  'br.up.head': 'Relevamiento gamma de la Galaxia',
  'br.up.alt': 'Ilustración: un satélite en el espacio con su campo de visión abriéndose hacia una galaxia espiral',
  'br.in.head': 'Radioterapia',
  'br.in.alt': 'Ilustración: un haz de partículas entrando en un paciente sobre la camilla de tratamiento, con la radiación dispersada saliendo desde el punto donde frena y llegando a un panel detector al costado',
  'br.down.head': 'Leer los estratos desde abajo',
  'br.down.alt': 'Ilustración: un detector dentro de un caño cloacal grande mientras un muón cósmico baja atravesando la ciudad, la tierra y la pared del caño hasta llegar a él',

  /* ya no están en la slide — se mantienen por si vuelven */
  'br.up.chip': 'INSPIRE → GRAPHIUM',
  'br.in.chip': 'APL Featured · Scilight',
  'br.down.chip': 'JST FOREST 2026–32',
  'br.lead': 'Si entra en la mano, deja de ser sólo un instrumento de física.',
  'br.scale.up': '500 km arriba',
  'br.scale.mid': 'en tu mano',
  'br.scale.down': '10 m abajo',
  'br.up.body': 'Un generador de imágenes gamma de 10 kg con el alcance de un instrumento satelital completo.',
  'br.in.body': 'Verificar dónde se detiene realmente un haz de protones, y ver la terapia alfa en un animal vivo.',
  'br.down.body': 'Muografía desde un dron dentro de una cloaca, buscando los huecos que terminan en hundimientos.',

  /* ---------- 3 · ANYWHERE ---------- */
  'aw.kicker': 'POR QUÉ LOS RAYOS CÓSMICOS',
  'aw.title':
    'Los rayos cósmicos llegan a <span class="hl-yellow">todas partes</span>.<br>Por eso <span class="hl-red">cualquiera</span> puede medirlos.',
  'aw.globe': 'Llegan a <b>CUALQUIER LUGAR</b>',
  'aw.shot': 'Medidos <b>POR VOS MISMO</b>',
  'aw.s1': 'detectores en manos de estudiantes',
  'aw.s2': 'estudiantes con su propia investigación',
  'aw.s3': 'proyectos que propusieron ellos mismos',
  'aw.net': 'Una red que cruza <b>19 países</b>',
  'aw.alt.bg': 'Ilustración de la Tierra con cascadas de rayos cósmicos cayendo por toda su superficie y trazas de partículas de alta energía cruzando el cuadro',
  'aw.alt.shot': 'Cuatro estudiantes agachados en la vereda alrededor de un detector y una notebook, leyendo ellos mismos las cuentas',

  /* ---------- 4 · THE GAP ---------- */
  'demo.kicker': 'EL VACÍO',
  'demo.title':
    'La química tiene vasos de precipitados.<br><span class="hl-red">¿Qué tiene la física de partículas?</span>',
  'demo.body':
    'Así que lo construimos — de bolsillo, armado por los propios estudiantes, se conecta a cualquier notebook.',

  /* exploded view — 1–3 words each, projected beside the parts */
  'det.g.scint': '<span class="hl-blue">Centellador</span> plástico',
  'det.g.sensor': 'Placa del fotosensor',
  'det.g.sipm': '<span class="hl-yellow">SiPM</span>',
  'det.g.pcb': 'Placa principal',
  'det.g.oled': 'Contador OLED',
  'det.g.jacks': 'Puertos de coincidencia',
  'det.g.nano': 'Arduino y registro SD',
  'det.alt': 'Vista CAD despiezada del detector de rayos cósmicos',
  'det.fx.muon': 'Llega un muón',
  'det.fx.light': 'Luz de centelleo',
  'det.fx.pulse': 'Pulso eléctrico',
  'det.fx.count': 'Una cuenta más',

  /* signal chain — the column is ~26 characters wide. Keep it tight. */
  'sig.kicker': 'PULSO &rarr; ESPECTRO',
  'sig.raw': 'Señal cruda',
  'sig.amp': 'Amplificada',
  'sig.hold': 'Retención de pico',
  'sig.detect': 'Detecta',
  'sig.hist': 'Histograma ADC',
  'sig.gamma': '&gamma;/&beta;',
  'sig.cosmic': '&mu; cósmico',
  'sig.gainHint': 'lo ajustás vos',
  'sig.thr': 'Umbral',
  'sig.counts': ' cuentas',
  'sig.state.sat': 'saturando',
  'sig.a11y.gain': 'Ganancia del amplificador',
  'sig.a11y.thr': 'Umbral de disparo',

  /* ---------- 5 · THE MODEL ---------- */
  'model.kicker': 'EL MODELO',
  'model.title': 'Un laboratorio en el <span class="hl-blue">living de tu casa</span>',
  'model.flow.1': 'Lo arman<span class="mstat">~300 estudiantes<br>por año</span>',
  'model.flow.2': 'Miden en casa<span class="mstat">~100 estudiantes<br>por año</span>',
  'model.flow.3': 'Diseñan y construyen<br>su propio detector',
  'model.flow.4a': 'Lo llevan a una línea de haz',
  'model.flow.4b': 'O lo hacen volar en globo',
  'model.flow.5': 'Presentan sus resultados<span class="mstat">~100 charlas en congresos<br>y ~3 artículos por año</span>',
  'model.flow.6': 'Los egresados vuelven como mentores',
  'model.flow.zoom': 'Nos sumamos por Zoom<br>mientras medís',
  'model.flow.meet': 'En línea todo el año —<br>nos juntamos en todo el país',
  'model.flow.meet.tag': 'Durante todo el proceso',
  'model.alt.assemble': 'Una estudiante soldando el kit de un detector de rayos cósmicos en la mesa de un taller',
  'model.alt.measure': 'Un estudiante haciendo funcionar un detector y leyendo las cuentas en su casa',
  'model.alt.build': 'Una estudiante en su casa da vuelta el detector que construyó, con más placas suyas desparramadas sobre la mesa',
  'model.alt.beam': 'Estudiantes cableando su propio detector en la línea de haz de J-PARC',
  'model.alt.balloon': 'La carga útil de un detector estudiantil colgada bajo un globo meteorológico',
  'model.alt.conf': 'Una estudiante presentando un póster sobre rayos cósmicos en el congreso JpGU',
  'model.alt.mentors': 'Ex estudiantes, ahora mentores, con remeras de Accel Kitchen en una reunión de equipo',
  'model.alt.meet': 'La comunidad estudiantil de todo el país en un encuentro presencial de avances',
  'model.alt.zoom': 'Una videollamada de cuatro: un mentor y tres estudiantes discutiendo una medición desde sus casas',

  /* ---------- 6 · RESEARCH MAP ----------
     Labels sit on the illustration — one short line each, no exceptions. */
  'rmap.kicker': 'UN SOLO DETECTOR',
  'rmap.title': 'Diversos campos de<br>investigación estudiantil',
  'rmap.weather': 'Clima y presión',
  'rmap.lightning': 'Rayos gamma de tormenta',
  'rmap.fuji': 'Subiendo el Monte Fuji',
  'rmap.solar': 'Actividad solar',
  'rmap.satellite': 'Datos satelitales',
  'rmap.airplane': 'Desde un avión',
  'rmap.muon': 'Vida del muón en núcleos',
  'rmap.snow': 'Espesor de nieve',
  'rmap.ceiling': 'Espesor de los techos',
  'rmap.medical': 'Detectores para hadronterapia',
  'rmap.eastwest': 'Efecto este–oeste geomagnético',
  'rmap.tombs': 'Dentro de túmulos antiguos',
  'rmap.radon': 'Radón en agua subterránea',
  'rmap.cave': 'Análisis de rocas en cuevas',
  'rmap.sewer': 'Muografía de cloacas',
  'rmap.polar': 'Relevamiento polar en rompehielos',
  'rmap.deepsea': 'Chimeneas de mar profundo',

  /* Detail panels — three caption lines maximum, ~150 characters. */
  'rgraph.fuji': '<b>Subiendo el Monte Fuji.</b> Flujo ×4 en la cumbre — registrado cada minuto durante dos días de ascenso.',
  'rgraph.ceiling': '<b>Espesor de los techos.</b> Medido piso por piso, del 1.° al 5.° de una escuela — la atenuación da el espesor de cada techo.',
  'rgraph.lightning': '<b>Rayos gamma de tormenta.</b> A la espera de destellos gamma desde el Laboratorio Langmuir mientras pasa una tormenta por encima.',
  'rgraph.muon': '<b>Vida del muón en núcleos.</b> La captura muónica acorta la vida media en cobre, hierro y otros metales — medida contra el número atómico.',
  'rgraph.snow': '<b>Espesor de nieve.</b> Un detector enterrado en la nieve del norte de Japón, midiendo cuánto atenúa la nieve acumulada arriba.',
  'rgraph.radon': '<b>Radón en agua subterránea.</b> Radón medido en agua de río y en rocas, rastreando dónde aflora el agua y dónde están los minerales.',
  'rgraph.polar': '<b>Relevamiento polar en rompehielos.</b> A bordo de un rompehielos en ambos polos, siguiendo cómo cambia la rigidez de corte geomagnética.',
  'rgraph.tombs': '<b>Dentro de túmulos antiguos.</b> Muografía de un túmulo kofun, medida desde una casilla apoyada contra el propio montículo.',
  'rgraph.airplane': '<b>Desde un avión.</b> Llevado en cabina — la tasa de cuentas sube con la altura y baja en el descenso.',
  'rgraph.satellite': '<b>Datos satelitales.</b> GOES fija la hora de una fulguración solar; las cuentas en tierra muestran después el decrecimiento de Forbush.',
  'rgraph.deepsea': '<b>Chimeneas de mar profundo.</b> Muestras de chimeneas hidrotermales del JAMSTEC, analizadas con un detector de CsI de fabricación propia.',
  'rgraph.medical': '<b>Detectores para hadronterapia.</b> Barriendo un detector junto a un maniquí para captar la componente dispersada y dónde frenan los protones.',

  'rgraph.alt.fuji.a': 'Un detector y una notebook registrando datos sobre el techo de un auto, con el Monte Fuji nevado detrás al amanecer',
  'rgraph.alt.fuji.b': 'Flujo de muones registrado minuto a minuto durante el ascenso al Monte Fuji',
  'rgraph.alt.ceiling': 'Tasa de rayos cósmicos contra espesor de techo, medida en cada piso de una escuela del 1.° al 5.°',
  'rgraph.alt.lightning.a': 'Dos personas mirando una tormenta eléctrica por las ventanas del Laboratorio Langmuir',
  'rgraph.alt.lightning.b': 'Traza de tasa de cuentas que muestra un destello gamma con una nube de tormenta encima',
  'rgraph.alt.muon.a': 'Estudiantes cableando un detector de vida media del muón en un aula',
  'rgraph.alt.muon.b': 'Histograma de tiempos de decaimiento de muones frenados en metal, ajustado para la vida media de captura',
  'rgraph.alt.snow': 'Un detector enterrado en nieve profunda, con sólo el cable a la vista',
  'rgraph.alt.radon.a': 'Una pila de placas detectoras montada sobre un recipiente metálico sellado con la muestra',
  'rgraph.alt.radon.b': 'Espectro de alturas de pulso de partículas alfa con los picos de decaimiento del radón ajustados',
  'rgraph.alt.polar.a': 'El rompehielos ARAON abriéndose paso entre el hielo polar',
  'rgraph.alt.polar.b': 'Derrotas de campaña sobre mapas de contorno de rigidez de corte, con tasa de cuentas, latitud y presión contra el día del año',
  'rgraph.alt.tombs': 'Una pequeña casilla de medición apoyada contra la ladera de un túmulo kofun',
  'rgraph.alt.airplane.a': 'Un pasajero sosteniendo un detector junto a la ventanilla de un avión',
  'rgraph.alt.airplane.b': 'Tasa de cuentas a lo largo de un vuelo, subiendo en altura de crucero y bajando en el descenso',
  'rgraph.alt.satellite.a': 'Render de un satélite meteorológico GOES en órbita',
  'rgraph.alt.satellite.b': 'Tasa de cuentas en tierra contra el flujo de partículas de GOES, mostrando un decrecimiento de Forbush tras la fulguración',
  'rgraph.alt.deepsea.a': 'Una estudiante y un investigador en una muestra del JAMSTEC sobre el mar profundo',
  'rgraph.alt.deepsea.b': 'Espectro de centellador de CsI con las líneas de rayos X, plomo-212, actinio-228 y talio-208 señaladas',
  'rgraph.alt.medical.a': 'Una sala de tratamiento de protonterapia con la boquilla del haz y un maniquí',
  'rgraph.alt.medical.b': 'Respuesta del detector contra la profundidad en el maniquí, mostrando dónde frenan los protones',
  'research.map.alt':
    'Paisaje ilustrado — montaña, nube de tormenta, ciudad, cueva, río, pirámides, mar y cielo — con una cascada de rayos cósmicos lloviendo sobre él, rotulado con diecisiete campos de investigación estudiantil',

  /* ---------- 7 · BEYOND THE KIT ---------- */
  /* La fila de ciencia ciudadana salió de #research2 el 2026-07-30 y quedó en
     archive/2026-07-30-research2-citizen-science/. Estas seis líneas no se usan
     ahora mismo; se quedan para que volver a poner la fila sea pegar, no
     reescribir. */
  'research.cs.title': 'Ciencia ciudadana, con laboratorios de verdad',
  'research.cs.1': 'Muografía · Tokio',
  'research.cs.2': 'Nubes de tormenta · Kioto',
  'research.cs.3': 'Mina de oro',
  'research.cs.4': 'Ambos polos · <i>ARAON</i>',
  'research.cs.5': 'Mar profundo · JAMSTEC',
  'research.cs.6': 'Fibras · Kuraray',

  'research2.kicker': 'MÁS ALLÁ DEL KIT',
  'research2.title': 'Laboratorios reales — y detectores <span class="hl-blue">que diseñan ellos mismos</span>',
  'research.zoo.title': 'Cuando el kit no alcanza',
  'research.zoo.1': '<b>SAKURA</b>',
  'research.zoo.2': 'Disparo de cámara de niebla',
  'research.zoo.3': 'Trazador de rayos γ',
  'research.zoo.4': 'Tiempo de vuelo',
  'research.zoo.5': 'Bloque Cherenkov',
  'research.zoo.6': 'Detector segmentado',
  /* Solo se ven al ampliar la foto (data-zoom-note), debajo del rótulo del
     thumbnail: el rótulo de la diapositiva queda en una línea corta y la
     explicación espera a que alguien agrande la imagen. */
  'research.zoo.note.1':
    'Cabe en la mano, y no es un contador sino un detector de imagen: muestra <b>de dónde</b> viene la radiación, no solo cuánta hay. Al lado, lo que entrega — cuentas agrupadas por posición en x e y, así una fuente se lee como un lugar y no como un número.',
  'research.zoo.note.2':
    'Un contador conectado a la cámara de una cámara de niebla. Cuando pasa una partícula, se dispara el obturador — así la foto agarra la traza y no una cámara vacía.',
  'research.zoo.note.3':
    'Tres brazos centelladores en triángulo. Qué brazos se encienden juntos acota de qué dirección vino el rayo gamma.',
  'research.zoo.note.4':
    'Dos contadores separados por una distancia fija, sobre un soporte de LEGO. Los pocos nanosegundos entre sus pulsos dan la velocidad de la partícula.',
  'research.zoo.note.5':
    'Un bloque de acrílico envuelto en papel metalizado. Solo las partículas más rápidas que la luz en el acrílico generan luz Cherenkov, así que el bloque separa a las rápidas del resto. Al lado, el pulso del acrílico junto al de un centellador plástico sobre el mismo eje de tiempo.',
  'research.zoo.note.6':
    'Un bloque cortado en capas, cada una envuelta en cinta reflectante y leída por ambos extremos — el detector muestra hasta qué profundidad llegó la partícula, no solo que pasó. Al lado, las dos lecturas graficadas una contra otra, un punto por evento.',

  /* texto alternativo de la medición que acompaña a cada detector
     (data-zoom-pair): describe qué se grafica, no qué demuestra. */
  'research.zoo.res.1':
    'Mapa bidimensional de cuentas según la posición en x e y en milímetros, con las cuentas concentradas en una región del cuadro',
  'research.zoo.res.5':
    'Dos pulsos sobre el mismo eje de tiempo en microsegundos, uno rotulado centellador y otro acrílico, en voltaje contra tiempo',
  'research.zoo.res.6':
    'Dispersión de las alturas de pulso de los dos canales de lectura, una contra otra en volts, en escala de color logarítmica',

  /* ---------- 8 · PUBLISHED ----------
     Los títulos de los dos papers NO se traducen: están publicados en inglés y
     así es como se los busca. Lo que sí va en español es todo lo que los
     enmarca. 'papers.2.ref' es la única línea con fecha de vencimiento — el
     paper de Physics Education está aceptado pero todavía sin volumen ni DOI. */
  'papers.kicker': 'CON REVISIÓN POR PARES · 2026',
  /* "primera autoría de estudiantes" y no "primera autora/autor": el inglés
     ("first-authored by school students") no marca género y acá tampoco hay
     que marcarlo. */
  'papers.title': 'Dos papers en diez semanas — <span class="hl-yellow">los dos con primera autoría de estudiantes de secundaria</span>',

  'papers.1.title': 'A compact two-dimensional radiation detector for educational applications',
  'papers.1.auth': 'C. Matsushita <i>et al.</i><br><b>Joshigakuin Senior High School</b>, Tokio',
  'papers.1.ref': 'Nucl. Instrum. Methods A <b>1090</b> (2026) 171664<br>mayo de 2026 · doi:10.1016/j.nima.2026.171664',

  'papers.2.title': 'Using consumer cameras to observe scintillation light from radiation',
  'papers.2.auth': 'Y. Sasaki <i>et al.</i><br><b>Osaka Kitano High School</b> (hoy UWC Adriatic)',
  'papers.2.ref': 'Physics Education (IOP)<br>aceptado en 2026',

  'papers.note.1':
    'SAKURA: veinticinco cristales de CsI leídos por <b>cuatro</b> SiPM, por menos de 1.000 USD. Su resolución — 16,5 mm en x y 7,93 mm en y — se midió con el haz de muones de 5 GeV/c de la línea T10 del CERN.',
  'papers.note.2':
    'Luz de centelleo fotografiada directamente, con una cámara digital común y una cámara astronómica refrigerada barata. <b>Sin SiPM y sin fotomultiplicador</b> — y cuánto se extiende la luz te dice la energía de la fuente.',
  'papers.alt.1':
    'Primera página del paper de SAKURA en Nuclear Instruments and Methods in Physics Research A',
  'papers.alt.2':
    'Primera página del paper sobre cámaras de consumo, aceptado por Physics Education',

  /* ---------- 9 · ACCELERATORS ---------- */
  'accel.kicker': 'DE LA MESA DE LA COCINA A LA LÍNEA DE HAZ',
  'accel.title': 'Experimentos diseñados por estudiantes en <span class="hl-red">aceleradores reales</span>',
  'accel.body': 'Cada idea de acá la propuso un estudiante secundario — y se hizo con haz de verdad.',
  'accel.t1.beam': 'iones pesados',
  'accel.t2.beam': 'rayos X',
  'accel.t3.beam': 'electrones',
  'accel.t4.beam': 'muones',
  'accel.t5.beam': 'muones',

  /* ---------- 10 · GOING GLOBAL ---------- */
  'global.kicker': 'HACIA EL MUNDO',
  'global.title': 'Una red mundial de <span class="hl-blue">aulas de rayos cósmicos</span>',
  'global.body': 'Accel Kitchen coordina el <b>grupo Global Cosmic de IPPOG</b> y ha acompañado a estudiantes en <b>19 países</b> — detectores, datos y estudiantes compartidos a través de las fronteras. En el <b>International Cosmic Day 2025</b>:',
  'global.stat.countries': 'países',
  'global.stat.groups': 'grupos',
  'global.map.cap': '· hacé clic en un pin para abrirlo',
  'global.legend.network': 'IPPOG Global Cosmics',
  'global.legend.partner': 'Socio de Accel Kitchen',

  'gcg.accel': 'Presta detectores a más de 200 estudiantes y los acompaña en línea.',
  'gcg.elab': 'Los estudiantes analizan datos de muones compartidos desde el navegador.',
  'gcg.teilchenwelt': 'Talleres escolares: experimento CosMO y cámaras de niebla.',
  'gcg.cosmicweb': 'Analizar en línea los datos de rayos cósmicos de largo plazo de DESY.',
  'gcg.ocra': 'Clases magistrales y campamentos en 21 secciones del INFN.',
  'gcg.eee': 'Los estudiantes construyen telescopios MRPC en el CERN y los operan en la escuela.',
  'gcg.credo': 'Ciencia ciudadana: detectar partículas con la cámara del celular.',
  'gcg.cosmos': 'Los docentes reciben un “cosmodétecteur” y formación en el CERN.',
  'gcg.eperon': 'Laboratorio virtual con datos reales del Pic du Midi.',
  'gcg.cosmix': '51 detectores portátiles, con cristales reciclados del Fermi-LAT.',
  'gcg.cazadores': 'Los estudiantes analizan datos del telescopio MAGIC.',
  'gcg.stockholm': 'Detectores que vuelan en un globo meteorológico anual.',
  'gcg.aaart': 'Rayos cósmicos, neutrinos y monitores antárticos.',
  'gcg.celeste': 'Una red de detectores operada por estudiantes y docentes.',
  'gcg.calliolab': 'Laboratorio subterráneo, a 1444 m en una mina finlandesa.',
  'gcg.ucad': 'Instalación de detectores, verano de 2026.',
  'gcg.uasd': 'Instalación de detectores, verano de 2026.',
  'gcg.huechulafquen': 'Comparación del flujo de muones entre Japón y Argentina.',

  /* ---------- 11 · THE STORM ---------- */
  'storm.kicker': 'MAYO DE 2024',
  /* 英語版と同じく2行まで。伸ばすとチャートが縮む（content-en.js のコメント参照） */
  'storm.title': 'Una tormenta solar, <span class="hl-red">dos continentes</span>',
  'storm.body':
    'El mundo miraba las auroras. Estudiantes de <b>Japón y Chicago</b> miraban sus detectores captar el <b>decrecimiento de Forbush</b> — a ambos lados del Pacífico.',
  /* チップ列は 2026-07-31 に #storm から撤去。文言は archive/ の方針どおり残す。
     いま使っているのは archive/2026-07-31-storm-chips/ だけ。 */
  'storm.chip.1': 'G5 — la más fuerte desde 2003',
  'storm.chip.2': 'caída de ~15 %',
  'storm.chip.3': '~4 días para recuperarse',
  'storm.chart.title': 'Tasa de muones · mayo 2024',
  /* the storm chart's x axis reads "<month> 9 … <month> 15" */
  'storm.chart.month': 'mayo',
  'storm.chart.goes': 'GOES · protones solares',
  'storm.chart.dip': 'caída de rayos cósmicos',
  'storm.chart.arrive': 'llegan las partículas solares',
  'storm.cap.zoom': 'Comparando resultados a través del Pacífico',
  'storm.closing': 'Un experimento escolar gratuito midió una erupción solar.',

  /* ---------- 12 · WORLD TOUR ---------- */
  'tour.kicker': 'DOS VERANOS, UNA VUELTA',
  'tour.title': 'Llevamos detectores <span class="hl-yellow">por todo el mundo</span>',
  'tour.body': '<b>Dakar y Natal hechos. Neuquén hoy. Santo Domingo después.</b> Cada parada deja un detector, un equipo formado y una facultad que lo sostiene.',
  'tour.legend.2026': '2026 · Dakar → Natal → Neuquén → Santo Domingo',
  'tour.legend.2025': '2025 · Hong Kong → Chiang Mai → Rangún',
  'tour.here': 'ESTAMOS ACÁ',
  'tour.state.done': 'visitado',
  'tour.state.here': 'hoy acá',
  'tour.state.next': 'próximamente',
  'tour.state.start': 'base',
  'tour.state.return': 'base',
  'tour.closing': 'Tu escuela puede ser el <span class="hl-red">próximo pin</span>.',

  /* ---------- 13 · JOIN US ---------- */
  'join.kicker': 'SUMATE',
  'join.title': '¡ESCRIBIME!',
  'join.q1.head': 'Divulgación en TU país',
  'join.q1.sub': 'Armemos juntos el próximo nodo.',
  'join.q2.head': 'Un detector para tu clase',
  'join.q2.sub': 'De bolsillo, por USB, a prueba de aula.',
  'join.q3.head': 'Un taller de construcción',
  'join.q3.sub': 'De la soldadura al primer muón en una tarde.',
  'join.q4.head': 'Artesanías de partículas',
  'join.q4.sub': 'Hechas por estudiantes.',
  'join.email': 'info@accel-kitchen.com',
  'join.links.title': 'Para leer más',
  'join.link.site': 'accel-kitchen.com',
  'join.link.ippog': 'IPPOG Global Cosmic Rays',

  /* ---------- FOOTER ---------- */
  'footer.ack':
    'Con agradecimiento a Ana Prieto y a la Dra. Susana Ramos, y a la MECEN y a la Facultad de Ingeniería por la invitación. Con el apoyo de la Fundación Mitsubishi Mirai Ikusei · Distinción del Ministro de MEXT 2025. Gracias a CYRIC, KEK, J-PARC, CERN, UVSOR, IPPOG, QuarkNet — y a cada escuela de la red.',
  'footer.credit': '© Accel Kitchen · Neuquén 2026',
  'footer.help': '<kbd>→</kbd> siguiente · <kbd>←</kbd> atrás · <kbd>F</kbd> pantalla completa',

  /* ---------- interactive UI ---------- */
  'ui.close': 'Cerrar',
  'ui.openLink': 'Abrir el sitio del proyecto ↗',
  'ui.zoomHint': 'hacé clic para ampliar',
  'ui.lang.en': 'English',
  'ui.lang.es': 'Español',

  'src.countries': 'International Cosmic Day 2025: 112 grupos en 28 países',
  'src.groups': 'International Cosmic Day 2025: 112 grupos en 28 países',

  /* ---------- archived slide (kept in step with the English file) ---------- */
  'gap.kicker': 'LO QUE DEVUELVE',
  'gap.title': 'Y devuelve <span class="hl-red">espectros reales</span>.',
  'gap.body':
    'Muones cósmicos en el centellador plástico; se cambia por CsI y se resuelven las líneas naturales de decaimiento.',
  'gap.badge.top': 'ARRIBA',
  'gap.badge.bottom': 'ATRÁS',
  'gap.spec.plastic': 'Centellador plástico',
  'gap.spec.csi': 'Centellador de CsI',
  'gap.alt.plastic': 'Espectro de alturas de pulso del centellador plástico: un pico gamma en ADC bajo y una población ancha de muones cósmicos por encima',
  'gap.alt.csi': 'Espectro de centellador de CsI con las líneas de rayos X, plomo-212, actinio-228 y talio-208 rotuladas',
  'gap.alt.detector': 'Vista CAD del detector desde arriba: bloque centellador azul sobre la placa del SiPM, con una pantalla OLED',
  'gap.alt.detector.board': 'Vista CAD del mismo detector desde abajo: microcontrolador, ranura para tarjeta SD y conector USB en la placa',
};

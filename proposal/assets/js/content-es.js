/* ============================================================
 * content-es.js — Spanish for the proposal deck.
 *
 * PARKED, NOT APPLIED. This file only fills window.CONTENT.ES; lang.js merges
 * it over window.CONTENT.T when the language is Spanish, before main.js runs
 * injectContent(). A key missing here therefore stays English rather than going
 * blank — which is the failure mode you want in front of an audience.
 *
 * Register: neutral Latin-American Spanish. Unlike the Neuquén decks this one
 * stays in the USTED / impersonal register throughout and uses no voseo: the
 * rooms it is written for are an embassy courtesy call and a meeting with the
 * UASD physics-education section and the ASTRODOM board, not a classroom, and
 * two of the three are Dominican rather than Argentine. Where the other decks
 * would say "arrastrá", this one says "se puede".
 *
 * ⚠ Written by the author of the deck, not by a native speaker. Have a local
 *   host read it before it goes on the projector — the Santo Domingo organising
 *   team includes an interpreter, and the Comahue hosts read Spanish natively.
 *   ?lang=en and ?lang=ja are always complete.
 *
 * This repository is PUBLIC. Names, phone numbers and addresses from the hosts'
 * preliminary agendas live in argentina/private/, which is gitignored for that
 * reason — do not name individuals here when noting who should proof-read.
 *
 * Constraints carried over from the English file, easy to break in Spanish,
 * which runs ~20 % longer:
 *   · --fs-floor (~34 px at 1080p) is the smallest type anywhere. If a slide
 *     overflows, cut words — do not shrink type.
 *   · 'why.r*.a' and 'why.r*.b' each live in a column about 22 characters wide
 *     before the row wraps to two lines. Five rows wrapping is what pushes the
 *     table past the photograph beside it.
 *   · 'det.spec.*' are single-line chips and do not wrap at all.
 *   · 'net.mode.*' are three buttons on one line.
 * Inline markup (<b>, <span class="hl-*">, &nbsp;) must survive translation
 * intact — the styling hangs off it.
 *
 * Names kept in the original: Telescope Array, Pierre Auger, CTAO, SiPM, ESP32,
 * CosmicWatch, IPPOG, UASD, ASTRODOM, J-PARC, CYRIC, PSI, CERN.
 * ============================================================ */

window.CONTENT = window.CONTENT || {};
window.CONTENT.ES = {

  /* ---------- documento ---------- */
  'doc.title': 'Los rayos cósmicos como aula compartida — propuesta de colaboración',
  'doc.desc': 'Una propuesta de cinco minutos: un detector de rayos cósmicos '
    + 'construido por estudiantes, una red escolar de observación mundial, y qué '
    + 'podrían construir juntos Japón y la República Dominicana.',

  'ui.openLink': 'Abrir el sitio del proyecto →',

  /* ══════════════ 1 · QUIÉN HABLA ══════════════ */
  'me.kicker': 'DE DÓNDE VIENE ESTO',
  /* dos líneas: la tercera se la come a las cuatro fotos */
  'me.title': 'Átomos <span class="hl-yellow">fabricados antes de poder medirlos</span>',
  'me.lead': 'Veinte años en aceleradores, con cuatro cosas que la naturaleza no entrega.',
  'me.author': 'Kazuo S. Tanaka',
  'me.affil': 'Universidad de Waseda · Accel Kitchen LLC · IPPOG Global Cosmics',

  'me.a1.name': 'Antihidrógeno',
  'me.a1.place': 'CERN · 2010–13',
  'me.a1.alt': 'La línea de antiprotones del CERN vista desde arriba: un imán azul, electrodos dorados y cámaras de vacío envueltas en lámina',
  'me.a2.name': 'Muonio',
  'me.a2.place': 'J-PARC · 2012–16',
  'me.a2.alt': 'Laboratorio blindado con cobre en J-PARC, con la cámara de vacío del muonio y un osciloscopio en lectura',
  'me.a3.name': 'Francio',
  'me.a3.place': 'CYRIC, Tohoku · 2016–21',
  'me.a3.alt': 'Kazuo Tanaka con guardapolvo blanco junto a la línea de enfriamiento láser de francio, con la óptica y las cámaras de vacío detrás',
  'me.a4.name': 'Neutrón',
  'me.a4.place': 'PSI · 2021–22',
  'me.a4.alt': 'El conjunto de bobinas de n2EDM dentro de la sala blindada magnéticamente del PSI',

  'me.bridge': 'Para cada uno hubo que construir primero el detector. '
    + '<b>Esa parte resultó ser la que pertenece a las escuelas.</b>',

  /* ══════════════ 2 · UN CIELO, DOS HEMISFERIOS ══════════════ */
  'net.kicker': 'UN CIELO, DOS HEMISFERIOS',
  'net.title': 'Ningún sitio en la Tierra ve <span class="hl-yellow">el cielo entero</span>',
  'net.body': 'Las partículas de máxima energía llegan desde alguna parte. Para '
    + 'preguntar desde dónde hace falta todo el cielo, y ningún sitio lo alcanza solo.',

  'net.o.ta.where': 'Utah, EE. UU. · 39°N',
  'net.o.ta.role': 'Liderado por Japón (ICRR, Univ. de Tokio)',
  'net.o.auger.where': 'Malargüe, Argentina · 35°S',
  'net.o.auger.role': 'Japón es país participante',
  'net.o.ctan.where': 'La Palma, España · 29°N',
  'net.o.ctan.role': 'Japón lidera el telescopio de gran tamaño',
  'net.o.ctas.where': 'Paranal, Chile · 25°S',
  'net.o.ctas.role': 'Japón lidera el telescopio de gran tamaño',

  'net.legend.uhecr': 'Rayos cósmicos de máxima energía',
  'net.legend.gamma': 'Rayos gamma',

  'net.sky.title': 'Lo que se alcanza a ver',
  'net.mode.north': 'Solo norte',
  'net.mode.south': 'Solo sur',
  'net.mode.both': 'Los dos',
  'net.sky.blind': 'nunca observado',
  'net.sky.full': 'el cielo entero',
  'net.sky.hint': 'se puede hacer clic para avanzar',

  'net.closing': 'Japón está dentro de <b>todos</b>, al norte y al sur. '
    + 'El instrumento es la red.',

  /* ══════════════ 3 · POR QUÉ RAYOS CÓSMICOS ══════════════ */
  'why.kicker': 'EL PROBLEMA DE ENSEÑARLO',
  'why.title': 'La radiación es difícil de enseñar. <span class="hl-red">Los rayos cósmicos no.</span>',
  'why.body': 'Una escuela no puede guardar una fuente radiactiva. Pero la '
    + 'radiación ya entra por el techo, gratis, en todas partes, todo el día.',

  'why.col.source': 'Fuente sellada',
  'why.col.cosmic': 'Rayos cósmicos',

  /* cada celda en UNA línea: la columna da para unos 24 signos, y cinco filas
     partidas en dos empujan la tabla por encima de la foto */
  'why.r1.k': 'Permiso',
  'why.r1.a': 'Regulado en cada país',
  'why.r1.b': 'No hace falta',
  'why.r2.k': 'Costo',
  'why.r2.a': 'Custodia y descarte',
  'why.r2.b': 'Gratis',
  'why.r3.k': 'Seguridad',
  'why.r3.a': 'Registro de dosis',
  'why.r3.b': 'La dosis de cada día',
  'why.r4.k': 'Dónde',
  'why.r4.a': 'En zona controlada',
  'why.r4.b': 'Techo, bus, montaña',
  'why.r5.k': 'Cuándo',
  'why.r5.a': 'Solo en horario',
  'why.r5.b': 'Cayendo las 24 horas',

  'why.count.label': 'muones por una palma',
  'why.count.sub': 'uno o dos por segundo',
  'why.alt.photo': 'Estudiantes en la vereda leyendo ellos mismos las cuentas',
  'why.closing': 'El único experimento de física de partículas que una escuela puede hacer de verdad.',

  /* ══════════════ 4 · EL DETECTOR ══════════════ */
  'det.kicker': 'LO QUE ARMAN LOS ESTUDIANTES',
  'det.title': 'Del tamaño de una mano, y <span class="hl-yellow">armado por el estudiante</span>',
  'det.body': 'Adentro hay tres tareas: hacer luz, contar la luz, anotarla. '
    + 'El estudiante pega el sensor al centellador, lo hace estanco a la luz y suelda la placa.',

  /* Las etiquetas viven en .xv-cap (max-width: 12ch). Pasando de ahí se parten
     en dos líneas, y con «Centellador plástico» y «Contador OLED» partidos a la
     vez el riel derecho se pisa a sí mismo — medido a 1600×900. Solo el nombre
     de la pieza: el material y las medidas ya están en los chips de abajo. */
  'det.g.scint': '<span class="hl-blue">Centellador</span>',
  'det.g.sensor': 'Fotosensor',
  'det.g.sipm': '<span class="hl-yellow">SiPM</span>',
  'det.g.pcb': 'Placa principal',
  'det.g.oled': 'OLED',
  'det.g.jacks': 'Coincidencia',
  'det.g.nano': 'ESP32 · SD',

  'det.fx.muon': 'Llega un muón',
  'det.fx.light': 'Luz de centelleo',
  'det.fx.pulse': 'Pulso eléctrico',
  'det.fx.count': 'Una cuenta más',

  'det.alt': 'Vista despiezada del detector de rayos cósmicos',
  'det.hint': 'arrastrar para girar',

  /* los chips no se parten: los cinco tienen que entrar en UNA línea */
  'det.spec.1': 'Centellador 5 × 5 × 1 cm',
  'det.spec.2': 'SiPM + ESP32',
  'det.spec.3': '4 unidades en coincidencia',
  'det.spec.4': 'SD · Bluetooth · web',
  'det.spec.5': 'Menos de 1.000 USD',
  'det.origin': 'Desarrollado a partir de la idea de CosmicWatch, y ya bastante lejos de ella.',

  /* ══════════════ 5 · YA ESTÁ EN CAMINO ══════════════ */
  'reach.kicker': 'YA ESTÁ EN CAMINO',
  'reach.title': 'El detector <span class="hl-red">ya está viajando</span>',
  /* dos líneas como tope: lo que ocupa este encabezado se le resta al mapa */
  'reach.body': 'Accel Kitchen coordina el <b>grupo Global Cosmic de IPPOG</b>. '
    + 'Cada viaje deja un detector, un equipo formado y una facultad anfitriona.',

  /* etiquetas de la tira compacta de números: una sola línea cada una */
  'reach.stat.countries': 'países',
  'reach.stat.detectors': 'prestados',
  'reach.stat.students': 'estudiantes',

  'reach.legend.network': 'IPPOG Global Cosmics',
  'reach.legend.partner': 'Socio de Accel Kitchen',
  'reach.legend.2026': 'Entregas 2026',
  'reach.legend.2025': 'Entregas 2025',

  'reach.closing': '<b>Santo Domingo está en la ruta de este año.</b> '
    + 'Es la próxima parada, no una idea nueva.',

  /* descripciones de los puntos (las claves son los id de gcg-projects.js) */
  'gcg.accel': 'Presta detectores a más de 200 estudiantes y los acompaña en línea.',
  'gcg.elab': 'Los estudiantes analizan datos de muones compartidos, en el navegador.',
  'gcg.teilchenwelt': 'Talleres escolares: experimento CosMO y cámaras de niebla.',
  'gcg.cosmicweb': 'Análisis en línea de los datos de largo plazo de DESY.',
  'gcg.ocra': 'Clases magistrales y campamentos en 21 secciones del INFN.',
  'gcg.eee': 'Los estudiantes arman telescopios MRPC en el CERN y los operan en la escuela.',
  'gcg.credo': 'Ciencia ciudadana: detectar partículas con la cámara del teléfono.',
  'gcg.cosmos': 'Los docentes reciben un “cosmodétecteur” y formación en el CERN.',
  'gcg.eperon': 'Laboratorio virtual sobre datos reales del Pic du Midi.',
  'gcg.cosmix': '51 detectores de maletín, con cristales reciclados del Fermi-LAT.',
  'gcg.cazadores': 'Los estudiantes analizan datos del telescopio MAGIC.',
  'gcg.stockholm': 'Detectores que vuelan cada año en un globo meteorológico.',
  'gcg.aaart': 'Rayos cósmicos, neutrinos y monitores antárticos.',
  'gcg.celeste': 'Una red de detectores operada por estudiantes y docentes.',
  'gcg.calliolab': 'Laboratorio subterráneo, a 1444 m en una mina finlandesa.',
  'gcg.ucad': 'Instalación del detector, verano de 2026.',
  'gcg.uasd': 'La UASD junto con ASTRODOM, la sociedad astronómica dominicana. '
    + 'Instalación este verano.',
  'gcg.huechulafquen': 'Comparación del flujo de muones Japón–Argentina.',
  'gcg.mexico': 'Taller y mediciones en el lugar.',
  'gcg.australia': 'Mediciones en el lugar.',
  'gcg.langmuir': 'Mediciones de tormenta con el laboratorio de altura.',
  'gcg.myanmar': 'Taller y mediciones en el lugar.',
  'gcg.estonia': 'Detectores a bordo de un globo estudiantil.',

  'tour.state.start': 'salida',
  'tour.state.done': 'entregado',
  'tour.state.here': 'ahora',
  'tour.state.next': 'en camino',
  'tour.state.focus': 'la próxima parada',
  'tour.state.return': 'regreso',

  'src.countries': 'Países donde Accel Kitchen ha apoyado a estudiantes, 2026',
  'src.detectors': 'Más de 300 detectores prestados sin costo (Tanaka et al., PoS ICHEP2026)',
  'src.students': 'Más de 200 estudiantes de secundaria operando un detector hoy en Japón',

  /* ══════════════ 6 · LA PROPUESTA ══════════════ */
  'ex.kicker': 'LO QUE PROPONEMOS',
  'ex.title': 'Dos países, <span class="hl-blue">una misma medición</span>',
  /* tres líneas como tope: lo que ocupa este encabezado se le resta a los tres
     pedidos de la columna derecha */
  'ex.body': 'Los estudiantes que comparten un instrumento tienen algo que decirse. '
    + 'Ya lo vimos pasar.',

  'ex.ev.title': 'Ya ocurrió una vez',
  'ex.ev.body': 'Mayo de 2024, la tormenta solar más fuerte en veinte años. '
    + 'Estudiantes de <b>Japón y Chicago</b> registraron la <b>disminución de '
    + 'Forbush</b> en sus propios detectores y la compararon en una videollamada.',
  'ex.ev.cap.zoom': 'Comparando resultados a través del Pacífico',
  'ex.ev.cap.forbush': 'Tasa de muones frente al flujo de protones solares de GOES, mayo de 2024',
  'ex.ev.alt.zoom': 'Videollamada entre estudiantes secundarios japoneses y estadounidenses',
  'ex.ev.alt.forbush': 'La tasa de muones en tierra cayendo tras la fulguración solar, '
    + 'junto al flujo de protones de GOES',

  /* cada .b entra en DOS líneas como tope: en tres, la lista se monta sobre el
     título que tiene encima */
  'ex.ask.title': 'Tres próximos pasos concretos',
  'ex.ask.1.h': 'Detectores en aulas dominicanas',
  'ex.ask.1.b': 'Un primer grupo de escuelas, con la sección de educación en '
    + 'física de la UASD y con ASTRODOM.',
  'ex.ask.2.h': 'Una medición, dos latitudes',
  'ex.ask.2.b': 'Tokio a 36°N, Santo Domingo a 18°N: mismo detector, mismo '
    + 'protocolo, datos comparables.',
  'ex.ask.3.h': 'Estudiantes que se conocen',
  'ex.ask.3.b': 'Japoneses enseñando aquí, dominicanos viajando a Japón, con '
    + 'apoyo de la Embajada.',

  /* dos líneas: ocupa todo el ancho, o sea unos 180 signos */
  'ex.lang': 'Los estudiantes japoneses son tímidos y el español es un muro alto. '
    + 'Pero <b>“vamos a medir un rayo cósmico” es una misión, no una conversación</b>, '
    + 'y quien tiene una tarea empieza a hablar.',

  /* una sola línea: comparte caja con la frase de cierre */
  'ex.note': 'La cantidad de escuelas y las fechas siguen abiertas.',

  /* ══════════════ CIERRE ══════════════ */
  'footer.thanks': 'Muchas gracias.',
  'footer.ack': 'Accel Kitchen LLC · grupo Global Cosmic de IPPOG · '
    + 'Universidad Autónoma de Santo Domingo · ASTRODOM · '
    + 'Universidad Nacional del Comahue',
  'footer.credit': 'Presentación sin conexión — flechas para avanzar, F para pantalla '
    + 'completa, las banderas para cambiar de idioma.',
};

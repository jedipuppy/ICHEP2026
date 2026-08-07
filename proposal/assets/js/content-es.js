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

  /* ══════════════ 1 · UN CIELO, DOS HEMISFERIOS ══════════════ */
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

  'net.sky.title': 'El óvalo es todo el cielo',
  'net.mode.north': 'Solo norte',
  'net.mode.south': 'Solo sur',
  'net.mode.both': 'Los dos',
  'net.sky.blind': 'nunca observado',
  'net.sky.full': 'el cielo entero',
  /* La figura nunca decía con palabras qué es. El aria-label de
     index.html:246 es la frase más clara del proyecto y solo la recibe un
     lector de pantalla. También aclara los ±60°/0° que dibuja skymap.js:275:
     son DECLINACIÓN, y quedan a pocos centímetros de las latitudes terrestres
     del mapa de al lado.
     .net-hint va a propósito por debajo de --fs-floor (proposal.css:388-391),
     así que entra en una línea y no le cobra nada al mapa. Si llegara a
     partirse, el primero que se cae es «· clic»: los botones ya se ven. */
  'net.sky.hint': 'latitud del cielo (declinación) · sombreado = visible · rayado = nunca',

  'net.closing': 'Japón está dentro de <b>todos</b>, al norte y al sur. '
    + 'El instrumento es la red.',

  /* ══════════════ 2 · POR QUÉ RAYOS CÓSMICOS ══════════════ */
  'why.kicker': 'EL PROBLEMA DE ENSEÑARLO',
  'why.title': 'La radiación es difícil de enseñar. <span class="hl-red">Los rayos cósmicos no.</span>',
  /* EL ÚNICO LUGAR DE TODA LA PRESENTACIÓN donde se definen «rayo cósmico» y
     «muón». Son el tema de toda la presentación y no estaban definidos en ninguna
     lámina ni en ningún idioma. Texto tomado de lecture/assets/js/i18n.js:874,
     para que el curso y esta presentación digan la misma frase.
     Se paga cortando «gratis, en todas partes, todo el día»: la tabla de
     abajo repite cada una de esas palabras fila por fila (why.r2.b «Gratis»,
     why.r4.b, why.r5.b «las 24 horas»). */
  'why.body': 'Los rayos cósmicos vienen del espacio; al suelo llega el muón. '
    + 'Y está entrando por el techo ahora mismo.',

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
  /* Antes «La dosis de cada día»: una afirmación sobre la dosis DEL PÚBLICO,
     que sin formación se lee como «exponemos a los chicos a la radiación en
     la que ya viven». Esta habla de la actividad, y responde directamente a
     why.r3.a — una fuente necesita registro porque agrega dosis. */
  'why.r3.b': 'No agrega dosis',
  'why.r4.k': 'Dónde',
  'why.r4.a': 'En zona controlada',
  'why.r4.b': 'Techo, bus, montaña',
  'why.r5.k': 'Cuándo',
  'why.r5.a': 'Solo en horario',
  'why.r5.b': 'Cayendo las 24 horas',

  'why.count.label': 'muones por una palma',
  /* El contador NO es una medición: whycosmic.js:36,67 corre un Poisson con
     semilla a RATE = 1.6/s. Está al lado de la foto de un detector real y con
     ?static el material impreso muestra un número fijo, así que sin etiqueta
     se lee como dato en vivo. .why-ticker está posicionado en absoluto: esta
     línea extra agranda el degradado y no mueve nada más. */
  'why.count.sub': 'uno o dos por segundo — simulación a la tasa medida',
  'why.alt.photo': 'Estudiantes en la vereda leyendo ellos mismos las cuentas',
  'why.closing': 'El único experimento de física de partículas que una escuela puede hacer de verdad.',

  /* ══════════════ 3 · EL DETECTOR ══════════════ */
  /* el gancho más reutilizado del repositorio; el kicker viejo repetía tal
     cual lo que ya dice det.title, así que lo paga entero */
  'det.kicker': 'QUÍMICA TIENE VASOS DE PRECIPITADO. ¿Y LA FÍSICA DE PARTÍCULAS?',
  'det.title': 'Del tamaño de una mano, y <span class="hl-yellow">armado por el estudiante</span>',
  /* Los tres verbos ahora quedan ASOCIADOS a las tres piezas nombradas. Antes
     iban en frases distintas, y «centellador», «SiPM» y «placa» flotaban en
     el riel del 3D sin engancharse a nada. Así el riel de 12ch se lee sin
     tocarlo. La asociación ya la hace lecture/assets/js/i18n.js:874.
     Se paga con «pega el sensor al centellador» → «pega»: los objetos de esos
     verbos quedan dichos una cláusula antes, entre paréntesis. */
  'det.body': 'Adentro hay tres tareas: <b>hacer luz</b> (centellador), '
    + '<b>contar la luz</b> (SiPM), <b>anotarla</b> (la placa). '
    + 'El estudiante pega, sella la luz y suelda.',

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
  /* sin saber qué es CosmicWatch, esta frase hablaba de algo sin nombre */
  'det.origin': 'Desarrollado a partir del detector didáctico CosmicWatch, y ya bastante lejos de él.',

  /* ══════════════ 4 · YA ESTÁ EN CAMINO ══════════════ */
  'reach.kicker': 'YA ESTÁ EN CAMINO',
  'reach.title': 'El detector <span class="hl-red">ya está viajando</span>',
  /* dos líneas como tope: lo que ocupa este encabezado se le resta al mapa */
  /* IPPOG salía cuatro veces en la presentación, una en negrita, y no se abría
     nunca. Se abre una sola vez, acá. Se paga con «formado» y «anfitriona». */
  'reach.body': 'Accel Kitchen coordina Global Cosmics de <b>IPPOG</b>, la red '
    + 'de divulgación de la física. Cada viaje deja un detector y una facultad.',

  /* etiquetas de la tira compacta de números: una sola línea cada una */
  'reach.stat.countries': 'países',
  'reach.stat.detectors': 'prestados',
  'reach.stat.students': 'estudiantes',
  /* el nombre formal no entra en la píldora; va en src.award, abajo */
  'reach.stat.award': 'Distinción del Ministro',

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
  'src.award': 'Distinción por Ciencia y Tecnología (divulgación) del Ministro de '
    + 'Educación, Cultura, Deportes, Ciencia y Tecnología de Japón, abril de 2025',

  /* ══════════════ 5 · LA PROPUESTA ══════════════ */
  'ex.kicker': 'LO QUE PROPONEMOS',
  'ex.title': 'Dos países, <span class="hl-blue">una misma medición</span>',
  /* tres líneas como tope: lo que ocupa este encabezado se le resta a los tres
     pedidos de la columna derecha */
  'ex.body': 'Los estudiantes que comparten un instrumento tienen algo que decirse. '
    + 'Ya lo vimos pasar.',

  'ex.ev.title': 'Ya ocurrió una vez',
  /* La frase más difícil de la presentación. «Disminución de Forbush» usa el
     apellido de un físico como nombre del fenómeno, y no se decía ni el
     mecanismo ni la dirección — que además es contraintuitiva: cuanto más
     fuerte la tormenta, MENOS cuenta el detector. Primero la frase llana, el
     nombre detrás. SIN PORCENTAJE.
     Se paga cortando «y la compararon en una videollamada»: la miniatura de
     al lado (ex.ev.cap.zoom) y la foto de la videollamada ya lo dicen. */
  'ex.ev.body': 'Mayo de 2024, la tormenta solar más fuerte en veinte años. Un '
    + 'Sol agitado empuja los rayos cósmicos lejos de la Tierra y la cuenta en '
    + 'el suelo baja unos días: la <b>disminución de Forbush</b>. Estudiantes '
    + 'de <b>Japón y Chicago</b> la registraron con sus detectores.',
  'ex.ev.cap.zoom': 'Comparando resultados a través del Pacífico',
  /* En ../assets/img/forbush-goes.svg todos los rótulos de ejes son TRAZADOS
     VECTORIALES CONVERTIDOS A CURVAS — no hay ni un <text>. Salen en inglés
     diga lo que diga ?lang, y no se pueden editar ni regenerar (no hay
     generador en tools/). Así que el sentido de la figura lo carga este pie:
     qué es GOES, la dirección contraintuitiva (BAJA), y las dos curvas en
     orden causal. La fecha se cae: ex.ev.body abre con «Mayo de 2024» y el
     gráfico va justo debajo. SIN PORCENTAJE — ver la nota de cabecera. */
  'ex.ev.cap.forbush': 'El satélite GOES ve los protones solares; la tasa de muones en tierra baja unos días.',
  'ex.ev.alt.zoom': 'Videollamada entre estudiantes secundarios japoneses y estadounidenses',
  'ex.ev.alt.forbush': 'La tasa de muones en tierra cayendo tras la fulguración solar, '
    + 'junto al flujo de protones de GOES',

  /* cada .b entra en DOS líneas como tope: en tres, la lista se monta sobre el
     título que tiene encima

     SIN NOMBRES DE LUGAR, A PROPÓSITO. Los mismos tres pedidos se presentan en
     Santo Domingo y en Neuquén, así que aquí no se nombra ningún país, ciudad,
     institución anfitriona ni latitud: «aquí» y «la universidad» los lee cada
     sala. #reach y footer.ack sí nombran a los anfitriones; esta lámina no,
     para no tener que bifurcarla por destino. */
  'ex.ask.title': 'Tres próximos pasos concretos',
  'ex.ask.1.h': 'Detectores en las aulas',
  'ex.ask.1.b': 'Un primer grupo de escuelas, con la universidad y con la '
    + 'sociedad astronómica local.',
  'ex.ask.2.h': 'Una medición, dos latitudes',
  /* POR QUÉ dos latitudes dan algo distinto no estaba dicho en ninguna parte,
     siendo el pedido científico central. La forma llana del corte geomagnético
     viene de lecture/assets/js/i18n.js:120-121; cambiar el término por la
     latitud sigue lo decidido en practice/review.html:658.
     Afirma solo una dependencia, nunca una magnitud, y no nombra lugar,
     institución ni valor de latitud — esta lámina sigue siendo neutral.
     Se paga con «mismo detector»: la lámina 4 es entera el detector y
     ex.ask.1, una línea más arriba, pone detectores en las aulas. */
  'ex.ask.2.b': 'La Tierra es un imán: lo que entra depende de la latitud. '
    + 'Tokio y aquí, igual protocolo.',
  'ex.ask.3.h': 'Estudiantes que se conocen',
  'ex.ask.3.b': 'Japoneses enseñando aquí, estudiantes locales viajando a '
    + 'Japón, con apoyo de la Embajada.',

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
  /* sin esta clave el pie mostraba una línea suelta en inglés */
  'footer.link.ippog': 'Portal de Rayos Cósmicos de IPPOG',
  'footer.credit': 'Presentación sin conexión — flechas para avanzar, F para pantalla '
    + 'completa, las banderas para cambiar de idioma.',
};

/* ============================================================
 * content-es.js (Neuquén — charla de investigación)
 *
 * Spanish for this deck. Parked in window.CONTENT.ES and applied over T by
 * lang.js only when ?lang=es, so a key missing from here simply stays English
 * — the failure mode you want on a projector.
 *
 * ⚠ NOT NATIVE-CHECKED. Same warning as the outreach deck: have Ana Prieto or
 * Dr. Susana Ramos read this through before it is shown. See README.md.
 *
 * Spanish runs roughly 15–20 % longer than English, and this deck's type has a
 * hard floor (--fs-floor). So these are not literal translations: where the
 * English is already at the edge of its box the Spanish is cut rather than
 * padded. If a slide overflows in Spanish, cut more words — never shrink type.
 *
 * Numbers are NOT translated, only their decimal marks where a phrase would
 * otherwise read wrong. Every figure still traces to the paper cited on the
 * same slide; see the checked-values list at the top of content-en.js.
 * ============================================================ */

(function () {
  'use strict';
  if (!window.CONTENT) {
    console.error('content-es.js: the shared copy file must load first');
    return;
  }

  window.CONTENT.ES = Object.assign(window.CONTENT.ES || {}, {

    /* ---------- 0 · HERO ---------- */
    'hero.kicker': 'Universidad Nacional del Comahue · Neuquén · agosto de 2026',
    'hero.title': 'Construir átomos que <span class="hl-yellow">no deberían existir</span>',
    'hero.subtitle':
      'Quince años preguntando por qué hay algo en lugar de nada — y qué aprendieron a hacer después los instrumentos.',
    'hero.author': 'Dr. Kazuo S. Tanaka',
    'hero.affil': 'Universidad de Waseda · Accel Kitchen · IPPOG Global Cosmics',
    'hero.hint': 'Pulse → o Espacio',

    /* ---------- 1 · UNIVERSE ---------- */
    'uni.kicker': 'DÓNDE EMPIEZA ESTO',
    'uni.title': 'Todo lo que hay aquí es lo que <span class="hl-yellow">sobró</span>.',
    'uni.alt.bg':
      'Ilustración de la historia del universo, de izquierda a derecha: un punto brillante en el Big Bang, capas en expansión con quarks y luego átomos, una banda oscura, y un campo de galaxias con el Sistema Solar rodeado a la derecha',

    'uni.e1.h': 'Inflación',
    'uni.e1.b': 'El espacio se expande más allá de toda medida. Aparecen los quarks.',
    'uni.e2.h': 'Primeras partículas',
    'uni.e2.b': 'Se forman protones y neutrones — y otros tantos antiprotones y antineutrones.',
    'uni.e4.h': 'Primeros núcleos',
    'uni.e4.b': 'Hidrógeno y helio: los únicos elementos que el universo hizo solo.',
    'uni.e5.h': 'Primera luz',
    'uni.e5.b': 'Los electrones quedan atrapados, se disipa la niebla y la luz viaja libre.',
    'uni.e6.h': 'La edad oscura',
    'uni.e6.b': 'Todavía no hay estrellas. La gravedad reúne en silencio lo que sobrevivió.',
    'uni.e7.h': 'Las primeras estrellas',
    'uni.e7.b': 'La materia se junta y empieza a arder.',
    'uni.e8.h': 'Galaxias',
    'uni.e8.b': 'Las estrellas se agrupan en las formas que todavía vemos.',
    'uni.e9.h': 'Hoy',
    'uni.e9.b': 'Una estrella corriente, un planeta pequeño y un público encima.',

    'uni.ann.note':
      'La materia y la antimateria se encontraron y se aniquilaron. Con esa cuenta <span class="hl-yellow">no debería quedar nada</span> — y sin embargo una partícula de cada mil millones no encontró pareja. Nosotros somos ese resto.',

    'uni.rail': 'TIEMPO',
    'uni.t1': '10<sup>−32</sup> s',
    'uni.t2': '10 microsegundos',
    'uni.t4': '3 minutos',
    'uni.t5': '380.000 años',
    'uni.t6': '150 millones de años',
    'uni.t7': '200 millones de años',
    'uni.t8': '1000 millones de años',
    'uni.t9': '13.800 millones de años',

    'uni.ask': 'Entonces, ¿por qué hay <span class="hl-yellow">algo</span> aquí?',
    /* fuera de la diapositiva */
    'uni.ask.sub': 'Dos preguntas. Cuatro átomos. Quince años.',

    /* ══════════ LA SECCIÓN TEÓRICA ══════════ */

    /* ---------- 1 · LAWS ---------- */
    'law.kicker': 'ANTES DE TODO ESTO',
    'law.title': '¿Funciona este mundo con <span class="hl-yellow">leyes</span>?',
    'law.sim.alt': 'Ilustración: un cerebro humano suspendido en un tanque de líquido, conectado por electrodos a un rack de computadoras que está al lado',
    'law.sim.cap': 'La hipótesis de la simulación: ¿y si el mundo fuera un programa? Es entretenida, pero ningún experimento puede refutarla. La física apuesta por algo comprobable: leyes.',
    'law.rig.a': 'Equipo A',
    'law.rig.b': 'Equipo B',
    'law.delta': 'diferencia en el primer ángulo:',
    'law.rad': 'rad',
    'law.btn.same': 'Mismo inicio',
    'law.btn.nudge': 'Mover B 0,001',
    'law.b1': 'Dos péndulos, una misma ley, el mismo inicio: se mueven idénticos. Es todo lo que la física supone del mundo.',
    'law.b2': 'Movemos el segundo un veinteavo de grado: en segundos los caminos se separan por completo. <b>Determinado, pero no predecible.</b>',
    'law.b3': 'La mecánica cuántica va más lejos: la misma preparación puede dar resultados distintos. Aun así, las <b>leyes</b> no cambian.',

    /* ---------- 2b · POSITRON ----------
       Los números son de Anderson: 63 MeV debajo de la lámina de plomo de
       6 mm, 23 MeV arriba, en 15 000 gauss. El orden del argumento importa:
       primero la dirección del movimiento, después el signo de la carga y por
       último la masa. */
    'po.kicker': 'PRIMERO PREDICHO, DESPUÉS FOTOGRAFIADO',
    'po.title': 'Una traza se curvaba <span class="hl-red">al revés</span>.',
    'po.btn': 'Qué habría hecho un electrón',
    'po.b1': 'En 1928 la ecuación de Dirac para el electrón tenía una segunda solución: <b>la misma masa, la carga opuesta</b>.',
    'po.b2': 'En 1932 Anderson fotografiaba rayos cósmicos en una cámara de niebla: un campo magnético y una lámina de plomo en el medio.',
    'po.b3': 'Una traza se curva <b>más arriba de la lámina que debajo</b>. Menos momento arriba: el plomo le quitó energía, iba <b>hacia arriba</b>.',
    'po.b4': 'Subiendo, curvándose así, en ese campo, la carga es <b>positiva</b>. Un electrón se habría curvado para el otro lado.',
    'po.b5': 'Y es demasiado liviana para ser un protón: el <b>positrón</b>. La antimateria pasó de álgebra a fotografía en cuatro años.',
    'po.ref': 'Dirac, <em>Proc. R. Soc. Lond. A</em> <b>117</b>, 610 (1928) · Anderson, <em>Phys. Rev.</em> <b>43</b>, 491 (1933)',

    /* ---------- 2c · PAIR PRODUCTION ---------- */
    'pp.kicker': 'Y AHORA, HECHOS A PEDIDO',
    'pp.title': 'Con suficiente energía, el par <span class="hl-yellow">aparece</span>.',
    'pp.btn.up': 'Más energía',
    'pp.btn.down': 'Menos',
    'pp.say.no': 'No alcanza. No se produce nada.',
    'pp.say.e': 'Un electrón y un positrón, juntos.',
    'pp.say.p': 'Un protón y un antiprotón, juntos.',
    'pp.b1': '<b>E = mc²</b> también se lee al revés: la energía se vuelve masa. Y siempre de a <b>dos</b>: la carga y el número bariónico se conservan.',
    'pp.b2': 'Un electrón y un positrón cuestan <b>2m<sub>e</sub>c² = 1,022 MeV</b>. Por debajo de esa línea no sale nada, por mucho que se insista.',
    'pp.b3': 'Por encima aparece el par, enroscándose <b>en sentidos opuestos</b> desde un punto. La foto de Anderson, a pedido.',
    'pp.b4': 'Un protón es 1836 veces más pesado: <b>1,88 GeV</b>. Con blanco fijo eso pide un haz de 5,6 GeV; el Bevatrón, de 6,2 GeV, lo encontró en 1955.',
    'pp.b5': 'El Desacelerador de Antiprotones del CERN los hace de a millones. <b>El antihidrógeno de esta charla está hecho con ellos.</b>',
    'pp.ref': 'Chamberlain, Segrè, Wiegand &amp; Ypsilantis, <em>Phys. Rev.</em> <b>100</b>, 947 (1955)',

    /* ---------- 3 · ANTIPARTICLE ---------- */
    'ap.kicker': 'LA OTRA MITAD DEL LIBRO',
    'ap.title': 'Cada partícula tiene su <span class="hl-red">opuesta</span>.',
    'ap.op': 'invertir la carga',
    'ap.cell.nu': 'neutrino — observado sólo a izquierdas',
    'ap.cell.nubar': 'antineutrino a izquierdas: no observado',
    'ap.nu1': 'Hay una partícula que no encaja: el neutrino. Todos los neutrinos observados giran <b>en contra</b> de su movimiento — son zurdos.',
    'ap.nu2': 'C lo convierte en un antineutrino zurdo — una partícula que <b>nunca se ha observado</b>. En la interacción débil, C no es una simetría exacta.',
    'ap.cell.e': 'electrón',
    'ap.cell.p': 'positrón',
    'ap.t1.k': 'masa', 'ap.t1.v': 'idéntica',
    'ap.t2.k': 'carga', 'ap.t2.v': 'opuesta',
    'ap.t3.k': 'espín', 'ap.t3.v': 'opuesto',
    'ap.punch': 'Así que C sola no basta como mapa entre materia y antimateria: hay que tratar también la <b>orientación del giro</b>.',

    /* ---------- 4 · ANTIWORLD ---------- */
    'aw.kicker': 'ENTONCES CONSTRUYAMOS EL OTRO MUNDO',
    'aw.title': 'Damos vuelta cada carga. ¿Es <span class="hl-yellow">ese</span> el mundo de antimateria?',
    'aw.op': 'carga',
    'aw.cell.ours': 'nuestro mundo',
    'aw.cell.c': 'cada carga invertida',
    'aw.b1': 'Mire las dos flechas de giro: C no mueve ninguna. Sólo cambia la carga; el giro queda como estaba.',
    'aw.punch': 'Las antipartículas reales giran al revés de esto. C sola no reproduce el mundo de la antimateria.',

    /* ---------- 5 · CP ---------- */
    'cp.kicker': 'AGREGUEMOS UN ESPEJO',
    'cp.title': 'Carga, y después <span class="hl-yellow">izquierda por derecha</span>.',
    'cp.op.c': 'carga',
    'cp.op.p': 'espejo',
    'cp.cell.ours': 'nuestro mundo',
    'cp.cell.c': 'carga invertida',
    'cp.cell.cp': 'el mundo de antimateria',
    'cp.b1': 'El giro medido a lo largo del movimiento es la “mano” de la partícula: su <b>helicidad</b>. El espejo la invierte; C no la toca.',
    'nv.left': 'zurdo',
    'nv.right': 'diestro',
    'nv.nu': 'neutrino',
    'nv.nubar': 'antineutrino',
    'nv.seen': 'observado',
    'nv.never': 'nunca visto',
    'nv.cap': 'Todo lo observado hasta hoy está en la diagonal. C sola o P sola llevan a una casilla vacía; <b>C y P juntas</b> unen las dos casillas reales.',
    'cp.punch': 'Aplicadas juntas, el neutrino zurdo se convierte en el antineutrino diestro — el que sí existe. La operación combinada se llama <b>CP</b>.',

    /* ---------- 6 · PARITY ---------- */
    'pa.kicker': '¿PERO EL ESPEJO ES SIQUIERA UNA SIMETRÍA?',
    'pa.title': 'La naturaleza distingue <span class="hl-red">izquierda de derecha</span>.',
    'pa.r1.h': 'Edificios',
    'pa.r1.b': 'Asimétrico por elección.',
    'pa.r1.alt': 'Ilustración: una hilera de edificios con una torre alta en un extremo y un bloque bajo en el otro, de perfil claramente asimétrico',
    'pa.r2.h': 'Su corazón',
    'pa.r2.b': 'A la izquierda, casi siempre.',
    'pa.r2.alt': 'Ilustración: un torso humano de frente con los órganos dibujados y el corazón desplazado hacia un lado',
    'pa.r2.v': 'Personas en espejo: 1 de cada 10.000',
    'pa.r3.h': 'Alanina, un aminoácido',
    'pa.r3.b': 'Dos formas espejo — <b>quiralidad</b>. Químicamente idénticas, pero toda proteína de la Tierra usa sólo la <b>zurda</b>.',
    'pa.r3.v': 'Proteínas: sólo L',
    'pa.r4.h': 'Cobalto-60',
    'pa.r4.b': 'Espines alineados, los electrones salen <b>contra el espín</b> — nunca a favor. El mundo espejo apuntaría al revés.',
    'pa.r4.v': 'Nunca se observa',
    'pa.ok': 'Permitido — y construido',
    'pa.punch': 'Los tres primeros son convención, azar e historia. El último es una ley de la naturaleza: <b>la interacción débil distingue izquierda de derecha</b>.',
    'pa.ref': 'Wu <em>et al.</em>, <em>Phys. Rev.</em> <b>105</b>, 1413 (1957) · Garwin, Lederman y Weinrich, <em>ibid.</em> 1415',

    'kv.kicker': '¿Y CP ES LA SIMETRÍA PERFECTA?',
    'kv.title': 'Una partícula lleva la <span class="hl-yellow">cuenta</span>.',
    'kv.b1': 'El kaón de vida larga es una mezcla casi exacta 50:50 de una partícula y su antipartícula — por eso sirve de juez imparcial entre las dos.',
    'kv.b2': 'Tiene dos desintegraciones espejo: una produce un positrón, la otra un electrón. Si CP fuera exacta, ocurrirían igual de seguido.',
    'kv.b3': 'Contando diez millones de desintegraciones, el lado del positrón gana <b>3 de cada 1000 veces</b>. Se mide desde 1964, en kaones y en mesones B.',
    'kv.b4': 'CP está rota — pero este sesgo queda <b>órdenes de magnitud por debajo</b> de lo necesario para explicar la materia del universo. Se esperan fuentes adicionales; <b>un EDM sería su evidencia directa</b>.',
    'kv.minus': 'electrones',
    'kv.plus': 'positrones',
    'kv.diff': 'ventaja',
    'kv.permil': 'por 1000',
    'kv.btn': '+1 000 000 desintegraciones',
    'kv.ref': 'Christenson, Cronin, Fitch y Turlay, <em>PRL</em> <b>13</b>, 138 (1964) · PDG: δ<sub>L</sub> = 3,3 × 10<sup>−3</sup>',

    /* ---------- 7 · TIME REVERSAL ---------- */
    'tr.kicker': 'Y UNA OPERACIÓN MÁS',
    'tr.title': 'Pasemos la película <span class="hl-yellow">al revés</span>.',
    'tr.op.t': 'tiempo',
    'tr.op.c': 'carga',
    'tr.op.p': 'espejo',
    'tr.cell.ours': 'nuestro mundo',
    'tr.cell.t': 'tiempo invertido',
    'tr.cell.c': 'carga invertida',
    'tr.cell.cp': 'CP — el mundo de antimateria',
    'tr.ask': '¿lo mismo?',
    'tr.punch': 'No es la misma imagen: T nunca toca la carga. ¿La misma <b>física</b>, entonces?',

    /* ---------- 8 · ENTROPY ---------- */
    'en.kicker': 'PERO EL TIEMPO VA EN UN SOLO SENTIDO',
    'en.title': 'Veinticuatro partículas, y <span class="hl-yellow">ninguna flecha del tiempo</span>.',
    'en.left': 'izquierda',
    'en.right': 'derecha',
    'en.ways': 'arreglos de un total de',
    'en.strip': 'cada reparto, según cuántos arreglos lo dan',
    'en.btn.play': 'Soltar',
    'en.btn.rev': 'Invertir el tiempo',
    'en.b1': 'Velocidades invertidas, la misma ley las trae de vuelta. Nada aquí es irreversible.',
    'en.b2': '1 arreglo entre 16 millones: <b>improbable, no prohibido</b> — el botón lo acaba de hacer.',
    'en.b3': 'Una partícula sin multitud: invertida, se ve normal. <b>La flecha del tiempo es de los conjuntos, no de la ley.</b>',

    /* ---------- 9 · CPT ---------- */
    'ct.kicker': 'LAS TRES A LA VEZ',
    'ct.title': 'C, luego P, luego T — ¿vuelta al <span class="hl-yellow">principio</span>?',
    'ct.op.c': 'carga',
    'ct.op.p': 'espejo',
    'ct.op.t': 'tiempo',
    'ct.cell.e': 'un electrón',
    'ct.cell.c': 'carga invertida',
    'ct.cell.cp': 'un positrón real',
    'ct.cell.cpt': 'aún un positrón',
    'ct.lg.net': 'neto',
    'ct.lg.q': 'carga',
    'ct.lg.p': 'movimiento',
    'ct.lg.s': 'giro',
    'ct.lg.opp': 'opuesto',
    'ct.lg.opp2': 'opuesto',
    'ct.lg.same': 'igual',
    /* fuera de la diapositiva — lo deriva el libro de inversiones */
    'ct.seal.h': 'idénticos',
    'ct.seal.1': 'masa',
    'ct.seal.2': 'vida media',
    'ct.seal.3': 'ritmo de desintegración',
    'ct.b1': 'El movimiento se invirtió dos veces, así que quedó igual. La carga y el giro, una vez cada uno: el resultado es exactamente la antipartícula definida antes — misma masa, misma vida.',
    'ct.conv': 'Un espejo de frente invierte el avance; uno de costado invertiría el giro — el mismo resultado, visto rotado. Todo espejo invierte la <b>helicidad</b>.',
    'ct.punch': 'C, P y CP están rotas en los experimentos; CPT, hasta hoy, nunca. Y la pequeña rotura de CP es parte de la razón de que la materia sobreviviera.',
    'ct.ref': 'Christenson, Cronin, Fitch y Turlay, <em>PRL</em> <b>13</b>, 138 (1964) · BaBar, <em>PRL</em> <b>109</b>, 211801 (2012)',

    /* ---------- 2 · ORIGIN ---------- */
    'xa.kicker': 'CÓMO SE HACE ESA PREGUNTA',
    'xa.title':
      'Se construyen átomos que <span class="hl-yellow">no existen</span> en la naturaleza.',
    'xa.lead':
      'Hay que fabricar cada uno antes de poder medirlo — y todos necesitaron un detector hecho a mano. Las cuatro diapositivas siguientes son esos cuatro átomos.',

    'xa.a1.name': 'Antihidrógeno',
    'xa.a1.place': 'CERN · 2010–13',
    'xa.a1.alt': 'La línea de antiprotones del CERN vista desde arriba: un imán azul, electrodos dorados y cámaras de vacío envueltas en lámina',

    'xa.a2.name': 'Muonio',
    'xa.a2.place': 'J-PARC · 2012–16',
    'xa.a2.alt': 'Laboratorio blindado con cobre en J-PARC, con la cámara de vacío del muonio y un osciloscopio en lectura',

    'xa.a3.name': 'Francio',
    'xa.a3.place': 'CYRIC · 2016–21',
    'xa.a3.alt': 'Kazuo Tanaka con guardapolvo blanco junto a la línea de enfriamiento láser de francio, con la óptica y las cámaras de vacío detrás',

    'xa.a4.name': 'Neutrón',
    'xa.a4.place': 'PSI · 2021–22',
    'xa.a4.alt': 'El conjunto de bobinas de n2EDM dentro de la sala blindada magnéticamente del PSI',

    'xa.q1': '¿Es la antimateria el espejo de la materia?',
    'xa.q2': '¿Por qué hay materia?',

    /* ---------- 3 · ANTIHYDROGEN ---------- */
    'ah.kicker': 'CERN · DESACELERADOR DE ANTIPROTONES · 2010',
    'ah.title':
      'Un antiprotón, un positrón y <span class="hl-yellow">nada igual en el universo</span>.',
    'ah.fig.alt': 'Animación: un átomo de hidrógeno; luego el mismo átomo con el espín del electrón invertido, abriendo una diferencia de energía mínima de la que sale un fotón de 21 cm; debajo, antihidrógeno hecho de un antiprotón y un positrón, con una diferencia idéntica; por último, ambas frecuencias cayendo en la misma marca de un eje',
    'ah.fig.cap': 'La misma medición en materia y en antimateria: si CPT vale, las dos frecuencias coinciden exactamente.',
    'ah.photo.alt': 'La línea de antiprotones del CERN vista desde arriba: un imán azul, electrodos dorados y cámaras de vacío envueltas en lámina',
    'ah.b1': 'Un protón y un electrón, cada uno con su espín: el átomo más simple.',
    'ah.b2': 'Invertido el espín del electrón, la energía cambia apenas: la línea de 21 cm.',
    'ah.b3': 'Se arma el mismo átomo con antimateria: CPT exige la misma diferencia.',
    'ah.b4': 'Se miden las dos: una sola diferencia confirmada refutaría el teorema.',
    'ah.b5': 'Mi parte fue el haz: construí el medidor del plasma de positrones.',

    /* la tira de tres. Sólo nombres y temas — sin cifras: ver README. */
    'ah.x1.h': 'Hiperfina',
    'ah.x1.b': 'ASACUSA · este trabajo',
    'ah.x2.h': 'Momento magnético',
    'ah.x2.b': 'BASE · el espín del antiprotón',
    'ah.x3.h': 'Gravedad',
    'ah.x3.b': 'ALPHA-g · ¿cae?',
    'ah.ref': 'Y. Enomoto <em>et al.</em> (ASACUSA), <em>Phys. Rev. Lett.</em> <b>105</b>, 243401 (2010)',

    /* ---------- 4 · MUONIUM ---------- */
    'mu.kicker': 'J-PARC · INSTALACIÓN DE CIENCIA DE MATERIALES Y DE LA VIDA',
    'mu.title':
      'Un átomo de hidrógeno <span class="hl-yellow">sin núcleo</span>.',
    'mu.fig.alt': 'Animación: a la izquierda un átomo de hidrógeno cuyo protón tiene tres quarks moviéndose adentro, a la derecha muonio hecho de un muón y un electrón, ninguno con estructura interna; bajo cada uno una diferencia de energía, con una banda de incertidumbre ancha del lado del hidrógeno y finísima del lado del muonio; después dos fichas, g menos 2 y EDM',
    'mu.fig.cap': 'Un átomo tipo hidrógeno sin estructura interna que modelar — así teoría y medición se comparan exactamente.',
    'mu.photo.alt': 'Laboratorio blindado con cobre en J-PARC, con la cámara de vacío del muonio y un osciloscopio en lectura',
    'mu.b1': 'El protón tiene estructura adentro. El muón y el electrón, <b>ninguna</b>.',
    'mu.b2': 'Así la diferencia del muonio se calcula tan exactamente como se mide.',
    'mu.b3': '4 463 301,61 ± 0,71 kHz — <b>160 ppb</b>. Fija el momento magnético del muón.',
    'mu.b4': 'En ese momento viven <b>g−2</b> y el EDM del muón — donde se vería CP.',
    'mu.ref': 'S. Nishimura <em>et al.</em> (MuSEUM), <em>Phys. Rev. A</em> <b>104</b>, L020801 (2021)',

    /* ---------- 5 · FRANCIUM ---------- */
    'fr.kicker': 'CYRIC, UNIVERSIDAD DE TOHOKU · 2016–21',
    'fr.title':
      'El único átomo, entre doscientos, que <span class="hl-yellow">brilla a oscuras</span>.',
    'fr.fig.alt': 'Animación: un electrón con su espín dibujado como un lazo y un pequeño más y menos separados a lo largo del eje del espín; se aplica la inversión temporal y el lazo se da vuelta mientras la separación de carga no; debajo, el mismo electrón dentro de un átomo de francio con la amplificación marcada, y una dispersión de iones grises con uno brillando',
    'fr.fig.cap': 'Con el tiempo invertido, giro y carga dejan de coincidir — esa discrepancia es lo que un EDM delataría.',
    'fr.photo.alt': 'Kazuo Tanaka con guardapolvo blanco junto a la línea de enfriamiento láser de francio, con la óptica y las cámaras de vacío detrás',
    'fr.b1': 'Un EDM es carga separada <b>a lo largo del eje de giro</b>. Hasta hoy no se ha detectado ninguno, en ninguna partícula.',
    'fr.b2': 'Invertido el tiempo, el giro se da vuelta y la carga no: un EDM no nulo rompería la simetría T.',
    'fr.b3': 'Muy chico en un electrón desnudo. El francio lo amplía unas <b>900 veces</b>.',
    'fr.b4': 'Hay que fabricarlo antes: 2 × 10<sup>5</sup> por segundo en 4 × 10<sup>7</sup> de oro.',
    'fr.ref': 'K. S. Tanaka <em>et al.</em>, <em>Nucl. Instrum. Methods A</em> <b>1017</b>, 165803 (2021)',

    /* ---------- 6 · NEUTRON ---------- */
    'nt.kicker': 'PAUL SCHERRER INSTITUT · FUENTE DE NEUTRONES ULTRAFRÍOS · 2021',
    'nt.title': '¿El neutrón está <span class="hl-yellow">torcido</span> por dentro?',
    'nt.fig.alt': 'Animación: un neutrón con quarks moviéndose adentro y un pequeño más y menos separados a lo largo del eje de su espín; la inversión temporal da vuelta el espín mientras la separación de carga queda; debajo, neutrones ultrafríos en una botella entre un campo magnético y uno eléctrico con el espín precesando, y una esfera del tamaño de la Tierra con una marca diminuta',
    'nt.fig.cap': 'La misma pregunta que el francio, hecha a una partícula neutra.',
    'nt.photo.alt': 'El conjunto de bobinas de n2EDM dentro de la sala blindada magnéticamente del PSI',
    'nt.b1': 'Neutro por fuera — pero adentro hay quarks, y podrían no estar centrados.',
    'nt.b2': 'Aplique T otra vez: espín dado vuelta, carga quieta. <b>La misma rotura.</b>',
    'nt.b3': 'Guarde neutrones ultrafríos, deje precesar el espín y <b>dé vuelta el campo</b>.',
    'nt.b4': 'Nada aún: bajo 1,8 × 10<sup>−26</sup> e·cm. <b>Del tamaño de la Tierra, un micrómetro.</b>',
    'nt.ref': 'C. Abel <em>et al.</em> (nEDM), <em>Phys. Rev. Lett.</em> <b>124</b>, 081803 (2020) · sucesor: n2EDM',

    /* ---------- 7 · BRANCHES ---------- */
    'br.kicker': 'Y ENTONCES LOS INSTRUMENTOS SALIERON DEL LABORATORIO',
    'br.title': 'Un detector, apuntado en <span class="hl-red">tres direcciones</span>.',
    'br.alt.bg': 'Ilustración en corte: el espacio con un satélite arriba, una calle a nivel del suelo, y capas de tierra con caños cloacales debajo',
    'br.up.head': 'Rastreo de rayos gamma de la Galaxia',
    'br.up.alt': 'Ilustración: un satélite en el espacio con su campo de visión abriéndose hacia una galaxia espiral',
    'br.in.head': 'Radioterapia',
    'br.in.alt': 'Ilustración: un haz de partículas entra en un paciente en la camilla, la radiación dispersada sale desde el punto de frenado y llega a un panel detector lateral',
    'br.down.head': 'Leer el subsuelo desde abajo',
    'br.down.alt': 'Ilustración: un detector dentro de un caño cloacal grande mientras un muón de rayos cósmicos baja atravesando la ciudad, la tierra y la pared del caño',

    /* ---------- 8 · SATELLITE ---------- */
    'sat.kicker': 'SATÉLITE GRAPHIUM · LANZAMIENTO PREVISTO 2027',
    'sat.title':
      'Una cámara de rayos gamma de <span class="hl-yellow">diez kilogramos</span>.',
    'sat.fig.alt': 'Animación: un satélite pequeño sobre el limbo de la Tierra; fotones gamma llegan de a uno desde un estallido lejano y caen como puntos en un mapa del cielo, cuyo círculo de error se aprieta al crecer el conteo. Un botón agrega más fotones.',
    'sat.fig.cap': 'Cada fotón que llega dibuja un punto — con suficientes, el cielo en blanco del MeV empieza a llenarse.',
    'sat.photo.alt': 'Render CAD del microsatélite con los paneles abiertos y la cámara Compton adentro',
    'sat.b1': 'El cielo del MeV sigue casi en blanco: desde COMPTEL (1991), unas 30 fuentes estables. Estos rayos no llegan al suelo.',
    'sat.b2': 'Ahí brilla el <b>oro a 412 keV</b>, nacido en fusiones de estrellas de neutrones — <b>la misma línea del ratón</b>.',
    'sat.b3': 'GRAPHIUM (50 kg, 550 km) barre el plano galáctico de noche; INSPIRE adentro: ~10 kg, <b>30 keV–3 MeV</b>, dos ventanas.',
    'sat.b4': 'Bajo unos cientos de keV iguala la sensibilidad prevista de COSI — el Cangrejo se vuelve imagen en ~<b>10⁶ s</b>.',
    'sat.btn': 'más fotones',
    'sat.ref': 'Tanaka, Kataoka <em>et al.</em>, Space Sci. &amp; Tech. Conf. 1X01 (2025) · GRAPHIUM / INSPIRE',

    /* ---------- 9 · THERAPY ---------- */
    'th.kicker': 'CENTRO DE PROTONTERAPIA DE KOBE',
    'th.title':
      '¿Dónde se detuvo <span class="hl-yellow">realmente</span> el haz?',
    'th.fig.alt': 'Animación: un corte del cuerpo con un tumor; los protones entran desde la izquierda, se frenan y se detienen sobre el tumor; partículas secundarias salen hacia un corsé de detectores en la piel, y una curva de Bragg con un marcador muestra la profundidad reconstruida. Un botón cambia la profundidad del haz.',
    'th.fig.cap': 'El haz se detiene a una profundidad — y lo que escapa del cuerpo se lleva esa profundidad consigo.',
    'th.photo.alt': 'Colocación del corsé de 62 detectores sobre un maniquí de torso en el centro de protones',
    'th.b1': 'Los protones sueltan casi toda su energía a una profundidad y ahí se detienen: la virtud y el riesgo a la vez.',
    'th.b2': 'Algunas partículas escapan del cuerpo; el corsé de 62 detectores en la piel las recoge, y cada una trae la profundidad.',
    'th.b3': 'Con eso se reconstruye dónde se detuvo el haz: <b>4,22 ± 3,68 mm a lo largo del haz</b>, sin dosis adicional.',
    'th.b4': 'Bajo el esquema, la versión real: el haz medido deteniéndose en la TC. A la derecha, el corsé.',
    'th.btn': 'otra profundidad',
    'th.real.alt': 'Corte de TC con la dosis de protones medida superpuesta: el haz entra desde la izquierda y se detiene dentro del cuerpo, marcado con líneas de trazos',
    'th.ref': 'S. Sato <em>et al.</em>, <em>Appl. Phys. Lett.</em> <b>124</b>, 213701 (2024)',

    'ms.kicker': 'WASEDA · IMAGEN DE FÁRMACOS · 2025',
    'ms.title': 'Dos relojes radiactivos, <span class="hl-yellow">una sola cámara</span>.',
    'ms.fig.alt': 'Animación: un ratón con dos trazadores brillando adentro — astato-211 en rojo y nanopartículas de oro en amarillo —, cada uno parpadeando al decaer; dos barras de semivida se vacían a velocidades distintas mientras una cámara mira las dos ventanas de energía; un botón adelanta el tiempo doce horas',
    'ms.fig.cap': 'Arriba, la idea; aquí, las dos ventanas reales — y a la derecha, el ratón durante la medición.',
    'ms.b1': 'La terapia alfa usa <sup>211</sup>At: actúa donde se acumula, pero su semivida de <b>7,2 h</b> impide seguirlo días.',
    'ms.b2': 'Viaja en oro activado (<sup>198</sup>Au, <b>2,7 días</b>): el portador es una etiqueta que no se desprende.',
    'ms.b3': 'Una cámara híbrida mira las dos ventanas a la vez: <b>79 keV el At, 412 keV el oro</b> — el mismo instante.',
    'ms.b4': 'A los dos días el At se apagó; el oro sigue informando adónde llegó. <b>Corto para tratar, largo para seguir.</b>',
    'ms.au.alt': 'Imagen gamma del ratón en la ventana de 412 keV: las nanopartículas de oro',
    'ms.at.alt': 'Imagen de rayos x del ratón en la ventana de 79 keV: el astato-211',
    'ms.au.cap': '412 keV — el oro',
    'ms.at.cap': '79 keV — el <sup>211</sup>At',
    'ms.btn': '+12 horas',
    'ms.photo.alt': 'La medición real: el ratón sobre la platina con la cámara Compton híbrida al lado',
    'ms.ref': 'N. Koshikawa <em>et al.</em>, <em>Appl. Phys. Lett.</em> <b>126</b>, 103702 (2025)',

    /* ---------- 10 · MUOGRAPHY ---------- */
    'mg.kicker': 'JST FOREST · 2026–32',
    'mg.title':
      'Mandar el detector <span class="hl-yellow">a las cloacas</span>.',
    'mg.fig.alt': 'Ilustración de una manzana en corte: los muones bajan por las calles como trazas brillantes, un robot detector recorre la cloaca y una ventana de suelo sobre él aparece como mapa de densidad; muones animados siguen cayendo por las trazas dibujadas',
    'mg.fig.cap': 'Los muones llegan gratis desde el cielo; el robot en la cloaca los cuenta y el suelo de arriba se vuelve transparente.',
    'mg.photo.alt': 'La lectura: una guía de luz sobre un arreglo de 8 × 8 fotomultiplicadores de silicio conectados en cadena de resistencias, leídos desde cuatro esquinas, junto a una reconstrucción que resuelve cada píxel',
    'mg.b1': 'El 17 % de las cloacas de Japón superó su vida útil. En 2024 se hundió una calle.',
    'mg.b2': 'Las cámaras ven el caño. Nadie ve el terreno <b>alrededor</b>, donde nace el hueco.',
    'mg.b3': 'Los muones sí. El detector recorre el caño y mapea densidad bajo la calle.',
    'mg.b4': 'Menos de 10 kg y 8 W — <b>1681 píxeles leídos por cuatro cables</b>.',
    'mg.ref': 'JST FOREST 2026–32 · investigador principal',

    /* ---------- chrome ---------- */
    'ui.more': 'más',
    'ui.lang.en': 'English',
    'ui.lang.es': 'Español',
    'ui.lang.ja': '日本語',

    'footer.credit': '© Accel Kitchen · Neuquén 2026',
    'footer.ack':
      'Con agradecimiento a Ana Prieto y a la Dra. Susana Ramos, y a la Facultad de Ingeniería por la invitación. El trabajo que se muestra aquí se hizo con ASACUSA en el CERN, MuSEUM en J-PARC, CYRIC en la Universidad de Tohoku, el grupo de neutrones ultrafríos del PSI y el laboratorio Kataoka en Waseda — y les pertenece a todos ellos.',
  });
})();

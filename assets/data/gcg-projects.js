/* ============================================================
 * gcg-projects.js — map data for the GOING GLOBAL slide
 *
 * `network` : national projects listed on the IPPOG Global Cosmic
 *             Rays Portal (https://ippog.org/global-cosmic-rays-portal),
 *             verified July 2026.
 * `partner` : Accel Kitchen's own delivery / collaboration sites that
 *             are NOT separate IPPOG portal entries.
 *
 * Blurbs live in content-en.js under `gcg.<id>` so the site stays
 * translatable; names, URLs and coordinates stay here.
 *
 * Known-dead URLs deliberately avoided:
 *   accel-kitchen.com/global-network/        → 404
 *   ippog.org/members/global-cosmics-coordination-0 → HTTP 500
 *   hisparc.nl                               → TLS failure
 * ============================================================ */

window.GCG_PROJECTS = [
  /* ---- home ---- */
  {
    id: 'accel', name: 'Accel Kitchen', country: 'Japan', kind: 'home', flag: 'jp',
    lat: 38.256, lon: 140.839, url: 'https://accel-kitchen.com/',
  },

  /* ---- IPPOG Global Cosmics member projects ---- */
  {
    id: 'elab', name: 'Cosmic Ray e-Lab', country: 'USA · QuarkNet', kind: 'network', flag: 'us',
    lat: 41.832, lon: -88.257, url: 'https://www.i2u2.org/elab/cosmic/home/project.jsp',
  },
  {
    id: 'teilchenwelt', name: 'Netzwerk Teilchenwelt', country: 'Germany', kind: 'network', flag: 'de',
    lat: 51.028, lon: 13.727, url: 'https://www.teilchenwelt.de/',
  },
  {
    id: 'cosmicweb', name: 'Cosmic@Web', country: 'Germany · DESY', kind: 'network', flag: 'de',
    lat: 52.347, lon: 13.632,
    url: 'https://www.desy.de/school/school_lab/zeuthen_site/cosmic_particles/cosmicweb/index_eng.html',
  },
  {
    id: 'ocra', name: 'INFN-OCRA', country: 'Italy', kind: 'network', flag: 'it',
    lat: 41.903, lon: 12.496, url: 'https://web.infn.it/OCRA/',
  },
  {
    id: 'eee', name: 'Extreme Energy Events', country: 'Italy · Centro Fermi', kind: 'network', flag: 'it',
    lat: 41.896, lon: 12.495, url: 'https://eee.centrofermi.it/',
  },
  {
    id: 'credo', name: 'CREDO', country: 'Poland', kind: 'network', flag: 'pl',
    lat: 50.086, lon: 19.887, url: 'https://credo.science/',
  },
  {
    id: 'cosmos', name: 'Cosmos à l’École', country: 'France', kind: 'network', flag: 'fr',
    lat: 43.233, lon: 5.441, url: 'https://www.sciencesalecole.org/plan-cosmos-a-lecole-materiel/',
  },
  {
    id: 'eperon', name: 'e-PÉRON', country: 'France · Pic du Midi', kind: 'network', flag: 'fr',
    lat: 42.937, lon: 0.143, url: 'https://eperon.omp.eu/',
  },
  {
    id: 'cosmix', name: 'COSMIX', country: 'France · LP2i Bordeaux', kind: 'network', flag: 'fr',
    lat: 44.776, lon: -0.605,
    url: 'https://www.lp2ib.in2p3.fr/grand-public-scolaires/les-rayons-cosmiques-au-lycee/cosmix/',
  },
  {
    id: 'cazadores', name: 'Cazadores de Rayos Gamma', country: 'Spain · IFAE', kind: 'network', flag: 'es',
    lat: 41.500, lon: 2.109, url: 'https://www.cazadoresderayosgamma.com/en/',
  },
  {
    id: 'stockholm', name: 'Cosmic Ray Outreach Stockholm', country: 'Sweden', kind: 'network', flag: 'se',
    lat: 59.354, lon: 18.055, url: 'https://www.vetenskapenshus.se/kosmisk-stralning',
  },
  {
    id: 'aaart', name: 'AAART', country: 'Thailand · Chiang Mai', kind: 'network', flag: 'th',
    lat: 18.803, lon: 98.951, url: 'https://antarcticthai.notion.site/',
  },
  {
    id: 'celeste', name: 'CELESTE', country: 'Brazil · USP', kind: 'network', flag: 'br',
    lat: -23.560, lon: -46.736, url: 'https://celeste.if.usp.br/en/',
  },
  {
    id: 'calliolab', name: 'CallioLab', country: 'Finland · Pyhäsalmi Mine', kind: 'network', flag: 'fi',
    lat: 63.660, lon: 26.045, url: 'https://calliolab.com/',
  },

  /* ---- Accel Kitchen partner / delivery sites ---- */
  {
    id: 'ucad', name: 'UCAD', country: 'Senegal · Dakar', kind: 'partner', flag: 'sn',
    lat: 14.693, lon: -17.463, url: 'https://ucad.sn/',
  },
  {
    id: 'uasd', name: 'UASD', country: 'Dominican Republic', kind: 'partner', flag: 'do',
    lat: 18.462, lon: -69.906, url: 'https://uasd.edu.do/',
  },
  {
    id: 'huechulafquen', name: 'Huechulafquen Science Club', country: 'Argentina · Neuquén', kind: 'partner', flag: 'ar',
    lat: -38.951, lon: -68.059, url: 'https://ippog-resources-portal.web.cern.ch/project-8/',
  },

  /* ---- delivery / workshop sites carrying a photo on the map ----
   * TODO(confirm): coordinates below are city-level placeholders chosen so the
   * pin lands in the right country — replace with the actual venue if it matters.
   * `photo.dx/dy` are offsets in map units from the pin to the photo bubble. */
  {
    id: 'mexico', name: 'Mexico', country: 'Mexico', kind: 'partner', flag: 'mx',
    lat: 19.430, lon: -99.130, url: null,
    photo: { src: 'assets/img/mexico-pyramid.jpg', dx: -68, dy: 64 },
  },
  {
    id: 'australia', name: 'Australia', country: 'Australia', kind: 'partner', flag: 'au',
    lat: -33.870, lon: 151.210, url: null,
    photo: { src: 'assets/img/australia.jpg', dx: 18, dy: -72 },
  },
  {
    id: 'langmuir', name: 'Langmuir Laboratory', country: 'USA · New Mexico', kind: 'partner', flag: 'us',
    lat: 33.975, lon: -107.180, url: null,
    photo: { src: 'assets/img/langmuiir.jpg', dx: -68, dy: -56 },
  },
  {
    id: 'myanmar', name: 'Myanmar', country: 'Myanmar · Yangon', kind: 'partner', flag: 'mm',
    lat: 16.870, lon: 96.200, url: null,
  },
  {
    id: 'estonia', name: 'Estonia', country: 'Estonia', kind: 'partner', flag: 'ee',
    lat: 58.380, lon: 26.720, url: null,
    photo: { src: 'assets/img/balloon.png', dx: 82, dy: 42 },
  },
];

/* ============================================================
 * Delivery tours. 2026 is in progress at talk time:
 * Dakar done → Natal (ICHEP, "you are here") → Neuquén → Santo Domingo.
 * ============================================================ */
window.TOURS = [
  {
    id: '2026', year: '2026', color: '#e85058', dash: null,
    stops: [
      { id: 'tokyo', name: 'Tokyo', lat: 35.68, lon: 139.70, dx: 0, dy: -18, state: 'start' },
      { id: 'dakar', name: 'Dakar · UCAD', lat: 14.693, lon: -17.463, dx: 17, dy: -14, state: 'done',
        photo: { src: 'assets/img/senegal.jpeg', dx: -80, dy: -66 } },
      { id: 'natal', name: 'Natal · ICHEP 2026', lat: -5.79, lon: -35.2, dx: 18, dy: 8, state: 'here' },
      { id: 'neuquen', name: 'Neuquén · Comahue', lat: -38.951, lon: -68.059, dx: -9, dy: 27, state: 'next',
        photo: { src: 'assets/img/argentina.jpg', dx: -161, dy: -70 } },
      { id: 'sdq', name: 'Santo Domingo · UASD', lat: 18.462, lon: -69.906, dx: -16, dy: -9, state: 'next' },
      { id: 'tokyo-back', name: 'Tokyo', lat: 35.68, lon: 139.70, dx: 0, dy: -18, state: 'return' },
    ],
  },
  {
    id: '2025', year: '2025', color: '#3860a8', dash: '9 7',
    stops: [
      { id: 'tokyo25', name: 'Tokyo', lat: 35.68, lon: 139.70, dx: 0, dy: -18, state: 'start' },
      { id: 'hk', name: 'Hong Kong', lat: 22.32, lon: 114.17, dx: 16, dy: 18, state: 'done' },
      { id: 'chiangmai', name: 'Chiang Mai', lat: 18.803, lon: 98.951, dx: -6, dy: -16, state: 'done',
        photo: { src: 'assets/img/thai.png', dx: -210, dy: -70 } },
      { id: 'yangon', name: 'Yangon', lat: 16.87, lon: 96.20, dx: -16, dy: 26, state: 'done',
        photo: { src: 'assets/img/myammer.jpg', dx: -90, dy: 128 } },
      { id: 'tokyo25-back', name: 'Tokyo', lat: 35.68, lon: 139.70, dx: 0, dy: -18, state: 'return' },
    ],
  },
];

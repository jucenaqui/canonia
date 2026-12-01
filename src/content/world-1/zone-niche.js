// Zona 2 del Mundo 1: nicho (escalada) (007, T012/T016). Fuente: specs/007-mundo-1-zonas/contenido.md, sección 2.
// Datos puros, sin importaciones. Las lecturas del radar son orientación general, no datos medidos (F01, sección 14).
// Ningún texto promete resultados (F11, sección 33; D66).
//
// Forma:
//   zoneKind / rules / proposalKind   cómo la trata la aplicación (contracts/zonas-jugables.md).
//   rulesData                         lo que copia main.js a ZoneContent.rulesData para las reglas (A2).
//   screen                            textos y datos de pantalla para el juego (no van a la aplicación).

// ---------------------------------------------------------------------------------------------------------------
// Escalada de la especialidad (007, T060; D77 a D80). Fuente: specs/007-mundo-1-zonas/contenido.md, sección 2.
// Sustituyó a las señales, el radar, el yunque y los caminos del juego anterior (retirados en T066).
// Las lecturas son orientación general, no datos medidos. Ningún texto promete resultados (F11, sección 33; D66).
// ---------------------------------------------------------------------------------------------------------------

/**
 * Los nueve puestos: los nueve nichos oficiales de F01, con su nombre exacto (`name`, al acercarse), su nombre corto
 * (`short`, siempre en el letrero), lecturas relativas, el color y el ícono del letrero (`icon` lo dibuja el juego con
 * una forma simple de código) y los seis subnichos de respaldo en dos tandas de tres (competencia un nivel por debajo
 * de la del puesto; la calcula quien los usa). Ninguno tiene competencia baja: lo bajo aparece al subir.
 */
export const NICHE_STALLS = Object.freeze([
  { id: 'tech', short: 'IA y tecnología', name: 'Inteligencia artificial y tecnología', interest: 'high', competition: 'medium', color: 0x19c6e6, icon: 'chip',
    fallbackSubs: [['Apps de IA para el día a día', 'Tecnología para principiantes', 'IA para estudiar'], ['Gadgets baratos y útiles', 'Seguridad digital básica', 'Tecnología para personas mayores']] },
  { id: 'lifestyle', short: 'Lifestyle', name: 'Lifestyle', interest: 'high', competition: 'high', color: 0xff7a66, icon: 'house',
    fallbackSubs: [['Rutinas de mañana', 'Orden en casa', 'Vida en la ciudad'], ['Cocina rápida entre semana', 'Vida sostenible en casa', 'Planes baratos de fin de semana']] },
  { id: 'fashionBeauty', short: 'Moda y belleza', name: 'Moda y belleza', interest: 'high', competition: 'high', color: 0xf06fa8, icon: 'hanger',
    fallbackSubs: [['Moda sostenible', 'Cuidado de la piel básico', 'Estilo para el trabajo'], ['Maquillaje natural', 'Ropa de segunda mano', 'Cuidado del cabello en casa']] },
  { id: 'fitnessWellness', short: 'Fitness y wellness', name: 'Fitness y wellness', interest: 'high', competition: 'high', color: 0x2f9e68, icon: 'dumbbell',
    fallbackSubs: [['Ejercicio en casa', 'Caminar y correr para empezar', 'Descanso y hábitos'], ['Yoga para principiantes', 'Bailar para moverse', 'Bicicleta en la ciudad']] },
  { id: 'travel', short: 'Viajes', name: 'Viajes', interest: 'medium', competition: 'high', color: 0x4a90e2, icon: 'suitcase',
    fallbackSubs: [['Viajar con poco presupuesto', 'Escapadas de fin de semana', 'Viajar en tren'], ['Comida local', 'Viajes en solitario', 'Rutas cerca de casa']] },
  { id: 'gaming', short: 'Gaming', name: 'Gaming', interest: 'high', competition: 'high', color: 0x7b5cff, icon: 'gamepad',
    fallbackSubs: [['Juegos independientes', 'Juegos clásicos', 'Juegos de estrategia'], ['Juegos para el teléfono', 'Juegos cooperativos', 'Historia de los videojuegos']] },
  { id: 'financeBusiness', short: 'Finanzas y negocios', name: 'Finanzas y negocios', interest: 'medium', competition: 'medium', color: 0xd9b25a, icon: 'chart',
    fallbackSubs: [['Finanzas personales básicas', 'Emprender desde cero', 'Productividad'], ['Organizar gastos del hogar', 'Ahorro para estudiantes', 'Herramientas para emprender']] },
  { id: 'entertainment', short: 'Entretenimiento', name: 'Entretenimiento', interest: 'high', competition: 'high', color: 0xf0a030, icon: 'clapper',
    fallbackSubs: [['Series y películas', 'Música nueva', 'Curiosidades'], ['Humor del día a día', 'Libros y lectura', 'Detrás de cámaras del cine']] },
  { id: 'artPhoto', short: 'Arte y fotografía', name: 'Arte, fotografía y estética visual', interest: 'medium', competition: 'medium', color: 0x20b2aa, icon: 'camera',
    fallbackSubs: [['Fotografía con el teléfono', 'Ilustración digital', 'Estética minimalista'], ['Color y composición', 'Fotografía urbana', 'Diseño y manualidades en papel']] },
].map((stall) => Object.freeze({ ...stall, fallbackSubs: Object.freeze(stall.fallbackSubs.map((batch) => Object.freeze([...batch]))) })));

/** Ángulos de los micro nichos de respaldo: "{subnicho}: {ángulo}", nueve en tres tandas de tres (competencia sin medir). */
export const NICHE_FALLBACK_ANGLES = Object.freeze([
  Object.freeze(['para empezar de cero', 'en pocos minutos al día', 'desde casa']),
  Object.freeze(['para estudiantes', 'para quien trabaja', 'en fin de semana']),
  Object.freeze(['con poco presupuesto', 'en compañía', 'paso a paso']),
]);

/** Ventaja y riesgo tipo por nivel, para el respaldo (la IA trae los suyos). `unknownMicro`: respaldo; `unknownOwn`: opción propia. */
export const NICHE_LEVEL_TEXTS = Object.freeze({
  high: Object.freeze({ advantage: 'Es un tema que mucha gente reconoce.', risk: 'Hay muchas cuentas parecidas.' }),
  medium: Object.freeze({ advantage: 'Hay público y todavía caben estilos nuevos.', risk: 'Necesita un toque propio para distinguirse.' }),
  low: Object.freeze({ advantage: 'Pocas cuentas lo tratan.', risk: 'El público es más pequeño.' }),
  unknownMicro: Object.freeze({ advantage: 'Es un enfoque concreto del subnicho.', risk: 'Su competencia no está medida: compruébala antes de decidir.' }),
  unknownOwn: Object.freeze({ advantage: 'Es tu idea: suena a ti.', risk: 'Aún no está medida: compruébala antes de decidir.' }),
});

/**
 * Competidores por piso y nivel de competencia (2.3). El número sale de esta tabla, nunca de la IA.
 * `base`: en el piso base. `tier`: en cada subnicho y micro nicho. Como mucho 24 a la vez (6 + 9 + 9).
 */
export const NICHE_COMPETITORS = Object.freeze({
  base: Object.freeze({ high: 6, medium: 4, low: 0, unknown: 3 }),
  tier: Object.freeze({ high: 3, medium: 2, low: 1, unknown: 0 }),
});

/** Rótulo y color del borde de cada plataforma según su competencia. */
export const NICHE_COMPETITION_STYLE = Object.freeze({
  high: Object.freeze({ label: 'Competencia alta', color: 0xd9534f }),
  medium: Object.freeze({ label: 'Competencia media', color: 0xd9b25a }),
  low: Object.freeze({ label: 'Competencia baja', color: 0x2f9e68 }),
  unknown: Object.freeze({ label: 'Competencia sin medir', color: 0x7b5cff }),
});

/** Textos de pantalla de la escalada (2.4 y 2.8). Lo que lleva llaves ({n}, {total}, {name}, {count}, {level}) lo rellena el juego. */
export const NICHE_CLIMB_TEXT = Object.freeze({
  waiting: 'Preparando opciones…',
  bar: Object.freeze({
    subs: 'Subnichos: tanda {n} de {total}',
    micros: 'Micro nichos: tanda {n} de {total}',
    moreUnseen: ' · hay más sin ver',
    allSeen: ' · ya viste todas',
    more: 'Ver otras opciones',
    previous: 'Anteriores',
    own: 'Escribir la mía',
    approvedLabel: 'Tu camino está aprobado. Si quieres otro, puedes cambiarlo.',
    change: 'Probar otro camino',
  }),
  notices: Object.freeze({
    fresh: 'Tres opciones nuevas',
    review: 'Repasando las que ya viste',
    wrapped: 'Ya viste todas: volvemos a empezar',
    previous: 'Tanda anterior',
    preparing: 'PIX está preparando opciones…',
  }),
  own: Object.freeze({
    subTitle: 'Escribe tu subnicho',
    microTitle: 'Escribe tu micro nicho',
    help: 'Aparecerá en la plataforma del centro. Las otras dos se quedan.',
    create: 'Crear plataforma',
    cancel: 'Cancelar',
    tooShort: 'Escribe al menos 3 letras',
    tag: 'Tu idea',
    tagFromIdea: 'A partir de tu idea',
    min: 3,
    subMax: 80,
    microMax: 120,
  }),
  status: Object.freeze({
    base: 'Piso 1 · {name} · {count} competidores',
    baseOne: 'Piso 1 · {name} · 1 competidor',
    sub: 'Piso 2 · Subnicho · {level}',
    micro: 'Piso 3 · Micro nicho · {level}',
    summit: 'Cima',
  }),
  statusApproved: 'Nicho aprobado',
  actions: Object.freeze({ climb: 'Subir', down: 'Bajar un piso', flag: 'Izar mi bandera', portal: 'Volver a los puestos' }),
  stall: Object.freeze({
    sheetLegend: 'Orientación general, no es un dato medido.',
    recommended: 'Recomendada',
  }),
  other: Object.freeze({
    title: 'Tu nicho principal',
    help: 'Escríbelo con tus palabras. Si ya tienes los tres niveles, puedes aprobarlo ya; si solo tienes el principal, sube a su torre y te ayudo con el resto.',
    labels: Object.freeze({ mainNiche: 'Tu nicho principal', subNiche: 'Subnicho', microNiche: 'Micro nicho', publicLabel: 'Etiqueta pública (opcional)' }),
    climb: 'Subir a su torre',
    approve: 'Aprobar así',
    needMain: 'Escribe tu nicho principal (al menos 2 letras).',
    needAll: 'Para aprobar así hacen falta los tres niveles. Si solo tienes el principal, sube a su torre.',
    badLabel: 'La etiqueta pública debe tener de 2 a 40 caracteres.',
    cancel: 'Cancelar',
    mainMax: 80,
    subMax: 80,
    microMax: 120,
    labelMin: 2,
    labelMax: 40,
  }),
  recommendFooter: 'Es una recomendación, no una decisión: puedes elegir cualquier otro puesto.',
  /** "No sé, recomiéndame" de la escalada (2.7): una pregunta, dos respuestas, recomienda un puesto. */
  recommend: Object.freeze({
    title: 'No sé, recomiéndame',
    question: 'Para recomendarte bien me falta un dato: ¿qué pesa más para ti al empezar?',
    answers: Object.freeze([
      { id: 'passion', label: 'Un tema que me guste mucho, aunque haya más competencia' },
      { id: 'standOut', label: 'Un tema donde sea más fácil destacar' },
    ]),
    submit: 'Recomiéndame un puesto',
    pick: 'Elige una respuesta primero.',
    result: 'Te recomiendo:',
    why: 'Porque',
    close: 'Cerrar',
  }),
  /** Modo guía de la escalada: una pregunta por piso que pide hasta nueve opciones. */
  guide: Object.freeze({
    ask: 'Preguntar a mi IA',
    title: 'Pídele las opciones a tu IA',
    lead: 'Te doy la pregunta, la pegas en la IA que prefieras y me traes su respuesta. Mientras tanto puedes seguir con las opciones de ejemplo.',
    back: 'Volver a la torre',
  }),
  card: Object.freeze({
    title: 'Iza tu bandera',
    labels: Object.freeze({ mainNiche: 'Nicho principal', subNiche: 'Subnicho', microNiche: 'Micro nicho', advantage: 'Ventaja', risk: 'Riesgo', publicLabel: 'Etiqueta pública' }),
    publicLabelHelp: 'Es la forma corta en que tu influencer contará de qué habla. De 2 a 40 caracteres.',
    approve: 'Aprobar',
    retry: 'Probar otro camino',
    footer: 'Nada queda decidido hasta que pulses Aprobar. La competencia es una orientación, no un dato medido.',
    unmeasured: 'Tu subnicho o tu micro nicho no está medido. Puedes aprobarlo igual.',
    own: 'Tu idea',
    noLabel: 'Sin etiqueta',
    labelTooShort: 'La etiqueta pública necesita al menos 2 caracteres.',
    barOf: 'Competencia',
  }),
});

export const NICHE_ZONE = Object.freeze({
  zoneId: 'niche',
  zoneKind: 'played',
  rules: 'niche',
  proposalKind: 'nicheBatch',
  nextZoneId: 'audience',
  title: 'Nicho',
  question: '¿Cuál será el nicho principal de tu influencer?',
  instruction: 'Elige un nicho y baja a un micro nicho concreto subiendo la torre, piso por piso.',

  rulesData: Object.freeze({
    /** Campos de "Otro, dime cuál" y sus límites de longitud. */
    ownFields: Object.freeze({
      mainNiche: { required: true, min: 2, max: 80 },
      subNiche: { required: false, max: 80 },
      microNiche: { required: false, max: 120 },
      publicLabel: { required: false, min: 2, max: 40 },
    }),
    /** Recomendar sin IA, entre las señales recogidas (regla visible). */
    recommend: Object.freeze({
      passion: 'mostInterest',
      standOut: 'leastCompetitionThenInterest',
      tie: 'firstCollected',
    }),
  }),

  screen: Object.freeze({
    climb: NICHE_CLIMB_TEXT,
    levelLabels: Object.freeze({ low: 'Bajo', medium: 'Medio', high: 'Alto' }),
    interestLabel: 'Interés',
    competitionLabel: 'Competencia',
    microCompetitionLabel: 'Competencia más baja',
    radarLegend: 'Orientación general, no es un dato medido.',
    radarTitle: 'Radar',
    own: Object.freeze({
      title: 'Tu propio nicho',
      labels: Object.freeze({ mainNiche: 'Tu nicho principal', subNiche: 'Subnicho (opcional)', microNiche: 'Micro nicho (opcional)', publicLabel: 'Etiqueta pública (opcional)' }),
      help: 'Escríbelo con tus palabras. Si ya sabes el subnicho y el micro nicho, mejor; si no, partimos del principal.',
      submit: 'Ver la tarjeta',
      errors: Object.freeze({ tooShort: 'Escribe un poco más en este campo.', tooLong: 'Es muy largo. Intenta decirlo con menos palabras.' }),
    }),
    recommend: Object.freeze({
      question: 'Para recomendarte bien me falta un dato: ¿qué pesa más para ti al empezar?',
      answers: Object.freeze([
        { id: 'passion', label: 'Un tema que me guste mucho, aunque haya más competencia' },
        { id: 'standOut', label: 'Un tema donde sea más fácil destacar' },
      ]),
      footer: 'Es una recomendación, no una decisión: puedes elegir cualquier otra.',
    }),
    card: Object.freeze({
      labels: Object.freeze({ mainNiche: 'Nicho principal', subNiche: 'Subnicho', microNiche: 'Micro nicho', publicLabel: 'Etiqueta pública', advantage: 'Ventaja', risk: 'Riesgo' }),
      publicLabelHelp: 'Es la forma corta en que tu influencer contará de qué habla. De 2 a 40 caracteres.',
      recommended: 'Recomendado',
    }),
  }),
});

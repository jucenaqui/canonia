// Zona 5 del Mundo 1: meta a 90 días, detector (007, T012/T034). Fuente: contenido.md, sección 5.
// Datos puros, sin importaciones. Sin dinero ni promesas: las metas usan conteos (piezas, propuestas, ventas, personas).
// `incomeSources` (id y nombre de las cinco fuentes de la zona 1) lo añade zones.js a partir de zone-income.js.
// Valores recomendados mientras el dueño confirma: indicadores de la fuente propia followers, sales, waitlist y custom;
// publicaciones por piso 2, 3 y 5.

/** Clave de la fuente de ingreso propia ("Otra"), la que no coincide con ninguna de las cinco opciones. */
export const OWN_SOURCE = 'ownSource';

const ALL_BUT_UGC = ['affiliate', 'digital', 'subscriptions', 'sponsorships', OWN_SOURCE];

/** Indicadores de la meta: rótulo y fuentes de ingreso a las que van ligados. `posts` no se liga a ninguna. */
export const GOAL_INDICATORS = Object.freeze([
  { id: 'followers', label: 'Seguidores nuevos', linkedTo: ALL_BUT_UGC },
  { id: 'portfolioPieces', label: 'Piezas de muestra (portafolio)', linkedTo: ['ugc'] },
  { id: 'brandPitches', label: 'Propuestas enviadas a marcas', linkedTo: ['ugc', 'sponsorships'] },
  { id: 'deals', label: 'Acuerdos cerrados con marcas', linkedTo: ['ugc', 'sponsorships'] },
  { id: 'linkClicks', label: 'Clics en tus enlaces de afiliado', linkedTo: ['affiliate'] },
  { id: 'sales', label: 'Ventas o encargos', linkedTo: ['affiliate', 'digital', OWN_SOURCE] },
  { id: 'waitlist', label: 'Personas interesadas (lista de espera)', linkedTo: ['digital', 'subscriptions', OWN_SOURCE] },
  { id: 'subscribers', label: 'Miembros o suscriptores', linkedTo: ['subscriptions'] },
  { id: 'posts', label: 'Publicaciones', linkedTo: [] },
  { id: 'custom', label: 'Otro indicador (lo escribe el jugador en su meta propia)', shortLabel: 'Otro indicador', linkedTo: [OWN_SOURCE] },
].map((i) => Object.freeze({ ...i, linkedTo: Object.freeze([...i.linkedTo]) })));

const nullGoal = { indicator: null, target: null, deadlineDays: null, weeklyPosts: null };

/** Metas trampa: nunca abren la tarjeta ni se aprueban. `fails` es el primer criterio del detector que rompen. */
export const GOAL_TRAPS = Object.freeze([
  { id: 'trap-viral', text: 'Hacerme viral', ...nullGoal, fails: 'number', explanation: 'Suena bien, pero no se puede medir ni tiene fecha. Lo viral no se planea.' },
  { id: 'trap-famous', text: 'Ser famoso', ...nullGoal, fails: 'number', explanation: 'No dice cuánto ni para cuándo, y la fama no paga sola.' },
  { id: 'trap-everyone', text: 'Gustarle a todo el mundo', ...nullGoal, fails: 'number', explanation: 'Nadie le gusta a todo el mundo, y no se puede contar.' },
  { id: 'trap-someday', text: 'Lograr cien ventas algún día', indicator: 'sales', target: 100, deadlineDays: null, weeklyPosts: null, fails: 'date', explanation: 'Tiene número, pero "algún día" no es una fecha.' },
  { id: 'trap-threeaday', text: 'Publicar tres veces al día durante 90 días', indicator: 'posts', target: 270, deadlineDays: 90, weeklyPosts: 21, fails: 'fitsTime', explanation: 'Ningún piso de la torre sostiene veintiuna publicaciones a la semana.' },
  { id: 'trap-postsonly', text: 'Publicar 24 veces en 90 días, dos por semana', indicator: 'posts', target: 24, deadlineDays: 90, weeklyPosts: 2, fails: 'tiedToIncome', explanation: 'Publicar es el medio. Una buena meta dice qué te acerca a tu fuente de ingreso.' },
].map((t) => Object.freeze({ ...t, trap: true })));

const POSTS_BY_FLOOR = ' publicando dos veces por semana.';
const example = (incomeLink, id, text, indicator, target) => Object.freeze({
  id, incomeLink, text: `${text}${POSTS_BY_FLOOR}`, indicator, target, deadlineDays: 90, weeklyPosts: 2,
});

/** Metas buenas de ejemplo para practicar con el detector (rótulo "Ejemplo"); no se aprueban. Todas pasan con cualquier piso. */
export const GOAL_EXAMPLES = Object.freeze([
  example('ugc', 'ex-ugc-portfolio', 'Crear 5 piezas de muestra para tu portafolio en 90 días,', 'portfolioPieces', 5),
  example('ugc', 'ex-ugc-pitches', 'Enviar 4 propuestas a marcas en 90 días,', 'brandPitches', 4),
  example('affiliate', 'ex-aff-clicks', 'Lograr 25 clics en tus enlaces de afiliado en 90 días,', 'linkClicks', 25),
  example('affiliate', 'ex-aff-sales', 'Conseguir 2 ventas con tu enlace de afiliado en 90 días,', 'sales', 2),
  example('digital', 'ex-dig-waitlist', 'Reunir 15 personas interesadas en tu producto en 90 días,', 'waitlist', 15),
  example('digital', 'ex-dig-sales', 'Vender tu producto a 2 personas en 90 días,', 'sales', 2),
  example('subscriptions', 'ex-sub-waitlist', 'Reunir 10 personas interesadas en tu club en 90 días,', 'waitlist', 10),
  example('subscriptions', 'ex-sub-members', 'Conseguir 2 miembros para tu club en 90 días,', 'subscribers', 2),
  example('sponsorships', 'ex-spo-pitches', 'Enviar tu media kit a 3 marcas en 90 días,', 'brandPitches', 3),
  example('sponsorships', 'ex-spo-deal', 'Cerrar tu primera colaboración con una marca en 90 días,', 'deals', 1),
  example(OWN_SOURCE, 'ex-oth-waitlist', 'Reunir 10 personas interesadas en lo que ofreces en 90 días,', 'waitlist', 10),
  example(OWN_SOURCE, 'ex-oth-sales', 'Conseguir 2 ventas o encargos en 90 días,', 'sales', 2),
]);

const template = (incomeLink, id, recommended, verb, singular, plural, indicator, t2, t5, t10) => Object.freeze({
  id, incomeLink, recommended, verb, singular, plural, indicator, targets: Object.freeze({ 2: t2, 5: t5, 10: t10 }),
});

/**
 * Plantillas de respaldo (sin IA), tres por fuente, una recomendada. Texto: "{verb} {target} {unit} en 90 días, con
 * {weeklyPosts} publicaciones a la semana." `{label}` es la etiqueta pública del nicho aprobado. `targets` por piso (2, 5, 10 h).
 */
export const GOAL_FALLBACKS = Object.freeze([
  template('ugc', 'fb-ugc-portfolio', true, 'Crear', 'pieza de muestra para tu portafolio', 'piezas de muestra para tu portafolio', 'portfolioPieces', 6, 10, 15),
  template('ugc', 'fb-ugc-pitches', false, 'Enviar', 'propuesta a una marca que encaje con {label}', 'propuestas a marcas que encajen con {label}', 'brandPitches', 5, 10, 20),
  template('ugc', 'fb-ugc-deals', false, 'Cerrar', 'encargo con una marca', 'encargos con marcas', 'deals', 1, 2, 3),
  template('affiliate', 'fb-aff-followers', true, 'Sumar', 'seguidor nuevo interesado en {label}', 'seguidores nuevos interesados en {label}', 'followers', 100, 250, 500),
  template('affiliate', 'fb-aff-clicks', false, 'Lograr', 'clic en tus enlaces de afiliado, siempre marcados como tales', 'clics en tus enlaces de afiliado, siempre marcados como tales', 'linkClicks', 30, 80, 150),
  template('affiliate', 'fb-aff-sales', false, 'Conseguir', 'venta con tu enlace de afiliado', 'ventas con tu enlace de afiliado', 'sales', 3, 8, 15),
  template('digital', 'fb-dig-waitlist', true, 'Reunir', 'persona interesada en tu producto', 'personas interesadas en tu producto', 'waitlist', 20, 50, 100),
  template('digital', 'fb-dig-followers', false, 'Sumar', 'seguidor nuevo interesado en {label}', 'seguidores nuevos interesados en {label}', 'followers', 100, 250, 500),
  template('digital', 'fb-dig-sales', false, 'Vender tu producto a', 'persona', 'personas', 'sales', 3, 10, 20),
  template('subscriptions', 'fb-sub-followers', true, 'Sumar', 'seguidor nuevo interesado en {label}', 'seguidores nuevos interesados en {label}', 'followers', 150, 300, 600),
  template('subscriptions', 'fb-sub-waitlist', false, 'Reunir', 'persona interesada en tu club', 'personas interesadas en tu club', 'waitlist', 15, 40, 80),
  template('subscriptions', 'fb-sub-members', false, 'Conseguir', 'miembro para tu club', 'miembros para tu club', 'subscribers', 3, 10, 20),
  template('sponsorships', 'fb-spo-followers', true, 'Sumar', 'seguidor nuevo interesado en {label}', 'seguidores nuevos interesados en {label}', 'followers', 150, 300, 600),
  template('sponsorships', 'fb-spo-pitches', false, 'Enviar tu media kit a', 'marca que encaje con {label}', 'marcas que encajen con {label}', 'brandPitches', 3, 8, 15),
  template('sponsorships', 'fb-spo-deals', false, 'Cerrar', 'colaboración con una marca, marcada como publicidad', 'colaboraciones con marcas, marcadas como publicidad', 'deals', 1, 1, 2),
  template(OWN_SOURCE, 'fb-oth-followers', true, 'Sumar', 'seguidor nuevo interesado en {label}', 'seguidores nuevos interesados en {label}', 'followers', 100, 250, 500),
  template(OWN_SOURCE, 'fb-oth-waitlist', false, 'Reunir', 'persona interesada en lo que ofreces', 'personas interesadas en lo que ofreces', 'waitlist', 15, 40, 80),
  template(OWN_SOURCE, 'fb-oth-sales', false, 'Conseguir', 'venta o encargo', 'ventas o encargos', 'sales', 2, 5, 10),
]);

const CRITERIA_LABELS = Object.freeze({ number: 'Número', date: 'Fecha (90 días)', fitsTime: 'Cabe en tu tiempo', tiedToIncome: 'Va con tu fuente de ingreso' });
const BROKEN_NOTE = 'No cumple: {criterios}. Puedes aprobarla igual; el jefe la revisará contigo.';

export const GOAL_ZONE = Object.freeze({
  zoneId: 'goal90Days',
  zoneKind: 'played',
  rules: 'goal',
  proposalKind: 'goals',
  /** Piezas aprobadas que alimentan las metas propuestas. */
  proposalPieces: Object.freeze(['incomeSource', 'niche', 'audience', 'timeAvailable']),
  nextZoneId: 'plaza',
  title: 'Meta a 90 días',
  question: '¿Qué resultado medible se busca en 90 días?',
  instruction: 'Pasa las metas por el detector y elige una que aguante, o escribe la tuya.',

  rulesData: Object.freeze({
    /** Orden en que se evalúan los criterios; si fallan varios, PIX dice el primero. */
    criteria: Object.freeze(['number', 'date', 'fitsTime', 'tiedToIncome']),
    deadlineDays: 90,
    ownSourceKey: OWN_SOURCE,
    indicators: GOAL_INDICATORS,
    traps: GOAL_TRAPS,
    examples: GOAL_EXAMPLES,
    fallbacks: GOAL_FALLBACKS,
    /** Rótulos de los criterios: los usan el aviso de la tarjeta (reglas) y el detector (pantalla). */
    criteriaLabels: CRITERIA_LABELS,
    /** Aviso de una meta propia que el detector rompe (D72). */
    brokenNote: BROKEN_NOTE,
    /** Dato "Fuente de ingreso ligada" de una meta que no va ligada a ella. */
    notTiedLabel: 'No va ligada',
    /** Meta propia: límites de los campos. */
    ownFields: Object.freeze({
      target: { min: 1, max: 100000 },
      weeklyPosts: { min: 0, max: 30 },
      text: { max: 140 },
    }),
  }),

  screen: Object.freeze({
    criteriaLabels: CRITERIA_LABELS,
    brokenKeys: Object.freeze({ number: 'goal90Days.broken.number', date: 'goal90Days.broken.date', fitsTime: 'goal90Days.broken.time', tiedToIncome: 'goal90Days.broken.income' }),
    note: 'Es una meta para medir tu avance, no un resultado garantizado.',
    cardLabels: Object.freeze({ goal: 'Meta', number: 'Número', date: 'Fecha', incomeLink: 'Fuente de ingreso ligada' }),
    recommended: 'Recomendada',
    exampleBadge: 'Ejemplo',
    own: Object.freeze({
      labels: Object.freeze({ indicator: 'Qué vas a medir', target: 'Cuánto (un número)', deadlineDays: 'Plazo', weeklyPosts: 'Publicaciones a la semana', text: 'Descríbela con tus palabras (opcional)' }),
      deadlineOption: '90 días',
      brokenNote: BROKEN_NOTE,
      title: 'Mi meta',
      lead: 'Escribe tu meta y pásala por el detector. Mide algo que puedas contar.',
      noDeadline: 'Sin plazo',
      choosePlaceholder: 'Elige uno',
      check: 'Pasar por el detector',
      checking: 'Pasando por el detector…',
      approve: 'Ver la tarjeta',
      change: 'Cambiar mi meta',
      cancel: 'Cancelar',
      errors: Object.freeze({
        indicator: 'Elige qué vas a medir.',
        target: 'Escribe un número entero entre 1 y 100000, o déjalo vacío.',
        weeklyPosts: 'Escribe un número entero entre 0 y 30, o déjalo vacío.',
        text: 'Usa como mucho 140 letras.',
        failed: 'No pude pasar tu meta por el detector. Inténtalo otra vez.',
      }),
    }),
    /** Meta en la mano, camino del detector. */
    hand: Object.freeze({ label: 'En la mano' }),
    /** Resultado del detector (cartel sobre el mundo; se cierra al tocarlo). */
    detector: Object.freeze({
      broken: 'Meta rota',
      lit: 'Meta que aguanta',
      met: 'Cumple',
      unmet: 'Falta',
      trapNote: 'Es una trampa: no se puede aprobar.',
      exampleNote: 'Es un ejemplo para practicar: no se aprueba.',
    }),
    /** Objetos que pone el juego en la zona. */
    objects: Object.freeze({
      example: Object.freeze({ short: 'Una meta de ejemplo. Pásala por el detector.', action: 'Tomar la meta' }),
      proposal: Object.freeze({ name: 'Meta', short: 'Una de las tres metas buenas.', action: 'Ver las tres metas' }),
      approved: Object.freeze({ name: 'Tu meta', short: 'La meta que aprobaste.', action: 'Ver mi meta' }),
    }),
    /** Pantalla de las tres metas. */
    list: Object.freeze({
      title: 'Tres metas',
      lead: 'Elige la que quieras. La de la estrella es la recomendada.',
      choose: 'Elegir esta meta',
      retry: 'Pedir metas otra vez',
      guide: 'Pedir metas a otra IA (modo guía)',
      fallbackNote: 'Estas metas salen del catálogo del juego.',
      close: 'Cerrar',
    }),
    approved: Object.freeze({ title: 'Tu meta aprobada', lead: 'Para cambiarla, elige otra de las tres metas o escribe la tuya.', others: 'Ver las tres metas', close: 'Cerrar' }),
    messages: Object.freeze({
      emptyHand: 'Toma primero una meta flotante y tráela al detector.',
      picked: 'Llévala al detector.',
      swapped: 'Cambié la meta que llevas. Llévala al detector.',
    }),
  }),
});

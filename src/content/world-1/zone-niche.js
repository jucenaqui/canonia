// Zona 2 del Mundo 1: nicho, radar y yunque (007, T012/T016). Fuente: specs/007-mundo-1-zonas/contenido.md, sección 2.
// Datos puros, sin importaciones. Las lecturas del radar son orientación general, no datos medidos (F01, sección 14).
// Ningún texto promete resultados (F11, sección 33; D66).
//
// Forma:
//   zoneKind / rules / proposalKind   cómo la trata la aplicación (contracts/zonas-jugables.md).
//   rulesData                         lo que copia main.js a ZoneContent.rulesData para las reglas (A2).
//   screen                            textos y datos de pantalla para el juego (no van a la aplicación).

export const NICHE_ZONE = Object.freeze({
  zoneId: 'niche',
  zoneKind: 'played',
  rules: 'niche',
  proposalKind: 'nichePaths',
  nextZoneId: 'audience',
  title: 'Nicho',
  question: '¿Cuál será el nicho principal de tu influencer?',
  instruction: 'Recoge señales, míralas en el radar y baja en el yunque hasta un nicho concreto.',

  rulesData: Object.freeze({
    /** Las nueve señales: los nueve nichos oficiales de F01, con lecturas en tres niveles ('low' | 'medium' | 'high'). */
    signals: Object.freeze([
      { id: 'tech', name: 'Inteligencia artificial y tecnología', interest: 'high', competition: 'medium' },
      { id: 'lifestyle', name: 'Lifestyle', interest: 'high', competition: 'high' },
      { id: 'fashionBeauty', name: 'Moda y belleza', interest: 'high', competition: 'high' },
      { id: 'fitnessWellness', name: 'Fitness y wellness', interest: 'high', competition: 'high' },
      { id: 'travel', name: 'Viajes', interest: 'medium', competition: 'high' },
      { id: 'gaming', name: 'Gaming', interest: 'high', competition: 'high' },
      { id: 'financeBusiness', name: 'Finanzas y negocios', interest: 'medium', competition: 'medium' },
      { id: 'entertainment', name: 'Entretenimiento', interest: 'high', competition: 'high' },
      { id: 'artPhoto', name: 'Arte, fotografía y estética visual', interest: 'medium', competition: 'medium' },
    ].map((s) => Object.freeze(s))),
    /** Altura relativa de las torres del yunque en cada nivel (el principal parte de su lectura del radar). */
    ladderHeights: Object.freeze({ main: 1, sub: 0.6, micro: 0.3 }),
    /** Escalera de ejemplo por señal (funciona sin IA). */
    ladders: Object.freeze({
      tech: { main: 'Inteligencia artificial y tecnología', sub: 'Herramientas de IA para estudiar', micro: 'IA para que estudiantes de secundaria organicen sus tareas', publicLabel: 'Estudia con IA' },
      lifestyle: { main: 'Lifestyle', sub: 'Vida en espacios pequeños', micro: 'Orden y decoración para quien alquila un espacio pequeño', publicLabel: 'Casa pequeña, gran orden' },
      fashionBeauty: { main: 'Moda y belleza', sub: 'Moda sostenible', micro: 'Combinar ropa de segunda mano para ir al trabajo', publicLabel: 'Segunda mano al trabajo' },
      fitnessWellness: { main: 'Fitness y wellness', sub: 'Ejercicio en casa', micro: 'Estiramientos cortos para quien pasa el día sentado', publicLabel: 'Muévete en casa' },
      travel: { main: 'Viajes', sub: 'Viajar con poco presupuesto', micro: 'Escapadas de fin de semana en tren con mochila', publicLabel: 'Escapadas en tren' },
      gaming: { main: 'Gaming', sub: 'Juegos independientes', micro: 'Juegos independientes cortos para quien tiene poco tiempo', publicLabel: 'Juegos cortos, buenos' },
      financeBusiness: { main: 'Finanzas y negocios', sub: 'Finanzas personales', micro: 'Organizar el primer sueldo, explicado sin tecnicismos (educación general, sin asesoría de inversión)', publicLabel: 'Tu primer sueldo' },
      entertainment: { main: 'Entretenimiento', sub: 'Series y películas', micro: 'Reseñas de series de misterio en un minuto', publicLabel: 'Misterio en un minuto' },
      artPhoto: { main: 'Arte, fotografía y estética visual', sub: 'Fotografía con el teléfono', micro: 'Fotos de comida con luz natural hechas con el teléfono', publicLabel: 'Comida con luz natural' },
    }),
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
    levelLabels: Object.freeze({ low: 'Bajo', medium: 'Medio', high: 'Alto' }),
    interestLabel: 'Interés',
    competitionLabel: 'Competencia',
    microCompetitionLabel: 'Competencia más baja',
    radarLegend: 'Orientación general, no es un dato medido.',
    radarTitle: 'Radar',
    radarNotes: Object.freeze({
      tech: 'Mucha gente quiere entender estas herramientas, y todavía quedan rincones poco cubiertos.',
      lifestyle: 'Es un tema muy amplio: hay mucho público y muchísimas cuentas. Destacar pide un enfoque claro.',
      fashionBeauty: 'Mucho interés y mucha competencia. Funciona mejor con un estilo o un público muy definidos.',
      fitnessWellness: 'Mucha demanda y muchas cuentas. Ojo: un influencer virtual no da indicaciones médicas.',
      travel: 'Hay interés constante y mucha competencia. Un tipo de viaje concreto ayuda a destacar.',
      gaming: 'Una comunidad enorme y muy activa, con mucha competencia. Un juego o un estilo concreto ayuda.',
      financeBusiness: 'Interés estable. Ojo: un influencer virtual no puede dar asesoría financiera profesional.',
      entertainment: 'Mucho público y muchísimas cuentas. Un formato propio marca la diferencia.',
      artPhoto: 'Interés estable y una competencia que deja espacio a un estilo propio.',
    }),
    topics: Object.freeze({
      tech: ['Apps de IA para el día a día', 'Tecnología para principiantes', 'IA para estudiar', 'Gadgets baratos y útiles'],
      lifestyle: ['Rutinas de mañana', 'Orden en casa', 'Vida en la ciudad', 'Cocina rápida entre semana'],
      fashionBeauty: ['Moda sostenible', 'Cuidado de la piel básico', 'Estilo para el trabajo', 'Maquillaje natural'],
      fitnessWellness: ['Ejercicio en casa', 'Caminar y correr para empezar', 'Descanso y hábitos', 'Yoga para principiantes'],
      travel: ['Viajar con poco presupuesto', 'Escapadas de fin de semana', 'Viajar en tren', 'Comida local'],
      gaming: ['Juegos independientes', 'Juegos clásicos', 'Juegos de estrategia', 'Juegos para el teléfono'],
      financeBusiness: ['Finanzas personales básicas', 'Emprender desde cero', 'Productividad', 'Organizar gastos del hogar'],
      entertainment: ['Series y películas', 'Música nueva', 'Curiosidades', 'Humor del día a día'],
      artPhoto: ['Fotografía con el teléfono', 'Ilustración digital', 'Estética minimalista', 'Color y composición'],
    }),
    own: Object.freeze({
      title: 'Tu propio nicho',
      labels: Object.freeze({ mainNiche: 'Tu nicho principal', subNiche: 'Subnicho (opcional)', microNiche: 'Micro nicho (opcional)', publicLabel: 'Etiqueta pública (opcional)' }),
      help: 'Escríbelo con tus palabras. Si ya sabes el subnicho y el micro nicho, mejor; si no, partimos del principal.',
      submit: 'Ver la tarjeta',
      errors: Object.freeze({ tooShort: 'Escribe un poco más en este campo.', tooLong: 'Es muy largo. Intenta decirlo con menos palabras.' }),
    }),
    /** Pantalla del yunque y avisos del juego (no son frases de PIX grabadas: salen como texto). */
    anvil: Object.freeze({
      title: 'El yunque',
      lead: 'Elige una de tus señales y un tema. Lo bajamos en tres niveles: nicho principal, subnicho y micro nicho.',
      signalLabel: 'Señal',
      topicLabel: 'Tema que te interesa',
      topicPlaceholder: 'Por ejemplo: ejercicio en casa',
      suggestions: 'Ideas para empezar',
      forge: 'Forjar',
      ladderTitle: 'Así baja tu tema',
      ladderLevels: Object.freeze({ main: 'Nicho principal', sub: 'Subnicho', micro: 'Micro nicho' }),
      ladderExample: 'Ejemplo',
      ladderNote: 'Cuanto más concreto, suele ser más fácil destacar. Ahora te propongo caminos con tu fuente de ingreso.',
      go: 'Buscar caminos',
      topicErrors: Object.freeze({ tooShort: 'Escribe un poco más: con una o dos letras no puedo trabajar.', tooLong: 'Es un tema largo. Intenta decirlo en menos palabras.' }),
    }),
    hand: Object.freeze({ label: 'En la mano', empty: 'Sin señal en la mano' }),
    messages: Object.freeze({
      picked: 'Llevas la señal de este tema. Lánzala al radar para ver sus lecturas.',
      swapped: 'Soltaste la anterior y llevas esta.',
      emptyHand: 'No llevas ninguna señal. Recoge una y vuelve al radar.',
      needSignal: 'Aún no recogiste ninguna señal. Recoge una primero.',
      busy: 'Un momento, estoy armando los caminos.',
      recommended: 'Te recomiendo la señal marcada con la estrella. Es una recomendación, no una decisión.',
      noSignalsToRecommend: 'Recoge al menos una señal y te ayudo a elegir entre las que tengas.',
      pathHelp: 'Cada camino tiene su ventaja y su riesgo. Pulsa el botón de acción junto a uno para subir a él.',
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

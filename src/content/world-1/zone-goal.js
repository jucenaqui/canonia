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
  { id: 'trap-viral', short: 'Hacerme viral', text: 'Hacerme viral', ...nullGoal, fails: 'number', explanation: 'Suena bien, pero no se puede medir ni tiene fecha. Lo viral no se planea.' },
  { id: 'trap-famous', short: 'Ser famoso', text: 'Ser famoso', ...nullGoal, fails: 'number', explanation: 'No dice cuánto ni para cuándo, y la fama no paga sola.' },
  { id: 'trap-everyone', short: 'Gustarle a todo el mundo', text: 'Gustarle a todo el mundo', ...nullGoal, fails: 'number', explanation: 'Nadie le gusta a todo el mundo, y no se puede contar.' },
  { id: 'trap-someday', short: 'Cien ventas algún día', text: 'Lograr cien ventas algún día', indicator: 'sales', target: 100, deadlineDays: null, weeklyPosts: null, fails: 'date', explanation: 'Tiene número, pero "algún día" no es una fecha.' },
  { id: 'trap-threeaday', short: 'Publicar 3 veces al día', text: 'Publicar tres veces al día durante 90 días', indicator: 'posts', target: 270, deadlineDays: 90, weeklyPosts: 21, fails: 'fitsTime', explanation: 'Ningún piso de la torre sostiene veintiuna publicaciones a la semana.' },
  { id: 'trap-postsonly', short: 'Publicar 24 veces', text: 'Publicar 24 veces en 90 días, dos por semana', indicator: 'posts', target: 24, deadlineDays: 90, weeklyPosts: 2, fails: 'tiedToIncome', explanation: 'Publicar es el medio. Una buena meta dice qué te acerca a tu fuente de ingreso.' },
].map((t) => Object.freeze({ ...t, trap: true })));

const POSTS_BY_FLOOR = ' publicando dos veces por semana.';
const example = (incomeLink, id, short, text, indicator, target) => Object.freeze({
  id, incomeLink, short, text: `${text}${POSTS_BY_FLOOR}`, indicator, target, deadlineDays: 90, weeklyPosts: 2,
});

/** Metas buenas de ejemplo para practicar con el detector (rótulo "Ejemplo"); no se aprueban. Todas pasan con cualquier piso. */
export const GOAL_EXAMPLES = Object.freeze([
  example('ugc', 'ex-ugc-portfolio', 'Crear 5 piezas de muestra', 'Crear 5 piezas de muestra para tu portafolio en 90 días,', 'portfolioPieces', 5),
  example('ugc', 'ex-ugc-pitches', 'Enviar 4 propuestas', 'Enviar 4 propuestas a marcas en 90 días,', 'brandPitches', 4),
  example('affiliate', 'ex-aff-clicks', 'Lograr 25 clics', 'Lograr 25 clics en tus enlaces de afiliado en 90 días,', 'linkClicks', 25),
  example('affiliate', 'ex-aff-sales', 'Conseguir 2 ventas', 'Conseguir 2 ventas con tu enlace de afiliado en 90 días,', 'sales', 2),
  example('digital', 'ex-dig-waitlist', 'Reunir 15 interesados', 'Reunir 15 personas interesadas en tu producto en 90 días,', 'waitlist', 15),
  example('digital', 'ex-dig-sales', 'Vender a 2 personas', 'Vender tu producto a 2 personas en 90 días,', 'sales', 2),
  example('subscriptions', 'ex-sub-waitlist', 'Reunir 10 interesados', 'Reunir 10 personas interesadas en tu club en 90 días,', 'waitlist', 10),
  example('subscriptions', 'ex-sub-members', 'Conseguir 2 miembros', 'Conseguir 2 miembros para tu club en 90 días,', 'subscribers', 2),
  example('sponsorships', 'ex-spo-pitches', 'Enviar media kit a 3 marcas', 'Enviar tu media kit a 3 marcas en 90 días,', 'brandPitches', 3),
  example('sponsorships', 'ex-spo-deal', 'Cerrar 1 colaboración', 'Cerrar tu primera colaboración con una marca en 90 días,', 'deals', 1),
  example(OWN_SOURCE, 'ex-oth-waitlist', 'Reunir 10 interesados', 'Reunir 10 personas interesadas en lo que ofreces en 90 días,', 'waitlist', 10),
  example(OWN_SOURCE, 'ex-oth-sales', 'Conseguir 2 ventas', 'Conseguir 2 ventas o encargos en 90 días,', 'sales', 2),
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

/**
 * "Tus 90 días en directo" (D113; maqueta zona-meta.html): los 90 días pasan en seis paradas y en cada una se elige qué hacer.
 * `a` es lo que avanza la meta, en puntos de cada 100 de la meta; `c`, lo que sube o baja la constancia (empieza en `startConstancy`).
 * El resultado depende solo del avance: llegar a 100 es "llegaste", desde `closeAt` "casi". Sin IA; nada se aprueba aquí.
 */
const NINETY = Object.freeze({
  startConstancy: 50,
  reachAt: 100,
  closeAt: 60,
  /** Unidad de cada indicador para decir "{número} {unidad} en 90 días" (singular si el número es 1). */
  units: Object.freeze({
    followers: Object.freeze({ one: 'seguidor nuevo', many: 'seguidores nuevos' }),
    portfolioPieces: Object.freeze({ one: 'pieza de muestra', many: 'piezas de muestra' }),
    brandPitches: Object.freeze({ one: 'propuesta a marcas', many: 'propuestas a marcas' }),
    deals: Object.freeze({ one: 'acuerdo con marcas', many: 'acuerdos con marcas' }),
    linkClicks: Object.freeze({ one: 'clic en tus enlaces', many: 'clics en tus enlaces' }),
    sales: Object.freeze({ one: 'venta', many: 'ventas' }),
    waitlist: Object.freeze({ one: 'persona interesada', many: 'personas interesadas' }),
    subscribers: Object.freeze({ one: 'miembro', many: 'miembros' }),
    posts: Object.freeze({ one: 'publicación', many: 'publicaciones' }),
    custom: Object.freeze({ one: 'punto de tu meta', many: 'puntos de tu meta' }),
  }),
  /**
   * Paradas propias de cada indicador (D113): las de la semana 3, 7 y 12 (`S3`, `S7`, `S12`) hablan de lo que mide la meta, con otro texto,
   * otras opciones y otra respuesta de PIX. El avance `a` y la constancia `c` salen de las mismas opciones de `steps`, en el mismo orden.
   * Sin variante (publicaciones u otro indicador), valen las de `steps`.
   */
  variants: Object.freeze({
    followers: Object.freeze({ S3: { title: 'Alguien comparte una de tus publicaciones.', text: '¿Qué haces con eso?', options: [{ label: 'Le agradezco y publico algo parecido', pix: 'Dar las gracias y repetir lo que gustó ayuda a que te encuentre más gente.' }, { label: 'Sigo igual', pix: 'Avanzas, pero dejaste pasar una pista de lo que le gusta a tu gente.' }] }, S7: { title: 'Una persona nueva te escribe: "me gusta tu tema".', text: 'Es justo lo que mide tu meta.', options: [{ label: 'Le respondo y la invito a seguirte', pix: 'Así se suma a tu número: una persona que ya se interesó es la que más probablemente se queda.' }, { label: 'Lo dejo para luego', pix: 'Se enfrió. Responder pronto cuenta.' }] }, S12: { title: 'Última semana.', text: 'Aún puedes sumar seguidores nuevos.', options: [{ label: 'Invito a quien interactuó a seguirte', pix: 'Recordar a quien ya interactuó suele ser lo que más suma al final.' }, { label: 'Lo dejo como está', pix: 'Cierras sin empujón final.' }] } }),
    waitlist: Object.freeze({ S3: { title: 'Alguien te pide que le avises cuando esté listo.', text: '¿Qué haces?', options: [{ label: 'Anoto su contacto y se lo agradezco', pix: 'Cada persona que pide que le avises ya mostró interés: anotarla suma a tu lista.' }, { label: 'Le digo que mire mi perfil', pix: 'Avanzas, pero perdiste la oportunidad de tener cómo avisarle.' }] }, S7: { title: 'Otra persona pregunta cuándo habrá novedades.', text: 'Es justo lo que mide tu meta.', options: [{ label: 'La sumo a mi lista y le cuento', pix: 'Así crece tu lista con gente que de verdad quiere saber de ti.' }, { label: 'Lo dejo para luego', pix: 'Se enfrió. Responder pronto cuenta.' }] }, S12: { title: 'Última semana.', text: 'Tu lista tiene gente esperando.', options: [{ label: 'Aviso a quien ya se apuntó', pix: 'Hablarle a quien ya se apuntó mantiene vivo su interés.' }, { label: 'Lo dejo como está', pix: 'Cierras sin empujón final.' }] } }),
    sales: Object.freeze({ S3: { title: 'Alguien pregunta el precio de lo que ofreces.', text: '¿Qué haces?', options: [{ label: 'Le respondo claro y le cuento qué incluye', pix: 'Responder claro y sin presión es lo que lleva a una venta.' }, { label: 'Le digo que mire mi perfil', pix: 'Avanzas, pero hiciste que la persona tuviera que buscar la respuesta.' }] }, S7: { title: 'Una persona duda si comprar.', text: 'Es justo lo que mide tu meta.', options: [{ label: 'Respondo sus dudas con calma', pix: 'Resolver las dudas con calma acerca a una venta sin presionar.' }, { label: 'Lo dejo para luego', pix: 'Se enfrió. Responder pronto cuenta.' }] }, S12: { title: 'Última semana.', text: 'Quedan conversaciones abiertas.', options: [{ label: 'Retomo las conversaciones pendientes', pix: 'Volver a escribir a quien ya preguntó suele ser lo que más suma.' }, { label: 'Lo dejo como está', pix: 'Cierras sin empujón final.' }] } }),
    linkClicks: Object.freeze({ S3: { title: 'Un enlace de afiliado tuyo recibe más clics que los demás.', text: '¿Qué haces con eso?', options: [{ label: 'Vuelvo a hablar de ese producto, marcando que es afiliado', pix: 'Repetir lo que funciona, siempre avisando que es un enlace de afiliado, es medir tu meta.' }, { label: 'Sigo igual', pix: 'Avanzas, pero dejaste pasar una pista de lo que interesa a tu gente.' }] }, S7: { title: 'Alguien pregunta por el producto que recomiendas.', text: 'Es justo lo que mide tu meta.', options: [{ label: 'Le respondo y le paso el enlace, aclarando que es de afiliado', pix: 'Ser claro con que es de afiliado da confianza y suma clics.' }, { label: 'Lo dejo para luego', pix: 'Se enfrió. Responder pronto cuenta.' }] }, S12: { title: 'Última semana.', text: 'Quedan personas que mostraron interés.', options: [{ label: 'Les recuerdo el enlace, marcado como afiliado', pix: 'Recordar a quien ya se interesó suele ser lo que más suma.' }, { label: 'Lo dejo como está', pix: 'Cierras sin empujón final.' }] } }),
    subscribers: Object.freeze({ S3: { title: 'Alguien curiosea tu contenido exclusivo.', text: '¿Qué haces?', options: [{ label: 'Le pregunto qué le gustaría ver', pix: 'Escuchar a quien te sigue ayuda a ofrecer algo que de verdad quiera.' }, { label: 'Sigo igual', pix: 'Avanzas, pero dejaste pasar una pista de lo que le interesa.' }] }, S7: { title: 'Una persona pregunta cómo unirse a tu club.', text: 'Es justo lo que mide tu meta.', options: [{ label: 'Le explico qué incluye y cómo unirse', pix: 'Explicar con claridad qué recibe es lo que lleva a unirse.' }, { label: 'Lo dejo para luego', pix: 'Se enfrió. Responder pronto cuenta.' }] }, S12: { title: 'Última semana.', text: 'Quedan personas que ya te siguen.', options: [{ label: 'Invito a quien ya me sigue a unirse', pix: 'Invitar a quien ya te conoce suele ser lo que más suma.' }, { label: 'Lo dejo como está', pix: 'Cierras sin empujón final.' }] } }),
    brandPitches: Object.freeze({ S3: { title: 'Una marca responde a tu propuesta.', text: '¿Qué haces?', options: [{ label: 'Respondo pronto y con claridad', pix: 'Responder pronto y claro muestra que eres alguien con quien se puede trabajar.' }, { label: 'Espero unos días', pix: 'Avanzas, pero la conversación pierde ritmo.' }] }, S7: { title: 'Una marca te pide más detalles.', text: 'Es justo lo que mide tu meta.', options: [{ label: 'Le envío lo que pide, claro y breve', pix: 'Dar justo lo que piden facilita que sigan adelante.' }, { label: 'Lo dejo para luego', pix: 'Se enfrió. Responder pronto cuenta.' }] }, S12: { title: 'Última semana.', text: 'Aún puedes enviar propuestas.', options: [{ label: 'Envío otra propuesta a una marca que encaje', pix: 'Una propuesta más a una marca que encaja es sumar a tu número.' }, { label: 'Lo dejo como está', pix: 'Cierras sin empujón final.' }] } }),
    deals: Object.freeze({ S3: { title: 'Una marca te escribe interesada en colaborar.', text: '¿Qué haces?', options: [{ label: 'Le pido que me cuente qué busca', pix: 'Preguntar antes de aceptar te ayuda a elegir bien con quién colaborar.' }, { label: 'Acepto sin preguntar', pix: 'Avanzas, pero sin saber qué se espera de ti.' }] }, S7: { title: 'Una marca te propone una colaboración.', text: 'Es justo lo que mide tu meta.', options: [{ label: 'Leo las condiciones y aclaro qué es publicidad', pix: 'Dejar claro qué es publicidad cuida a tu audiencia y a ti.' }, { label: 'Lo dejo para luego', pix: 'Se enfrió. Responder pronto cuenta.' }] }, S12: { title: 'Última semana.', text: 'Hay una conversación abierta.', options: [{ label: 'Cierro los detalles con claridad', pix: 'Cerrar los detalles por escrito evita confusiones.' }, { label: 'Lo dejo como está', pix: 'Cierras sin empujón final.' }] } }),
    portfolioPieces: Object.freeze({ S3: { title: 'Terminas una pieza de muestra y dudas si mostrarla.', text: 'Es normal dudar.', options: [{ label: 'La publico en mi portafolio', pix: 'Mostrar tu trabajo es lo que cuenta: una pieza publicada vale más que una perfecta guardada.' }, { label: 'La guardo hasta que esté perfecta', pix: 'Avanzas, pero una pieza guardada no suma a tu portafolio.' }] }, S7: { title: 'Alguien comenta tu última pieza.', text: 'Es justo lo que mide tu meta.', options: [{ label: 'Le agradezco y tomo nota de su comentario', pix: 'Escuchar comentarios te ayuda a mejorar la siguiente pieza.' }, { label: 'Lo dejo para luego', pix: 'Se enfrió. Responder pronto cuenta.' }] }, S12: { title: 'Última semana.', text: 'Te falta pulir una pieza.', options: [{ label: 'La termino y la añado al portafolio', pix: 'Cerrar la pieza que faltaba es sumar a tu número.' }, { label: 'Lo dejo como está', pix: 'Cierras sin empujón final.' }] } }),
  }),
  steps: Object.freeze([
    { week: 'Semana 1', short: 'S1', title: 'Publicas tu primera pieza y casi nadie la ve.', text: 'Es lo normal al empezar.',
      options: [
        { label: 'Sigo con mi plan', a: 10, c: 12, pix: 'Bien: al principio nadie te conoce. La constancia es lo que hace que te encuentren.' },
        { label: 'Cambio de tema', sub: 'Empiezas de cero otra vez', a: 0, c: -15, pix: 'Cambiar cada semana confunde a tu audiencia.' }] },
    { week: 'Semana 3', short: 'S3', title: 'Una publicación funciona mucho mejor que las demás.', text: '¿Qué haces con eso?',
      options: [
        { label: 'Hago más de ese tipo', a: 20, c: 8, pix: 'Mirar qué funciona y repetirlo es medir tu meta.' },
        { label: 'Sigo igual', a: 8, c: 4, pix: 'Avanzas, pero dejaste pasar una pista.' }] },
    { week: 'Semana 5', short: 'S5', title: 'Semana difícil: casi no tienes tiempo.', text: 'Tu piso de la torre era de 5 horas.',
      options: [
        { label: 'Publico lo mínimo', sub: 'Una sola pieza', a: 10, c: 10, pix: 'Poco pero constante: así no pierdes el ritmo.' },
        { label: 'Paro dos semanas', a: 0, c: -20, pix: 'Volver cuesta más que seguir.' }] },
    { week: 'Semana 7', short: 'S7', title: 'Alguien te pregunta por lo que ofreces.', text: 'Es justo lo que mide tu meta.',
      options: [
        { label: 'Le respondo y le cuento', a: 25, c: 8, pix: 'Así se suma a tu número: tu meta va con tu fuente de ingreso.' },
        { label: 'Lo dejo para luego', a: 5, c: -5, pix: 'Se enfrió. Responder pronto cuenta.' }] },
    { week: 'Semana 9', short: 'S9', title: 'Miras tu número: vas por la mitad.', text: 'Faltan cuatro semanas.',
      options: [
        { label: 'Ajusto lo que no funciona', a: 15, c: 8, pix: 'Por eso una meta lleva número: sabes dónde estás y qué cambiar.' },
        { label: 'Me desanimo', a: 3, c: -12, pix: 'La mitad en nueve semanas es buen ritmo.' }] },
    { week: 'Semana 12', short: 'S12', title: 'Última semana.', text: 'Un último empujón.',
      options: [
        { label: 'Aviso a quien se interesó', a: 20, c: 8, pix: 'Recordar a quien ya se interesó suele ser lo que más suma.' },
        { label: 'Lo dejo como está', a: 0, c: 0, pix: 'Cierras sin empujón final.' }] },
  ]),
});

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
    /** Minijuego "Tus 90 días en directo" (D113). */
    ninety: NINETY,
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
      /** Metas de práctica (las trampas y los ejemplos se ven igual: el rótulo no delata cuál es buena). */
      example: Object.freeze({ short: 'Una meta para practicar: ¿aguanta o es trampa?', action: 'Tomar la meta' }),
      proposal: Object.freeze({ name: 'Meta', short: 'Una de tus tres metas. Pruébala 90 días y apruébala.', action: 'Probar esta meta' }),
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
      emptyHand: 'Toma primero una meta de práctica y cruza el arco con ella.',
      picked: 'Llévala al detector.',
      swapped: 'Cambié la meta que llevas. Llévala al detector.',
      guessed: 'Anotado. Ahora cruza el arco con la meta en la mano.',
      noNumber: 'A esta meta le falta un número para probarla. Mira las tres metas.',
    }),
    /** Pregunta antes de cruzar el arco con una meta de práctica. */
    guess: Object.freeze({
      title: '¿Aguanta o es trampa?',
      lead: 'Antes de cruzar el arco, di qué crees de esta meta.',
      holds: 'Creo que aguanta',
      trap: 'Creo que es trampa',
      exit: 'Salir',
    }),
    /** Resultado de la práctica (PIX y cartel del detector). */
    practice: Object.freeze({
      right: '¡Acertaste!',
      wrong: 'No era así.',
      trapMissing: 'Es trampa: se rompió. Le falta: {criterios}.',
      exampleExplanation: 'Cumple los cuatro: tiene número, fecha de noventa días, cabe en tu tiempo y va con tu fuente de ingreso. Es una meta que aguanta.',
    }),
    /** Pantalla "Tus 90 días en directo" (D113). */
    ninety: Object.freeze({
      title: 'Tus 90 días en directo',
      pix: 'PIX',
      stopsLabel: 'Paradas de tus 90 días',
      progressLabel: 'Avance hacia tu meta',
      progressValue: '{n} de {meta} {unit}',
      constancyLabel: 'Constancia',
      intro: Object.freeze({
        kicker: 'Tu meta',
        title: '{meta} {unit} en 90 días',
        text: 'Vas a vivir tus 90 días en 6 paradas. En cada una eliges qué haces. La barra dorada muestra cuánto te acercas a tu número.',
      }),
      endKicker: 'Día 90',
      endings: Object.freeze({
        reached: Object.freeze({ title: '¡Llegaste a tu meta!', text: 'Con constancia y mirando tu número, la meta se cumple. Es una meta para medir, no una promesa.' }),
        close: Object.freeze({ title: 'Llegaste a {n} de {meta}', text: 'Te quedaste cerca. Lo bueno de una meta con número es que sabes exactamente qué ajustar en los siguientes 90 días.' }),
        short: Object.freeze({ title: 'Te quedaste en {n} de {meta}', text: 'Las decisiones de la semana a semana pesan. Prueba otra vez: la meta sigue siendo buena.' }),
      }),
      buttons: Object.freeze({ begin: 'Empezar mis 90 días', next: 'Siguiente parada', last: 'Ver cómo te fue', approve: 'Aprobar esta meta', again: 'Jugar otra vez', exit: 'Salir' }),
    }),
    /** Carteles grandes de la zona (D113): dos líneas como mucho, salvo el tablero (cuatro). */
    signs: Object.freeze({
      howTo: Object.freeze(['Cómo se juega', '1. Practica: ¿buena o trampa?', '2. Elige una de tus 3 metas', '3. Pruébala 90 días y apruébala']),
      practice: Object.freeze(['PRÁCTICA', '¿Buena meta o trampa?']),
      detector: Object.freeze(['Detector de metas', 'Crúzalo con una meta']),
      yourGoals: Object.freeze(['TUS 3 METAS', 'Hechas para ti: elige una']),
      recommended: '★ Meta recomendada',
      goalN: 'Meta {n}',
      own: Object.freeze(['Mi meta', 'Escribe la tuya']),
    }),
  }),
});

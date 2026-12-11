// Frases fijas que PIX dice en voz en la zona 1 del Mundo 1 (D60). Datos puros: solo importa los consejos de tips.js.
// Cada clave es estable: es también el nombre del audio pregrabado, assets/audio/pix/<clave>.mp3.
// Si cambia el texto de una clave, hay que volver a generar su audio.
// Textos cortos, en español neutro, para decirse en voz alta. Nada de cifras ni promesas de dinero.
//
// Claves:
//   incomeSource.intro | firstApproach | recommended | played | chosen | changeWarn
//   incomeSource.focus.<opción>   al acercarse a un objeto (ugc, affiliate, digital, subscriptions, sponsorships, other, recommend)
//   incomeSource.sheet.<opción>   la ficha esencial al abrirla (qué es, cómo se gana, para quién encaja)
//   <lessonId>.entry.0 | .entry.1 pantalla de entrada del minijuego: el ejemplo de turno y lo que se aprende
//   world.fell | enemy | defeated  caídas y dron de spam (sin audio grabado: voz del navegador)
//   world.assistOffer | assistEasier | assistSkip  ayuda tras varios fallos seguidos (sin audio grabado: voz del navegador)
//   avatar.trait.<zona>          rasgo que se enciende en la silueta al aprobar una pieza; suena durante el momento de luz nueva (light-moment.js)
//   <lessonId>.end                resumen al terminar el minijuego
//   tips.<índice>                 consejo desbloqueado con las chispas ("Nuevo consejo de PIX: " + TIPS[índice])
// Lo que genera la IA (el porqué de la recomendación, la ficha de "Otra") no va aquí: no tiene audio grabado.

import { TIPS } from './tips.js';

// Mismo texto que `texts.tipUnlocked` (es.js); aquí va aparte porque el audio grabado lo dice tal cual.
const TIP_PREFIX = 'Nuevo consejo de PIX:';

export const PIX_LINES = Object.freeze({
  // --- El mundo (T035, T036): caídas y dron. Sin audio grabado todavía: suenan con la voz del navegador ---
  'world.fell': 'Tranquilo, te devolví a un sitio seguro. A todos nos pasa. Vuelve a intentarlo.',
  'world.enemy': 'Ese dron de spam empuja fuerte. Si le caes encima, lo vences.',
  'world.defeated': 'Bien hecho. Lo venciste, aunque el spam siempre vuelve.',
  'world.assistOffer': 'Este tramo se está poniendo difícil. Puedo echarte una mano, o sigues intentando. Tú eliges.',
  'world.assistEasier': 'Listo, por un rato lo hice más fácil. Tómalo con calma.',
  'world.assistSkip': 'Te llevé un poco más adelante. Lo que decidiste sigue igual.',

  // --- Rasgos de la silueta de luz del protagonista (D88): al aprobar una pieza. Sin audio grabado todavía: suenan con la voz del navegador ---
  'avatar.trait.incomeSource': '¡Motor encendido! Ya sabemos cómo va a ganar dinero tu influencer.',
  'avatar.trait.niche': 'Mira, ya tienes color. Ese es tu terreno.',
  'avatar.trait.audience': 'Ahora no le hablas a todo el mundo: le hablas a ellos.',
  'avatar.trait.timeAvailable': 'Ese es tu ritmo. Mejor constante que agotado.',
  'avatar.trait.goal90Days': 'Con meta clara, ya no caminas a ciegas.',

  // --- La zona ---
  'incomeSource.intro': 'Bienvenido a la sala de fuentes de ingreso. Hay cinco máquinas, una por cada forma posible de tener ingresos con un influencer virtual. Acércate a una y te cuento qué hace. Puedes probarla antes de elegir.',
  'incomeSource.firstApproach': 'Acércate a una máquina y te cuento qué hace.',
  'incomeSource.recommended': 'Esta es la que te recomiendo. Es solo una sugerencia: tú decides.',
  'incomeSource.played': 'Ya la probaste. Si te convence, elígela.',
  'incomeSource.chosen': 'Es tu elección actual.',
  'incomeSource.changeWarn': 'Si cambias de fuente, lo que dependía de ella quedará por revisar. No se borra nada.',

  // --- Al acercarse a un objeto ---
  'incomeSource.focus.ugc': 'Esta es la de contenido para marcas. Creas fotos y videos para una marca, y ella te paga por cada pieza.',
  'incomeSource.focus.affiliate': 'Esta es la de afiliados. Recomiendas productos de otras empresas, y puedes ganar una comisión por cada compra hecha con tu enlace.',
  'incomeSource.focus.digital': 'Esta es la de productos digitales. Creas y vendes algo tuyo, como una guía o una plantilla.',
  'incomeSource.focus.subscriptions': 'Esta es la de suscripciones. Tus seguidores pueden pagar cada mes por contenido exclusivo o una comunidad privada.',
  'incomeSource.focus.sponsorships': 'Esta es la de patrocinios. Una marca te paga por aparecer o hablar de ella en tus cuentas.',
  'incomeSource.focus.other': 'Esta terminal es para otra fuente. Si la tuya no está entre las cinco, escríbela y la miramos juntos.',
  'incomeSource.focus.recommend': 'Si no sabes cuál elegir, yo te ayudo. Comparo las cinco y te marco una con una estrella.',

  // --- La ficha esencial, al abrirla ---
  'incomeSource.sheet.ugc': 'Contenido para marcas. Creas fotos y videos para una marca, y ella los publica en sus cuentas o en sus anuncios. La marca te paga por cada pieza o por un paquete. Encaja si quieres empezar a cobrar por encargos sin esperar a tener mucha audiencia y disfrutas creando por encargo.',
  'incomeSource.sheet.affiliate': 'Marketing de afiliados. Recomiendas productos de otras empresas con un enlace propio, y puedes ganar una comisión por cada compra hecha con él. Encaja si ya conoces productos de tu tema y quieres empezar sin inversión.',
  'incomeSource.sheet.digital': 'Productos digitales. Creas y vendes algo tuyo, como una guía, una plantilla o un curso, y cada persona que lo compra te paga directamente. Encaja si sabes hacer algo que otros quieren aprender y puedes esperar unos meses.',
  'incomeSource.sheet.subscriptions': 'Suscripciones. Tus seguidores pagan una cuota cada mes por contenido que los demás no ven, o por una comunidad privada. Encaja si ya tienes una comunidad que pide más y puedes mantener un ritmo fijo.',
  'incomeSource.sheet.sponsorships': 'Patrocinios y colaboraciones. Una marca te paga por aparecer o hablar de ella en tus cuentas, por publicación, por campaña o por un acuerdo más largo. Encaja como segunda fuente, cuando ya tienes audiencia.',

  // --- Minijuego 1: UGC para marcas ---
  'ugc-brief.entry.0': 'Ejemplo uno. Una marca de agua de coco te paga por tres videos cortos mostrando la botella en una mañana de playa. Aquí aprenderás a leer bien el pedido, que las revisiones son normales y que los derechos de uso valen dinero.',
  'ugc-brief.entry.1': 'Ejemplo dos. Una app de idiomas te paga por cinco videos cortos mostrando cómo se usa. Aquí aprenderás a leer bien el pedido, que las revisiones son normales y que los derechos de uso valen dinero.',
  'ugc-brief.end': 'Listo. Esto te llevas: en UGC se lee bien el pedido, las revisiones son normales y dejar que la marca use tu contenido en anuncios es un servicio aparte que se cobra. Recuerda que es un ejemplo, no una promesa.',

  // --- Minijuego 2: afiliados ---
  'affiliate-shelf.entry.0': 'Ejemplo uno. Recomiendas una cámara para principiantes y puedes ganar un porcentaje de cada venta. Aquí aprenderás que la confianza vale más que la comisión, y que los enlaces de afiliado se dicen.',
  'affiliate-shelf.entry.1': 'Ejemplo dos. Enlazas los libros que recomiendas y la librería en línea te paga una comisión. Aquí aprenderás que la confianza vale más que la comisión, y que los enlaces de afiliado se dicen.',
  'affiliate-shelf.end': 'Listo. Esto te llevas: la confianza de tu audiencia vale más que una comisión, y los enlaces de afiliado siempre se dicen. Recuerda que es un ejemplo, no una promesa.',

  // --- Minijuego 3: productos digitales ---
  'digital-problem.entry.0': 'Ejemplo uno. Una plantilla para planificar las comidas de la semana. Aquí aprenderás que un producto tiene más opciones de vender si resuelve un problema real que mucha gente tiene, y que más formato no siempre es mejor.',
  'digital-problem.entry.1': 'Ejemplo dos. Un pack de filtros de foto con el estilo de tu influencer. Aquí aprenderás que un producto tiene más opciones de vender si resuelve un problema real que mucha gente tiene, y que más formato no siempre es mejor.',
  'digital-problem.end': 'Listo. Esto te llevas: un producto digital tiene más opciones de vender cuando resuelve un problema real que mucha gente repite, y un formato más grande no siempre es mejor. Recuerda que es un ejemplo, no una promesa.',

  // --- Minijuego 4: suscripciones ---
  'subscriptions-club.entry.0': 'Ejemplo uno. Un club con una rutina exclusiva cada semana y un chat privado. Aquí aprenderás que depende de la constancia, no de un día para otro, y que la comunidad también da trabajo.',
  'subscriptions-club.entry.1': 'Ejemplo dos. Fotos y videos detrás de cámaras, solo para miembros, cada semana. Aquí aprenderás que depende de la constancia, no de un día para otro, y que la comunidad también da trabajo.',
  'subscriptions-club.end': 'Listo. Esto te llevas: un club se sostiene con constancia, no de un día para otro, y la comunidad también da trabajo. Recuerda que es un ejemplo, no una promesa.',

  // --- Minijuego 5: patrocinios ---
  'sponsorships-offer.entry.0': 'Ejemplo uno. Una marca de ropa deportiva te paga por aparecer con su chaqueta en tres publicaciones. Aquí aprenderás que las marcas pagan por audiencia y por encaje, y que no toda oferta conviene.',
  'sponsorships-offer.entry.1': 'Ejemplo dos. Una marca de té te paga una campaña de dos meses, con una publicación por semana. Aquí aprenderás que las marcas pagan por audiencia y por encaje, y que no toda oferta conviene.',
  'sponsorships-offer.end': 'Listo. Esto te llevas: las marcas pagan por audiencia y por encaje, no toda oferta conviene, y una publicación pagada siempre se marca como publicidad. Recuerda que es un ejemplo, no una promesa.',

  // --- Zona 2 · Nicho (007, contenido.md sección 8) ---
  'niche.focus.other': 'Esta terminal es para otro nicho. Si ya tienes el tuyo, escríbelo y partimos de ahí.',
  'niche.topicUnclear': 'Ese tema no lo entendí bien. ¿Me lo cuentas con otras palabras?',
  'niche.publicLabel': 'Antes de aprobar, mira la etiqueta pública: es la forma corta en que tu influencer contará de qué habla. Puedes cambiarla.',
  'niche.changeWarn': 'Si cambias de nicho, tu audiencia y tu meta quedarán por revisar. No se borra nada.',

  // --- Zona 2 · Escalada de la especialidad (007, T060; contenido.md sección 8, grupos A y B; D77 a D80) ---
  // Las frases de arriba (señales, radar, yunque) siguen hasta T066. Pendiente de aprobación del dueño (Z2-6).
  'niche.climb.intro': 'Esta es la zona del nicho. Cada puesto es un tema grande. Acércate al que te llame la atención y sube a su torre. Cuanto más subas, más concreto y más tuyo será el tema.',
  'niche.climb.stall': 'Si este tema te gusta, pulsa Subir. En la torre no queda nada decidido: puedes bajar y volver a los puestos cuando quieras.',
  'niche.climb.base': 'Este es el piso del tema grande: mira cuánta gente hay. Enfrente tienes tres subnichos, partes más pequeñas del tema. Salta al que te guste.',
  'niche.climb.waiting': 'Estoy preparando opciones con tu tema y tu fuente de ingreso. Un dato: un nicho claro te ayuda a decidir qué publicar y qué no.',
  'niche.climb.edges': 'El color del borde muestra la competencia: rojo es mucha, amarillo, media, y verde, poca. Es una orientación general, no un dato medido.',
  'niche.climb.sub': 'Subiste a un subnicho: aquí hay menos gente. Enfrente tienes micro nichos, rincones muy concretos del tema. Salta al que más te guste.',
  'niche.climb.micro': 'Estás en un micro nicho. Aquí suele ser más fácil destacar, aunque el público es más pequeño. Arriba te espera la cima.',
  'niche.climb.summit': 'Llegaste a la cima. Desde aquí se ve tu especialidad completa. Si te convence, iza tu bandera. Si no, déjate caer y prueba otro camino.',
  'niche.climb.options': '¿Ninguna te convence? Pide otras opciones, vuelve a las anteriores o escribe la tuya.',
  'niche.climb.allSeen': 'Ya viste todas las opciones que preparé para este piso. Puedes repasarlas o escribir la tuya.',
  'niche.climb.own': 'Esta plataforma es tu idea. Su competencia no está medida: piénsala con calma antes de decidir.',
  'niche.climb.down': 'Bajaste un piso. Desde aquí puedes probar otro camino.',
  'niche.climb.recommend': 'Te ayudo a elegir un puesto con tu fuente de ingreso y los temas que ya miraste. Solo te pregunto una cosa.',
  'niche.climb.next': 'El puente a la zona de audiencia ya está abierto: síguelo hacia el sur.',
  'niche.climb.flagDone': '¡Bandera arriba! Baja de la torre y cruza la puerta para volver a los puestos.',
  'niche.climb.flagMoment': '¡Bandera arriba! Mira, ya tienes color: ese es tu terreno. Y ya se abrió el puente a la zona de audiencia.',
  'niche.climb.approved': '¡Bandera arriba! Tu especialidad quedó aprobada y ya se abrió el puente a la zona de audiencia.',
  'niche.stall.tech': 'Inteligencia artificial y tecnología: mucho interés, y todavía quedan rincones poco cubiertos.',
  'niche.stall.lifestyle': 'Lifestyle: un tema muy amplio, con mucho público y muchísimas cuentas. Pide un enfoque claro.',
  'niche.stall.fashionBeauty': 'Moda y belleza: mucho interés y mucha competencia. Funciona mejor con un estilo o un público muy definidos.',
  'niche.stall.fitnessWellness': 'Fitness y wellness: mucha demanda y muchas cuentas. Ojo: un influencer virtual no da indicaciones médicas.',
  'niche.stall.travel': 'Viajes: interés constante y mucha competencia. Un tipo de viaje concreto ayuda a destacar.',
  'niche.stall.gaming': 'Gaming: una comunidad enorme y muy activa, con mucha competencia. Un juego o un estilo concreto ayuda.',
  'niche.stall.financeBusiness': 'Finanzas y negocios: interés estable. Ojo: un influencer virtual no puede dar asesoría financiera profesional.',
  'niche.stall.entertainment': 'Entretenimiento: mucho público y muchísimas cuentas. Un formato propio marca la diferencia.',
  'niche.stall.artPhoto': 'Arte, fotografía y estética visual: interés estable, con espacio para un estilo propio.',

  // --- Zona 3 · Audiencia (007, contenido.md sección 8) ---
  'audience.intro': 'Esta es la plaza de conversaciones. Aquí hay personas que podrían seguir a tu influencer, cada una con un globo que dice lo que busca. Habla con ellas y lleva a tu cápsula a la que quieras ayudar.',
  'audience.waiting': 'Estoy invitando a la plaza a personas que encajan con tu nicho. Un dato: es más fácil hablarle a una persona concreta que a todo el mundo.',
  'audience.litNote': 'Las que brillan son las que tu nicho puede ayudar de verdad. Brillar no las elige: eso lo decides tú.',
  'audience.focus.capsule': 'Esta es tu cápsula. La primera persona que traigas será la principal y, si quieres, puedes sumar una secundaria. Nunca más de dos.',
  'audience.noPrimary': 'Para aprobar necesito al menos una persona principal en la cápsula.',
  'audience.mismatch': 'Esta persona no brilla con tu nicho. Puedes llevarla igual, pero quizá no encuentre en tu contenido lo que busca. Tú decides.',
  'audience.focus.other': 'Esta terminal es para otra persona. Descríbela con tus palabras y aparecerá en la plaza como una más.',
  'audience.taken': 'Lista en la cápsula.',
  'audience.takenPrimary': 'Ahora es la persona principal de tu cápsula.',
  'audience.takenSecondary': 'Va como persona secundaria.',
  'audience.full': 'La cápsula ya tiene dos personas. Saca a una para traer a otra.',
  'audience.released': 'Volvió a la plaza.',
  'audience.swapped': 'Ahora es la principal.',
  'audience.ownLimit': 'Ya creaste todas las personas propias que caben en la plaza.',
  'audience.ownCreated': 'Ya está en la plaza, como una más. Sin evaluar: eso solo lo hace la IA.',
  'audience.waitingSlow': 'Sigo buscando personas para tu nicho. Tarda un poco más de lo normal; puedes seguir explorando.',
  'audience.chosen': '¡Listo! Ya elegiste a tu audiencia. Sigue el haz de luz hacia la siguiente zona.',

  // --- Zona 4 · Tiempo disponible (007, contenido.md sección 8) ---
  'timeAvailable.intro': 'Esta es la zona del tiempo. Aquí vale más poco y constante que mucho y abandonar. Si no sabes cuántas horas tienes, la balanza te ayuda a estimarlo. Si ya lo sabes, sube directo a la torre.',
  'timeAvailable.focus.balance': 'Esta es la balanza de tu semana. Pon tus horas de trabajo, familia, descanso y estudio, y verás cuántas te quedan libres. Nada de esto se guarda ni se envía.',
  'timeAvailable.balanceResult': 'Según tu balanza, este piso es el que mejor encaja. Es solo una pista: no todo el tiempo libre es para crear, y tú eliges dónde quedarte.',
  'timeAvailable.balanceZero': 'Con esta semana no te queda tiempo libre para empezar. Revisa los bloques o prueba con el piso de dos horas.',
  'timeAvailable.floor.2': 'Piso de dos horas a la semana. Dos publicaciones: unos cincuenta minutos para crearlas, cuarenta para editar y escribir el texto, y media hora para responder. Es poco, y se puede sostener.',
  'timeAvailable.floor.5': 'Piso de cinco horas. Tres publicaciones a la semana: dos horas para crear, hora y media para editar, una hora para responder y media hora para planear.',
  'timeAvailable.floor.10': 'Piso de diez horas. Cinco publicaciones a la semana: cuatro horas para crear, tres para editar, dos para responder y una para planear y ver qué funcionó.',
  'timeAvailable.focus.other': 'Si tu cantidad de horas es otra, escríbela aquí y te muestro la rutina del piso más cercano.',
  'timeAvailable.changeWarn': 'Si cambias tu tiempo, tu meta quedará por revisar. No se borra nada.',

  // --- Zona 5 · Meta a 90 días (007, contenido.md sección 8) ---
  'goal90Days.intro': 'Última zona: tu meta a noventa días. Por aquí flotan metas; algunas son buenas y otras son trampa. Pásalas por el detector y mira cuáles aguantan.',
  'goal90Days.focus.detector': 'Este es el detector. Una buena meta tiene un número, una fecha de noventa días, cabe en tu tiempo y va ligada a tu fuente de ingreso.',
  'goal90Days.broken.number': 'Se rompió: no tiene número. Sin un número no sabrás si la cumpliste.',
  'goal90Days.broken.date': 'Se rompió: no tiene fecha. Una buena meta dice para cuándo; aquí, en noventa días.',
  'goal90Days.broken.time': 'Se rompió: pide más publicaciones de las que caben en tu tiempo. Mejor una meta que puedas sostener.',
  'goal90Days.broken.income': 'Se rompió: no va ligada a tu fuente de ingreso. Busca una que te acerque a ella.',
  'goal90Days.passed': 'Se iluminó: tiene número y fecha, cabe en tu tiempo y va con tu fuente de ingreso. Recuerda que es una meta, no una promesa.',
  'goal90Days.waiting': 'Estoy armando tres metas con todo lo que decidiste. Un dato: una meta a noventa días sirve para medir tu avance y ajustar el plan.',
  'goal90Days.ready': 'Aquí tienes tres metas buenas. La de la estrella es la que te recomiendo, pero puedes elegir cualquiera.',
  // Práctica de la zona 5 (D113): frases fijas con audio grabado; goal-game.js las reconoce por su texto.
  'goal90Days.msg.emptyHand': 'Toma primero una meta de práctica y cruza el arco con ella.',
  'goal90Days.msg.picked': 'Llévala al detector.',
  'goal90Days.msg.swapped': 'Cambié la meta que llevas. Llévala al detector.',
  'goal90Days.msg.guessed': 'Anotado. Ahora cruza el arco con la meta en la mano.',
  'goal90Days.msg.noNumber': 'A esta meta le falta un número para probarla. Mira las tres metas.',
  'goal90Days.practice.right': '¡Acertaste!',
  'goal90Days.practice.wrong': 'No era así.',
  'goal90Days.practice.example': 'Cumple los cuatro: tiene número, fecha de noventa días, cabe en tu tiempo y va con tu fuente de ingreso. Es una meta que aguanta.',
  'goal90Days.trap.viral': 'Suena bien, pero no se puede medir ni tiene fecha. Lo viral no se planea.',
  'goal90Days.trap.famous': 'No dice cuánto ni para cuándo, y la fama no paga sola.',
  'goal90Days.trap.everyone': 'Nadie le gusta a todo el mundo, y no se puede contar.',
  'goal90Days.trap.someday': 'Tiene número, pero "algún día" no es una fecha.',
  'goal90Days.trap.threeaday': 'Ningún piso de la torre sostiene veintiuna publicaciones a la semana.',
  'goal90Days.trap.postsonly': 'Publicar es el medio. Una buena meta dice qué te acerca a tu fuente de ingreso.',
  'goal90Days.focus.own': 'En esta terminal puedes escribir tu propia meta. La pasamos por el detector igual que las demás.',
  'goal90Days.ownBroken': 'Tu meta no cumple todos los criterios. Puedes aprobarla igual; lo anoto en tu ficha para revisarlo con el jefe.',

  // --- Comunes (007, contenido.md sección 8) ---
  'world.proposalsFailed': 'Esta vez no pude armar las propuestas. Puedes reintentar, usar el modo guía o escribir la tuya.',
  'world.bossAnnounce': '¡Lo lograste! Tus cinco piezas están listas y el puente a la plaza central está abierto. Prepárate: el jefe de este mundo viene en camino.',

  // --- Consejos de PIX (tips.js): "Nuevo consejo de PIX: " + el consejo, generados desde TIPS para no duplicar texto ---
  ...Object.fromEntries(TIPS.map((tip, index) => [`tips.${index}`, `${TIP_PREFIX} ${tip}`])),
});

/** Claves de las frases que dependen de una zona, un objeto, una opción o un minijuego. */
export const pixKey = Object.freeze({
  focus: (zoneId, id) => `${zoneId}.focus.${id}`,
  stall: (zoneId, stallId) => `${zoneId}.stall.${stallId}`, // nota de un puesto de la zona 2 (007)
  sheet: (zoneId, optionId) => `${zoneId}.sheet.${optionId}`,
  entry: (lessonId, example) => `${lessonId}.entry.${example}`,
  end: (lessonId) => `${lessonId}.end`,
  tip: (index) => `tips.${index}`,
});

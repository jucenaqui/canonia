// Zona 4 del Mundo 1: tiempo disponible, balanza y torre (007, T012/T028). Fuente: contenido.md, sección 4.
// Datos puros, sin importaciones. Esta zona no usa IA. Las publicaciones por piso (2, 3 y 5) son valores de partida
// que el dueño puede ajustar antes de grabar las frases `timeAvailable.floor.*`.

/** Rutina fija de cada piso: una sola fuente para la pieza (reglas) y para la pantalla (torre y tarjeta). */
const ROUTINES = Object.freeze({
  2: '2 publicaciones a la semana. Unos 50 minutos para crearlas, 40 para editar y escribir el texto, y 30 para responder comentarios.',
  5: '3 publicaciones a la semana. 2 horas para crear, 1 hora y media para editar, 1 hora para responder y media hora para planear.',
  10: '5 publicaciones a la semana. 4 horas para crear, 3 para editar, 2 para responder y 1 para planear y ver qué funcionó.',
});

export const TIME_ZONE = Object.freeze({
  zoneId: 'timeAvailable',
  zoneKind: 'played',
  rules: 'time',
  proposalKind: null,
  nextZoneId: 'goal90Days',
  title: 'Tiempo disponible',
  question: '¿Cuánto tiempo real puede dedicar el creador?',
  instruction: 'Mira cuántas horas libres tienes en la balanza o sube directo a un piso de la torre.',

  rulesData: Object.freeze({
    /** Horas despiertas de referencia: 16 al día durante 7 días. */
    awakeHoursPerWeek: 112,
    /** Bloques de la semana (horas a la semana, de 0 a 80, de una en una). Solo viven en la pantalla de la balanza. */
    blocks: Object.freeze([
      { id: 'work', min: 0, max: 80, step: 1 },
      { id: 'family', min: 0, max: 80, step: 1 },
      { id: 'rest', min: 0, max: 80, step: 1 },
      { id: 'study', min: 0, max: 80, step: 1 },
      { id: 'other', min: 0, max: 80, step: 1 },
    ].map((b) => Object.freeze(b))),
    /** Pisos de la torre, de menor a mayor. `weeklyPosts` es el máximo de publicaciones a la semana que sostiene (valor ajustable). */
    floors: Object.freeze([
      { floor: 2, weeklyPosts: 2, routine: ROUTINES[2] },
      { floor: 5, weeklyPosts: 3, routine: ROUTINES[5] },
      { floor: 10, weeklyPosts: 5, routine: ROUTINES[10] },
    ].map((f) => Object.freeze(f))),
    /**
     * "Tu semana en directo" (minijuego al subir a un piso, D112): la semana pasa día a día y en cada día se elige qué hacer.
     * `cost` es la energía que gasta un bloque de trabajo según el piso; en cada opción, `energy` son veces ese coste y
     * `restore` energía que se recupera (fija). `constancy` suma o resta. Sin IA; nada se aprueba aquí.
     * `debt` deja trabajo para mañana (se paga en el paso con `paysDebt`); `sunday` lo pasa al domingo (se paga en el paso con `paysSunday`).
     */
    week: Object.freeze({
      start: Object.freeze({ constancy: 50, energy: 100 }),
      holdsConstancy: 60,
      cost: Object.freeze({ 2: 6, 5: 13, 10: 27 }),
      routines: Object.freeze({
        2: Object.freeze({ create: '50 minutos', edit: '40 minutos', reply: '30 minutos', posts: 2 }),
        5: Object.freeze({ create: '2 horas', edit: '1 hora y media', reply: '1 hora', posts: 3 }),
        10: Object.freeze({ create: '4 horas', edit: '3 horas', reply: '2 horas', posts: 5 }),
      }),
      steps: Object.freeze([
        {
          day: 0, kicker: 'Lunes · crear', title: 'Toca crear tu contenido: {create}.', text: 'Generar las imágenes o videos de tu influencer con IA.',
          options: [
            { label: 'Lo hago hoy', energy: 1, constancy: 12, pix: 'Bien: empezar la semana cumpliendo da impulso.' },
            { label: 'Lo dejo para mañana', energy: 0, constancy: -10, pix: 'Se acumula: mañana tendrás doble trabajo.', debt: true },
          ],
        },
        {
          day: 1, kicker: 'Martes · editar', title: 'Toca editar y escribir el texto: {edit}.', text: 'Recortar, poner subtítulos y escribir la publicación.',
          debtNote: 'Además, lo del lunes sigue pendiente.', paysDebt: true,
          options: [
            { label: 'Lo hago', energy: 1, constancy: 12, pix: 'Publicación lista. Tu audiencia ya sabe cuándo esperarte.' },
            { label: 'Publico sin editar', energy: 0.3, constancy: -6, pix: 'Salió, pero se nota hecho deprisa.' },
          ],
        },
        {
          day: 3, kicker: 'Jueves · imprevisto', title: 'Te piden horas extra en el trabajo.', text: 'Hoy tocaba grabar la segunda publicación. ¿Qué haces?',
          options: [
            { label: 'Grabo de noche', sub: 'Cumples, pero duermes poco', energy: 1.5, constancy: 12, pix: 'Cumpliste, pero mañana estarás cansado.' },
            { label: 'Lo paso al domingo', sub: 'Pierdes un día de descanso', energy: 1, constancy: 4, pix: 'Buena salida si el domingo de verdad tienes hueco.', sunday: true },
            { label: 'Me la salto esta semana', sub: 'Tu audiencia lo nota', energy: 0, constancy: -14, pix: 'Una vez pasa. Si se repite, la gente deja de esperarte.' },
          ],
        },
        {
          day: 4, kicker: 'Viernes · responder', title: 'Toca responder comentarios: {reply}.', text: 'Contestar a quien te escribió crea comunidad.',
          options: [
            { label: 'Respondo a todos', energy: 0.6, constancy: 10, pix: 'La gente vuelve cuando la escuchas.' },
            { label: 'Respondo a unos pocos', energy: 0.25, constancy: 4, pix: 'Algo es algo.' },
            { label: 'Hoy no', energy: 0, constancy: -8, pix: 'Los comentarios se quedan sin respuesta.' },
          ],
        },
        {
          day: 5, kicker: 'Sábado · imprevisto', title: 'Cumpleaños familiar todo el día.', text: 'Te queda un rato libre por la noche.',
          options: [
            { label: 'Voy y descanso', sub: 'Recuperas energía', restore: 18, constancy: 0, pix: 'Descansar también es parte del plan.' },
            { label: 'Voy, pero a la noche adelanto trabajo', energy: 0.8, constancy: 8, pix: 'Adelantas, pero se te acaba la cuerda.' },
          ],
        },
        {
          day: 6, kicker: 'Domingo · planear', title: 'Último día: planear la próxima semana.', text: 'Mirar qué funcionó y apuntar las ideas.',
          paysSunday: true, sundayNote: 'Y el domingo también grabaste lo del jueves.',
          options: [
            { label: 'Planeo 30 minutos', energy: 0.3, constancy: 8, pix: 'Con un plan, la próxima semana cuesta menos.' },
            { label: 'Descanso', restore: 12, constancy: 0, pix: 'Recargas para el lunes.' },
          ],
        },
      ]),
    }),
    /** Resumen de la pieza (`content`): una hora / varias horas a la semana. */
    summary: Object.freeze({ one: '1 hora a la semana', many: '{n} horas a la semana' }),
    /** Balanza: el piso más alto que no supere las horas libres (pista, nunca elige). Cero o menos: ninguno. */
    balanceFloorFrom: Object.freeze([{ freeHoursAtLeast: 10, floor: 10 }, { freeHoursAtLeast: 5, floor: 5 }, { freeHoursAbove: 0, floor: 2 }]),
    /** "Otra cantidad": entero de 1 a 40 horas; el piso más cercano da la rutina y el detector. */
    ownHours: Object.freeze({ min: 1, max: 40, nearest: Object.freeze([{ below: 3.5, floor: 2 }, { below: 7.5, floor: 5 }, { floor: 10 }]) }),
  }),

  screen: Object.freeze({
    awakeNote: 'Una semana tiene unas 112 horas despierto.',
    blocks: Object.freeze({
      work: { label: 'Trabajo', help: 'Incluye los traslados.' },
      family: { label: 'Familia', help: 'Tiempo con la familia y cuidados.' },
      rest: { label: 'Descanso', help: 'Comer, ocio y desconectar (el sueño ya está descontado).' },
      study: { label: 'Estudio', help: 'Clases y tareas.' },
      other: { label: 'Otros', help: 'Casa, compras, trámites.' },
    }),
    floors: Object.freeze({
      2: { label: '2 horas a la semana', summary: '2 horas a la semana', routine: ROUTINES[2] },
      5: { label: '5 horas a la semana', summary: '5 horas a la semana', routine: ROUTINES[5] },
      10: { label: '10 horas a la semana', summary: '10 horas a la semana', routine: ROUTINES[10] },
    }),
    own: Object.freeze({
      outOfRange: 'Escribe un número entre 1 y 40.',
      nearestNote: 'Te muestro la rutina del piso más cercano a tus horas.',
    }),
    /** Carteles grandes del mundo y botón de los balcones. */
    signs: Object.freeze({ floorHours: '{n} h a la semana', floorPosts: '{n} publicaciones', floorAction: 'Probar este piso' }),
    /** Pantalla "Tu semana en directo" (D112): la semana pasa día a día; el jugador elige qué hacer cada día. */
    week: Object.freeze({
      title: 'Tu semana en directo',
      pix: 'PIX',
      daysShort: Object.freeze(['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']),
      daysLong: Object.freeze(['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']),
      daysLabel: 'Días de la semana',
      constancyLabel: 'Constancia (cumples lo que prometes)',
      energyLabel: 'Energía (no te quemas)',
      floating: Object.freeze({ constancy: '{n} constancia' }),
      intro: Object.freeze({
        kicker: 'Piso de {n} horas a la semana',
        title: '¿Aguantas una semana con este ritmo?',
        text: 'Son {posts} publicaciones a la semana. Vas a vivir la semana día a día. En cada día eliges qué haces. Mira las dos barras: si la energía llega a cero, te quemas; si la constancia baja mucho, tu audiencia deja de esperarte.',
      }),
      endKicker: 'Fin de la semana · piso de {n} horas',
      endings: Object.freeze({
        burnt: Object.freeze({
          title: 'Te quemaste el {day}',
          text: 'Con {n} horas a la semana no te quedó energía para seguir. Así es como mucha gente abandona a las tres semanas. Mejor poco y constante que mucho y abandonar: prueba un piso más bajo.',
        }),
        held: Object.freeze({
          title: '¡Tu semana aguantó!',
          text: 'Con {n} horas cumpliste y te quedó energía ({energy}). Ese ritmo se puede sostener 90 días.',
        }),
        half: Object.freeze({
          title: 'Llegaste, pero a medias',
          text: 'Terminaste la semana, pero te saltaste demasiado (constancia {constancy}). Si eso pasa cada semana, tu audiencia deja de esperarte. Prueba otras decisiones o un piso más bajo.',
        }),
      }),
      buttons: Object.freeze({ begin: 'Empezar la semana', next: 'Siguiente día', last: 'Ver cómo te fue', choose: 'Elegir este piso', chooseAnyway: 'Elegir este piso igual', again: 'Jugar otra vez', exit: 'Salir' }),
    }),
    createNote: 'Crear es generar con IA las imágenes o videos de tu influencer; editar incluye escribir el texto de la publicación.',
    /** Pantalla de la balanza: los bloques solo viven en esta pantalla y en time-logic.js; no se guardan ni se envían. */
    balance: Object.freeze({
      title: 'Balanza de tu semana',
      lead: 'Pon cuántas horas a la semana dedicas a cada bloque. La balanza te dice cuántas te quedan libres.',
      unit: 'horas',
      less: 'Una hora menos',
      more: 'Una hora más',
      awakeLabel: 'Horas despierto',
      usedLabel: 'Ocupadas',
      freeLabel: 'Libres',
      privacy: 'Nada de esto se guarda ni se envía.',
      result: 'Ver mi resultado',
      pointed: 'Piso que mejor encaja',
      pointedNote: 'Es solo una pista: no todo el tiempo libre es para crear.',
      none: 'Con esta semana no queda tiempo libre. Revisa los bloques o prueba con el piso de 2 horas.',
      showFloor: 'Ver ese piso en la torre',
      close: 'Cerrar',
    }),
    /** Pantalla de la torre: los tres pisos con su rutina (alternativa a subir caminando). */
    tower: Object.freeze({
      title: 'Torre de tiempo',
      lead: 'Cada piso es una rutina fija. Mejor poco y constante que mucho y abandonar. Elige el piso que puedes sostener.',
      choose: 'Quedarme en este piso',
      close: 'Cerrar',
    }),
    /** Pantalla de "Otra cantidad". */
    ownScreen: Object.freeze({
      title: 'Otra cantidad de horas',
      help: 'Escribe cuántas horas a la semana puedes dedicar, de 1 a 40.',
      label: 'Horas a la semana',
      show: 'Ver la rutina',
      nearestFloor: 'Piso más cercano',
      confirm: 'Usar esta cantidad',
      back: 'Cambiar',
      cancel: 'Cancelar',
    }),
  }),
});

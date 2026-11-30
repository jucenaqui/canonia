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

// Textos comunes del jugador, en español (T022). Constitución, principio VII; 002/FR-044.
// El código usa las claves; nunca muestra mensajes técnicos (002/FR-040).
// Los textos de cada mundo (lecciones, datos útiles, jefe) viven en su carpeta de contenido.
// Quien explica los errores y acompaña es PIX, el guía (D41). Tono para adultos: directo, sin infantilizar.

export const es = Object.freeze({
  game: {
    title: 'Canonia',
    tagline: 'Crea tu influencer',
  },

  buttons: {
    cancel: 'Cancelar',
    approve: 'Aprobar',
    close: 'Cerrar',
    seeOptions: 'Ver opciones',
    otherOptions: 'Pedir otras opciones',
    previousOptions: 'Ver las anteriores',
    recommend: 'No sé, recomiéndame',
    writeOwn: 'Escribir mi respuesta',
    edit: 'Editar',
    retry: 'Reintentar',
    exitGate: 'Salir y volver después',
    inventory: 'Inventario',
    pause: 'Pausa',
    resume: 'Seguir jugando',
    copyQuestion: 'Copiar pregunta',
    checkAnswer: 'Revisar respuesta',
  },

  notices: {
    demoMode: 'Modo de demostración: las propuestas son ejemplos, no vienen de una IA.',
    savedHere: 'Tu partida se guarda solo en este navegador y en este dispositivo. Si borras los datos del navegador, se pierde.',
    cannotSave: 'Este navegador no me deja guardar tu partida. Puedes seguir jugando, pero si cierras o recargas la página, empezarás de cero.',
    copied: 'Pregunta copiada.',
    copyFallback: 'No pude copiarla sola. Mantén el dedo sobre el texto, elige "Seleccionar todo" y cópialo.',
  },

  guide: {
    why: 'Tu cuenta no me deja usar la IA dentro del juego. No pasa nada: te doy la pregunta, la pegas en la IA que prefieras y me traes su respuesta.',
    privacy: 'La pregunta incluye tus decisiones del juego. Se la darás a la IA que tú elijas.',
    steps: [
      'Toca "Copiar pregunta".',
      'Abre una IA de chat (por ejemplo, el chat de Claude), pega la pregunta y envíala.',
      'Copia toda la respuesta, vuelve aquí y pégala abajo.',
    ],
    pasteLabel: 'Pega aquí la respuesta de la IA',
  },

  validation: {
    tooShort: 'Escribe un poco más: con una o dos letras no puedo guardarlo.',
    tooLong: 'Es un texto largo. Intenta decirlo en menos palabras.',
    invalidOrigin: 'No pude guardar esa elección. Inténtalo otra vez.',
    interestsTooFew: 'Elige al menos 3 intereses.',
    interestsTooMany: 'Elige como máximo 5 intereses.',
    noPrimary: 'Para aprobar necesito al menos una persona principal en la cápsula.',
    invalidPersona: 'Hay un dato de tu persona que no me sirve. Revísalo en la terminal "Otra persona".',
    unknownProposal: 'Esa persona o propuesta ya no está disponible. Elige otra.',
    hoursOutOfRange: 'Escribe un número entero de horas entre 1 y 40.',
    trapGoal: 'Esa meta es una trampa: sirve para aprender a descartarla, no para aprobarla.',
    goalNotPassing: 'Esa meta ya no pasa el detector. Elige otra.',
    missingPieces: 'Antes de la meta necesito tu fuente de ingreso y tu tiempo aprobados.',
        customInterestInvalid: 'Tu interés escrito debe tener entre 2 y 40 letras.',
  },

  /** Errores de la IA explicados por tu guía, según su motivo (contracts/puertos.md). */
  aiErrors: {
    unavailable: 'No puedo usar la IA aquí. Vamos con el modo guía, o escribe tu propia respuesta.',
    busy: 'La IA está atendiendo a mucha gente. Espera un momento y vuelve a intentarlo.',
    failed: 'La respuesta de la IA se perdió por el camino. ¿Lo intentamos otra vez?',
    badAnswer: 'No encontré las opciones en esa respuesta. Pide a la IA que conteste solo con el bloque que indica la pregunta, y pega toda su respuesta.',
  },

  /** Por qué no sirvió una respuesta pegada en modo guía (`detail` de `badAnswer`) y qué hacer. */
  guideAnswerErrors: {
    noJson: 'No encontré el bloque de la respuesta. Copia toda la respuesta de la IA, desde el principio hasta el final, y pégala. Si no trae un bloque, pídele: "Responde solo con el bloque que indica la pregunta".',
    missingFields: 'A la respuesta le faltan datos, o promete dinero o resultados. Pídele a la IA: "Repite la respuesta con todos los campos de la pregunta y sin promesas", y pégala completa.',
    tooFew: 'La respuesta trae muy pocas opciones distintas o nuevas. Pídele a la IA: "Dame la cantidad que indica la pregunta, todas distintas", y pega toda la respuesta.',
  },



  /** Zonas de decisión del mundo 3D (T024): ficha, aprobación y "Otra". */
  zone: {
    eyebrow: 'Zona de decisión',
    sheetEyebrow: 'Ficha',
    examples: 'Dos ejemplos',
    tryIt: 'Probar',
    seeMore: 'Ver más',
    seeLess: 'Ver menos',
    chooseThis: 'Elegir esta',
    changeToThis: 'Cambiar a esta',
    currentChoice: 'Es tu elección actual',
    played: 'Ya la probaste',
    recommended: 'Recomendada por PIX',
    learns: 'Qué aprendes:',
    approveTitle: 'Aprobar tu elección',
    approveLead: 'Si la apruebas, queda guardada en tu inventario. Mientras no toques "Aprobar", no se guarda nada.',
    compareTitle: 'Así se comparan',
    compareHint: 'Son valores de partida, una orientación y no una promesa.',
    keepExploring: 'Seguir explorando',
    changeWarning: 'Al cambiar de elección, lo que dependía de ella queda "por revisar". No se borra nada.',
    changeDependents: 'Por revisar:',
    otherTitle: 'Otra fuente',
    otherSubmit: 'Ver mi fuente',
    otherBlank: 'Escribe tu fuente de ingreso para poder seguir.',
    ownChoiceLabel: 'Tu fuente de ingreso',
    recommendTitle: 'No sé, recomiéndame',
    recommendSubmit: 'Recomiéndame una',
    seeRecommended: 'Ver su ficha',
    recommendWhy: 'Por qué:',
    recommendPick: 'Elige una respuesta para que pueda recomendarte.',
    actionSheet: 'Ver ficha:',
    actionOther: 'Escribir otra fuente',
    actionRecommend: 'Pedir recomendación',
    working: 'Un momento…',
    notPromise: 'Es un ejemplo, no una promesa.',
    minigameSoon: 'El juego de esta máquina está en camino. Mientras tanto, puedes leer su ficha y elegirla si te convence.',
    otherMissing: 'Para completar la ficha me falta:',
    inventoryEmpty: 'Tu influencer aún no tiene piezas aprobadas. Elige en una zona y pulsa "Aprobar".',
    /** Tarjeta de aprobación con estructura de las zonas con juego propio (007, T011). */
    structured: {
      confirmTitle: 'Confirmar tu elección',
      confirmLead: 'Esta pieza quedó "por revisar" porque cambió algo de lo que depende. Si sigue valiendo, confírmala tal como está.',
      confirm: 'Confirmar',
      summaryLabel: 'Tu elección',
      editLead: 'Puedes ajustar estos campos antes de aprobar.',
      warningsTitle: 'Antes de aprobar, ten en cuenta',
      extraFallback: 'Dato',
      /** Etiqueta de cada dato de la pieza (extras). Lo que no figura aquí no se muestra. */
      extras: {
        publicLabel: 'Etiqueta pública',
        mainNiche: 'Nicho principal',
        subNiche: 'Subnicho',
        microNiche: 'Micronicho',
        advantage: 'Tu ventaja',
        risk: 'Ojo con',
        hoursPerWeek: 'Horas por semana',
        floor: 'Piso',
        weeklyPosts: 'Publicaciones por semana',
        routine: 'Rutina',
        indicator: 'Indicador',
        target: 'Número',
        deadline: 'Fecha',
        incomeLink: 'Fuente de ingreso ligada',
        countries: 'Países',
        spending: 'Gasto',
      },
      /** Etiqueta de cada campo editable. */
      fields: {
        publicLabel: 'Etiqueta pública',
        mainNiche: 'Nicho principal',
        subNiche: 'Subnicho',
        microNiche: 'Micronicho',
      },
      /** Avisos conocidos de la aplicación (si llega otro texto, se muestra tal cual). */
      warnings: {
        personaNotLit: 'Esta persona no encaja del todo con tu nicho. Puedes aprobarla igual.',
        pendingFields: 'Quedan datos por completar. Puedes aprobar igual y completarlos después.',
        failedCriteria: 'Tu meta no cumple todo lo que pide el detector. Puedes aprobar igual, pero conviene ajustarla.',
      },
    },
  },

  /** Marcador sobre el mundo 3D (T032). */
  hud: {
    zones: 'Zonas',
    zoneDone: 'aprobada',
    zoneCurrent: 'en curso',
    zonePending: 'pendiente',
    sparks: 'Chispas',
    sparksLost: 'Chispas perdidas',
    trust: 'Confianza',
    toReview: 'por revisar',
    pixLabel: 'PIX dice',
    pauseLabel: 'Pausar el juego',
  },

  /** Momento de luz nueva al aprobar una pieza: letrero sobre el mundo y nombre del rasgo que se enciende en el avatar. */
  lightMoment: {
    title: '¡Nueva luz!',
    skip: 'Saltar animación',
    traits: {
      core: 'Núcleo de ingreso',
      flow: 'Color de tu nicho',
      audience: 'Anillo de tu audiencia',
      bands: 'Tu ritmo',
      star: 'Estrella de tu meta',
      full: 'Luz completa',
    },
  },

  /**
   * Jefe del Mundo 1, el Generalista (maqueta jugable de la spec 010, solo con ?jefe=1). Frases del Generalista y de PIX en el globo
   * (sin audios nuevos), pelea, revisión de ejemplo (sin IA), resumen y cierre.
   */
  boss: {
    name: 'El Generalista',
    demoTag: 'Maqueta del jefe',
    lifeLabel: 'Trozos que le quedan al Generalista',
    now: '¡Ahora! Cáele encima a su centro',
    wait: 'Espera: baja cuando su centro brille',
    generalist: {
      appear: 'Quiero hablarle a todo el mundo. A todos. A la vez. Sobre todo.',
      hit1: 'Auch. Eso era un trozo de «todos los temas».',
      hit2: 'Me estoy quedando sin temas… y casi sin forma.',
      lowLife: 'Un tema. Solo uno. ¿Cómo se hace eso?',
      defeated: 'Vale. Me ordeno. Veamos qué forjaste.',
    },
    skill: {
      title: '¡Nueva habilidad: Impulso!',
      hint: 'Toca «Saltar» otra vez en el aire',
      tap: 'Toca la pantalla para seguir',
    },
    pix: {
      intro: 'Cuando su centro brille, bájale encima de un salto. Y esquiva lo que suelte.',
      glow: '¡Su centro brilla! Cáele encima.',
      fail: 'Sin drama. El daño que le hiciste se queda.',
      won: '¡Lo lograste! Ahora le toca revisar tus cinco piezas.',
      reviewDone: 'Tú decides qué corregir y qué dejar. Aquí nadie te obliga.',
      impulse: 'Mira esa isla al oeste, al otro lado del cristal. Corre desde el borde, salta y toca «Saltar» otra vez en el aire.',
      impulseFirst: '¡Eso es el Impulso! Con él llegas mucho más lejos.',
      portal: 'El portal al Mundo 2 está encendido, pero el Mundo 2 sigue en construcción. Pronto.',
      portalAgain: 'Todavía en construcción. Lo que forjaste aquí te estará esperando.',
      closed: '¡Brillas entero! Mundo 1 completo.',
    },
    review: {
      label: 'Revisión del Generalista',
      title: 'Esto es lo que veo',
      lead: 'Revisé tus cinco piezas. Los avisos son solo eso: tú decides.',
      solid: 'Sólida',
      warn: 'Con aviso',
      fix: 'Corregir',
      keep: 'Seguir así',
      kept: 'Aceptado',
      fixed: 'Pendiente de corregir',
      fixNote: 'En el juego completo, «Corregir» te llevaría a la zona de esta pieza. En la maqueta solo se marca.',
      next: 'Ver el resumen',
      nextWait: 'Decide los avisos para seguir',
      items: {
        incomeSource: { status: 'solid', text: 'Tu fuente de ingreso es clara y encaja con la forma en que quieres trabajar.' },
        niche: { status: 'warn', text: 'Tu nicho es amplio: cuesta distinguirte de otros creadores de bienestar. Convendría acotarlo.' },
        audience: { status: 'solid', text: 'Tu audiencia está bien definida y tiene sentido para tu nicho.' },
        timeAvailable: { status: 'solid', text: 'El tiempo que tienes alcanza para publicar con constancia.' },
        goal90Days: { status: 'warn', text: 'Con el tiempo que tienes, la meta de 90 días es ambiciosa. Revisa si el número es realista.' },
      },
    },
    summary: {
      label: 'Resumen del Mundo 1',
      title: 'Resumen del Mundo 1',
      lead: 'Esto forjaste. Si lo apruebas, cierras el mundo.',
      markets: 'Mercados y plataformas (ejemplo)',
      marketChips: ['España', 'Latinoamérica'],
      platformChips: ['Instagram', 'TikTok'],
      accepted: 'Avisos que aceptaste',
      problem: 'Problema:',
      desire: 'Desea:',
      spending: 'Gasto',
      more: 'Ver más',
      less: 'Ver menos',
      approve: 'Aprobar el resumen',
      sample: {
        incomeSource: 'Vender mis propios productos digitales',
        niche: 'Moda y belleza › Moda sostenible y de segunda mano para oficina › Tutoriales de arreglos de costura para renovar prendas de oficina usadas',
        audience: 'Principal: Elena, 28, España, le interesa la moda de segunda mano y el trabajo de oficina, problema: gasta mucho en ropa de trabajo que se estropea pronto y no sabe arreglarla, desea: verse bien en la oficina sin gastar de más y alargar la vida de su ropa, gasto: unos 60 € al mes en ropa',
        timeAvailable: 'Unas 8 horas a la semana',
        goal90Days: 'Llegar a 1.000 seguidores y vender mi primer producto',
      },
    },
    close: {
      sparks: 'Chispas de premio',
      portalLabel: 'Portal al Mundo 2',
    },
  },

  /** Menú de pausa del mundo 3D (T041), con el interruptor de la ayuda (T040). */
  pauseMenu: {
    title: 'Pausa',
    hint: 'El mundo está detenido. Sigue cuando quieras: no hay prisa.',
    resume: 'Seguir',
    sheet: 'Ficha',
    sheetReview: 'por revisar',
    sheetHelp: 'Lo que elegiste en cada zona',
    influencer: 'Tu influencer',
    influencerHelp: 'Mira tu luz y lo que llevas decidido',
    influencerNew: 'NUEVO',
    assistLabel: 'Ofrecerme ayuda',
    assistHelp: 'Si fallas tres veces seguidas en el mismo sitio, PIX te propone una mano.',
    assistOn: 'Sí',
    assistOff: 'No',
    restart: 'Empezar de nuevo',
    restartAsk: 'Esto borra tu partida guardada en este navegador y vuelve al principio. ¿Seguro?',
    restartYes: 'Sí, borrar y empezar',
    restartNo: 'No, volver',
    aiLabel: 'IA del servidor',
    aiHelp: 'Si la apagas, PIX te guía y tú copias y pegas con tu propia IA.',
    aiOn: 'Sí',
    aiOff: 'No',
  },

  /** Tarjeta "Tu influencer", que se abre desde la pausa (D127). */
  influencerCard: {
    title: 'Tu influencer',
    eyebrow: 'Tu influencer',
    unnamed: 'Sin nombre aún',
    unnamedHint: 'Su nombre lo eliges en el Mundo 3',
    sparksLabel: 'chispas',
    avatarAlt: 'Tu avatar de luz con los rasgos que ya tienes encendidos',
    lightOf: 'Luz {n} de {total}',
    off: 'por encender',
    rows: {
      core: { trait: 'Núcleo dorado', zone: 'Cómo gana dinero' },
      flow: { trait: 'Color del nicho', zone: 'Nicho' },
      audience: { trait: 'Anillo de audiencia', zone: 'Audiencia' },
      bands: { trait: 'Brazaletes del ritmo', zone: 'Tiempo' },
      star: { trait: 'Estrella de la meta', zone: 'Meta' },
    },
    pixChip: 'PIX',
    pix: [
      'Aún estás a oscuras. Entra a la zona 1 y enciende tu núcleo dorado.',
      '¡Motor encendido! Sigue a la zona 2 para darle color.',
      '¡Ya tienes color! Sigue a la zona 3 para encender tu anillo de audiencia.',
      'Tu audiencia ya gira a tu alrededor. Te faltan dos luces.',
      '¡Casi brillas entero! Solo te falta una luz.',
      'Las cinco luces están encendidas. Cierra el Mundo 1 para brillar entero.',
    ],
    pixClosed: '¡Brillas entero! Mundo 1 completo: el portal al Mundo 2 ya está encendido.',
    resume: 'Seguir jugando',
    sheet: 'Ver ficha',
  },

  /** Aviso de IA antes del primer uso de la IA del servidor (008, D103). */
  aiNotice: {
    title: 'Antes de usar la IA',
    lead: 'Para escribirte opciones, PIX le pide ayuda a una IA. Esto es lo que pasa con tus datos:',
    what: 'Qué se envía: lo que decides y escribes en las zonas.',
    who: 'A quién: al servidor de Canonia y a OpenRouter, que lo pasa a una IA que no guarda ni entrena con tu texto.',
    kept: 'Qué guarda el juego: nada de eso. Solo se queda tu partida en este navegador.',
    accept: 'Usar la IA',
    decline: 'Prefiero el modo guía',
    change: 'Puedes cambiarlo cuando quieras desde la pausa.',
  },

  /** Oferta de ayuda tras tres fallos seguidos en el mismo sitio (T040). Nada de esto cambia lo que ya aprobaste. */
  assist: {
    label: 'PIX te ofrece ayuda',
    title: 'Te echo una mano',
    note: 'Lo que ya decidiste no cambia.',
    easier: 'Hacerlo más fácil',
    easierHint: 'Un rato con más margen para saltar y el dron más lento.',
    skip: 'Llevarme al siguiente sitio seguro',
    skipHint: 'Solo hacia adelante, por el camino que ya abriste.',
    keep: 'Seguir intentando',
  },

  /** Presentación de una zona (D62): solo la primera vez que se entra. */
  zoneIntro: {
    label: 'PIX presenta la zona',
    skip: 'Saltar',
    continue: 'Continuar',
    listen: 'Escuchar a PIX',
    read: 'Leer',
  },

  /** Pantalla de carga del mundo 3D (el mismo texto inicial está en index.html). */
  loading: {
    name: 'PIX Central',
    text: 'Cargando el mundo…',
    enter: 'Entrar a PIX Central',
  },

  /** Panel de la ficha del influencer (desde el menú de pausa). */
  sheetPanel: {
    title: 'Tu ficha del influencer',
    lead: 'Las cinco piezas del Mundo 1, en orden.',
    pending: 'Por decidir',
    toReview: 'Por revisar',
    close: 'Cerrar',
    restart: 'Empezar de nuevo',
    restartAsk: 'Esto borra tu partida guardada en este navegador y vuelve al principio. ¿Seguro?',
    restartYes: 'Sí, borrar y empezar',
    restartNo: 'No, volver',
    tips: 'Consejos de PIX',
    tipsEmpty: 'Recoge chispas para desbloquear consejos de PIX.',
  },

  /** Consejos que PIX dice al desbloquearlos. */
  tipUnlocked: 'Nuevo consejo de PIX:',

  /** Voz de PIX (D60, D61): globo con subtítulo, botón Leer y botón con su cara para silenciar o activar. */
  voice: {
    read: 'Leer',
    close: 'Cerrar',
    mute: 'Silenciar la voz de PIX',
    unmute: 'Activar la voz de PIX',
  },

  levelEnd: {
    title: 'Fin del tramo de prueba',
    text: 'Aquí estará el jefe del mundo. Este tramo es de prueba: el Mundo 1 completo llega en las próximas fases.',
    again: 'Volver a empezar el tramo',
  },

  // Ampliación de un anuncio (009).
  adZoom: {
    label: 'Anuncio ampliado',
    tag: 'Publicidad',
    close: 'Cerrar anuncio',
    hint: 'Toca fuera del anuncio o pulsa Esc para cerrar.',
    hintLink: 'Toca el botón del anuncio para ir al sitio de la marca · X o Esc para cerrar.',
    ctaLabel: '{cta} — ir al sitio de {brand}',
    leaveTitle: 'Vas a salir de Canonia',
    leaveText: 'Se abrirá la página de {brand} en otra pestaña.',
    go: 'Ir al sitio',
    stay: 'Quedarme',
    mute: 'Silenciar',
    unmute: 'Activar sonido',
  },

  pieceStatus: {
    pending: 'Pendiente',
    approved: 'Aprobada',
    needsReview: 'Por revisar',
  },
});

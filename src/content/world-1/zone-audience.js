// Zona 3 del Mundo 1: audiencia, plaza y cápsula (007, T012/T022). Fuente: contenido.md, sección 3.
// Datos puros, sin importaciones. Los campos salen del prompt maestro; no hay lista fija de personas (las propone la IA).

export const AUDIENCE_ZONE = Object.freeze({
  zoneId: 'audience',
  zoneKind: 'played',
  rules: 'audience',
  proposalKind: 'personas',
  nextZoneId: 'timeAvailable',
  title: 'Audiencia',
  question: '¿A qué audiencia se dirige?',
  instruction: 'Habla con las personas de la plaza y lleva a la cápsula a quien quieras ayudar.',

  rulesData: Object.freeze({
    /** Campos de la pieza para la principal y la secundaria; los que falten van a `pendingFields`. */
    pieceFields: Object.freeze(['age', 'sex', 'countries', 'interests', 'problems', 'desires', 'spending']),
    /** Como mucho dos personas en la cápsula: la primera es la principal. */
    capsuleMax: 2,
    /** Rótulos con los que la pieza resume a cada persona. */
    summaryLabels: Object.freeze({ primary: 'Principal', secondary: 'Secundaria' }),
    /** Cómo se escriben en la pieza los valores de lista de "Otra persona". */
    valueLabels: Object.freeze({
      sex: Object.freeze({ female: 'Mujer', male: 'Hombre', other: 'Otro', any: 'Da igual' }),
      spending: Object.freeze({ low: 'Poco', medium: 'Algo', high: 'Bastante' }),
    }),
    /** Campos de "Otra persona" y sus límites. `oneOf` pide al menos uno del grupo. */
    ownFields: Object.freeze({
      name: { required: true, min: 2, max: 30 },
      age: { required: false, min: 13, max: 99 },
      sex: { required: false, options: ['female', 'male', 'other', 'any'] },
      countries: { required: false, max: 80 },
      interests: { required: false, max: 120 },
      problems: { required: false, max: 140, oneOf: 'problemOrDesire' },
      desires: { required: false, max: 140, oneOf: 'problemOrDesire' },
      spending: { required: false, options: ['low', 'medium', 'high'] },
    }),
  }),

  screen: Object.freeze({
    sheetLabels: Object.freeze(['Edad', 'País', 'Qué busca', 'Cuánto puede gastar']),
    noData: 'Sin dato',
    capsuleLabels: Object.freeze({ primary: 'Principal', secondary: 'Secundaria (opcional)' }),
    pieceLabels: Object.freeze({
      age: 'Edad', sex: 'Sexo', countries: 'Países', interests: 'Intereses', problems: 'Problemas', desires: 'Deseos', spending: 'Poder adquisitivo',
    }),
    own: Object.freeze({
      labels: Object.freeze({
        name: 'Un nombre o apodo', age: 'Edad aproximada', sex: 'Sexo', countries: 'País o países', interests: 'Qué le interesa',
        problems: 'Qué problema tiene', desires: 'Qué desea lograr', spending: 'Cuánto puede gastar',
      }),
      nameHelp: 'Solo para reconocerla en la plaza. Inventado, no de una persona real.',
      sexOptions: Object.freeze({ female: 'Mujer', male: 'Hombre', other: 'Otro', any: 'Da igual' }),
      spendingOptions: Object.freeze({ low: 'Poco', medium: 'Algo', high: 'Bastante' }),
      unevaluated: 'Sin evaluar',
    }),
    waiting: 'Invitando personas a la plaza…',
    waitingSlow: 'Sigo buscando personas para tu nicho. Tarda un poco más de lo normal; puedes seguir explorando.',
    failed: 'Las personas no llegaron a la plaza.',
    capsuleButtons: Object.freeze({ remove: 'Sacar', makePrimary: 'Hacer principal' }),
    mismatchWarning: 'Esta persona no encaja del todo con tu nicho. Puedes aprobarla igual.',
    /** Ficha corta al hablar con una persona (screens/persona.js). */
    persona: Object.freeze({
      lit: 'Brilla con tu nicho',
      notLit: 'No brilla con tu nicho',
      reasonLabel: 'Por qué',
      take: 'Llevar a la cápsula',
      inCapsule: 'Ya está en tu cápsula',
      close: 'Cerrar',
      talk: 'Hablar con',
    }),
    /** Panel de la cápsula. */
    capsule: Object.freeze({
      title: 'Tu cápsula',
      lead: 'La primera persona es la principal. Puedes sumar una secundaria. Nunca más de dos.',
      empty: 'Todavía no hay nadie. Habla con las personas de la plaza y llévalas a la cápsula.',
      slotEmpty: 'Sin persona',
      approve: 'Aprobar',
      close: 'Seguir en la plaza',
      needPrimary: 'Para aprobar necesito al menos una persona principal en la cápsula.',
      notLit: 'No brilla con tu nicho',
      approved: 'Tu audiencia aprobada ahora',
      retry: 'Intentar de nuevo con la IA',
      askOther: 'Pedir personas con otra IA',
    }),
    /** Formulario de "Otra persona" (screens/persona.js). */
    ownForm: Object.freeze({
      title: 'Otra persona',
      lead: 'Cuéntame cómo es. Escribe al menos qué problema tiene o qué desea lograr.',
      submit: 'Crear persona',
      noneOption: 'Sin dato',
      errors: Object.freeze({
        tooShort: 'Escribe un poco más.',
        tooLong: 'Es un texto largo. Dilo en menos palabras.',
        range: 'Escribe una edad entre 13 y 99.',
        needProblemOrDesire: 'Escribe al menos un problema o un deseo.',
        invalid: 'Ese valor no me sirve. Elige una de las opciones.',
      }),
    }),
    /** Frases cortas de PIX en la cápsula. Su voz grabada está en pix-lines.js con la clave audience.<nombre> (2026-12-07). */
    messages: Object.freeze({
      taken: 'Lista en la cápsula.',
      takenPrimary: 'Ahora es la persona principal de tu cápsula.',
      takenSecondary: 'Va como persona secundaria.',
      full: 'La cápsula ya tiene dos personas. Saca a una para traer a otra.',
      released: 'Volvió a la plaza.',
      swapped: 'Ahora es la principal.',
      ownLimit: 'Ya creaste todas las personas propias que caben en la plaza.',
      ownCreated: 'Ya está en la plaza, como una más. Sin evaluar: eso solo lo hace la IA.',
    }),
  }),
});

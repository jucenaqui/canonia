// Datos de ejemplo fijos de la maqueta (D77). Sin IA y sin datos medidos: son orientación inventada
// para probar la jugabilidad. Ningún texto promete resultados ni dinero.

export const COMPETITION = Object.freeze({
  high: { label: 'Competencia alta' },
  medium: { label: 'Competencia media' },
  low: { label: 'Competencia baja' },
  unknown: { label: 'Competencia sin medir' },
});

/** Los tres puestos de la plaza. En la maqueta solo se puede escalar el de Fitness. */
export const STALLS = Object.freeze([
  { id: 'travel', name: 'Viajes', model: 'maquina-digitales', climb: false,
    pix: 'Viajes: interés constante y muchas cuentas.\nCartel de maqueta: esta torre aún no está construida. Prueba Fitness y wellness.' },
  { id: 'fitness', name: 'Fitness y wellness', model: 'maquina-recomendar', climb: true,
    pix: 'Fitness y wellness: mucha gente interesada y mucha competencia. Ojo: un influencer virtual no da indicaciones médicas.\nPulsa "Subir" para escalar hacia algo más tuyo.' },
  { id: 'art', name: 'Arte y fotografía', model: 'maquina-ugc', climb: false,
    pix: 'Arte y fotografía: hay espacio para un estilo propio.\nCartel de maqueta: esta torre aún no está construida. Prueba Fitness y wellness.' },
]);

export const MAIN_NICHE = Object.freeze({ name: 'Fitness y wellness', competitors: 8 });

// --- Opciones de la escalada en tandas de ejemplo (D78). Tres tandas de subnichos y, por cada subnicho,
// tres tandas de micro nichos. Los tres primeros subnichos tienen ventaja y riesgo propios en su primera
// tanda de micro nichos; las demás usan frases tipo según la competencia.
const NOTES = {
  high: { advantage: 'Es un tema que mucha gente reconoce.', risk: 'Hay muchas cuentas parecidas.', subs: 4, micros: 3 },
  medium: { advantage: 'Hay público y todavía caben estilos nuevos.', risk: 'Necesita un toque propio para distinguirse.', subs: 2, micros: 2 },
  low: { advantage: 'Pocas cuentas lo tratan.', risk: 'El público es más pequeño.', subs: 1, micros: 1 },
};
const LEVELS = ['medium', 'low', 'low', 'low', 'medium', 'high', 'low', 'high', 'medium'];

/** Micro nicho corto: "nombre|nombre público". El índice reparte la competencia. */
function micro(text, index) {
  const [name, publicName] = text.split('|');
  const competition = LEVELS[index % LEVELS.length];
  const note = NOTES[competition];
  return { name, publicName, competition, competitors: competition === 'low' ? index % 2 : note.micros, advantage: note.advantage, risk: note.risk };
}

function batches(list, offset = 0) {
  const options = list.map((text, i) => micro(text, i + offset));
  const result = [];
  for (let i = 0; i < options.length; i += 3) result.push(options.slice(i, i + 3));
  return result;
}

function sub(name, competition, advantage, risk, list) {
  return { name, competition, competitors: NOTES[competition].subs, advantage, risk, microBatches: batches(list) };
}

const FIRST_SUBS = [
  {
    name: 'Ejercicio en casa', competition: 'high', competitors: 4,
    advantage: 'Mucha gente busca rutinas sin ir al gimnasio.', risk: 'Hay muchas cuentas parecidas; cuesta distinguirse.',
    micros: [
      { name: 'Estiramientos para quien trabaja sentado', publicName: 'Muévete en tu silla', competition: 'medium', competitors: 2, advantage: 'Problema fácil de reconocer.', risk: 'No puede sonar a tratamiento médico.' },
      { name: 'Fuerza sin saltos en espacios pequeños', publicName: 'Fuerte en poco espacio', competition: 'low', competitors: 1, advantage: 'Público muy definido.', risk: 'Hay que variar para no repetirse.' },
      { name: 'Rutinas de 10 minutos para empezar', publicName: 'Diez minutos y listo', competition: 'medium', competitors: 2, advantage: 'Formato corto y claro.', risk: 'Es una promesa de formato que muchos ya usan.' },
    ],
  },
  {
    name: 'Caminar y correr desde cero', competition: 'medium', competitors: 2,
    advantage: 'Es un comienzo sencillo y cercano.', risk: 'Un personaje virtual no "corre": hay que contarlo con honestidad.',
    micros: [
      { name: 'Caminatas después del trabajo', publicName: 'Sal a caminar', competition: 'low', competitors: 1, advantage: 'Hábito fácil de empezar.', risk: 'Público más pequeño.' },
      { name: 'Primeros 5 km sin prisa', publicName: 'Mis primeros 5 km', competition: 'medium', competitors: 2, advantage: 'Meta clara para quien empieza.', risk: 'No puede dar planes médicos ni de rendimiento.' },
      { name: 'Rutas urbanas para caminar', publicName: 'Camina tu ciudad', competition: 'low', competitors: 0, advantage: 'Pocas cuentas hacen esto.', risk: 'Depende de mostrar lugares reales y verificados.' },
    ],
  },
  {
    name: 'Hábitos y descanso', competition: 'low', competitors: 1,
    advantage: 'Hay menos cuentas y un tono más tranquilo.', risk: 'Está cerca de la salud: nada de diagnósticos ni consejos médicos.',
    micros: [
      { name: 'Rutina nocturna sin pantallas', publicName: 'Noches en calma', competition: 'low', competitors: 1, advantage: 'Tema cotidiano y visual.', risk: 'Da pocas variaciones si no lo planeas.' },
      { name: 'Pausas activas en la oficina', publicName: 'Pausa y respira', competition: 'medium', competitors: 2, advantage: 'Situación que muchos viven.', risk: 'Se parece a "ejercicio en casa".' },
      { name: 'Mañanas ordenadas para estudiantes', publicName: 'Mañanas sin carreras', competition: 'low', competitors: 0, advantage: 'Público concreto.', risk: 'Interés más estacional.' },
    ],
  },
];


const MORE_MICROS = [
  ['Rutinas en casa para madres y padres sin tiempo|Muévete en familia', 'Ejercicio en casa con una silla|La silla activa', 'Calentamientos cortos antes de empezar|Calienta primero',
    'Rutinas en silencio para apartamentos|Sin ruido', 'Moverse con música en la sala|Sala en movimiento', 'Retos suaves de una semana|Siete días suaves'],
  ['Caminar con tu perro|Paseo activo', 'Caminar escuchando algo interesante|Pasos y audios', 'Volver a moverse tras una pausa larga|Volver a empezar',
    'Caminatas en grupo de barrio|Barrio que camina', 'Escaleras y cuestas con calma|Sube sin prisa', 'Salidas cortas en días de lluvia|Con paraguas'],
  ['Ordenar la tarde para dormir a horas|Tarde en orden', 'Descansos de pantalla para jóvenes|Ojos en pausa', 'Fines de semana sin agotarse|Domingo ligero',
    'Hábitos para quien trabaja de noche|Turno y descanso', 'Cuadernos para seguir hábitos|Mi cuaderno', 'Respirar y estirar al cerrar el día|Cierre suave'],
];

export const SUB_BATCHES = [
  FIRST_SUBS.map((s, i) => ({ ...s, microBatches: [s.micros, ...batches(MORE_MICROS[i], 3)] })),
  [
    sub('Yoga para principiantes', 'high', 'Tema muy visual y conocido.', 'Muchas cuentas; no sustituye una clase guiada.', [
      'Yoga en una silla|Yoga sentado', 'Yoga de 10 minutos al despertar|Despierta suave', 'Posturas básicas sin enredos|Yoga claro',
      'Yoga para quien se siente poco flexible|Tiesos bienvenidos', 'Yoga en espacios pequeños|Una esterilla basta', 'Yoga después de estudiar|Pausa de estudio',
      'Yoga en pareja o en familia|Yoga compartido', 'Palabras del yoga explicadas|Yoga en palabras', 'Yoga al aire libre en la ciudad|Parque y esterilla']),
    sub('Bailar para moverse', 'medium', 'Es alegre y se entiende en segundos.', 'La música tiene derechos de autor.', [
      'Pasos fáciles para principiantes|Primer paso', 'Baile en la sala de casa|Baila en casa', 'Bailes latinos paso a paso|Paso latino',
      'Baile para quien tiene vergüenza|Sin mirones', 'Coreografías de un minuto|Un minuto de baile', 'Bailar mientras cocinas|Cocina que baila',
      'Baile para mayores de 50|Nunca es tarde', 'Ritmos de distintas regiones|Mapa del ritmo', 'Baile en familia|Familia que baila']),
    sub('Bicicleta en la ciudad', 'low', 'Pocas cuentas y utilidad diaria.', 'Hay que hablar de seguridad con cuidado.', [
      'Ir al trabajo en bici|Al trabajo en bici', 'Volver a montar de adulto|Vuelve a pedalear', 'Cuidado básico de la bici|Bici al día',
      'Rutas tranquilas de fin de semana|Pedal sin prisa', 'Qué llevar en la mochila|Mochila lista', 'Pedalear con lluvia|Bici y lluvia',
      'Primeros recorridos en familia|Pedales en familia', 'Señales para ciclistas nuevos|Señales claras', 'Bicis de segunda mano|Segunda rodada']),
  ],
  [
    sub('Comida sencilla para gente activa', 'high', 'Se comparte mucho y entra por los ojos.', 'Nada de dietas ni consejos médicos.', [
      'Meriendas fáciles sin cocinar|Merienda lista', 'Desayunos en 10 minutos|Desayuno veloz', 'Loncheras para la oficina|Mi lonchera',
      'Recetas con pocos ingredientes|Cinco cosas', 'Cocinar para toda la semana|Domingo de ollas', 'Frutas de temporada|Fruta de ahora',
      'Cocina para estudiantes|Olla de estudiante', 'Bebidas caseras para el calor|Sorbos caseros', 'Comida de mercado local|Mercado en mesa']),
    sub('Fuerza para principiantes', 'medium', 'Hay interés por empezar bien.', 'La técnica debe revisarla alguien que sepa.', [
      'Fuerza con el propio peso|Tu peso basta', 'Primer mes en el gimnasio|Primer mes', 'Cómo se llama cada aparato|Aparatos claros',
      'Fuerza con bandas elásticas|La banda', 'Rutinas de dos días por semana|Dos días', 'Perder la pena en la sala de pesas|Pesas sin pena',
      'Fuerza para empezar después de los 40|Empiezo a los 40', 'Anotar avances sin obsesión|Libreta fuerte', 'Fuerza en el parque|Barras del parque']),
    sub('Juegos activos en familia', 'low', 'Une movimiento y tiempo compartido.', 'Con menores no se muestran rostros ni datos.', [
      'Juegos en la sala sin romper nada|Sala segura', 'Juegos de la infancia de los abuelos|Como antes', 'Juegos de parque con una pelota|Una pelota',
      'Retos activos para días de lluvia|Lluvia y juego', 'Pausas de juego entre tareas|Recreo en casa', 'Caminatas con misiones|Paseo con misión',
      'Juegos para espacios pequeños|Juego mini', 'Juegos cooperativos sin ganadores|Todos ganan', 'Juegos con material reciclado|Recicla y juega']),
  ],
];

const OWN_NOTE = { competition: 'unknown', competitors: 0, advantage: 'Es tu idea: suena a ti.', risk: 'Aún no está medida: compruébala antes de decidir.' };

/** Micro nicho escrito por el jugador. */
export function ownMicro(name) {
  return { ...OWN_NOTE, own: true, name, publicName: name.slice(0, 40) };
}

/** Subnicho escrito por el jugador: sus micro nichos de ejemplo salen de frases tipo. */
export function ownSub(name) {
  const angles = ['para empezar de cero', 'en 10 minutos', 'desde casa', 'para estudiantes', 'para quien trabaja', 'en fin de semana', 'sin equipo', 'en compañía', 'paso a paso'];
  const options = angles.map((angle) => ({ ...OWN_NOTE, name: `${name}: ${angle}`, publicName: name.slice(0, 40) }));
  return { ...OWN_NOTE, own: true, name, publicName: name.slice(0, 40), microBatches: [options.slice(0, 3), options.slice(3, 6), options.slice(6, 9)] };
}

/** Los seis vecinos del barrio. El orden de las letras es el que usa la tabla de combinaciones. */
export const NEIGHBORS = Object.freeze([
  { id: 'M', name: 'Marta', color: 0x19c6e6, model: 'visitante-a', x: -4.6, z: 4.2, problem: 'Paso el día sentada y la espalda me queda tiesa.' },
  { id: 'L', name: 'Leo', color: 0x7b5cff, model: 'visitante-b', x: 4.8, z: 3.2, problem: 'Quiero moverme, pero solo tengo mi cuarto.' },
  { id: 'R', name: 'Rosa', color: 0xe2725b, model: 'visitante-a', x: -5.2, z: -1.6, problem: 'Solo me quedan ratos de 10 minutos entre una cosa y otra.' },
  { id: 'I', name: 'Iván', color: 0x2f9e68, model: 'visitante-b', x: 5.2, z: -2.4, problem: 'Quiero salir a caminar y no sé cómo empezar.' },
  { id: 'D', name: 'Dora', color: 0xe3b04b, model: 'visitante-a', x: -0.2, z: 0.4, problem: 'Me da pena ir al gimnasio: no sé usar nada.' },
  { id: 'N', name: 'Nico', color: 0xc2417a, model: 'visitante-b', x: 0.4, z: -5.2, problem: 'Me acuesto tarde y amanezco sin ganas de moverme.' },
]);

const HOME = 'Ejercicio en casa';
const OUT = 'Caminar y correr desde cero';
const REST = 'Hábitos y descanso';
const WIDE = 'Bienestar para empezar (mezcla muy amplia)';

/** Tabla fija: vecinos elegidos -> [subnicho, micro nicho, locales rivales (1 a 5)]. Cubre las 41 mezclas. */
export const COMBOS = Object.freeze({
  M: [HOME, 'Estiramientos para quien trabaja sentado', 2],
  L: [HOME, 'Rutinas sin saltos en un cuarto pequeño', 2],
  R: [HOME, 'Rutinas de 10 minutos entre tareas', 3],
  I: [OUT, 'Primeras caminatas sin prisa', 2],
  D: [HOME, 'Primeros pasos en casa para quien evita el gimnasio', 2],
  N: [REST, 'Rutina de noche para amanecer con ganas', 1],

  ML: [HOME, 'Estirar en poco espacio sin levantarse mucho', 2],
  MR: [HOME, 'Pausas de 10 minutos para quien trabaja sentado', 1],
  MI: [WIDE, 'De la silla a la calle: moverse un poco más', 4],
  MD: [HOME, 'Estiramientos para quien nunca fue al gimnasio', 2],
  MN: [REST, 'Estirar antes de dormir tras un día sentado', 1],
  LR: [HOME, 'Rutinas cortas en un cuarto pequeño', 2],
  LI: [WIDE, 'Empezar a moverse dentro y fuera de casa', 4],
  LD: [HOME, 'Empezar en tu cuarto, sin gimnasio ni equipo', 2],
  LN: [REST, 'Moverse suave en el cuarto para descansar mejor', 1],
  RI: [OUT, 'Caminatas de 10 minutos para agendas llenas', 2],
  RD: [HOME, 'Diez minutos en casa para principiantes', 3],
  RN: [REST, 'Hábitos de 10 minutos para mañanas sin carreras', 1],
  ID: [OUT, 'Caminar como primer paso, sin gimnasio', 2],
  IN: [REST, 'Caminatas de tarde para cerrar el día', 1],
  DN: [REST, 'Hábitos suaves para quien quiere empezar sin presión', 2],

  MLR: [HOME, 'Pausas de 10 minutos en espacios pequeños para quien trabaja sentado', 1],
  MLI: [WIDE, 'Moverse más en el día, en casa o en la calle', 4],
  MLD: [HOME, 'Primeros estiramientos en casa, sin equipo', 2],
  MLN: [HOME, 'Estiramientos suaves en el cuarto antes de dormir', 2],
  MRI: [WIDE, 'Ratos activos para días ocupados', 4],
  MRD: [HOME, 'Pausas cortas para principiantes sentados', 2],
  MRN: [REST, 'Pausas y cierre del día para quien trabaja sentado', 1],
  MID: [WIDE, 'Salir de la silla poco a poco', 4],
  MIN: [WIDE, 'Moverse y descansar tras la oficina', 5],
  MDN: [REST, 'Calma y estiramiento para quien empieza', 2],
  LRI: [WIDE, 'Actividad corta donde se pueda', 4],
  LRD: [HOME, 'Diez minutos en tu cuarto para empezar sin pena', 2],
  LRN: [REST, 'Rutinas cortas de mañana y noche en el cuarto', 2],
  LID: [WIDE, 'Primeros pasos para principiantes, dentro y fuera', 4],
  LIN: [WIDE, 'Moverse y descansar: un poco de todo', 5],
  LDN: [REST, 'Cuarto tranquilo: moverse suave y dormir a horas', 2],
  RID: [OUT, 'Caminatas cortas para quien empieza con poco tiempo', 2],
  RIN: [WIDE, 'Hábitos activos para agendas llenas', 4],
  RDN: [REST, 'Pequeños hábitos para quien empieza con poco tiempo', 2],
  IDN: [OUT, 'Caminar sin presión para descansar mejor', 3],
});

/** Locales rivales posibles de la esquina (nombres inventados). Se muestran los primeros N. */
export const RIVALS = Object.freeze(['Gym Relámpago', 'Rutina Total', 'Todo Fitness', 'Club Zancada', 'Vida en Forma']);

// Distribución del Mundo 1, PIX Central (T017; D43, D44, D47).
// Una plaza central y cinco zonas en anillo, unidas por puentes que se abren al aprobar cada zona.
// Datos puros: el mundo 3D los convierte en plataformas. Medidas en metros; y es la altura de la cara superior.

import { NICHE_STALLS } from './zone-niche.js';
import { GOAL_TRAPS } from './zone-goal.js';

/**
 * Posición de cada puesto de la zona 2, en el orden de NICHE_STALLS: un arco abierto hacia la entrada (el puente del oeste),
 * del noroeste al sureste por el norte y el este, alternando dos distancias al centro para dar aire (al menos 4,2 m entre centros).
 * Dejan libres los pasillos de los puentes y el centro, y quedan a más de 1,5 m del borde de la zona.
 */
const STALL_SPOTS = [
  { x: 17.6, z: -27 }, { x: 20.9, z: -29.8 }, { x: 24.6, z: -27.6 }, { x: 28.2, z: -29.9 }, { x: 29.5, z: -25.8 },
  { x: 33.8, z: -25.6 }, { x: 34.1, z: -21.3 }, { x: 29.9, z: -20.7 }, { x: 29.2, z: -16.5 },
];
/** Centro del arco: los puestos y los dos objetos de la entrada miran hacia él. */
const ARC_CENTER = { x: 24.6, z: -23 };

/**
 * Choque del arco detector de la zona 5 (ejes del mundo, relativas al arco; mira al este), medido sobre `detector.glb` a 3,2 m de alto
 * (base de 3,4 m de ancho): el aro bajo de la base (0,2 m), la base (0,4 m: se sube sin saltar), tres escalones de la rampa que sube
 * por el este hasta el arco (0,6 a 0,78 m y baja por el oeste) y los dos pilares. El hueco entre pilares (1,5 m) queda libre.
 * Los topes van un poco bajo lo que se ve (2 cm) para que los pies no floten.
 */
const DETECTOR_SOLIDS = Object.freeze([
  ...circleStrips(1.7, 0.5).map((s) => ({ dx: s.x, dz: 0, hx: s.w / 2, hz: s.d / 2, h: 0.2 })),
  ...circleStrips(1.45, 0.5).map((s) => ({ dx: s.x, dz: 0, hx: s.w / 2, hz: s.d / 2, h: 0.4 })),
  { dx: 0.51, dz: 0, hx: 0.17, hz: 0.8, h: 0.6 }, { dx: 0, dz: 0, hx: 0.34, hz: 0.8, h: 0.78 }, { dx: -0.765, dz: 0, hx: 0.425, hz: 0.8, h: 0.52 },
  { dx: -0.26, dz: -0.96, hx: 0.3, hz: 0.2, h: 3.0 }, { dx: -0.26, dz: 0.96, hx: 0.3, hz: 0.2, h: 3.0 },
]);

/**
 * Sitio del pedestal de práctica `i` (0 a 7) de la zona 5: dos filas, la delantera (pares, z 29,2) y la trasera (impares, z 32,6), 3,4 m
 * entre pedestales y la trasera corrida 1,7 m para quedar en los huecos. Los dos últimos (6 y 7) son los ejemplos que pone el juego.
 */
export function practiceSlot(i) {
  const back = i % 2;
  return { x: Math.round((5.6 - Math.floor(i / 2) * 3.4) * 10) / 10, z: back ? 32.6 : 29.2, row: back };
}

/** Pedestal de práctica con su cartel grande (la fila trasera, más alta, para que se lea por encima de la delantera). */
export function practiceSpec(i, ids, shortText) {
  const { x, z, row } = practiceSlot(i);
  return {
    id: ids.id, kind: 'goal', ...ids, shape: 'goalPedestal', model: 'pedestal-practica', optional: true, name: shortText, short: 'Una meta para practicar: ¿aguanta o es trampa?', action: 'Tomar la meta',
    faceTo: { x: 13, z: 25 }, x, z, height: 0.9, solid: 0.5, reach: 1.3, sign: { lines: [shortText], color: 0x7b5cff, width: 1.4, y: row ? 2.5 : 1.8 },
  };
}

/**
 * Cubre un círculo con franjas estrechas para chocar con él casi exactamente: cada franja llega
 * hasta el borde del círculo, así que el personaje no se cae donde se ve suelo.
 */
export function circleStrips(radius, width, top = 0) {
  const strips = [];
  for (let x = -radius + width / 2; x < radius; x += width) {
    const inner = Math.max(Math.abs(x) - width / 2, 0);
    const half = Math.sqrt(Math.max(0, radius * radius - inner * inner));
    strips.push({ x, z: 0, w: width, d: half * 2, top });
  }
  return strips;
}

/**
 * Dron de spam (D49, subida moderada en D146). Antes: 2,1 m/s y un dron en la sala y otro en el piso base de la torre.
 * Ahora: 2,7 m/s (+29 %) y dos en cada sitio. El avatar corre a más de 5 m/s: sigue siendo fácil esquivarlos.
 * En la pelea del jefe van a 3,0 m/s (+43 % sobre el original) y se suman dos más a los de la plaza.
 */
export const DRONE = Object.freeze({ SPEED: 2.7, FIGHT_SPEED: 3.0 });

export const WORLD_1_LAYOUT = Object.freeze({
  spawn: { x: 0, y: 0, z: 6 },
  /** Hacia dónde mira la cámara al reaparecer dentro de una zona (0 = norte, π/2 = oeste): la zona 5 se ve hacia su interior, no hacia la zona 4. */
  zoneEntryYaw: { goal90Days: Math.PI / 2 },
  /**
   * Sala circular de PIX Central (D56). `w` y `d` son el cuadrado que la contiene; para chocar se usan
   * `plazaBoxes`, franjas que cubren el círculo.
   */
  plaza: { id: 'plaza', x: 0, z: 0, radius: 9.3, w: 18.6, d: 18.6, top: 0 },
  plazaBoxes: circleStrips(9.3, 0.5),
  /** Ángulos (x = sen, z = cos) por donde salen los puentes de la sala: hacia -z y hacia +z. */
  plazaExits: [Math.PI, 0],
  /**
   * Portales del borde de la sala: puertas hacia los otros distritos (D56). Miran al centro y no
   * coinciden con las salidas de los puentes. `radius` es la distancia al centro hasta el eje del arco.
   */
  plazaPortals: [
    { id: 'districtEast', angle: Math.PI / 2, radius: 8.3 },
    { id: 'districtWest', angle: -Math.PI / 2, radius: 8.3 },
  ],
  /** Ángulos de las cápsulas con influencers (a 1,6 m del borde) y de las jardineras (a 2,4 m). */
  plazaCapsules: [0.95, Math.PI - 0.95, Math.PI + 0.95, Math.PI * 2 - 0.95],
  plazaPlanters: [0.45, Math.PI - 0.45, Math.PI + 0.45, Math.PI * 2 - 0.45],
  /** Zona por la que pasea la gente de fondo de la plaza: toda la sala, a 1,5 m del borde (disco). */
  plazaWalkArea: { x0: -7.8, x1: 7.8, z0: -7.8, z1: 7.8, round: true },
  /** Gente de fondo: empieza mirando a un punto de interés y pasea al azar por `plazaWalkArea`. Alturas entre 1,65 y 1,75 m. */
  plazaVisitors: [
    { model: 'visitante-a', height: 1.68, angle: 1.25, radius: 6.0, look: { x: 8.3, z: 0 } },
    { model: 'visitante-b', height: 1.74, angle: 1.85, radius: 6.2, look: { x: 0, z: 0 } },
    { model: 'visitante-a', height: 1.65, angle: -1.25, radius: 6.0, look: { x: -8.3, z: 0 } },
    { model: 'visitante-b', height: 1.72, angle: -1.85, radius: 6.2, look: { x: 0, z: 0 } },
    { model: 'visitante-a', height: 1.7, angle: Math.PI + 0.95, radius: 5.8, look: { x: Math.sin(Math.PI + 0.95) * 7.7, z: Math.cos(Math.PI + 0.95) * 7.7 } },
  ],

  /** Modelos que la zona carga después de entrar (personas propuestas, etc.): se precargan en segundo plano antes de llegar. */
  zonePreload: { audience: ['visitante-a', 'visitante-b'] },

  /** Pantallas holográficas sobre las zonas, en su borde exterior y mirando a la zona. `y` es absoluta. */
  holoScreens: [
    { x: 0, y: 4, z: -32.2, look: { x: 0, z: -23 }, width: 4 },
    { x: 36.2, y: 4.5, z: -23, look: { x: 26, z: -23 }, width: 4 },
    { x: 36.2, y: 5, z: 1, look: { x: 26, z: 1 }, width: 4 },
    { x: 36.2, y: 5, z: 25, look: { x: 26, z: 25 }, width: 4 },
    { x: 0, y: 4.5, z: 34.2, look: { x: 0, z: 25 }, width: 4 },
  ],
  /** Cristales de borde (D58): altura y huecos (en radianes) que se dejan junto a salidas y portales. */
  rail: { height: 0.9, exitGap: 0.22, portalGap: 0.2, inset: 0.2 },
  /** Reactor holográfico en el centro de la sala (D56). */
  reactor: { x: 0, z: 0, size: 4.4 },
  /** Núcleo de PIX Central, flotando sobre la plaza. */
  core: { x: 14, y: 16, z: 0 },
  /** Una zona por pieza de F01, en el orden de la factoría. `id` coincide con el id de la pieza. */
  zones: [
    { id: 'incomeSource', x: 0, z: -23, w: 20, d: 18, top: 0.5 },
    { id: 'niche', x: 26, z: -23, w: 20, d: 18, top: 1 },
    { id: 'audience', x: 26, z: 1, w: 20, d: 18, top: 1.5 },
    { id: 'timeAvailable', x: 26, z: 25, w: 20, d: 18, top: 1.5 },
    { id: 'goal90Days', x: 0, z: 25, w: 20, d: 18, top: 1 },
  ],
  /**
   * Objetos con acción dentro de cada zona (T023). Entran por el puente del lado +z (a x = 0), así que el
   * pasillo central queda libre y los objetos van al fondo y a los lados. `kind` es 'option' (una opción de
   * la zona: su id es el de la opción en el contenido), 'other' ("Otra") o 'recommend' ("No sé, recomiéndame").
   * `height` es la altura del modelo; `solid` es el radio del choque (0 = no choca). El alcance del botón
   * de acción sale del aro de luz (ringRadius en zone-math.js), no se declara aquí.
   */
  zoneObjects: {
    incomeSource: [
      { id: 'ugc', kind: 'option', model: 'maquina-ugc', x: -8.4, z: -26.2, height: 1.9, solid: 1.0 },
      { id: 'affiliate', kind: 'option', model: 'maquina-afiliados', x: -4.4, z: -27.6, height: 2.4, solid: 0.8 },
      { id: 'digital', kind: 'option', model: 'maquina-digitales', x: 0, z: -28.2, height: 2.0, solid: 0.8 },
      { id: 'subscriptions', kind: 'option', model: 'maquina-suscripciones', x: 4.4, z: -27.6, height: 2.1, solid: 1.0 },
      { id: 'sponsorships', kind: 'option', model: 'maquina-patrocinios', x: 8.4, z: -26.2, height: 2.3, solid: 0.9 },
      { id: 'other', kind: 'other', model: 'terminal', x: -7.4, z: -19, height: 1.5, solid: 0.5 },
      { id: 'recommend', kind: 'recommend', model: 'maquina-recomendar', x: 7.4, z: -19, height: 1.8, solid: 0.8 },
    ],
    // --- Zonas con juego propio (007): objetos fijos. Las propuestas de la IA (caminos, personas, metas) las coloca el juego. ---
    // Las zonas se cruzan por los pasillos de sus puentes (4 m de ancho hasta el centro), que quedan libres; los objetos van a los lados.
    // `optional: true`: su modelo aún no existe (o puede faltar) y no retiene la pantalla de carga; mientras tanto se ve una forma simple.
    niche: [
      { id: 'other', kind: 'other', model: 'terminal', name: 'Otro nicho', short: 'Escribe tu propio nicho.', action: 'Escribir mi nicho', x: 19.2, z: -16.8, height: 1.5, solid: 0.5 },
      { id: 'recommend', kind: 'recommend', model: 'maquina-recomendar', name: 'No sé, recomiéndame', short: 'Te ayudo a elegir entre las señales que recogiste.', action: 'Pedir recomendación', x: 22.4, z: -16.4, height: 1.8, solid: 0.8 },
    ],
    audience: [
      { id: 'capsule', kind: 'capsule', model: 'capsula', name: 'Tu cápsula', short: 'Lleva aquí a la persona principal y, si quieres, a una secundaria.', action: 'Abrir la cápsula', x: 33, z: 1, height: 2.6, solid: 1.0 },
      { id: 'other', kind: 'other', model: 'terminal', name: 'Otra persona', short: 'Describe a otra persona con tus palabras.', action: 'Crear otra persona', x: 19.2, z: 7.6, height: 1.5, solid: 0.5 },
    ],
    // Zona 4 (D111, maqueta zona-tiempo.html: coordenadas de la maqueta + (26, 25)). Los tres pisos (balcones redondos) los pone el juego (time-logic.js).
    // Los pasillos de 4 m (norte, x de 24 a 28; oeste, z de 23 a 27) quedan libres: la balanza y la terminal van al fondo norte, la torre al sur.
    timeAvailable: [
      { id: 'balance', kind: 'balance', shape: 'scale', color: 0xd9b25a, name: 'Balanza', short: 'Reparte tu semana y mira cuántas horas libres te quedan.', action: 'Usar la balanza', x: 20.4, z: 20.2, height: 1.6, solid: 0.7, sign: { lines: ['Balanza', '¿No sabes cuánto tienes?'], color: 0xd9b25a, width: 2.4, y: 2.9 } },
      { id: 'tower', kind: 'tower', model: 'torre', optional: true, shape: 'cylinder', color: 0x7b5cff, noRing: true, name: 'Torre de tiempo', short: 'Sube al piso de horas que puedes sostener.', action: 'Ver los pisos', x: 28.5, z: 29.6, height: 8.5, solid: 0.8, reach: 3.1, sign: { lines: ['Torre de tiempo', 'Sube al piso que puedes sostener'], color: 0x7b5cff, width: 3.2, y: 9.3 } },
      { id: 'other', kind: 'other', model: 'terminal', name: 'Otra cantidad', short: 'Escribe tus horas a la semana.', action: 'Escribir mis horas', x: 31.6, z: 20.2, height: 1.5, solid: 0.5, sign: { lines: ['Otra cantidad', 'Escribe tus horas'], color: 0x19c6e6, width: 2.4, y: 2.7 } },
    ],
    // Zona 5 (D113, maqueta zona-meta.html: coordenadas de la maqueta + (0, 25)). Práctica al sur (ocho pedestales en dos filas: las seis
    // trampas aquí; los dos ejemplos los pone el juego según la fuente de ingreso), arco detector al fondo oeste mirando al este, "Mi meta"
    // junto al arco. Las tres metas del jugador (norte, derecha al entrar) y los carteles de grupo los pone el juego. Los pasillos de 4 m
    // (este, hacia el puente de entrada; norte, hacia la plaza) quedan libres.
    goal90Days: [
      { id: 'detector', kind: 'detector', model: 'detector', optional: true, shape: 'detector', faceTo: { x: 0, z: 25 }, color: 0x19c6e6, name: 'Detector', short: 'Cruza el arco con una meta y mira si aguanta.', action: 'Usar el detector', x: -6.5, z: 25, height: 3.2, solid: 0, solids: DETECTOR_SOLIDS, reach: 3.2, sign: { lines: ['Detector de metas', 'Crúzalo con una meta'], color: 0x19c6e6, width: 3, y: 4.5 } },
      { id: 'own', kind: 'other', model: 'terminal', name: 'Mi meta', short: 'Escribe tu propia meta.', action: 'Escribir mi meta', x: -6.5, z: 20.8, height: 1.5, solid: 0.5, sign: { lines: ['Mi meta', 'Escribe la tuya'], color: 0x19c6e6, width: 2.4, y: 2.7 } },
      ...GOAL_TRAPS.map((trap, i) => practiceSpec(i, { id: trap.id, trapId: trap.id }, trap.short)),
    ],
  },
  /**
   * Los once objetos de la zona 2 en la escalada (007, T060; D77 a D80): nueve puestos (un nicho oficial cada uno, en el orden
   * de contenido.md 2.1; fondo de izquierda a derecha y luego el frente), "Otro" y "No sé, recomiéndame". Sustituyen a los
   * objetos viejos de la zona (señales, radar y yunque), ya retirados (T066).
   * `id` del puesto = su `stallId` (el que recibe `setChosen`); `label` es el nombre corto del letrero y `name`, el oficial.
   * `optional: true`: el modelo de las máquinas no debe retener la pantalla de carga (E12); mientras tanto se ve una caja.
   */
  nicheStalls: [
    ...NICHE_STALLS.map((stall, i) => ({
      id: stall.id, kind: 'stall', stallId: stall.id, choosable: true, model: 'maquina', optional: true, shape: 'box', color: stall.color, tint: stall.color, icon: stall.icon,
      name: stall.name, label: stall.short, short: 'Un tema grande. Pulsa Subir para ver sus subnichos.', action: 'Subir',
      ...STALL_SPOTS[i], faceTo: ARC_CENTER, height: 2, solid: 0.8,
    })),
    // Aparte, juntos junto a la entrada (esquina suroeste), fuera de los pasillos de los puentes.
    { id: 'other', kind: 'other', model: 'terminal', name: 'Otro, dime cuál', short: 'Escribe tu propio nicho.', action: 'Escribir mi nicho', x: 18.6, z: -17.8, faceTo: ARC_CENTER, height: 1.5, solid: 0.5 },
    { id: 'recommend', kind: 'recommend', model: 'maquina-recomendar', name: 'No sé, recomiéndame', short: 'Te ayudo a elegir un puesto.', action: 'Pedir recomendación', x: 22, z: -16.6, faceTo: ARC_CENTER, height: 1.8, solid: 0.8 },
  ],
  /**
   * Torre de la escalada (007, T060; contenido 2.3 y contrato E9): fuera de la plataforma de la zona 2, al norte, con un hueco de
   * 7,5 m que no se cruza saltando (el salto máximo es de unos 4,75 m, y con la ayuda y el margen del borde, unos 6,4 m).
   * Lo fijo va aquí: el piso base (mismo `top` que la zona), el punto de llegada, el portal "Volver a los puestos" y los modelos
   * opcionales. Lo variable (subnichos, micro nichos, cima, carteles, competidores) lo crea y destruye el juego con `stage`.
   * Las plataformas de arriba se miden respecto al centro del piso base: `x` suma, `z` es el desplazamiento al norte (negativo).
   */
  nicheTower: {
    base: { x: 26, z: -47, w: 16, d: 15, top: 1 },
    floorHeight: 1.5,
    subs: { xs: [-4.8, 0, 4.8], z: -11.8, w: 4.1, d: 4.1 },
    micros: { dx: [-3.5, 0, 3.5], z: -17.6, w: 2.9, d: 2.9 },
    summit: { z: -23.2, w: 4.4, d: 4.4 },
    /** Dónde aparece el personaje al subir (mirando al norte, yaw 0). */
    entry: { x: 26, y: 1, z: -41.8, yaw: 0 },
    /** Portal "Volver a los puestos": el juego lo muestra y pone el botón de acción cerca de él. */
    portal: { x: 20.5, z: -43.5, reach: 1.7 },
    models: [{ name: 'visitante-a', optional: true }, { name: 'visitante-b', optional: true }, { name: 'maquina', optional: true }],
  },
  /**
   * Anexos de zona (007, E9): huellas fuera de la plataforma de una zona que cuentan como esa zona para saludar, el marcador y
   * el haz de guía. Volver de la torre por el portal no es entrar otra vez. No tienen objetos con foco; `route-math` no los incluye.
   */
  zoneAnnexes: [
    { zoneId: 'niche', x: 26, z: -55.95, w: 22, d: 34 },
  ],
  /**
   * Chispas repartidas por el mundo (T038, D48). `y` es la altura absoluta del centro: las de 0,9 m sobre el suelo
   * se recogen caminando y las de 1,9 m o más piden un salto. `requiresBridge`: solo se ve si ese puente ya está
   * abierto. El id es estable: la sesión guarda los recogidos y no reaparecen.
   */
  sparks: [
    { id: 'plaza-1', x: 3.2, z: 4, y: 0.9 },
    { id: 'plaza-2', x: 4.2, z: -3, y: 0.9 },
    { id: 'plaza-3', x: -4.2, z: 0, y: 1.9 },
    { id: 'plaza-4', x: 0, z: -7.2, y: 0.9 },
    { id: 'plaza-5', x: -2.4, z: 7, y: 0.9 },
    { id: 'plaza-6', x: -5.5, z: -7.5, y: 0.9 },
    { id: 'bridge1-1', x: 0, z: -10.8, y: 1.15 },
    { id: 'bridge1-2', x: 0, z: -12.4, y: 2.15 },
    { id: 'income-1', x: -3.5, z: -22, y: 1.4 },
    { id: 'income-2', x: 3.5, z: -22, y: 1.4 },
    { id: 'income-3', x: 0, z: -24.5, y: 2.4 },
    { id: 'income-4', x: -8.5, z: -15.5, y: 1.4 },
    { id: 'income-5', x: 8.5, z: -15.5, y: 1.4 },
    { id: 'income-6', x: -9, z: -22.5, y: 1.4 },
    { id: 'income-7', x: 9, z: -22.5, y: 1.4 },
    { id: 'income-8', x: -1.5, z: -17.5, y: 1.4 },
    { id: 'income-9', x: 1.5, z: -17.5, y: 1.4 },
    { id: 'bridge2-1', x: 13, z: -23, y: 1.65, requiresBridge: 'niche' },
    { id: 'plaza-7', x: -2.2, z: -6.2, y: 0.9 },
    { id: 'income-10', x: -6, z: -29.5, y: 1.4 },
  ],
  /**
   * Punto de celebración de cada zona (momento de luz nueva): un sitio libre en el suelo, con espacio alrededor, hacia donde viaja el
   * avatar al aprobar. `y` es la altura del suelo (por defecto, la de la zona). `face`: hacia dónde queda mirando al terminar,
   * hacia la salida o el puente siguiente (0 = +z, π/2 = +x). La cámara se pone detrás de ese rumbo, así que el avatar la mira de
   * frente con el fondo abierto (el puente de salida y el cielo), no hacia las máquinas. `annex`: el punto cuando el jugador aprueba
   * dentro del anexo de la zona (la torre de la zona 2, base: suelo del piso base, mirando al portal "Volver a los puestos").
   * Sin dato para una zona, se usa el centro de su plataforma.
   */
  celebrationSpots: {
    incomeSource: { x: 0, z: -23, face: Math.PI / 2 }, // salida al este, hacia el puente de la zona 2
    niche: { x: 24.6, z: -23, face: 0, annex: { x: 26, y: 1, z: -46, face: -1.14 } }, // centro del arco de puestos; salida al sur
    audience: { x: 26, z: 1.5, face: 0 }, // columna libre entre las personas y la cápsula; salida al sur
    timeAvailable: { x: 26, z: 25, face: -Math.PI / 2 }, // centro libre; salida al oeste
    goal90Days: { x: 3.5, z: 24, face: Math.PI }, // lado este, lejos del detector y las metas; salida al norte, a la sala
  },
  /**
   * Dron de spam (T036, D49): recorrido fijo de ida y vuelta. Va por el oeste de la sala, a 4 m del eje por el que
   * se cruza de la entrada a la salida norte, y no cierra ningún puente. `base` es la altura del dron sobre el suelo.
   */
  enemies: [
    { id: 'spam-plaza', model: 'spam', height: 1.1, base: 0.4, speed: DRONE.SPEED, pause: 0.8, path: [{ x: -4.2, z: 5.5 }, { x: -4.2, z: -5.5 }], respawnSeconds: 60,
      // D83 (ampliada): pasea al azar por TODA la plaza (disco de 8 m de radio, a 1,3 m del borde), cruce o no el eje de los puentes.
      area: { x0: -8, x1: 8, z0: -8, z1: 8, round: true } },
    // Dron del piso base de la torre (007, D49 sin cambios): recorre solo el piso base, a 0,4 m sobre su suelo (`base` es absoluta).
    { id: 'spam-niche', model: 'spam', height: 1.1, base: 1.4, speed: DRONE.SPEED, pause: 0.8, path: [{ x: 21.5, z: -49 }, { x: 30.5, z: -49 }], respawnSeconds: 60,
      // D83: pasea al azar por todo el piso base (x de 18 a 34, z de -54.5 a -39.5), a 1,2 m del borde.
      area: { x0: 19.2, x1: 32.8, z0: -53.3, z1: -40.7 } },
    // D146: un dron más en cada sitio que ya tenía uno. Empiezan lejos del avatar (la sala) y del portal y la llegada (el piso base).
    { id: 'spam-plaza-2', model: 'spam', height: 1.1, base: 0.4, speed: DRONE.SPEED, pause: 0.8, path: [{ x: 4.2, z: -5.5 }, { x: 4.2, z: 5.5 }], respawnSeconds: 60,
      area: { x0: -8, x1: 8, z0: -8, z1: 8, round: true } },
    { id: 'spam-niche-2', model: 'spam', height: 1.1, base: 1.4, speed: DRONE.SPEED, pause: 0.8, path: [{ x: 30.5, z: -43 }, { x: 21.5, z: -43 }], respawnSeconds: 60,
      area: { x0: 19.2, x1: 32.8, z0: -53.3, z1: -40.7 } },
    // D148: dos drones en cada una de las otras cuatro zonas, mismo patrón que el piso base (pasean al azar por un tramo libre de la
    // plataforma; `base` absoluta = suelo de la zona + 0,4). Nacen a más de 5 m de la llegada y del punto de celebración, y su tramo
    // deja fuera las máquinas, terminales, balanza, torre, detector y pedestales de práctica.
    // Zona 1 (suelo 0,5): franja entre las terminales (x ±7,4) y las máquinas del fondo (z -26 o menos).
    { id: 'spam-income', model: 'spam', height: 1.1, base: 0.9, speed: DRONE.SPEED, pause: 0.8, path: [{ x: -5, z: -22.5 }, { x: -5, z: -17.5 }], respawnSeconds: 60,
      area: { x0: -6, x1: 6, z0: -23.5, z1: -16.5 } },
    { id: 'spam-income-2', model: 'spam', height: 1.1, base: 0.9, speed: DRONE.SPEED, pause: 0.8, path: [{ x: 5, z: -17.5 }, { x: 5, z: -22.5 }], respawnSeconds: 60,
      area: { x0: -6, x1: 6, z0: -23.5, z1: -16.5 } },
    // Zona 3 (suelo 1,5): mitad sur de la plaza de personas, lejos de la llegada (26, -8), la cápsula (33, 1) y los sitios de las personas del norte.
    { id: 'spam-audience', model: 'spam', height: 1.1, base: 1.9, speed: DRONE.SPEED, pause: 0.8, path: [{ x: 30, z: 6.5 }, { x: 22.5, z: 6.5 }], respawnSeconds: 60,
      area: { x0: 20.5, x1: 31.5, z0: -1.5, z1: 7.5 } },
    { id: 'spam-audience-2', model: 'spam', height: 1.1, base: 1.9, speed: DRONE.SPEED, pause: 0.8, path: [{ x: 21, z: -0.5 }, { x: 30, z: -0.5 }], respawnSeconds: 60,
      area: { x0: 20.5, x1: 31.5, z0: -1.5, z1: 7.5 } },
    // Zona 4 (suelo 1,5): lado oeste, entre la balanza (z 20,2) y el fondo sur; deja fuera la torre y sus balcones (x 25 en adelante).
    { id: 'spam-time', model: 'spam', height: 1.1, base: 1.9, speed: DRONE.SPEED, pause: 0.8, path: [{ x: 19.5, z: 32 }, { x: 19.5, z: 28 }], respawnSeconds: 60,
      area: { x0: 17.8, x1: 24.4, z0: 21.8, z1: 32.8 } },
    { id: 'spam-time-2', model: 'spam', height: 1.1, base: 1.9, speed: DRONE.SPEED, pause: 0.8, path: [{ x: 23.5, z: 31 }, { x: 19, z: 31 }], respawnSeconds: 60,
      area: { x0: 17.8, x1: 24.4, z0: 21.8, z1: 32.8 } },
    // Zona 5 (suelo 1): carril central entre el detector (x -6,5), las metas propuestas (x 3 o más, norte) y los pedestales (z 29 o más).
    { id: 'spam-goal', model: 'spam', height: 1.1, base: 1.4, speed: DRONE.SPEED, pause: 0.8, path: [{ x: -2.8, z: 19.8 }, { x: -2.8, z: 23 }], respawnSeconds: 60,
      area: { x0: -3.2, x1: 1.8, z0: 19.5, z1: 27 } },
    { id: 'spam-goal-2', model: 'spam', height: 1.1, base: 1.4, speed: DRONE.SPEED, pause: 0.8, path: [{ x: -2.8, z: 26.5 }, { x: 1, z: 26.5 }], respawnSeconds: 60,
      area: { x0: -3.2, x1: 1.8, z0: 19.5, z1: 27 } },
  ],
  /**
   * Drones de spam extra de la pelea del jefe (?jefe=1, D146): se suman a los de la plaza mientras dura la pelea y se retiran al
   * vencer al jefe. Un poco más rápidos que en la sala; nacen lejos del punto de reaparición (0, 6) y pasean por toda la plaza.
   */
  bossFightDrones: [
    { id: 'spam-boss-1', model: 'spam', height: 1.1, base: 0.4, speed: DRONE.FIGHT_SPEED, pause: 0.6, path: [{ x: 5.5, z: -5.5 }, { x: -5.5, z: -5.5 }], respawnSeconds: 60,
      area: { x0: -8, x1: 8, z0: -8, z1: 8, round: true } },
    { id: 'spam-boss-2', model: 'spam', height: 1.1, base: 0.4, speed: DRONE.FIGHT_SPEED, pause: 0.6, path: [{ x: -5.5, z: 0 }, { x: 5.5, z: 0 }], respawnSeconds: 60,
      area: { x0: -8, x1: 8, z0: -8, z1: 8, round: true } },
  ],
  /** Velocidad de los drones de la plaza mientras dura la pelea del jefe (D146): los de la sala pasan de `DRONE.SPEED` a esta. */
  bossFightSpeed: DRONE.FIGHT_SPEED,
  /**
   * Puentes en orden: el primero va de la plaza a la primera zona y está abierto desde el inicio;
   * `opensAfter` es la zona que hay que aprobar para que aparezca. Miden 3,2 m de ancho y de 5 a 7 m de
   * largo, y tocan las dos orillas. El último baja de la última zona a la sala: desde la sala se sube
   * caminando (0,3 m) y desde la zona se baja.
   */
  bridges: [
    { to: 'incomeSource', opensAfter: null, x: 0, z: -11.5, w: 3.2, d: 5, top: 0.25 },
    { to: 'niche', opensAfter: 'incomeSource', x: 13, z: -23, w: 6, d: 3.2, top: 0.75 },
    { to: 'audience', opensAfter: 'niche', x: 26, z: -11, w: 3.2, d: 6, top: 1.25 },
    { to: 'timeAvailable', opensAfter: 'audience', x: 26, z: 13, w: 3.2, d: 6, top: 1.5 },
    { to: 'goal90Days', opensAfter: 'timeAvailable', x: 13, z: 25, w: 6, d: 3.2, top: 1.25 },
    { to: 'plaza', opensAfter: 'goal90Days', x: 0, z: 12.5, w: 3.2, d: 7, top: 0.3 },
  ],
});

/** Caja de colisión de un rectángulo del plano con su grosor. */
export function boxOf({ x, z, w, d, top }, thickness = 0.8) {
  return { minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, minY: top - thickness, maxY: top };
}

// --- Cristales de borde (T050/T051, D58) -------------------------------------------------------------
// Cada tramo es un segmento recto {x1, z1, x2, z2, y}. Los datos de las barandas salen de la
// distribución, así las pruebas comprueban que ninguna cierra una salida.

/** Parte un segmento en tramos de como mucho `maxLength` metros. */
export function splitSegment(x1, z1, x2, z2, y, maxLength = 3) {
  const parts = Math.max(1, Math.ceil(Math.hypot(x2 - x1, z2 - z1) / maxLength));
  const out = [];
  for (let i = 0; i < parts; i++) {
    const a = i / parts; const b = (i + 1) / parts;
    out.push({ x1: x1 + (x2 - x1) * a, z1: z1 + (z2 - z1) * a, x2: x1 + (x2 - x1) * b, z2: z1 + (z2 - z1) * b, y });
  }
  return out;
}

/** Cristal en el borde de la sala: un anillo con huecos junto a las salidas de los puentes y a los portales. */
export function plazaRailSegments(layout = WORLD_1_LAYOUT, step = 0.1) {
  const { radius, top } = layout.plaza;
  const r = radius - layout.rail.inset;
  // El hueco de cada salida mide lo mismo que el puente que sale por ella (entre las líneas de sus cristales),
  // así el cristal de la sala sigue en el del puente sin bolsillos ni esquinas donde atascarse.
  const exitHalf = (angle) => {
    const bridge = (layout.bridges ?? []).find((b) => Math.abs(Math.atan2(Math.sin(Math.atan2(b.x, b.z) - angle), Math.cos(Math.atan2(b.x, b.z) - angle))) < 0.2);
    return bridge ? Math.asin(Math.min(0.99, (Math.min(bridge.w, bridge.d) / 2 - BRIDGE_RAIL_INSET + 0.005) / r)) : layout.rail.exitGap;
  };
  const gaps = [
    ...layout.plazaExits.map((angle) => ({ angle, half: exitHalf(angle) })),
    ...layout.plazaPortals.map((p) => ({ angle: p.angle, half: layout.rail.portalGap })),
  ].map((g) => ({ ...g, angle: ((g.angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) })).sort((a, b) => a.angle - b.angle);
  const segments = [];
  for (let i = 0; i < gaps.length; i++) {
    const from = gaps[i].angle + gaps[i].half;
    let to = gaps[(i + 1) % gaps.length].angle - gaps[(i + 1) % gaps.length].half;
    if (to <= from) to += Math.PI * 2;
    const n = Math.max(1, Math.ceil((to - from) / step));
    for (let k = 0; k < n; k++) {
      const a = from + ((to - from) * k) / n; const b = from + ((to - from) * (k + 1)) / n;
      segments.push({ x1: Math.sin(a) * r, z1: Math.cos(a) * r, x2: Math.sin(b) * r, z2: Math.cos(b) * r, y: top });
    }
  }
  return segments;
}

/** Cristales a los dos lados de un puente. */
/** Distancia de la línea de cristal de un puente a su borde. */
const BRIDGE_RAIL_INSET = 0.1;

export function bridgeRailSegments(bridge, inset = BRIDGE_RAIL_INSET) {
  const { x, z, w, d, top } = bridge;
  if (d >= w) {
    return [-1, 1].flatMap((s) => splitSegment(x + s * (w / 2 - inset), z - d / 2, x + s * (w / 2 - inset), z + d / 2, top));
  }
  return [-1, 1].flatMap((s) => splitSegment(x - w / 2, z + s * (d / 2 - inset), x + w / 2, z + s * (d / 2 - inset), top));
}

/** Cristal en el contorno de una zona, con hueco donde llega un puente. */
export function zoneRailSegments(zone, bridges = WORLD_1_LAYOUT.bridges, inset = 0.2) {
  const { x, z, w, d, top } = zone;
  const x0 = x - w / 2 + inset; const x1 = x + w / 2 - inset;
  const z0 = z - d / 2 + inset; const z1 = z + d / 2 - inset;
  const sides = [
    { axis: 'x', fixed: z0, lo: x0, hi: x1, edge: z - d / 2 },
    { axis: 'x', fixed: z1, lo: x0, hi: x1, edge: z + d / 2 },
    { axis: 'z', fixed: x0, lo: z0, hi: z1, edge: x - w / 2 },
    { axis: 'z', fixed: x1, lo: z0, hi: z1, edge: x + w / 2 },
  ];
  const segments = [];
  for (const side of sides) {
    // Huecos: los puentes que tocan este lado (del ancho de su línea de cristal).
    const holes = bridges.map((b) => {
      const bMin = side.axis === 'x' ? b.z - b.d / 2 : b.x - b.w / 2;
      const bMax = side.axis === 'x' ? b.z + b.d / 2 : b.x + b.w / 2;
      if (side.edge < bMin - 0.3 || side.edge > bMax + 0.3) return null;
      const lo = side.axis === 'x' ? b.x - b.w / 2 : b.z - b.d / 2;
      const hi = side.axis === 'x' ? b.x + b.w / 2 : b.z + b.d / 2;
      return lo > side.hi || hi < side.lo ? null : [lo + BRIDGE_RAIL_INSET, hi - BRIDGE_RAIL_INSET]; // el cristal de la zona termina donde empieza el del puente
    }).filter(Boolean).sort((a, b) => a[0] - b[0]);
    let cursor = side.lo;
    for (const [lo, hi] of [...holes, [side.hi, side.hi]]) {
      if (lo > cursor + 0.05) {
        segments.push(...(side.axis === 'x' ? splitSegment(cursor, side.fixed, lo, side.fixed, top) : splitSegment(side.fixed, cursor, side.fixed, lo, top)));
      }
      cursor = Math.max(cursor, hi);
    }
  }
  return segments;
}

/**
 * Cajas de choque de un cristal (mismo formato que `boxOf`): tan altas como el cristal (0,9 m, D59), así que con
 * un salto se puede pasar por encima y caer. Un tramo recto alineado con un eje es una sola caja; uno en diagonal (el anillo de
 * la sala) se reparte en cajas pequeñas de unos 0,3 m.
 */
export function railColliderBoxes(segments, height = WORLD_1_LAYOUT.rail.height, piece = 0.3) {
  const boxes = [];
  const pad = 0.12;
  const tag = { nombre: 'una baranda', baranda: true }; // el panel de pantallas no las cuenta como objetos (no afecta al juego)
  for (const s of segments) {
    const dx = Math.abs(s.x2 - s.x1); const dz = Math.abs(s.z2 - s.z1);
    if (dx < 1e-6 || dz < 1e-6) {
      boxes.push({ minX: Math.min(s.x1, s.x2) - pad, maxX: Math.max(s.x1, s.x2) + pad, minZ: Math.min(s.z1, s.z2) - pad, maxZ: Math.max(s.z1, s.z2) + pad, minY: s.y - 1, maxY: s.y + height, ...tag });
      continue;
    }
    const parts = Math.max(1, Math.ceil(Math.hypot(dx, dz) / piece));
    for (let i = 0; i < parts; i++) {
      const t = (i + 0.5) / parts;
      const cx = s.x1 + (s.x2 - s.x1) * t; const cz = s.z1 + (s.z2 - s.z1) * t;
      boxes.push({ minX: cx - dx / parts / 2 - pad, maxX: cx + dx / parts / 2 + pad, minZ: cz - dz / parts / 2 - pad, maxZ: cz + dz / parts / 2 + pad, minY: s.y - 1, maxY: s.y + height, ...tag });
    }
  }
  return boxes;
}

/** Posición en la sala de un punto dado por ángulo y distancia al centro (x = sen, z = cos). */
export const polar = (angle, radius) => ({ x: Math.sin(angle) * radius, z: Math.cos(angle) * radius });

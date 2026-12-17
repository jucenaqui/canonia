// Índice puro de las instrucciones que se le dan a la IA, por identificador de zona/puerta o tipo de propuesta.
// Lo usa el servidor de IA (008, FR-002): la instrucción nunca viene del navegador, solo se busca aquí.
// Sin nada del navegador: solo datos del juego.

import { INCOME_ZONE } from './world-1/zone-income.js';
import { NICHE_ZONE } from './world-1/zone-niche.js';
import { AUDIENCE_ZONE } from './world-1/zone-audience.js';
import { TIME_ZONE } from './world-1/zone-time.js';
import { GOAL_ZONE } from './world-1/zone-goal.js';

/** Instrucción de la recomendación de puesto de nicho (kind `stallRecommend`). */
export const STALL_RECOMMEND_INSTRUCTION = 'Recomienda UN puesto de nicho para empezar, según lo que la persona respondió.';

const ZONES = [INCOME_ZONE, NICHE_ZONE, AUDIENCE_ZONE, TIME_ZONE, GOAL_ZONE];

/** Instrucción de cada zona o puerta (el id de la puerta es el de su zona). */
export const ZONE_INSTRUCTIONS = Object.freeze(Object.fromEntries(ZONES.map((z) => [z.zoneId, z.instruction ?? z.question])));

/** Instrucción de cada tipo de propuesta de las zonas con juego propio. */
export const KIND_INSTRUCTIONS = Object.freeze({
  nicheBatch: NICHE_ZONE.instruction ?? NICHE_ZONE.question,
  personas: AUDIENCE_ZONE.instruction ?? AUDIENCE_ZONE.question,
  goals: GOAL_ZONE.instruction ?? GOAL_ZONE.question,
  stallRecommend: STALL_RECOMMEND_INSTRUCTION,
});

/** Opciones fijas por puerta (elige solo entre ellas). Hoy ninguna zona las define. */
export const FIXED_CHOICES = Object.freeze({});

const has = (map, key) => typeof key === 'string' && Object.hasOwn(map, key);

/** Instrucción de una zona o puerta, o null si el id no existe. */
export const instructionForZone = (id) => (has(ZONE_INSTRUCTIONS, id) ? ZONE_INSTRUCTIONS[id] : null);

/** Instrucción de un tipo de propuesta, o null si no existe. */
export const instructionForKind = (kind) => (has(KIND_INSTRUCTIONS, kind) ? KIND_INSTRUCTIONS[kind] : null);

/** Opciones fijas de una puerta, o null si no tiene. */
export const fixedChoicesForGate = (id) => (has(FIXED_CHOICES, id) ? { values: [...FIXED_CHOICES[id].values] } : null);

/** Piezas del Mundo 1 que se revisan, en el orden del mundo. */
const WORLD_1_REVIEW_PIECES = ['incomeSource', 'niche', 'audience', 'timeAvailable', 'goal90Days'];

/**
 * Revisión del mundo por la IA (010), por mundo: la tarea, qué piezas se revisan y qué mide cada criterio.
 * El servidor pone todo esto por `worldId`; el navegador solo manda las piezas y los ids de los criterios.
 */
export const REVIEW_INSTRUCTIONS = Object.freeze({
  'world-1': Object.freeze({
    instruction: 'Revisa las cinco decisiones del Mundo 1 de la persona como un conjunto: ¿encajan entre sí? Señala solo lo que de verdad no encaje y reconoce lo que está sólido. Deduce además de 1 a 3 mercados y de 1 a 3 plataformas probables.',
    pieceIds: Object.freeze([...WORLD_1_REVIEW_PIECES]),
    criteria: Object.freeze({
      clarity: 'Las decisiones se entienden a la primera, sin ambigüedad.',
      incomeFit: 'La fuente de ingreso encaja con el nicho y con la audiencia.',
      audienceFit: 'La audiencia tiene un interés real en el nicho elegido.',
      contentCapacity: 'El nicho da material suficiente para publicar con regularidad.',
      differentiation: 'El nicho tiene un ángulo propio y no se confunde con muchos otros.',
      timeAndGoalCoherence: 'El objetivo a 90 días es alcanzable con el tiempo disponible.',
    }),
  }),
});

/** Revisión de un mundo, o null si el id no existe. */
export const reviewForWorld = (worldId) => (has(REVIEW_INSTRUCTIONS, worldId) ? REVIEW_INSTRUCTIONS[worldId] : null);

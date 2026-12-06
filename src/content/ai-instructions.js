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

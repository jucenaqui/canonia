// La instrucción y las opciones fijas de la IA las pone el servidor, nunca el navegador (FR-002).
// Se buscan por identificador (puerta, zona o tipo de propuesta) en el índice de datos del juego;
// lo que el navegador mande en `instruction` o `fixedChoices` se descarta.

import { instructionForZone, instructionForKind, fixedChoicesForGate, reviewForWorld } from '../../src/content/ai-instructions.js';

const GATE_OPERATIONS = ['proposeOptions', 'commentOnAnswer', 'recommend'];
const ZONE_OPERATIONS = ['explainRecommendation', 'explainOther'];

/**
 * Datos de confianza de un pedido: los del navegador con la instrucción (y las opciones fijas) del servidor.
 * Devuelve null si el id o el tipo no están en la lista blanca.
 */
export function trustedData(operation, datos) {
  if (operation === 'reviewWorld') return trustedReview(datos);
  const { instruction: _ignoredInstruction, fixedChoices: _ignoredChoices, ...rest } = datos;
  let instruction = null;
  if (GATE_OPERATIONS.includes(operation)) instruction = instructionForZone(datos.gateId);
  else if (ZONE_OPERATIONS.includes(operation)) instruction = instructionForZone(datos.zoneId);
  else if (operation === 'proposeZoneItems') instruction = instructionForKind(datos.kind);
  if (instruction === null) return null;
  const trusted = { ...rest, instruction };
  if (operation === 'proposeOptions') trusted.fixedChoices = fixedChoicesForGate(datos.gateId);
  return trusted;
}

/**
 * Revisión del mundo: del navegador solo se toman las piezas del mundo; la instrucción, los criterios y sus
 * descripciones salen del servidor por `worldId`. Una pieza que no es del mundo rechaza el pedido.
 */
function trustedReview(datos) {
  const review = reviewForWorld(datos.worldId);
  if (review === null) return null;
  const pieces = {};
  for (const [id, content] of Object.entries(datos.pieces)) {
    if (!review.pieceIds.includes(id)) return null;
    pieces[id] = content;
  }
  return {
    worldId: datos.worldId,
    instruction: review.instruction,
    criteria: Object.entries(review.criteria).map(([id, description]) => ({ id, description })),
    pieces,
    deduce: ['markets', 'platforms'],
  };
}

// IA directa con la capacidad `sample` del entorno de Claude (T040).
// Nivel rápido para opciones, comentario y recomendación; la revisión del jefe llega con T061.
// La parte común (instrucción, validación y fallos) vive en prompt-adapter.js.
// Nunca lanza: traduce cada fallo a { ok: false, reason } (contracts/puertos.md).
// "Pedir otras" no usa la memoria de respuestas, o devolvería las mismas (research R1).

import { AI_MODES, AI_REASONS } from '../../application/ports.js';
import { createPromptAdapter } from './prompt-adapter.js';

/** Traduce un error del entorno a un motivo del puerto. */
export function reasonOf(error, signal) {
  if (signal?.aborted || error?.name === 'AbortError' || error?.code === 'aborted') return AI_REASONS.CANCELLED;
  switch (error?.code) {
    case 'not_granted':
    case 'sampling_disabled':
    case 'unavailable':
      return AI_REASONS.UNAVAILABLE;
    case 'rate_limited':
      return AI_REASONS.BUSY;
    default:
      return AI_REASONS.FAILED;
  }
}

/**
 * @param {{ sample: Function }} deps La función `sample` que entrega `claude.use('sample')`.
 * @returns {import('../../application/ports.js').AiPort}
 */
export function createClaudeSampleAdapter({ sample }) {
  return createPromptAdapter({
    mode: AI_MODES.DIRECT,
    reasonOf,
    async complete({ prompt, fresh, tier, signal }) {
      const answer = await sample(prompt, { modelTier: tier, cache: !fresh, signal });
      return { ok: true, text: answer?.text };
    },
  });
}

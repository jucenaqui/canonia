// Núcleo común de los adaptadores de IA que piden texto a un modelo: arma la instrucción,
// pide el texto, lo valida y traduce cualquier fallo a { ok: false, reason } (contracts/puertos.md).
// Lo usan la IA directa de Claude y la IA del servidor; cada uno solo aporta cómo se obtiene el texto.
// Nunca lanza. "Pedir otras" no usa la memoria de respuestas, o devolvería las mismas (research R1).

import { AI_REASONS } from '../../application/ports.js';
import { OPERATIONS } from './operations.js';
import { guidePrompt, readGuideAnswer } from './guide.js';

/** Motivo por defecto de un error cualquiera. */
function defaultReasonOf(error, signal) {
  if (signal?.aborted || error?.name === 'AbortError' || error?.code === 'aborted') return AI_REASONS.CANCELLED;
  return AI_REASONS.FAILED;
}

/**
 * @typedef {object} CompleteCall
 * @property {string} operation Nombre de la operación del puerto.
 * @property {object} request Los datos del pedido tal como llegaron al puerto.
 * @property {string} prompt La instrucción armada.
 * @property {boolean} fresh Si la respuesta no debe salir de la memoria.
 * @property {string} tier
 * @property {AbortSignal} [signal]
 */

/**
 * @param {{
 *   mode: 'direct'|'guide'|'demo'|'server',
 *   complete: (call: CompleteCall) => Promise<{ ok: true, text: string } | { ok: false, reason: string }>,
 *   reasonOf?: (error: unknown, signal?: AbortSignal) => string,
 * }} deps `complete` obtiene el texto de la IA; si lanza, `reasonOf` traduce el error.
 * @returns {import('../../application/ports.js').AiPort}
 */
export function createPromptAdapter({ mode, complete, reasonOf = defaultReasonOf }) {
  /** Pide texto a la IA y lo pasa por la lectura de la operación. Cualquier fallo vuelve como motivo. */
  async function run(operation, request, { signal, fresh = false } = {}) {
    const spec = OPERATIONS[operation];
    let prompt;
    try {
      prompt = spec.build(request);
    } catch {
      return { ok: false, reason: AI_REASONS.FAILED };
    }
    try {
      if (signal?.aborted) return { ok: false, reason: AI_REASONS.CANCELLED };
      const answer = await complete({ operation, request, prompt, fresh: spec.fresh(request, fresh), tier: spec.tier, signal });
      if (signal?.aborted) return { ok: false, reason: AI_REASONS.CANCELLED };
      if (!answer?.ok) return { ok: false, reason: answer?.reason ?? AI_REASONS.FAILED };
      const result = spec.read(answer.text, request);
      return result.ok ? result : { ok: false, reason: spec.badAnswer ? AI_REASONS.BAD_ANSWER : AI_REASONS.FAILED };
    } catch (error) {
      return { ok: false, reason: reasonOf(error, signal) };
    }
  }

  return {
    mode,
    proposeOptions: (request, opts) => run('proposeOptions', request, opts),
    commentOnAnswer: (request, { signal } = {}) => run('commentOnAnswer', request, { signal }),
    recommend: (request, { signal } = {}) => run('recommend', request, { signal }),
    /** Redacta el porqué de una recomendación ya decidida por el juego (006, T022). */
    explainRecommendation: (request, { signal } = {}) => run('explainRecommendation', request, { signal }),
    /** Arma la ficha de una opción "Otra" escrita por el jugador (006, T022). */
    explainOther: (request, { signal } = {}) => run('explainOther', request, { signal }),
    /** Caminos de nicho, personas o metas de las zonas con juego propio (007). */
    proposeZoneItems: (request, opts) => run('proposeZoneItems', request, opts),
    /** Revisión del mundo por el jefe (010): solo viajan las piezas y los ids de los criterios. */
    reviewWorld: (request, { signal } = {}) => run('reviewWorld', request, { signal }),
    guidePrompt,
    readGuideAnswer,
  };
}

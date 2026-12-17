// Operaciones de IA del juego: cómo se arma la instrucción de cada una y cómo se lee su respuesta.
// Lo comparten el adaptador del navegador (prompt-adapter.js) y la función del servidor (functions/),
// para que no haya dos copias de las mismas reglas. Solo importa prompts.js y validate.js.

import { buildOptionsPrompt, buildCommentPrompt, buildRecommendPrompt, buildRecommendReasonPrompt, buildOtherSheetPrompt, buildZoneItemsPrompt, buildReviewPrompt } from './prompts.js';
import { extractJson, validateOptions, validateRecommendation, validateComment, validateRecommendReason, validateOtherSheet, validateZoneItems, validateReview } from './validate.js';

/**
 * @typedef {object} OperationSpec
 * @property {string} tier Nivel de modelo pedido.
 * @property {boolean} [badAnswer] Una respuesta que no pasa la validación vuelve como `badAnswer`.
 * @property {(request: any) => string} build Instrucción para la IA (puede lanzar si el pedido no es válido).
 * @property {(text: string, request: any) => { ok: boolean }} read Valida y limpia la respuesta.
 * @property {(request: any, fresh: boolean) => boolean} fresh Si la respuesta no debe salir de la memoria.
 */

/** @type {Readonly<Record<string, OperationSpec>>} */
export const OPERATIONS = Object.freeze({
  proposeOptions: {
    tier: 'quick',
    build: (request) => buildOptionsPrompt(request),
    read: (text, request) => validateOptions(extractJson(text, 'array'), {
      exclude: request.exclude ?? [],
      extrasWanted: request.extrasWanted ?? [],
      fixedChoices: request.fixedChoices ?? null,
    }),
    fresh: (request, fresh) => fresh || (request.exclude ?? []).length > 0,
  },
  commentOnAnswer: {
    tier: 'quick',
    build: (request) => buildCommentPrompt(request),
    read: (text) => validateComment(extractJson(text, 'object')),
    fresh: () => true,
  },
  recommend: {
    tier: 'quick',
    build: (request) => buildRecommendPrompt(request),
    read: (text, request) => validateRecommendation(extractJson(text, 'object'), request.options?.length ?? 0),
    fresh: () => false,
  },
  explainRecommendation: {
    tier: 'quick',
    build: (request) => buildRecommendReasonPrompt(request),
    read: (text) => validateRecommendReason(extractJson(text, 'object')),
    fresh: () => true,
  },
  explainOther: {
    tier: 'quick',
    build: (request) => buildOtherSheetPrompt(request),
    read: (text, request) => validateOtherSheet(extractJson(text, 'object'), (request.sheetFields ?? []).map((f) => f.id)),
    fresh: () => true,
  },
  proposeZoneItems: {
    tier: 'quick',
    badAnswer: true,
    build: (request) => buildZoneItemsPrompt(request),
    read: (text, request) => validateZoneItems(request.kind, extractJson(text, 'array'), { request, mode: 'direct' }),
    fresh: (request, fresh) => fresh,
  },
  reviewWorld: {
    tier: 'quick',
    badAnswer: true,
    build: (request) => buildReviewPrompt(request),
    read: (text, request) => validateReview(extractJson(text, 'object'), request),
    fresh: () => true,
  },
});

export const OPERATION_NAMES = Object.freeze(Object.keys(OPERATIONS));

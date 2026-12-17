// Modo guía (T085, D37, D38): arma la pregunta para copiar y lee la respuesta pegada.
// No llama a ninguna IA. Usa las mismas instrucciones y la misma validación que la IA directa,
// así que la respuesta llega a la aplicación con la misma forma (005/FR-007, FR-008).
// Cubre las opciones de una puerta y, para las zonas (006, T022), la ficha de "Otra" ('otherSheet')
// y el porqué de una recomendación ('recommendReason'). La revisión del jefe ('review') usa `validateReview` (010).

import { AI_REASONS, GUIDE_KINDS } from '../../application/ports.js';
import { buildOptionsPrompt, buildOtherSheetPrompt, buildRecommendReasonPrompt, buildZoneItemsPrompt, buildReviewPrompt, ZONE_TASKS } from './prompts.js';
import { ANSWER_PROBLEMS, extractJson, listProblem, validateOptions, validateOtherSheet, validateRecommendReason, validateReview, validateZoneItems } from './validate.js';

/** Tipos de propuesta de las zonas con juego propio (007): una sola fuente, `GUIDE_KINDS`. */
const ZONE_ITEM_KINDS = [GUIDE_KINDS.NICHE_BATCH, GUIDE_KINDS.PERSONAS, GUIDE_KINDS.GOALS];

/**
 * @param {'options'|'review'|'otherSheet'|'recommendReason'} kind
 * @param {object} request
 * @returns {{ ok: true, text: string } | { ok: false, reason: 'failed' }}
 */
export function guidePrompt(kind, request) {
  try {
    if (kind === GUIDE_KINDS.OPTIONS) return { ok: true, text: buildOptionsPrompt(request, { forGuide: true }) };
    if (kind === GUIDE_KINDS.REVIEW) return { ok: true, text: buildReviewPrompt(request, { forGuide: true }) };
    if (kind === ZONE_TASKS.OTHER_SHEET) return { ok: true, text: buildOtherSheetPrompt(request, { forGuide: true }) };
    if (kind === ZONE_TASKS.RECOMMEND_REASON) return { ok: true, text: buildRecommendReasonPrompt(request, { forGuide: true }) };
    if (ZONE_ITEM_KINDS.includes(kind)) return { ok: true, text: buildZoneItemsPrompt({ ...request, kind }, { forGuide: true }) };
  } catch {
    // Petición mal formada: se trata como fallo, sin lanzar.
  }
  return { ok: false, reason: AI_REASONS.FAILED };
}

/** Largo máximo de la respuesta pegada que se lee (B5). */
export const MAX_PASTED = 20000;

/**
 * Un rechazo es `{ ok: false, reason: 'badAnswer', detail }`; `detail` (`ANSWER_PROBLEMS`) dice si no
 * había un bloque legible, si faltaban campos o si venían pocas opciones.
 * @param {'options'|'review'|'otherSheet'|'recommendReason'|'nicheBatch'|'personas'|'goals'} kind
 * @param {object} request La misma petición con la que se armó la pregunta.
 * @param {unknown} rawText Lo que pegó el jugador.
 */
export function readGuideAnswer(kind, request, rawTextIn) {
  const rawText = typeof rawTextIn === 'string' ? rawTextIn.slice(0, MAX_PASTED) : rawTextIn;
  const bad = (detail) => ({ ok: false, reason: AI_REASONS.BAD_ANSWER, ...(detail ? { detail } : {}) });
  try {
    if (kind === ZONE_TASKS.OTHER_SHEET || kind === ZONE_TASKS.RECOMMEND_REASON) {
      const value = extractJson(rawText, 'object');
      if (value === null) return bad(ANSWER_PROBLEMS.NO_JSON);
      const result = kind === ZONE_TASKS.OTHER_SHEET
        ? validateOtherSheet(value, (request.sheetFields ?? []).map((f) => f.id))
        : validateRecommendReason(value);
      return result.ok ? result : bad(ANSWER_PROBLEMS.MISSING_FIELDS);
    }
    if (kind === GUIDE_KINDS.REVIEW) {
      const value = extractJson(rawText, 'object');
      if (value === null) return bad(ANSWER_PROBLEMS.NO_JSON);
      const result = validateReview(value, request);
      return result.ok ? result : bad(ANSWER_PROBLEMS.MISSING_FIELDS);
    }
    const isZone = ZONE_ITEM_KINDS.includes(kind);
    if (!isZone && kind !== GUIDE_KINDS.OPTIONS) return bad();
    const value = extractJson(rawText, 'array');
    if (value === null) return bad(ANSWER_PROBLEMS.NO_JSON);
    const rules = {
      exclude: request.exclude ?? [],
      extrasWanted: request.extrasWanted ?? [],
      fixedChoices: request.fixedChoices ?? null,
    };
    const zoneRules = { request, mode: 'guide' };
    const result = isZone ? validateZoneItems(kind, value, zoneRules) : validateOptions(value, rules);
    return result.ok ? result : bad(listProblem(kind, value, isZone ? zoneRules : rules));
  } catch {
    return bad();
  }
}

// IA del servidor (008): el navegador le manda al servidor de Canonia el nombre de la operación y sus datos,
// nunca un texto para la IA. El servidor arma la instrucción y devuelve el texto; aquí se valida como siempre.
// Nunca lanza: traduce cada fallo a { ok: false, reason } (contracts/puertos.md).

import { AI_MODES, AI_REASONS } from '../../application/ports.js';
import { createPromptAdapter } from './prompt-adapter.js';

export const SERVER_AI_ENDPOINT = '/api/ia';
export const SERVER_AI_TIMEOUT_MS = 45000; // el servidor prueba hasta 3 modelos de 12 s: con 30 s el navegador se rendía antes que él

/** Número al azar que identifica al jugador ante el servidor, sin datos personales. */
export function newPlayerId() {
  const bytes = new Uint8Array(16);
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Motivo del puerto para el `motivo` que devuelve el servidor (`rejected` cuenta como `failed`). */
export function reasonFromServer(motivo) {
  switch (motivo) {
    case 'unavailable': return AI_REASONS.UNAVAILABLE;
    case 'busy': return AI_REASONS.BUSY;
    default: return AI_REASONS.FAILED;
  }
}

/**
 * @param {{ fetchFn?: typeof fetch, endpoint?: string, playerId?: string, timeoutMs?: number }} [deps]
 * @returns {import('../../application/ports.js').AiPort}
 */
export function createServerAiAdapter({ fetchFn = globalThis.fetch?.bind(globalThis), endpoint = SERVER_AI_ENDPOINT, playerId = newPlayerId(), timeoutMs = SERVER_AI_TIMEOUT_MS } = {}) {
  /** Qué viaja al servidor: de la revisión, solo piezas e ids de criterios; la instrucción y las descripciones las pone él (FR-034, FR-038). */
  function bodyDataOf(operation, request) {
    if (operation !== 'reviewWorld') return request;
    return {
      worldId: request?.worldId,
      criteria: (request?.criteria ?? []).map((c) => ({ id: c?.id })),
      pieces: request?.pieces ?? {},
      deduce: request?.deduce ?? [],
    };
  }

  async function complete({ operation, request, fresh, signal }) {
    if (typeof fetchFn !== 'function') return { ok: false, reason: AI_REASONS.UNAVAILABLE };
    const controller = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => { timedOut = true; controller.abort(); }, timeoutMs);
    const onAbort = () => controller.abort();
    signal?.addEventListener?.('abort', onAbort, { once: true });
    try {
      const response = await fetchFn(endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ operacion: operation, datos: bodyDataOf(operation, request), nueva: Boolean(fresh), jugador: playerId }),
        signal: controller.signal,
      });
      let body = null;
      try { body = await response.json(); } catch { body = null; }
      if (body?.ok === true && typeof body.texto === 'string') return { ok: true, text: body.texto };
      if (body && body.ok === false) return { ok: false, reason: reasonFromServer(body.motivo) };
      return { ok: false, reason: response?.status === 429 ? AI_REASONS.BUSY : AI_REASONS.FAILED };
    } catch (error) {
      if (signal?.aborted) return { ok: false, reason: AI_REASONS.CANCELLED };
      if (timedOut) return { ok: false, reason: AI_REASONS.FAILED };
      return { ok: false, reason: AI_REASONS.UNAVAILABLE }; // Sin conexión con el servidor.
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener?.('abort', onAbort);
    }
  }

  return createPromptAdapter({ mode: AI_MODES.SERVER, complete });
}

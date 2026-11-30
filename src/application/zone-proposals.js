// Propuestas de las zonas con juego propio (007, T008): pedirlas a la IA (o al modo guía), validarlas,
// ponerles id, guardarlas con lo que las originó (`basedOn`) y reutilizarlas al volver (FR-054).
//
// Reglas que cumple este archivo:
// - NUNCA aprueba nada: no llama a `inventory.approve`. Solo muestra propuestas (`showProposals`)
//   o avisa de que no se pudieron obtener (`proposalsFailed`).
// - NUNCA reintenta una llamada a la IA por su cuenta: el reintento lo pide el jugador, llamando de
//   nuevo con `{ fresh: true }`. `canRetry` dice si el reintento tiene sentido (`badAnswer` o `failed`).
// - Los ids (`p1`, `p2`…) los pone la aplicación; la IA no es fuente de ids (contrato, A6).
// - La petición lleva solo piezas aprobadas, nombres de señales y lo del juego como datos.
//   Nunca bloques de la balanza ni nada que no deba salir.
// - La IA y los adaptadores nunca lanzan: sus fallos vuelven como motivo. Aquí se traduce todo a un
//   resultado, sin excepciones hacia la presentación.

import { PIECE_STATUS } from '../domain/piece.js';
import { AI_MODES, AI_REASONS } from './ports.js';
import { WORLD3D_COMMANDS } from './events.js';
import { ZONE_RULES, rulesOf, nicheList } from './zones/index.js';
import { cleanItems, normalizeInput, sameBasis, sameMap } from './proposal-shape.js';

const RETRYABLE = new Set([AI_REASONS.BAD_ANSWER, AI_REASONS.FAILED]);
const MAX_PASTED = 20000;

export const isPlayedZone = (zone) => zone?.zoneKind === 'played';

/** Ids de las piezas que la zona necesita: `proposalPieces`, o sus dependencias (directas e indirectas). */
export function proposalPieceIds(session, zone, gate) {
  if (Array.isArray(zone.proposalPieces)) return zone.proposalPieces.filter((id) => id !== gate.pieceId);
  const ids = new Set();
  const visit = (pieceId) => {
    for (const dependency of session.inventory.get(pieceId).dependsOn) {
      if (!ids.has(dependency)) { ids.add(dependency); visit(dependency); }
    }
  };
  visit(gate.pieceId);
  return [...ids];
}

const hasContent = (piece) => piece.content !== null && piece.status !== PIECE_STATUS.PENDING;

/** `{ [pieceId]: content }` de lo aprobado que la zona necesita: es lo que se guarda en `basedOn.pieces`. */
export function piecesBasis(session, zone, gate) {
  const result = {};
  for (const id of proposalPieceIds(session, zone, gate)) {
    const piece = session.inventory.get(id);
    if (hasContent(piece)) result[id] = piece.content;
  }
  return result;
}

/** Propuestas guardadas que siguen vigentes (misma clase y mismas piezas de origen), o null. */
export function currentProposals(session, zone, gate) {
  const saved = session.world3d.zoneProposals?.[zone.zoneId];
  if (!saved || saved.kind !== zone.proposalKind) return null;
  return sameMap(saved.basedOn.pieces, piecesBasis(session, zone, gate)) ? saved : null;
}

/** Contexto que reciben las reglas de la zona (ver `zones/index.js`). */
export function zoneContext(session, zone, gate) {
  const pieces = {};
  for (const piece of session.inventory.piecesOfWorld(gate.worldId)) {
    if (piece.id !== gate.pieceId && hasContent(piece)) pieces[piece.id] = { content: piece.content, extras: { ...piece.extras }, status: piece.status };
  }
  const saved = currentProposals(session, zone, gate);
  return {
    zone,
    rulesData: zone.rulesData ?? {},
    pieces,
    proposals: saved ? saved.items.map((item) => ({ ...item })) : [],
    input: saved ? { ...saved.basedOn.input } : {},
    signals: [...session.world3d.signals],
  };
}

/** Nombres (no ids) de los nichos recogidos, según los datos de la zona del nicho. */
function signalNames(session, zoneContent) {
  const names = new Map();
  for (const zone of Object.values(zoneContent)) {
    for (const niche of nicheList(zone.rulesData)) names.set(niche.id, niche.name);
  }
  return session.world3d.signals.map((id) => names.get(id)).filter((name) => typeof name === 'string' && name);
}

/**
 * @param {object} deps
 * @param {import('./game-session.js').GameSession} deps.session
 * @param {Record<string, object>} deps.zoneContent
 * @param {ReturnType<import('./events.js').createEventBus>} deps.events
 * @param {Record<string, object>} [deps.rules] Registro de reglas por id (por defecto, el de `zones/index.js`).
 */
export function createZoneProposals({ session, zoneContent, events, rules = ZONE_RULES }) {
  /** @type {Map<string, AbortController>} */
  const inFlight = new Map();

  function lookup(zoneId) {
    const zone = zoneContent[zoneId];
    const gate = session.gates.get(zoneId);
    return zone && gate ? { zone, gate } : null;
  }

  function aiCan(operation) {
    return session.aiMode !== AI_MODES.GUIDE && typeof session.ai?.[operation] === 'function';
  }

  const canGuide = () => typeof session.ai?.guidePrompt === 'function' && typeof session.ai?.readGuideAnswer === 'function';

  function buildRequest({ zone, gate }, basis) {
    return {
      kind: zone.proposalKind,
      worldId: gate.worldId,
      instruction: zone.instruction,
      pieces: { ...basis.pieces },
      signals: signalNames(session, zoneContent),
      input: { ...basis.input },
    };
  }

  function finalize(zone, items) {
    return items.map((item, index) => ({ ...item, id: `p${index + 1}` }));
  }

  function showItems(zoneId, items, fromCache) {
    events.emit(WORLD3D_COMMANDS.SHOW_PROPOSALS, { zoneId, items: items.map((item) => ({ ...item })), fromCache });
  }

  /** Respaldo del contenido (por ejemplo, las metas de respaldo): se muestra sin guardarse como respuesta de la IA. */
  function fallbackOf(found, basis) {
    const zoneRules = rulesOf(found.zone, rules);
    if (typeof zoneRules?.fallbackItems !== 'function') return null;
    try {
      const items = cleanItems(zoneRules.fallbackItems(zoneContext(session, found.zone, found.gate), basis.input));
      return items ? finalize(found.zone, items) : null;
    } catch {
      return null;
    }
  }

  /** Valida lo que llegó (de la IA o pegado), deja que las reglas lo filtren, pone ids, guarda y muestra. */
  async function accept(found, basis, rawItems) {
    const { zone } = found;
    let items = cleanItems(rawItems);
    if (!items) return null;
    const zoneRules = rulesOf(zone, rules);
    if (typeof zoneRules?.refineProposals === 'function') {
      try {
        items = cleanItems(zoneRules.refineProposals(zoneContext(session, zone, found.gate), items.map((item) => ({ ...item })), basis.input));
      } catch {
        items = null;
      }
      if (!items) return null;
    }
    const finalItems = finalize(zone, items);
    session.world3d.zoneProposals[zone.zoneId] = { kind: zone.proposalKind, items: finalItems, basedOn: { pieces: { ...basis.pieces }, input: { ...basis.input } } };
    const save = await session.saveNow();
    showItems(zone.zoneId, finalItems, false);
    return { items: finalItems, save };
  }

  /** Cierra un intento sin propuestas: respaldo si lo hay; si no, avisa para que PIX explique y ofrezca salidas. */
  function unsuccessful(found, basis, reason, { announce = true, ...extra } = {}) {
    const fallback = fallbackOf(found, basis);
    if (fallback) {
      showItems(found.zone.zoneId, fallback, false);
      // `fallbackReason` dice por qué se usó el respaldo (la vista lo explica o abre el modo guía).
      return { ok: true, items: fallback, fromCache: false, fromFallback: true, fallbackReason: reason, ...extra };
    }
    const result = { ok: false, reason, canGuide: canGuide(), canOwn: true, canRetry: RETRYABLE.has(reason), ...extra };
    if (announce) {
      events.emit(WORLD3D_COMMANDS.PROPOSALS_FAILED, { zoneId: found.zone.zoneId, reason, canGuide: result.canGuide, canOwn: true, canRetry: result.canRetry });
    }
    return result;
  }

  return {
    /**
     * Pide (o recupera) las propuestas de una zona. Una sola llamada a la IA por pedido; el reintento
     * lo hace el jugador con `{ fresh: true }`.
     * @param {string} zoneId
     * @param {Record<string, string>} [input] Lo del juego (tema del yunque, respuesta de "Recomiéndame").
     * @param {{ fresh?: boolean }} [options]
     * @returns {Promise<
     *   { ok: true, items: object[], fromCache: boolean, fromFallback: boolean, guide?: object, switchedToGuide?: true }
     *   | { ok: false, reason: string, canGuide: boolean, canOwn: boolean, canRetry: boolean, guide?: object, switchedToGuide?: true }>}
     */
    async requestProposals(zoneId, input = {}, { fresh = false } = {}) {
      const found = lookup(zoneId);
      if (!found) return { ok: false, reason: 'unknownZone' };
      const { zone, gate } = found;
      if (!isPlayedZone(zone) || !zone.proposalKind) return { ok: false, reason: 'noProposals' };

      const basis = { pieces: piecesBasis(session, zone, gate), input: normalizeInput(input) };
      if (!fresh) {
        const saved = session.world3d.zoneProposals[zoneId];
        if (saved && saved.kind === zone.proposalKind && sameBasis(saved.basedOn, basis)) {
          showItems(zoneId, saved.items, true);
          return { ok: true, items: saved.items.map((item) => ({ ...item })), fromCache: true, fromFallback: false };
        }
      }

      const request = buildRequest(found, basis);
      const guide = canGuide() ? { kind: zone.proposalKind, request } : undefined;
      const guideExtra = guide ? { guide } : {};

      if (session.aiMode === AI_MODES.GUIDE) {
        return unsuccessful(found, basis, 'guideMode', { ...guideExtra, announce: false });
      }
      if (!aiCan('proposeZoneItems')) {
        return unsuccessful(found, basis, AI_REASONS.UNAVAILABLE, guideExtra);
      }

      const key = `${zoneId}:proposals`;
      inFlight.get(key)?.abort();
      const controller = new AbortController();
      inFlight.set(key, controller);
      let result;
      try {
        result = await session.ai.proposeZoneItems(request, { signal: controller.signal, fresh });
      } catch {
        result = { ok: false, reason: AI_REASONS.FAILED };
      }
      if (inFlight.get(key) === controller) inFlight.delete(key);
      if (controller.signal.aborted) return { ok: false, reason: AI_REASONS.CANCELLED };
      result = result ?? { ok: false, reason: AI_REASONS.FAILED };

      if (result.ok) {
        const accepted = await accept(found, basis, result.items);
        if (accepted) return { ok: true, items: accepted.items.map((item) => ({ ...item })), fromCache: false, fromFallback: false };
        return unsuccessful(found, basis, AI_REASONS.BAD_ANSWER, guideExtra);
      }
      if (result.reason === AI_REASONS.CANCELLED) return { ok: false, reason: AI_REASONS.CANCELLED };
      if (result.reason === AI_REASONS.UNAVAILABLE) {
        // Si la IA directa no está disponible, el resto de la partida sigue en modo guía (005/FR-006).
        session.aiMode = AI_MODES.GUIDE;
        return unsuccessful(found, basis, AI_REASONS.UNAVAILABLE, { ...guideExtra, switchedToGuide: true });
      }
      return unsuccessful(found, basis, typeof result.reason === 'string' ? result.reason : AI_REASONS.FAILED, guideExtra);
    },

    /**
     * Lee lo que el jugador pegó del modo guía. Lo inválido se descarta sin mostrarse ni guardarse.
     * @returns {Promise<{ ok: true, items: object[], fromCache: false, fromFallback: false } | { ok: false, reason: string, canGuide: boolean, canOwn: boolean, canRetry: boolean }>}
     */
    async readProposalsGuideAnswer(zoneId, input, rawText) {
      const found = lookup(zoneId);
      if (!found) return { ok: false, reason: 'unknownZone' };
      const { zone, gate } = found;
      if (!isPlayedZone(zone) || !zone.proposalKind) return { ok: false, reason: 'noProposals' };
      const bad = { ok: false, reason: AI_REASONS.BAD_ANSWER, canGuide: canGuide(), canOwn: true, canRetry: true };
      if (typeof session.ai?.readGuideAnswer !== 'function') return bad;
      const basis = { pieces: piecesBasis(session, zone, gate), input: normalizeInput(input) };
      let read;
      try {
        read = session.ai.readGuideAnswer(zone.proposalKind, buildRequest(found, basis), typeof rawText === 'string' ? rawText.slice(0, MAX_PASTED) : rawText);
      } catch {
        return bad;
      }
      if (!read?.ok || !Array.isArray(read.items)) return read?.detail ? { ...bad, detail: read.detail } : bad;
      const accepted = await accept(found, basis, read.items);
      if (!accepted) return bad;
      return { ok: true, items: accepted.items.map((item) => ({ ...item })), fromCache: false, fromFallback: false };
    },

    /** Cancela lo que esté en curso de una zona. */
    cancel(zoneId) {
      for (const key of [...inFlight.keys()]) {
        if (key.startsWith(`${zoneId}:`)) { inFlight.get(key).abort(); inFlight.delete(key); }
      }
    },

    /** Cancela todo lo que esté en curso. */
    dispose() {
      for (const controller of inFlight.values()) controller.abort();
      inFlight.clear();
    },
  };
}

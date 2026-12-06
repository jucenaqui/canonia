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
import { AI_MODES, AI_REASONS, GUIDE_KINDS, AI_ITEM_KINDS } from './ports.js';
import { WORLD3D_COMMANDS } from './events.js';
import { ZONE_RULES, rulesOf } from './zones/index.js';
import {
  MAX_BATCHES_PER_DECK, BATCH_SIZE, NICHE_RECOMMEND_ANSWERS, describeDeck, excludeNames, fallbackBatch, refineBatch, stallsOf, ownSeedText,
  recommendStall as recommendStallRule,
} from './zones/niche-rules.js';
import { cleanItems, normalizeInput, sameBasis, sameMap } from './proposal-shape.js';

const RETRYABLE = new Set([AI_REASONS.BAD_ANSWER, AI_REASONS.FAILED]);
const MAX_PASTED = 20000;
const GUIDE_MAX_OPTIONS = 9;
export const STALL_INSTRUCTION = 'Recomienda UN puesto de nicho para empezar, según lo que la persona respondió.';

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
  if (!saved || saved.kind !== zone.proposalKind || saved.kind === GUIDE_KINDS.NICHE_BATCH) return null;
  return sameMap(saved.basedOn.pieces, piecesBasis(session, zone, gate)) ? saved : null;
}

/** Piezas que alimentan la escalada: solo la fuente de ingreso aprobada (D80). */
export function climbPieces(session, zone, gate) {
  const all = piecesBasis(session, zone, gate);
  return typeof all.incomeSource === 'string' ? { incomeSource: all.incomeSource } : {};
}

/** Bloque vivo de la escalada (`world3d.zoneProposals`) si sigue valiendo (misma fuente de ingreso), o null. */
export function currentClimb(session, zone, gate) {
  const saved = session.world3d.zoneProposals?.[zone.zoneId];
  if (!saved || saved.kind !== GUIDE_KINDS.NICHE_BATCH) return null;
  return sameMap(saved.basedOn.pieces, climbPieces(session, zone, gate)) ? saved : null;
}

/** Contexto que reciben las reglas de la zona (ver `zones/index.js`). */
export function zoneContext(session, zone, gate) {
  const pieces = {};
  for (const piece of session.inventory.piecesOfWorld(gate.worldId)) {
    if (piece.id !== gate.pieceId && hasContent(piece)) pieces[piece.id] = { content: piece.content, extras: { ...piece.extras }, status: piece.status };
  }
  const saved = currentProposals(session, zone, gate);
  const climb = currentClimb(session, zone, gate);
  return {
    zone,
    rulesData: zone.rulesData ?? {},
    pieces,
    proposals: saved ? saved.items.map((item) => ({ ...item })) : [],
    input: saved ? { ...saved.basedOn.input } : {},
    climb: climb ? structuredClone(climb) : null,
  };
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

  // --- Escalada de la especialidad (D77 a D80) ---------------------------------------------------------

  const NICHE_RETRYABLE = RETRYABLE;

  /** La zona de la escalada: la primera zona jugada con las reglas del nicho. */
  function nicheFound() {
    const zone = Object.values(zoneContent).find((z) => z?.rules === 'niche' && isPlayedZone(z));
    return zone ? lookup(zone.zoneId) : null;
  }

  const rulesDataOf = (found) => found.zone.rulesData ?? {};
  const withId = (stall, id) => ({ id, ...stall.items[id] });

  function climbFailure(found, reason, extra = {}) {
    const result = { ok: false, reason, canGuide: canGuide(), canOwn: true, canRetry: NICHE_RETRYABLE.has(reason), ...extra };
    if (reason !== 'guideMode' && reason !== AI_REASONS.CANCELLED) {
      events.emit(WORLD3D_COMMANDS.PROPOSALS_FAILED, { zoneId: found.zone.zoneId, reason, canGuide: result.canGuide, canOwn: true, canRetry: result.canRetry });
    }
    return result;
  }

  function buildNicheRequest(found, pieces, d, count) {
    return {
      kind: GUIDE_KINDS.NICHE_BATCH,
      worldId: found.gate.worldId,
      instruction: found.zone.instruction,
      pieces: { ...pieces },
      input: {
        level: d.level,
        mainNiche: d.mainNiche,
        ...(d.level === 'micro' ? { subNiche: d.subNiche } : {}),
        exclude: excludeNames(d.stallBlock, d.deckKey, d.written),
        count,
      },
    };
  }

  /** Escribe las tandas nuevas en el bloque vivo (lo crea o lo sustituye si la fuente de ingreso cambió). Síncrono. */
  function storeBatches(found, pieces, d, batches) {
    const { zone } = found;
    const block = currentClimb(session, zone, found.gate)
      ?? { kind: GUIDE_KINDS.NICHE_BATCH, basedOn: { pieces: { ...pieces }, input: {} }, current: d.stallId, stalls: {} };
    if (d.stallId === 'other') {
      if (block.ownMain !== d.ownMain) delete block.stalls.other;
      block.ownMain = d.ownMain;
    }
    block.stalls[d.stallId] ??= { items: {}, decks: {} };
    const stall = block.stalls[d.stallId];
    if (d.newOwnSub) (stall.ownSubs ??= {})[d.ownN] = d.newOwnSub;
    for (const batch of batches) for (const { id, ...rest } of batch) stall.items[id] = rest;
    stall.decks[d.deckKey] = [...(stall.decks[d.deckKey] ?? []), ...batches.map((batch) => batch.map((item) => item.id))];
    block.current = d.stallId;
    session.world3d.zoneProposals[zone.zoneId] = block;
    return stall;
  }

  function batchResult(d, stall, firstNew, extra = {}) {
    const deck = stall.decks[d.deckKey];
    return {
      ok: true, deckKey: d.deckKey, batch: deck[firstNew].map((id) => withId(stall, id)), batchIndex: firstNew, total: deck.length,
      exhausted: false, fromCache: false, fromFallback: false, ...extra,
    };
  }

  const exhaustedResult = (d, have) => ({
    ok: true, deckKey: d.deckKey, batch: null, batchIndex: have.length - 1, total: have.length, exhausted: true, fromCache: true, fromFallback: false,
  });

  /** Guarda lo nuevo y devuelve la primera tanda agregada. */
  async function commitBatches(found, pieces, d, batches, extra) {
    const stall = storeBatches(found, pieces, d, batches);
    const firstNew = stall.decks[d.deckKey].length - batches.length;
    await session.saveNow();
    return batchResult(d, stall, firstNew, extra);
  }

  /** Completa hasta BATCH_SIZE una tanda corta con temas de respaldo que no se repitan (modifica `batch`). */
  function topUpBatch(found, d, batch) {
    if (batch.length >= BATCH_SIZE) return;
    const seen = [...excludeNames(d.stallBlock, d.deckKey, d.written), ...batch.map((item) => item.name)];
    const raw = fallbackBatch(rulesDataOf(found), { stallId: d.stallId, level: d.level, subName: d.subNiche, seen });
    if (!raw) return;
    const usedIds = [...Object.keys(d.stallBlock?.items ?? {}), ...batch.map((item) => item.id)];
    const extra = refineBatch({ items: raw.slice(0, BATCH_SIZE - batch.length), level: d.level, deckKey: d.deckKey, seen, usedIds, room: 1, source: 'fallback' })[0];
    if (extra) batch.push(...extra.map((item) => ({ ...item, recommended: false })));
  }

  /** Siguiente tanda de respaldo del contenido, guardada en el mazo (`source: 'fallback'`); null si no queda. */
  async function climbFallback(found, pieces, deck, reason, extra = {}) {
    const d = describeDeck(rulesDataOf(found), currentClimb(session, found.zone, found.gate), deck);
    if (!d.ok) return null;
    const have = d.stallBlock?.decks?.[d.deckKey] ?? [];
    if (have.length >= MAX_BATCHES_PER_DECK) return null;
    const seen = excludeNames(d.stallBlock, d.deckKey, d.written);
    const raw = fallbackBatch(rulesDataOf(found), { stallId: d.stallId, level: d.level, subName: d.subNiche, seen });
    if (!raw) return null;
    const batches = refineBatch({ items: raw, level: d.level, deckKey: d.deckKey, seen, usedIds: Object.keys(d.stallBlock?.items ?? {}), room: 1, source: 'fallback' });
    if (batches.length === 0) return null;
    return commitBatches(found, pieces, d, batches, { fromFallback: true, fallbackReason: reason, ...extra });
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
      if (zone.proposalKind === GUIDE_KINDS.NICHE_BATCH) return { ok: false, reason: 'useNicheBatch' };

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
      if (zone.proposalKind === GUIDE_KINDS.NICHE_BATCH) return { ok: false, reason: 'useNicheBatch' };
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

    /**
     * Escalada de la especialidad: pide (o recupera) una tanda de subnichos o micro nichos de un piso.
     * `deck = { stallId, ownMain?, level: 'sub'|'micro', parentId?, parentOwn?, written? }`. Una sola petición
     * en curso: la nueva cancela la anterior. Nunca aprueba ni reintenta sola (el reintento lo pide el jugador).
     */
    async requestNicheBatch(deck, { fresh = false } = {}) {
      const found = nicheFound();
      if (!found) return { ok: false, reason: 'unknownZone' };
      const pieces = climbPieces(session, found.zone, found.gate);
      const d = describeDeck(rulesDataOf(found), currentClimb(session, found.zone, found.gate), deck);
      if (!d.ok) return { ok: false, reason: 'invalidDeck', canGuide: false, canOwn: true, canRetry: false };

      const have = d.stallBlock?.decks?.[d.deckKey] ?? [];
      if (!fresh && have.length > 0) {
        const live = currentClimb(session, found.zone, found.gate);
        if (live && live.current !== d.stallId) {
          live.current = d.stallId;
          await session.saveNow();
        }
        return { ok: true, deckKey: d.deckKey, batch: have[0].map((id) => withId(d.stallBlock, id)), batchIndex: 0, total: have.length, exhausted: false, fromCache: true, fromFallback: false };
      }
      if (have.length >= MAX_BATCHES_PER_DECK) return exhaustedResult(d, have);

      const guideCount = Math.min(GUIDE_MAX_OPTIONS, (MAX_BATCHES_PER_DECK - have.length) * BATCH_SIZE);
      const request = buildNicheRequest(found, pieces, d, BATCH_SIZE);
      const guideExtra = canGuide() ? { guide: { kind: GUIDE_KINDS.NICHE_BATCH, request: buildNicheRequest(found, pieces, d, guideCount) } } : {};

      if (session.aiMode === AI_MODES.GUIDE) {
        return (await climbFallback(found, pieces, deck, 'guideMode', guideExtra)) ?? climbFailure(found, 'guideMode', guideExtra);
      }
      if (!aiCan('proposeZoneItems')) {
        return (await climbFallback(found, pieces, deck, AI_REASONS.UNAVAILABLE, guideExtra)) ?? climbFailure(found, AI_REASONS.UNAVAILABLE, guideExtra);
      }
      const key = `${found.zone.zoneId}:batch:${d.deckKey}`; // una petición por mazo: las de otros mazos (micro nichos adelantados) no se cancelan entre sí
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
        // Se vuelve a leer el estado: pudo cambiar mientras esperaba la respuesta.
        const now = describeDeck(rulesDataOf(found), currentClimb(session, found.zone, found.gate), deck);
        const room = now.ok ? MAX_BATCHES_PER_DECK - (now.stallBlock?.decks?.[now.deckKey]?.length ?? 0) : 0;
        const batches = room > 0 && Array.isArray(result.items)
          ? refineBatch({
            items: result.items, level: now.level, deckKey: now.deckKey, room: 1, source: 'ai',
            seen: excludeNames(now.stallBlock, now.deckKey, now.written), usedIds: Object.keys(now.stallBlock?.items ?? {}),
          })
          : [];
        if (batches.length > 0) {
          topUpBatch(found, now, batches[0]); // una tanda siempre es de 3: si la IA dio menos tras quitar repetidas, completa el respaldo
          return commitBatches(found, pieces, now, batches, {});
        }
        return (await climbFallback(found, pieces, deck, AI_REASONS.BAD_ANSWER, guideExtra)) ?? climbFailure(found, AI_REASONS.BAD_ANSWER, guideExtra);
      }
      if (result.reason === AI_REASONS.CANCELLED) return { ok: false, reason: AI_REASONS.CANCELLED };
      if (result.reason === AI_REASONS.UNAVAILABLE) {
        // Si la IA directa no está disponible, el resto de la partida sigue en modo guía (005/FR-006).
        session.aiMode = AI_MODES.GUIDE;
        const extra = { ...guideExtra, switchedToGuide: true };
        return (await climbFallback(found, pieces, deck, AI_REASONS.UNAVAILABLE, extra)) ?? climbFailure(found, AI_REASONS.UNAVAILABLE, extra);
      }
      const reason = typeof result.reason === 'string' ? result.reason : AI_REASONS.FAILED;
      return (await climbFallback(found, pieces, deck, reason, guideExtra)) ?? climbFailure(found, reason, guideExtra);
    },

    /**
     * D86: "Escribir la mía". La IA convierte el texto del jugador en UN subnicho (o micro nicho, según el piso) bien formado,
     * con su competencia estimada. El texto va a la IA solo como dato (`input.seed`). Puro: no guarda, no aprueba y no avisa de
     * errores: sin IA, en modo guía o si falla, `item` es `null` y la plataforma se queda con lo que escribió (`fromFallback`).
     * @param {object} deck Igual que `requestNicheBatch`.
     * @param {string} text Lo que escribió el jugador.
     * @returns {Promise<{ ok: true, fromFallback: boolean, item: { name: string, competition: string, advantage: string, risk: string, publicLabel?: string } | null } | { ok: false, reason: 'unknownZone'|'invalidDeck'|'invalidOwn'|'cancelled' }>}
     */
    async refineOwnOption(deck, text) {
      const found = nicheFound();
      if (!found) return { ok: false, reason: 'unknownZone' };
      const d = describeDeck(rulesDataOf(found), currentClimb(session, found.zone, found.gate), deck);
      if (!d.ok) return { ok: false, reason: 'invalidDeck' };
      const seed = ownSeedText(text, d.level);
      if (!seed) return { ok: false, reason: 'invalidOwn' };
      const own = { ok: true, fromFallback: true, item: null };
      if (session.aiMode === AI_MODES.GUIDE || !aiCan('proposeZoneItems')) return own;

      const request = buildNicheRequest(found, climbPieces(session, found.zone, found.gate), d, 1);
      request.input.seed = seed;
      const key = `${found.zone.zoneId}:own:${d.deckKey}`;
      inFlight.get(key)?.abort();
      const controller = new AbortController();
      inFlight.set(key, controller);
      let result;
      try {
        result = await session.ai.proposeZoneItems(request, { signal: controller.signal, fresh: true });
      } catch {
        result = null;
      }
      if (inFlight.get(key) === controller) inFlight.delete(key);
      if (controller.signal.aborted) return { ok: false, reason: AI_REASONS.CANCELLED };
      if (!result?.ok || !Array.isArray(result.items)) return own;
      const [batch] = refineBatch({
        items: result.items, level: d.level, deckKey: d.deckKey, room: 1, source: 'ai',
        seen: excludeNames(d.stallBlock, d.deckKey, d.written), usedIds: [],
      });
      const first = batch?.[0];
      if (!first) return own;
      const { id, source, recommended, ...item } = first;
      return { ok: true, fromFallback: false, item };
    },

    /** Lee lo que el jugador pegó del modo guía (3 a 9 opciones), lo reparte en tandas de 3 y lo agrega al mazo. */
    async readNicheBatchGuideAnswer(deck, rawText) {
      const found = nicheFound();
      if (!found) return { ok: false, reason: 'unknownZone' };
      const pieces = climbPieces(session, found.zone, found.gate);
      const d = describeDeck(rulesDataOf(found), currentClimb(session, found.zone, found.gate), deck);
      if (!d.ok) return { ok: false, reason: 'invalidDeck', canGuide: false, canOwn: true, canRetry: false };
      const have = d.stallBlock?.decks?.[d.deckKey] ?? [];
      if (have.length >= MAX_BATCHES_PER_DECK) return exhaustedResult(d, have);
      const bad = { ok: false, reason: AI_REASONS.BAD_ANSWER, canGuide: canGuide(), canOwn: true, canRetry: true };
      if (typeof session.ai?.readGuideAnswer !== 'function') return bad;
      const room = MAX_BATCHES_PER_DECK - have.length;
      const request = buildNicheRequest(found, pieces, d, Math.min(GUIDE_MAX_OPTIONS, room * BATCH_SIZE));
      let read;
      try {
        read = session.ai.readGuideAnswer(GUIDE_KINDS.NICHE_BATCH, request, typeof rawText === 'string' ? rawText.slice(0, MAX_PASTED) : rawText);
      } catch {
        return bad;
      }
      if (!read?.ok || !Array.isArray(read.items)) return read?.detail ? { ...bad, detail: read.detail } : bad;
      const batches = refineBatch({
        items: read.items, level: d.level, deckKey: d.deckKey, room, source: 'ai',
        seen: excludeNames(d.stallBlock, d.deckKey, d.written), usedIds: Object.keys(d.stallBlock?.items ?? {}),
      });
      if (batches.length === 0) return bad;
      return commitBatches(found, pieces, d, batches, {});
    },

    /** Una tanda ya traída del mazo ("Anteriores", "Ver otras opciones", repaso). Puro: sin IA ni guardado. */
    nicheBatchAt(stallId, deckKey, batchIndex) {
      const unknown = { ok: false, reason: 'unknownDeck' };
      const found = nicheFound();
      if (!found || typeof stallId !== 'string' || typeof deckKey !== 'string') return unknown;
      const stall = currentClimb(session, found.zone, found.gate)?.stalls?.[stallId];
      const deck = Object.hasOwn(stall?.decks ?? {}, deckKey) ? stall.decks[deckKey] : null;
      if (!deck || !Number.isInteger(batchIndex) || batchIndex < 0 || batchIndex >= deck.length) return unknown;
      return { ok: true, batch: deck[batchIndex].map((id) => withId(stall, id)), batchIndex, total: deck.length };
    },

    /**
     * "No sé, recomiéndame": recomienda un PUESTO (no sube ni aprueba). Con IA, la suya; sin IA, con ella en modo
     * guía o si falla, la regla visible sobre los puestos visitados (o los nueve).
     */
    async recommendStall({ answer, visitedStallIds } = {}) {
      if (!NICHE_RECOMMEND_ANSWERS.includes(answer)) return { ok: false, reason: 'invalidAnswer' };
      const found = nicheFound();
      if (!found) return { ok: false, reason: 'unknownZone' };
      const rulesData = rulesDataOf(found);
      const stalls = stallsOf(rulesData);
      const known = new Set(stalls.map((s) => s.id));
      const visited = [...new Set(Array.isArray(visitedStallIds) ? visitedStallIds : [])].filter((id) => known.has(id));
      const rule = recommendStallRule(rulesData, visited, answer);
      if (!rule.ok) return { ok: false, reason: rule.reason };

      if (aiCan('proposeZoneItems')) {
        const request = {
          kind: AI_ITEM_KINDS.STALL_RECOMMEND,
          worldId: found.gate.worldId,
          instruction: STALL_INSTRUCTION,
          pieces: climbPieces(session, found.zone, found.gate),
          input: {
            answer,
            visited: visited.map((id) => stalls.find((s) => s.id === id).name),
            stallIds: stalls.map((s) => s.id),
          },
        };
        const key = `${found.zone.zoneId}:recommend`;
        inFlight.get(key)?.abort();
        const controller = new AbortController();
        inFlight.set(key, controller);
        let result;
        try {
          result = await session.ai.proposeZoneItems(request, { signal: controller.signal });
        } catch {
          result = null;
        }
        if (inFlight.get(key) === controller) inFlight.delete(key);
        if (controller.signal.aborted) return { ok: false, reason: AI_REASONS.CANCELLED };
        const item = result?.ok && Array.isArray(result.items) && result.items.length === 1 ? result.items[0] : null;
        const reason = typeof item?.reason === 'string' ? item.reason.replace(/\s+/g, ' ').trim() : '';
        if (item && known.has(item.stallId) && reason.length >= 3 && reason.length <= 160) {
          return { ok: true, stallId: item.stallId, reason, fromAi: true };
        }
      }
      return { ok: true, stallId: rule.stallId, reason: rule.reason, fromAi: false };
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

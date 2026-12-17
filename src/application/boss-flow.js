// Flujo del jefe del Mundo 1, el Generalista (010). Contrato: specs/010-jefe-mundo-1/contracts/jefe.md.
//
// REGLA DE ORO (principio I; 010/FR-009, FR-015, FR-045): nada del encuentro aprueba, cambia ni
// descarta una pieza. Este archivo no llama a `inventory.approve` ni a nada que escriba una pieza:
// solo decide sobre el mundo (`World`) y la sesión. "Corregir" (`fixWarning`) solo dice a dónde ir.
// El paso del encuentro (`stateOf`) se deduce siempre del estado guardado y es puro.

import { WORLD3D_EVENTS, WORLD3D_COMMANDS } from './events.js';
import { AI_MODES, AI_REASONS, GUIDE_KINDS } from './ports.js';

export const REVIEW_TIMEOUT_MS = 45000;
export const MIN_MARKET_LENGTH = 2;
export const MAX_MARKET_LENGTH = 40;
export const MAX_MARKET_ITEMS = 3;
const GOAL_PIECE = 'goal90Days';
const RETRYABLE = new Set([AI_REASONS.CANCELLED, AI_REASONS.BUSY, AI_REASONS.FAILED, AI_REASONS.BAD_ANSWER]);

const isTextList = (list) => Array.isArray(list) && list.every((item) => typeof item === 'string');

/**
 * @param {object} deps
 * @param {import('./game-session.js').GameSession} deps.session
 * @param {object} deps.ai Puerto de IA (se usa `session.ai` si falta).
 * @param {{ emit: Function, on: Function }} deps.events
 * @param {{ worldId: string, rewardSparkIds: string[], brokenGoalWarning: { criterionId: string, pieceId: string, explanation: string }, criteriaDescriptions?: Record<string,string> }} deps.content
 * @param {(text: string) => boolean} deps.isPromise
 * @param {boolean} [deps.autoBind]
 */
export function createBossFlow({ session, ai = session.ai, events, content, isPromise = () => false, autoBind = true }) {
  const presentedKey = (worldId) => `boss:${worldId}`;

  function gateOf(worldId, pieceId) {
    return [...session.gates.values()].find((g) => g.worldId === worldId && g.pieceId === pieceId) ?? null;
  }

  function hitsOf(worldId) {
    const value = session.world3d.boss?.hits?.[worldId];
    return value === 1 || value === 2 ? value : 0;
  }

  /** Paso del encuentro, deducido del estado guardado. No escribe, no guarda, no emite. */
  function stateOf(worldId) {
    const world = session.worlds.get(worldId);
    if (!world) return { ok: false, reason: 'unknownWorld' };
    const base = { ok: true, worldId };
    const fightWon = world.bossFight !== 'pending';
    const withFight = { ...base, fightWon };
    if (world.status === 'closed') return { ...withFight, step: 'closed' };

    const access = world.canFaceBoss(session.inventory);
    if (!access.ok) {
      const pieceIds = session.inventory.piecesOfWorld(worldId).map((p) => p.id).filter((id) => access.pieceIds.includes(id));
      const zoneIds = pieceIds.map((id) => gateOf(worldId, id)?.id ?? id);
      if (access.reason === 'missingPiece') {
        const neverResolved = [...session.gates.values()].some((g) => g.worldId === worldId && g.status !== 'resolved');
        if (!fightWon && neverResolved) return { ...withFight, step: 'hidden' };
        return { ...withFight, step: 'missing', pieceIds, zoneIds };
      }
      return { ...withFight, step: 'needsReview', pieceIds, zoneIds };
    }

    if (!fightWon) {
      const hits = hitsOf(worldId);
      const presented = session.world3d.zonesPresented.includes(presentedKey(worldId));
      return { ...withFight, step: presented ? 'fight' : 'intro', hits };
    }
    if (world.reviewStatus === 'none') {
      return { ...withFight, step: 'review', phase: 'request', again: isTextList(world.deducedData?.markets) };
    }
    const skipped = world.reviewStatus === 'skipped';
    const reviewed = world.reviewStatus === 'done';
    if (world.observations.some((o) => o.status === 'open')) {
      const warned = new Set(world.observations.flatMap((o) => o.pieceIds));
      return {
        ...withFight,
        step: 'review',
        phase: 'decide',
        skipped,
        solid: world.solid.filter((s) => !warned.has(s.pieceId)).map((s) => ({ ...s })),
        observations: world.observations.map((o) => ({ ...o, pieceIds: [...o.pieceIds] })),
      };
    }
    if (!world.deducedConfirmed) {
      const markets = isTextList(world.deducedData?.markets) ? [...world.deducedData.markets] : [];
      const platforms = isTextList(world.deducedData?.platforms) ? [...world.deducedData.platforms] : [];
      return { ...withFight, step: 'markets', suggested: { markets, platforms }, reviewed };
    }
    return { ...withFight, step: 'summary', reviewed };
  }

  async function save() {
    return session.saveNow();
  }

  function guard(worldId, step, phase = null) {
    const state = stateOf(worldId);
    if (!state.ok) return { fail: state };
    if (state.step !== step || (phase !== null && state.phase !== phase)) return { fail: { ok: false, reason: 'wrongStep', step: state.step } };
    return { state, world: session.worlds.get(worldId) };
  }

  // --- Revisión ---

  function buildRequest(worldId, world) {
    const descriptions = content.criteriaDescriptions ?? {};
    const pieces = {};
    for (const piece of session.inventory.piecesOfWorld(worldId)) if (piece.content !== null) pieces[piece.id] = piece.content;
    return {
      worldId,
      criteria: world.criteria.map((id) => ({ id, description: descriptions[id] ?? id })),
      pieces,
      deduce: ['markets', 'platforms'],
    };
  }

  /** Un aviso por criterio y aviso fijo de meta rota (J8, D72). */
  function normalizeObservations(worldId, list) {
    const byCriterion = new Map();
    for (const o of Array.isArray(list) ? list : []) {
      if (!o || typeof o.criterionId !== 'string' || !Array.isArray(o.pieceIds)) continue;
      const existing = byCriterion.get(o.criterionId);
      if (existing) existing.pieceIds = [...new Set([...existing.pieceIds, ...o.pieceIds])];
      else byCriterion.set(o.criterionId, { criterionId: o.criterionId, pieceIds: [...new Set(o.pieceIds)], explanation: o.explanation });
    }
    const goal = session.inventory.get(GOAL_PIECE);
    const failed = goal?.extras?.failedCriteria;
    const broken = typeof failed === 'string' && failed.trim().length > 0; // lista separada por comas (goal-rules.js)
    const fixed = content.brokenGoalWarning;
    if (broken && fixed && goal.worldId === worldId) {
      const existing = byCriterion.get(fixed.criterionId);
      if (!existing) byCriterion.set(fixed.criterionId, { criterionId: fixed.criterionId, pieceIds: [fixed.pieceId], explanation: fixed.explanation });
      else if (!existing.pieceIds.includes(fixed.pieceId)) existing.pieceIds.push(fixed.pieceId);
    }
    return [...byCriterion.values()];
  }

  async function applyReview(worldId, world, result) {
    const deduced = result.deduced && isTextList(result.deduced.markets) && isTextList(result.deduced.platforms)
      ? { markets: [...result.deduced.markets], platforms: [...result.deduced.platforms] }
      : { markets: [], platforms: [] };
    world.setReview({
      observations: normalizeObservations(worldId, result.observations),
      solid: Array.isArray(result.solid) ? result.solid : [],
      deducedData: deduced,
    }, session.inventory);
    const saved = await save();
    return { ok: true, step: stateOf(worldId).step, save: saved };
  }

  function failure(result) {
    const reason = Object.values(AI_REASONS).includes(result?.reason) ? result.reason : AI_REASONS.FAILED;
    let switchedToGuide = false;
    if (reason === AI_REASONS.UNAVAILABLE && session.aiMode !== AI_MODES.GUIDE) {
      session.aiMode = AI_MODES.GUIDE;
      switchedToGuide = true;
    }
    return { ok: false, reason, canRetry: RETRYABLE.has(reason), canGuide: true, canSkip: true, ...(switchedToGuide ? { switchedToGuide: true } : {}) };
  }

  const guideModeFailure = { ok: false, reason: 'guideMode', canRetry: false, canGuide: true, canSkip: true };

  const flow = {
    stateOf,

    async requestReview(worldId, { signal } = {}) {
      const g = guard(worldId, 'review', 'request');
      if (g.fail) return g.fail;
      if (session.aiMode === AI_MODES.GUIDE) return { ...guideModeFailure };
      if (typeof ai?.reviewWorld !== 'function') return failure({ reason: AI_REASONS.UNAVAILABLE });
      const controller = new AbortController();
      let timedOut = false;
      const onAbort = () => controller.abort();
      if (signal?.aborted) controller.abort();
      signal?.addEventListener?.('abort', onAbort);
      const timer = setTimeout(() => { timedOut = true; controller.abort(); }, REVIEW_TIMEOUT_MS);
      let result;
      try {
        result = await ai.reviewWorld(buildRequest(worldId, g.world), { signal: controller.signal });
      } catch {
        // Si el adaptador lanza al cortar, un corte del jugador sigue siendo `cancelled`.
        result = { ok: false, reason: signal?.aborted && !timedOut ? AI_REASONS.CANCELLED : AI_REASONS.FAILED };
      } finally {
        clearTimeout(timer);
        signal?.removeEventListener?.('abort', onAbort);
      }
      if (!result?.ok) return failure(timedOut ? { reason: AI_REASONS.FAILED } : result);
      // El mundo pudo cambiar mientras esperaba la IA: se vuelve a comprobar el paso.
      const again = guard(worldId, 'review', 'request');
      if (again.fail) return again.fail;
      return applyReview(worldId, again.world, result);
    },

    guideReviewPrompt(worldId) {
      const g = guard(worldId, 'review', 'request');
      if (g.fail) return g.fail;
      const prompt = ai?.guidePrompt?.(GUIDE_KINDS.REVIEW, buildRequest(worldId, g.world));
      if (!prompt?.ok) return { ok: false, reason: AI_REASONS.FAILED };
      return { ok: true, text: prompt.text };
    },

    async readGuideReview(worldId, rawText) {
      const g = guard(worldId, 'review', 'request');
      if (g.fail) return g.fail;
      let result;
      try {
        const text = typeof rawText === 'string' ? rawText.slice(0, 20000) : rawText;
        result = ai?.readGuideAnswer?.(GUIDE_KINDS.REVIEW, buildRequest(worldId, g.world), text) ?? { ok: false, reason: AI_REASONS.BAD_ANSWER };
      } catch {
        result = { ok: false, reason: AI_REASONS.BAD_ANSWER };
      }
      if (!result?.ok) return failure(result);
      return applyReview(worldId, g.world, result);
    },

    async continueWithoutAi(worldId) {
      const g = guard(worldId, 'review', 'request');
      if (g.fail) return g.fail;
      g.world.skipReview();
      const saved = await save();
      return { ok: true, step: stateOf(worldId).step, save: saved };
    },

    async keepWarning(worldId, criterionId) {
      const g = guard(worldId, 'review', 'decide');
      if (g.fail) return g.fail;
      const found = g.world.observations.find((o) => o.criterionId === criterionId);
      if (!found) return { ok: false, reason: 'unknownWarning' };
      if (!g.world.acceptObservation(criterionId)) return { ok: false, reason: 'notOpen' };
      const saved = await save();
      return { ok: true, step: stateOf(worldId).step, save: saved };
    },

    /** Solo dice a dónde ir: no escribe nada (J7). El cambio lo hace el flujo normal de la zona. */
    fixWarning(worldId, criterionId, pieceId) {
      const g = guard(worldId, 'review', 'decide');
      if (g.fail) return g.fail;
      const found = g.world.observations.find((o) => o.criterionId === criterionId);
      if (!found) return { ok: false, reason: 'unknownWarning' };
      if (found.status !== 'open') return { ok: false, reason: 'notOpen' };
      const target = pieceId ?? found.pieceIds[0];
      if (!found.pieceIds.includes(target)) return { ok: false, reason: 'pieceNotInWarning' };
      return { ok: true, pieceId: target, zoneId: gateOf(worldId, target)?.id ?? target };
    },

    async confirmMarkets(worldId, { markets, platforms } = {}) {
      const g = guard(worldId, 'markets');
      if (g.fail) return g.fail;
      const clean = (list) => {
        if (!Array.isArray(list)) return { ok: false, invalid: [] };
        const items = list.map((t) => (typeof t === 'string' ? t.trim() : null));
        const invalid = items.filter((t) => t === null || t.length < MIN_MARKET_LENGTH || t.length > MAX_MARKET_LENGTH || isPromise(t));
        const unique = new Set(items.map((t) => t?.toLowerCase()));
        const ok = invalid.length === 0 && items.length >= 1 && items.length <= MAX_MARKET_ITEMS && unique.size === items.length;
        return { ok, invalid: invalid.filter((t) => t !== null), items };
      };
      const m = clean(markets);
      if (!m.ok) return { ok: false, reason: 'invalidMarkets', invalid: m.invalid };
      const p = clean(platforms);
      if (!p.ok) return { ok: false, reason: 'invalidPlatforms', invalid: p.invalid };
      g.world.confirmDeducedData({ markets: m.items, platforms: p.items });
      const saved = await save();
      return { ok: true, step: stateOf(worldId).step, save: saved };
    },

    summaryOf(worldId) {
      const state = stateOf(worldId);
      if (!state.ok) return state;
      if (state.step !== 'summary' && state.step !== 'closed') return { ok: false, reason: 'wrongStep', step: state.step };
      const world = session.worlds.get(worldId);
      return {
        ok: true,
        summary: {
          worldId,
          pieces: session.inventory.piecesOfWorld(worldId).map((p) => ({ pieceId: p.id, content: p.content, extras: { ...(p.extras ?? {}) } })),
          markets: isTextList(world.deducedData?.markets) ? [...world.deducedData.markets] : [],
          platforms: isTextList(world.deducedData?.platforms) ? [...world.deducedData.platforms] : [],
          acceptedWarnings: world.observations.filter((o) => o.status === 'accepted')
            .map((o) => ({ criterionId: o.criterionId, pieceIds: [...o.pieceIds], explanation: o.explanation })),
          reviewed: world.reviewed,
          closed: world.status === 'closed',
        },
      };
    },

    async approveSummary(worldId) {
      const world = session.worlds.get(worldId);
      if (!world) return { ok: false, reason: 'unknownWorld' };
      if (world.status === 'closed') return { ok: false, reason: 'alreadyClosed' };
      const g = guard(worldId, 'summary');
      if (g.fail) return g.fail;
      const check = world.canClose(session.inventory);
      if (!check.ok) return { ok: false, reason: check.reason };
      if (!world.approveSummary(session.inventory)) return { ok: false, reason: 'alreadyClosed' };
      if (!session.world3d.skills.includes('impulse')) session.world3d.skills.push('impulse');
      const saved = await save();
      events.emit(WORLD3D_COMMANDS.WORLD_CLOSED, { worldId });
      return { ok: true, closed: true, save: saved };
    },
  };

  // --- Eventos del mundo 3D: solo informan ---

  const knownWorld = (data) => (typeof data?.worldId === 'string' && session.worlds.has(data.worldId) ? session.worlds.get(data.worldId) : null);
  const quiet = (promise) => promise.catch(() => {});

  const handlers = {
    [WORLD3D_EVENTS.BOSS_PRESENTED](data) {
      if (!knownWorld(data) || session.world3d.zonesPresented.includes(presentedKey(data.worldId))) return;
      quiet(session.markZonePresented(presentedKey(data.worldId)));
    },
    [WORLD3D_EVENTS.BOSS_HIT](data) {
      const world = knownWorld(data);
      if (!world || world.bossFight !== 'pending' || (data.hits !== 1 && data.hits !== 2)) return;
      if (data.hits <= hitsOf(data.worldId)) return;
      session.world3d.boss.hits[data.worldId] = data.hits;
      quiet(save());
    },
    [WORLD3D_EVENTS.BOSS_DEFEATED](data) {
      const world = knownWorld(data);
      if (!world || data.skipped !== false) return;
      if (!world.recordBossFight('won')) return;
      delete session.world3d.boss.hits[data.worldId];
      const ids = content.rewardSparkIds ?? [];
      quiet(session.collectSparks(ids).then(async (result) => {
        if (!result.ok) await save(); // la pelea ganada se guarda aunque el premio no sea válido
        events.emit(WORLD3D_COMMANDS.BOSS_REWARDED, { worldId: data.worldId, amount: ids.length, sparks: result.sparks ?? session.world3d.sparks });
      }));
    },
    [WORLD3D_EVENTS.ZONE_ENTERED](data) {
      if (data?.zoneId !== 'plaza') return;
      const state = stateOf(content.worldId);
      if (!state.ok) return;
      if (state.step === 'missing' || state.step === 'needsReview') {
        events.emit(WORLD3D_COMMANDS.DENY_BOSS, { worldId: state.worldId, reason: state.step === 'missing' ? 'missingPiece' : 'needsReview', pieceIds: state.pieceIds, zoneIds: state.zoneIds });
      } else if (['intro', 'fight', 'review', 'markets', 'summary'].includes(state.step)) {
        events.emit(WORLD3D_COMMANDS.SHOW_BOSS, { worldId: state.worldId, step: state.step });
      }
    },
  };

  if (autoBind) for (const [name, handler] of Object.entries(handlers)) events.on(name, handler);

  return { ...flow, handlers };
}

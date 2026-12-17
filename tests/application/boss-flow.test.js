// T006 (010): flujo del jefe del Mundo 1. Contrato: specs/010-jefe-mundo-1/contracts/jefe.md.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GameSession } from '../../src/application/game-session.js';
import { createBossFlow, REVIEW_TIMEOUT_MS } from '../../src/application/boss-flow.js';
import { createEventBus, WORLD3D_EVENTS, WORLD3D_COMMANDS } from '../../src/application/events.js';
import { MemoryProgressStore } from '../../src/adapters/storage/memory-progress-store.js';
import { setupZoneFlow } from '../fixtures/zone-fixture.js';
import { CONTENT, SAMPLE_TEXT, NOW } from '../fixtures/world-fixture.js';

const W = 'world-1';
const REWARD = Array.from({ length: 10 }, (_, i) => `boss-w1-reward-${i + 1}`);
const BROKEN = { criterionId: 'timeAndGoalCoherence', pieceId: 'goal90Days', explanation: 'Tu meta de 90 días no pasó el detector.' };
const isPromise = (t) => /garantiz|seguro|\d+\s?%/i.test(t);

function okReview(over = {}) {
  return {
    ok: true,
    solid: [{ pieceId: 'niche', explanation: 'Nicho concreto.' }, { pieceId: 'audience', explanation: 'Encaja.' }],
    observations: [],
    deduced: { markets: ['España'], platforms: ['Instagram'] },
    ...over,
  };
}

function fakeAi(handler = async () => okReview()) {
  const calls = [];
  return {
    mode: 'demo', calls,
    reviewWorld: async (request, opts) => { calls.push({ request, opts }); return handler(request, opts); },
    guidePrompt: (kind) => ({ ok: true, text: `pregunta ${kind}` }),
    readGuideAnswer: (kind, request, raw) => (raw === 'bien' ? okReview() : { ok: false, reason: 'badAnswer' }),
  };
}

function setup({ ai = fakeAi(), approved = true, resolveGates = true, extras = {} } = {}) {
  const events = createEventBus();
  const commands = [];
  for (const name of Object.values(WORLD3D_COMMANDS)) events.on(name, (data) => commands.push({ name, data }));
  const store = new MemoryProgressStore();
  const session = new GameSession({ content: CONTENT, store, ai, clock: () => NOW });
  if (approved) {
    for (const id of Object.keys(SAMPLE_TEXT)) session.inventory.approve(id, { content: SAMPLE_TEXT[id], origin: 'player', extras: extras[id] ?? {}, now: NOW });
  }
  if (resolveGates) for (const gate of session.gates.values()) gate.resolve();
  const flow = createBossFlow({ session, ai, events, content: { worldId: W, rewardSparkIds: REWARD, brokenGoalWarning: BROKEN }, isPromise });
  return { session, flow, events, commands, store, ai };
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 10));
const inv = (session) => JSON.stringify(session.inventory.toData());

async function wonFight(ctx) {
  ctx.events.emit(WORLD3D_EVENTS.BOSS_PRESENTED, { worldId: W });
  ctx.events.emit(WORLD3D_EVENTS.BOSS_DEFEATED, { worldId: W, skipped: false });
  await settle();
}

const WARNING = { criterionId: 'clarity', pieceIds: ['niche'], explanation: 'Poco claro.' };

// --- Pasos ---

test('stateOf: el jefe no aparece si las puertas no están resueltas y falta una pieza', () => {
  const { flow } = setup({ approved: false, resolveGates: false });
  assert.equal(flow.stateOf(W).step, 'hidden');
  assert.deepEqual(flow.stateOf('nope'), { ok: false, reason: 'unknownWorld' });
});

test('stateOf: pieza faltante o por revisar niega el acceso con la pieza y la zona (SC-004)', () => {
  const a = setup({ approved: false });
  assert.equal(a.flow.stateOf(W).step, 'missing');
  const b = setup();
  b.session.inventory.approve('niche', { content: 'Plantas', origin: 'player', now: NOW });
  const state = b.flow.stateOf(W);
  assert.equal(state.step, 'needsReview');
  assert.deepEqual(state.pieceIds.sort(), ['audience', 'goal90Days']);
  assert.deepEqual(state.zoneIds, state.pieceIds);
  b.events.emit(WORLD3D_EVENTS.ZONE_ENTERED, { zoneId: 'plaza' });
  const deny = b.commands.filter((c) => c.name === 'denyBoss');
  assert.equal(deny.length, 1);
  assert.equal(deny[0].data.reason, 'needsReview');
  assert.deepEqual(deny[0].data.pieceIds, state.pieceIds);
});

test('entrar a la sala emite showBoss según el paso y nada si el jefe está oculto', () => {
  const hidden = setup({ approved: false, resolveGates: false });
  hidden.events.emit(WORLD3D_EVENTS.ZONE_ENTERED, { zoneId: 'plaza' });
  assert.equal(hidden.commands.length, 0);
  const ready = setup();
  ready.events.emit(WORLD3D_EVENTS.ZONE_ENTERED, { zoneId: 'incomeSource' });
  assert.equal(ready.commands.length, 0);
  ready.events.emit(WORLD3D_EVENTS.ZONE_ENTERED, { zoneId: 'plaza' });
  assert.deepEqual(ready.commands, [{ name: 'showBoss', data: { worldId: W, step: 'intro' } }]);
});

// --- Pelea ---

test('la presentación se guarda una sola vez y pasa de intro a fight', async () => {
  const { flow, events, session } = setup();
  assert.equal(flow.stateOf(W).step, 'intro');
  events.emit(WORLD3D_EVENTS.BOSS_PRESENTED, { worldId: W });
  events.emit(WORLD3D_EVENTS.BOSS_PRESENTED, { worldId: W });
  await settle();
  assert.deepEqual(session.world3d.zonesPresented, ['boss:world-1']);
  assert.deepEqual({ step: flow.stateOf(W).step, hits: flow.stateOf(W).hits }, { step: 'fight', hits: 0 });
});

test('cada golpe se guarda (FR-040), solo 1 o 2, sin bajar y sin guardarse con datos malos', async () => {
  const { flow, events, session, store } = setup();
  await wonFightPrep();
  async function wonFightPrep() { events.emit(WORLD3D_EVENTS.BOSS_PRESENTED, { worldId: W }); await settle(); }
  events.emit(WORLD3D_EVENTS.BOSS_HIT, { worldId: W, hits: 1 });
  await settle();
  assert.equal((await store.load()).world3d.boss.hits[W], 1);
  for (const bad of [0, 3, 1.5, '2', null]) events.emit(WORLD3D_EVENTS.BOSS_HIT, { worldId: W, hits: bad });
  events.emit(WORLD3D_EVENTS.BOSS_HIT, { worldId: 'nope', hits: 2 });
  events.emit(WORLD3D_EVENTS.BOSS_HIT, { worldId: W, hits: 2 });
  events.emit(WORLD3D_EVENTS.BOSS_HIT, { worldId: W, hits: 1 });
  await settle();
  assert.equal(session.world3d.boss.hits[W], 2);
  assert.equal(flow.stateOf(W).hits, 2);
  assert.equal((await store.load()).world3d.boss.hits[W], 2);
});

test('ganar da las 10 chispas una sola vez, borra los golpes y emite bossRewarded (FR-031)', async () => {
  const ctx = setup();
  ctx.events.emit(WORLD3D_EVENTS.BOSS_HIT, { worldId: W, hits: 2 });
  await wonFight(ctx);
  assert.equal(ctx.session.world3d.sparks, 10);
  assert.deepEqual(ctx.session.world3d.boss.hits, {});
  assert.equal(ctx.session.worlds.get(W).bossFight, 'won');
  ctx.events.emit(WORLD3D_EVENTS.BOSS_DEFEATED, { worldId: W, skipped: false });
  await settle();
  assert.equal(ctx.session.world3d.sparks, 10);
  const rewards = ctx.commands.filter((c) => c.name === 'bossRewarded');
  assert.deepEqual(rewards.map((r) => r.data), [{ worldId: W, amount: 10, sparks: 10 }]);
  assert.equal(ctx.flow.stateOf(W).step, 'review');
  assert.equal((await ctx.store.load()).worlds[0].bossFight, 'won');
});

test('bossDefeated con skipped distinto de false se ignora', async () => {
  const ctx = setup();
  ctx.events.emit(WORLD3D_EVENTS.BOSS_DEFEATED, { worldId: W, skipped: true });
  ctx.events.emit(WORLD3D_EVENTS.BOSS_DEFEATED, { worldId: W });
  await settle();
  assert.equal(ctx.session.worlds.get(W).bossFight, 'pending');
});

test('una pelea ganada no se repite, ni tras corregir ni con el mundo pendiente de revisión', async () => {
  const ctx = setup();
  await wonFight(ctx);
  ctx.session.inventory.approve('niche', { content: 'Plantas', origin: 'player', now: NOW });
  ctx.session.worlds.get(W).onPieceChanged();
  assert.equal(ctx.flow.stateOf(W).step, 'needsReview');
  assert.equal(ctx.flow.stateOf(W).fightWon, true);
  for (const id of ['audience', 'goal90Days']) ctx.session.inventory.approve(id, { content: SAMPLE_TEXT[id] + '.', origin: 'player', now: NOW });
  assert.equal(ctx.flow.stateOf(W).step, 'review');
  ctx.session.worlds.get(W).status = 'pendingReview';
  assert.equal(ctx.flow.stateOf(W).step, 'review');
});

// --- Revisión ---

test('revisión con IA: se llama una vez, se guarda y no se repite al recargar', async () => {
  const ctx = setup();
  await wonFight(ctx);
  const result = await ctx.flow.requestReview(W);
  assert.equal(result.ok, true);
  assert.equal(result.step, 'markets');
  assert.equal(ctx.ai.calls.length, 1);
  assert.deepEqual(Object.keys(ctx.ai.calls[0].request.pieces).sort(), Object.keys(SAMPLE_TEXT).sort());
  assert.deepEqual(ctx.ai.calls[0].request.deduce, ['markets', 'platforms']);
  const saved = (await ctx.store.load()).worlds[0];
  assert.equal(saved.reviewStatus, 'done');
  assert.equal(saved.solid.length, 2);
  assert.deepEqual(ctx.flow.stateOf(W).suggested, { markets: ['España'], platforms: ['Instagram'] });
  assert.equal((await ctx.flow.requestReview(W)).reason, 'wrongStep');
  assert.equal(ctx.ai.calls.length, 1);
});

test('la IA con fallos devuelve el motivo, sin reintento por su cuenta y con salida siempre disponible', async () => {
  for (const reason of ['busy', 'failed', 'badAnswer', 'cancelled']) {
    const ctx = setup({ ai: fakeAi(async () => ({ ok: false, reason })) });
    await wonFight(ctx);
    const result = await ctx.flow.requestReview(W);
    assert.deepEqual(result, { ok: false, reason, canRetry: true, canGuide: true, canSkip: true });
    assert.equal(ctx.ai.calls.length, 1);
    assert.equal(ctx.flow.stateOf(W).phase, 'request');
  }
  const ctx = setup({ ai: fakeAi(async () => { throw new Error('boom'); }) });
  await wonFight(ctx);
  assert.equal((await ctx.flow.requestReview(W)).reason, 'failed');
});

test('IA no disponible: pasa a modo guía; en modo guía no se llama a la IA', async () => {
  const ctx = setup({ ai: fakeAi(async () => ({ ok: false, reason: 'unavailable' })) });
  await wonFight(ctx);
  const first = await ctx.flow.requestReview(W);
  assert.equal(first.switchedToGuide, true);
  assert.equal(first.canRetry, false);
  assert.equal(ctx.session.aiMode, 'guide');
  const second = await ctx.flow.requestReview(W);
  assert.deepEqual(second, { ok: false, reason: 'guideMode', canRetry: false, canGuide: true, canSkip: true });
  assert.equal(ctx.ai.calls.length, 1);
});

test('aviso de IA no aceptado: el modo guía arma la pregunta y lee lo pegado', async () => {
  const ctx = setup();
  await wonFight(ctx);
  ctx.session.aiMode = 'guide';
  assert.deepEqual(ctx.flow.guideReviewPrompt(W), { ok: true, text: 'pregunta review' });
  assert.equal((await ctx.flow.readGuideReview(W, 'mal')).reason, 'badAnswer');
  assert.equal(ctx.flow.stateOf(W).phase, 'request');
  assert.equal((await ctx.flow.readGuideReview(W, 'bien')).ok, true);
  assert.equal(ctx.flow.stateOf(W).step, 'markets');
  assert.equal(ctx.ai.calls.length, 0);
});

test('la revisión se corta con la señal del jugador y devuelve cancelled', async () => {
  const ai = fakeAi((request, { signal }) => new Promise((resolve) => {
    signal.addEventListener('abort', () => resolve({ ok: false, reason: 'cancelled' }));
  }));
  const ctx = setup({ ai });
  await wonFight(ctx);
  const controller = new AbortController();
  const pending = ctx.flow.requestReview(W, { signal: controller.signal });
  controller.abort();
  assert.equal((await pending).reason, 'cancelled');
  assert.equal(REVIEW_TIMEOUT_MS, 45000);
});

test('seguir sin IA: la revisión se salta, el resumen lleva la marca y se puede cerrar', async () => {
  const ctx = setup();
  await wonFight(ctx);
  assert.equal((await ctx.flow.continueWithoutAi(W)).step, 'markets');
  assert.equal(ctx.flow.stateOf(W).reviewed, false);
  assert.deepEqual(ctx.flow.stateOf(W).suggested, { markets: [], platforms: [] });
  await ctx.flow.confirmMarkets(W, { markets: ['España'], platforms: ['TikTok'] });
  assert.equal(ctx.flow.summaryOf(W).summary.reviewed, false);
  assert.equal((await ctx.flow.approveSummary(W)).closed, true);
});

// --- Avisos ---

test('avisos: se muestran por criterio, se aceptan uno a uno y "Corregir" no cambia nada', async () => {
  const dup = { criterionId: 'clarity', pieceIds: ['audience'], explanation: 'Otra frase.' };
  const ctx = setup({ ai: fakeAi(async () => okReview({ observations: [WARNING, dup] })) });
  await wonFight(ctx);
  await ctx.flow.requestReview(W);
  const state = ctx.flow.stateOf(W);
  assert.equal(state.phase, 'decide');
  assert.equal(state.observations.length, 1);
  assert.deepEqual(state.observations[0].pieceIds, ['niche', 'audience']);
  assert.equal(state.observations[0].explanation, 'Poco claro.');
  assert.deepEqual(state.solid.map((s) => s.pieceId), []);

  const before = inv(ctx.session);
  const worldBefore = JSON.stringify(ctx.session.worlds.get(W).toData());
  assert.deepEqual(ctx.flow.fixWarning(W, 'clarity', 'audience'), { ok: true, pieceId: 'audience', zoneId: 'audience' });
  assert.deepEqual(ctx.flow.fixWarning(W, 'clarity'), { ok: true, pieceId: 'niche', zoneId: 'niche' });
  assert.equal(ctx.flow.fixWarning(W, 'clarity', 'goal90Days').reason, 'pieceNotInWarning');
  assert.equal(ctx.flow.fixWarning(W, 'otro').reason, 'unknownWarning');
  assert.equal(inv(ctx.session), before);
  assert.equal(JSON.stringify(ctx.session.worlds.get(W).toData()), worldBefore);

  assert.equal((await ctx.flow.keepWarning(W, 'otro')).reason, 'unknownWarning');
  const kept = await ctx.flow.keepWarning(W, 'clarity');
  assert.equal(kept.step, 'markets');
  assert.equal((await ctx.flow.keepWarning(W, 'clarity')).reason, 'wrongStep');
});

test('meta propia rota: aviso fijo aunque la IA no lo diga, o se amplía el que ya hay', async () => {
  const extras = { goal90Days: { failedCriteria: 'time,income' } };
  const a = setup({ extras });
  await wonFight(a);
  await a.flow.requestReview(W);
  const warnings = a.flow.stateOf(W).observations;
  assert.equal(warnings.length, 1);
  assert.equal(warnings[0].criterionId, 'timeAndGoalCoherence');
  assert.deepEqual(warnings[0].pieceIds, ['goal90Days']);
  assert.equal(warnings[0].explanation, BROKEN.explanation);

  const own = { criterionId: 'timeAndGoalCoherence', pieceIds: ['timeAvailable'], explanation: 'De la IA.' };
  const b = setup({ extras, ai: fakeAi(async () => okReview({ observations: [own] })) });
  await wonFight(b);
  await b.flow.requestReview(W);
  const merged = b.flow.stateOf(W).observations;
  assert.equal(merged.length, 1);
  assert.deepEqual(merged[0].pieceIds, ['timeAvailable', 'goal90Days']);
  assert.equal(merged[0].explanation, 'De la IA.');
});

// --- Mercados y cierre ---

test('confirmMarkets: de 1 a 3 por grupo, de 2 a 40 caracteres, distintos y sin promesas', async () => {
  const ctx = setup();
  await wonFight(ctx);
  await ctx.flow.requestReview(W);
  const ok = ['España'];
  assert.deepEqual(await ctx.flow.confirmMarkets(W, { markets: [], platforms: ok }), { ok: false, reason: 'invalidMarkets', invalid: [] });
  assert.equal((await ctx.flow.confirmMarkets(W, { markets: ['a', 'b', 'c', 'd'].map((x) => x + x), platforms: ok })).reason, 'invalidMarkets');
  assert.deepEqual(await ctx.flow.confirmMarkets(W, { markets: ['x'], platforms: ok }), { ok: false, reason: 'invalidMarkets', invalid: ['x'] });
  assert.equal((await ctx.flow.confirmMarkets(W, { markets: ['y'.repeat(41)], platforms: ok })).reason, 'invalidMarkets');
  assert.equal((await ctx.flow.confirmMarkets(W, { markets: ['España', 'españa'], platforms: ok })).reason, 'invalidMarkets');
  const promise = await ctx.flow.confirmMarkets(W, { markets: ok, platforms: ['Ganancias garantizadas'] });
  assert.deepEqual(promise, { ok: false, reason: 'invalidPlatforms', invalid: ['Ganancias garantizadas'] });
  assert.equal(ctx.flow.stateOf(W).step, 'markets');
  const done = await ctx.flow.confirmMarkets(W, { markets: ['  España  ', 'Mi pueblo'], platforms: ok });
  assert.equal(done.step, 'summary');
  assert.deepEqual(ctx.session.worlds.get(W).deducedData, { markets: ['España', 'Mi pueblo'], platforms: ['España'] });
});

test('cerrar aceptando todos los avisos: guarda Impulso, emite worldClosed y no se repite (SC-002, SC-003, D91)', async () => {
  const ctx = setup({ ai: fakeAi(async () => okReview({ observations: [WARNING] })) });
  await wonFight(ctx);
  const before = inv(ctx.session);
  assert.equal((await ctx.flow.approveSummary(W)).reason, 'wrongStep');
  await ctx.flow.requestReview(W);
  await ctx.flow.keepWarning(W, 'clarity');
  await ctx.flow.confirmMarkets(W, { markets: ['España'], platforms: ['Instagram'] });
  assert.equal(ctx.flow.stateOf(W).step, 'summary');
  const summary = ctx.flow.summaryOf(W).summary;
  assert.equal(summary.closed, false);
  assert.equal(summary.reviewed, true);
  assert.deepEqual(summary.pieces.map((p) => p.pieceId), ['incomeSource', 'niche', 'audience', 'timeAvailable', 'goal90Days']);
  assert.deepEqual(summary.acceptedWarnings.map((w) => w.criterionId), ['clarity']);
  assert.equal(ctx.session.worlds.get(W).status, 'open'); // salir sin aprobar deja el mundo abierto (FR-024)

  const [first, second] = await Promise.all([ctx.flow.approveSummary(W), ctx.flow.approveSummary(W)]);
  assert.equal(first.closed, true);
  assert.equal(second.reason, 'alreadyClosed');
  assert.equal(ctx.commands.filter((c) => c.name === 'worldClosed').length, 1);
  assert.deepEqual(ctx.session.world3d.skills, ['impulse']);
  assert.equal(ctx.flow.stateOf(W).step, 'closed');
  assert.equal(ctx.flow.summaryOf(W).summary.closed, true);
  const saved = await ctx.store.load();
  assert.equal(saved.worlds[0].status, 'closed');
  assert.deepEqual(saved.world3d.skills, ['impulse']);
  assert.equal(inv(ctx.session), before);
});

test('la habilidad no se quita al cambiar una pieza de un mundo cerrado (D91)', async () => {
  const ctx = setup();
  await wonFight(ctx);
  await ctx.flow.requestReview(W);
  await ctx.flow.confirmMarkets(W, { markets: ['España'], platforms: ['Instagram'] });
  await ctx.flow.approveSummary(W);
  ctx.session.inventory.approve('niche', { content: 'Plantas', origin: 'player', now: NOW });
  ctx.session.worlds.get(W).onPieceChanged();
  assert.equal(ctx.session.worlds.get(W).status, 'pendingReview');
  assert.deepEqual(ctx.session.world3d.skills, ['impulse']);
});

// --- Regla de oro ---

test('el inventario queda idéntico tras pelea, revisión, avisos y mercados (SC-001)', async () => {
  const ctx = setup({ ai: fakeAi(async () => okReview({ observations: [WARNING] })) });
  const before = inv(ctx.session);
  ctx.events.emit(WORLD3D_EVENTS.ZONE_ENTERED, { zoneId: 'plaza' });
  ctx.events.emit(WORLD3D_EVENTS.BOSS_HIT, { worldId: W, hits: 1 });
  await wonFight(ctx);
  await ctx.flow.requestReview(W);
  ctx.flow.fixWarning(W, 'clarity');
  await ctx.flow.keepWarning(W, 'clarity');
  await ctx.flow.confirmMarkets(W, { markets: ['España'], platforms: ['Instagram'] });
  await ctx.flow.approveSummary(W);
  assert.equal(inv(ctx.session), before);
});

test('boss-flow no llama a nada que escriba una pieza', async () => {
  const { readFile } = await import('node:fs/promises');
  const source = await readFile(new URL('../../src/application/boss-flow.js', import.meta.url), 'utf8');
  assert.doesNotMatch(source.replace(/\/\/.*$/gm, ''), /\.(approve|change|discard|reopen|markNeedsReview)\(/);
});

// --- zone-flow: oferta de volver ---

test('zone-flow ofrece "Volver con el Generalista" solo con pelea ganada y nada por revisar (P-1)', async () => {
  const { session, zoneFlow, commands } = setupZoneFlow();
  const offers = () => commands.filter((c) => c.name === 'offerBossReturn');
  for (const id of ['niche', 'audience', 'timeAvailable', 'goal90Days']) session.inventory.approve(id, { content: SAMPLE_TEXT[id], origin: 'player', now: NOW });
  await zoneFlow.approveZoneChoice('incomeSource', { optionId: 'ugc' });
  assert.equal(offers().length, 0); // la pelea sigue pendiente
  session.worlds.get(W).recordBossFight('won');
  await zoneFlow.changeZoneChoice('incomeSource', { optionId: 'affiliate' });
  assert.equal(offers().length, 0); // las piezas que dependen quedaron por revisar
  for (const id of ['niche', 'audience', 'goal90Days']) session.inventory.approve(id, { content: `${SAMPLE_TEXT[id]} v2`, origin: 'player', now: NOW });
  await zoneFlow.approveZoneChoice('incomeSource', { optionId: 'affiliate' });
  assert.deepEqual(offers().map((o) => o.data), [{ worldId: W }]);
  session.worlds.get(W).status = 'closed';
  await zoneFlow.approveZoneChoice('incomeSource', { optionId: 'affiliate' });
  assert.equal(offers().length, 1);
});

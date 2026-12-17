// T091: guardado y continuación de la partida (005/FR-014 a FR-018, D39).
// Las partes que dependen de los flujos de puerta, jefe y modo guía quedan como pendientes
// hasta que existan (T037, T060, T086, T088).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GameSession } from '../../src/application/game-session.js';
import { MemoryProgressStore } from '../../src/adapters/storage/memory-progress-store.js';
import { createDemoAiAdapter } from '../../src/adapters/ai/demo-ai-adapter.js';
import { PIECE_STATUS } from '../../src/domain/piece.js';
import { createBossFlow } from '../../src/application/boss-flow.js';
import { createEventBus, WORLD3D_EVENTS, WORLD3D_COMMANDS } from '../../src/application/events.js';
import { CONTENT, SAMPLE_TEXT, NOW } from '../fixtures/world-fixture.js';

function newSession(store = new MemoryProgressStore()) {
  return new GameSession({ content: CONTENT, store, ai: createDemoAiAdapter(), clock: () => NOW });
}

class FailingStore extends MemoryProgressStore {
  async save() { return { ok: false, reason: 'unavailable' }; }
}

test('sin partida guardada, se empieza una nueva', async () => {
  const session = newSession();
  assert.deepEqual(await session.loadSavedGame(), { status: 'none' });
  assert.equal(session.inventory.list().length, 5);
});

test('cambiar los intereses guarda la partida y no toca ninguna pieza (004/FR-013)', async () => {
  const store = new MemoryProgressStore();
  const session = newSession(store);
  session.inventory.approve('niche', { content: SAMPLE_TEXT.niche, origin: 'ai', now: NOW });
  const before = JSON.stringify(session.inventory.toData());
  const result = await session.setInterests({ selected: ['cocina', 'plantas', 'viajes'], custom: 'motos' });
  assert.equal(result.ok, true);
  assert.equal(JSON.stringify(session.inventory.toData()), before);
  const saved = await store.load();
  assert.deepEqual(saved.playerContext.interests, ['cocina', 'plantas', 'viajes', 'motos']);
});

test('los intereses van de 3 a 5 de la lista, más uno escrito opcional (004/FR-010, FR-011)', async () => {
  const session = newSession();
  assert.deepEqual(await session.setInterests({ selected: ['cocina', 'plantas'] }), { ok: false, reason: 'tooFew' });
  assert.deepEqual(await session.setInterests({ selected: ['cocina', 'plantas', 'viajes', 'música', 'deporte', 'moda'] }), { ok: false, reason: 'tooMany' });
  assert.deepEqual(await session.setInterests({ selected: ['cocina', 'plantas', 'inventado'] }), { ok: false, reason: 'unknownInterest' });
  assert.deepEqual(await session.setInterests({ selected: ['cocina', 'plantas', 'viajes'], custom: 'x' }), { ok: false, reason: 'invalidCustom' });
  assert.deepEqual(await session.setInterests({ selected: ['cocina', 'cocina', 'plantas'] }), { ok: false, reason: 'tooFew' });
  assert.equal((await session.setInterests({ selected: ['cocina', 'plantas', 'viajes', 'música', 'deporte'], custom: '  ' })).ok, true);
});

test('continuar restaura la puerta con sus opciones mostradas y el punto de retorno (005/FR-016)', async () => {
  const store = new MemoryProgressStore();
  const first = newSession(store);
  first.inventory.approve('incomeSource', { content: SAMPLE_TEXT.incomeSource, origin: 'ai', now: NOW });
  first.gates.get('niche').addOptions([
    { text: 'Cocina casera', pros: 'a', risks: 'b', recommended: true },
    { text: 'Plantas', pros: 'a', risks: 'b', recommended: false },
  ], 'ai');
  first.setResume({ worldId: 'world-1', screen: 'gate', gateId: 'niche', awaitingGuideAnswer: true });
  await first.saveNow();

  // Recarga de la página: sesión nueva sobre el mismo almacenamiento.
  const second = newSession(store);
  assert.deepEqual(await second.loadSavedGame(), { status: 'found' });
  const resume = second.continueSavedGame();
  assert.deepEqual(resume, { worldId: 'world-1', screen: 'gate', gateId: 'niche', awaitingGuideAnswer: true });
  assert.deepEqual(second.gates.get('niche').shownTexts(), ['Cocina casera', 'Plantas']);
  assert.equal(second.inventory.get('incomeSource').content, SAMPLE_TEXT.incomeSource);
});

test('cargar no aplica la partida hasta que el jugador elige continuar', async () => {
  const store = new MemoryProgressStore();
  const first = newSession(store);
  first.inventory.approve('niche', { content: SAMPLE_TEXT.niche, origin: 'ai', now: NOW });
  await first.saveNow();
  const second = newSession(store);
  await second.loadSavedGame();
  assert.equal(second.inventory.get('niche').status, PIECE_STATUS.PENDING);
});

test('empezar de nuevo con partida guardada exige confirmación (005/FR-015)', async () => {
  const store = new MemoryProgressStore();
  const first = newSession(store);
  first.inventory.approve('niche', { content: SAMPLE_TEXT.niche, origin: 'ai', now: NOW });
  await first.saveNow();

  const second = newSession(store);
  await second.loadSavedGame();
  assert.deepEqual(await second.startNewGame(), { ok: false, reason: 'needsConfirmation' });
  assert.ok(await store.load(), 'sin confirmar no se borra nada');
  assert.deepEqual(await second.startNewGame({ confirmed: true }), { ok: true });
  assert.equal(await store.load(), null);
  assert.equal(second.inventory.get('niche').status, PIECE_STATUS.PENDING);
});

test('un fallo al guardar no deshace lo hecho y se avisa una sola vez (005/FR-018)', async () => {
  const session = newSession(new FailingStore());
  session.inventory.approve('niche', { content: SAMPLE_TEXT.niche, origin: 'ai', now: NOW });
  assert.deepEqual(await session.saveNow(), { ok: false, warn: true });
  assert.deepEqual(await session.saveNow(), { ok: false, warn: false });
  assert.equal(session.inventory.get('niche').content, SAMPLE_TEXT.niche);
});

test('datos ilegibles o de otra versión se informan y no se borran (005/FR-018)', async () => {
  const unreadable = new MemoryProgressStore();
  unreadable.load = async () => ({ error: 'unreadable' });
  assert.deepEqual(await newSession(unreadable).loadSavedGame(), { status: 'unreadable' });

  const other = new MemoryProgressStore();
  other.load = async () => ({ error: 'otherVersion' });
  assert.deepEqual(await newSession(other).loadSavedGame(), { status: 'otherVersion' });
});

test('una partida que no encaja con el contenido se trata como ilegible', async () => {
  const store = new MemoryProgressStore();
  await store.save({ version: 1, inventory: [{ id: 'otraPieza' }], worlds: [], gates: [], playerContext: {}, resume: null });
  const session = newSession(store);
  assert.deepEqual(await session.loadSavedGame(), { status: 'unreadable' });
  assert.equal(session.inventory.list().length, 5);
});

// Aprobar una pieza guarda la partida: tests/application/gate-flow.test.js (T037).
// getGuidePrompt guarda antes de devolver la pregunta: tests/application/guide-flow.test.js (T086).
// T060 y recarga en cada paso del jefe (010, T007). Contrato: contracts/jefe.md, "Momentos de guardado".
const BOSS_W = 'world-1';
const BOSS_REWARD = Array.from({ length: 10 }, (_, i) => `boss-w1-reward-${i + 1}`);
const BOSS_WARNING = { criterionId: 'clarity', pieceIds: ['niche'], explanation: 'Poco claro.' };

function bossAi(observations = []) {
  const calls = [];
  return {
    ...createDemoAiAdapter(),
    calls,
    reviewWorld: async () => {
      calls.push(1);
      return { ok: true, solid: [{ pieceId: 'audience', explanation: 'Encaja.' }], observations, deduced: { markets: ['España'], platforms: ['Instagram'] } };
    },
  };
}

/** Sesión sobre `store` con todo aprobado (solo la primera vez) y un flujo del jefe nuevo: simula una carga de la página. */
async function bossPage(store, ai = bossAi()) {
  const session = new GameSession({ content: CONTENT, store, ai, clock: () => NOW });
  const events = createEventBus();
  const commands = [];
  for (const name of Object.values(WORLD3D_COMMANDS)) events.on(name, (data) => commands.push({ name, data }));
  if ((await session.loadSavedGame()).status === 'found') session.continueSavedGame();
  else {
    for (const id of Object.keys(SAMPLE_TEXT)) session.inventory.approve(id, { content: SAMPLE_TEXT[id], origin: 'player', now: NOW });
    for (const gate of session.gates.values()) gate.resolve();
  }
  const flow = createBossFlow({
    session, ai, events, isPromise: () => false,
    content: { worldId: BOSS_W, rewardSparkIds: BOSS_REWARD, brokenGoalWarning: { criterionId: 'timeAndGoalCoherence', pieceId: 'goal90Days', explanation: 'x' } },
  });
  return { session, flow, events, commands, ai };
}

const settleBoss = () => new Promise((resolve) => setTimeout(resolve, 10));

test('aceptar una observación y cerrar un mundo guardan la partida (T060, FR-039)', async () => {
  const store = new MemoryProgressStore();
  const page = await bossPage(store, bossAi([BOSS_WARNING]));
  page.events.emit(WORLD3D_EVENTS.BOSS_DEFEATED, { worldId: BOSS_W, skipped: false });
  await settleBoss();
  await page.flow.requestReview(BOSS_W);
  assert.equal((await store.load()).worlds[0].observations[0].status, 'open');
  await page.flow.keepWarning(BOSS_W, 'clarity');
  assert.equal((await store.load()).worlds[0].observations[0].status, 'accepted');
  await page.flow.confirmMarkets(BOSS_W, { markets: ['España'], platforms: ['Instagram'] });
  assert.equal((await store.load()).worlds[0].deducedConfirmed, true);
  await page.flow.approveSummary(BOSS_W);
  const saved = await store.load();
  assert.equal(saved.worlds[0].status, 'closed');
  assert.deepEqual(saved.world3d.skills, ['impulse']);
});

test('recarga en cada paso del jefe: golpes, pelea ganada, revisión, mercados y cierre (SC-008, SC-009)', async () => {
  const store = new MemoryProgressStore();
  const ai = bossAi();

  // Pelea a medias: presentación vista y 2 golpes.
  let page = await bossPage(store, ai);
  assert.equal(page.flow.stateOf(BOSS_W).step, 'intro');
  page.events.emit(WORLD3D_EVENTS.BOSS_PRESENTED, { worldId: BOSS_W });
  page.events.emit(WORLD3D_EVENTS.BOSS_HIT, { worldId: BOSS_W, hits: 1 });
  page.events.emit(WORLD3D_EVENTS.BOSS_HIT, { worldId: BOSS_W, hits: 2 });
  await settleBoss();
  page = await bossPage(store, ai);
  assert.deepEqual({ step: page.flow.stateOf(BOSS_W).step, hits: page.flow.stateOf(BOSS_W).hits }, { step: 'fight', hits: 2 });

  // Pelea ganada sin revisión: se pide de nuevo.
  page.events.emit(WORLD3D_EVENTS.BOSS_DEFEATED, { worldId: BOSS_W, skipped: false });
  await settleBoss();
  page = await bossPage(store, ai);
  assert.deepEqual({ step: page.flow.stateOf(BOSS_W).step, phase: page.flow.stateOf(BOSS_W).phase }, { step: 'review', phase: 'request' });
  assert.equal(page.session.world3d.sparks, 10);

  // Revisión recibida: la misma, sin llamar otra vez a la IA.
  await page.flow.requestReview(BOSS_W);
  assert.equal(ai.calls.length, 1);
  page = await bossPage(store, ai);
  assert.equal(page.flow.stateOf(BOSS_W).step, 'markets');
  assert.deepEqual(page.flow.stateOf(BOSS_W).suggested, { markets: ['España'], platforms: ['Instagram'] });
  assert.equal(ai.calls.length, 1);

  // Mercados confirmados: resumen.
  await page.flow.confirmMarkets(BOSS_W, { markets: ['España'], platforms: ['Instagram'] });
  page = await bossPage(store, ai);
  assert.equal(page.flow.stateOf(BOSS_W).step, 'summary');

  // Mundo cerrado: Impulso y chispas conservados, resumen solo de lectura.
  await page.flow.approveSummary(BOSS_W);
  page = await bossPage(store, ai);
  assert.equal(page.flow.stateOf(BOSS_W).step, 'closed');
  assert.deepEqual(page.session.world3d.skills, ['impulse']);
  assert.equal(page.session.world3d.sparks, 10);
  assert.equal(page.flow.summaryOf(BOSS_W).summary.closed, true);
});

// --- B3: el contexto del jugador guardado se lee con claves y tipos conocidos ---

test('el contexto guardado ignora claves desconocidas y rechaza tipos o intereses inválidos', async () => {
  const mk = async (patch) => {
    const store = new MemoryProgressStore();
    const first = newSession(store);
    await first.saveNow();
    const saved = await store.load();
    saved.playerContext = { ...saved.playerContext, ...patch };
    await store.save(saved);
    const next = newSession(store);
    return { next, status: await next.loadSavedGame() };
  };
  const ok = await mk({ extra: '<img>', interests: ['cocina'] });
  assert.equal(ok.status.status !== 'unreadable', true);
  assert.equal('extra' in ok.next.playerContext, false);
  for (const patch of [{ interests: 'x' }, { interests: ['a'.repeat(41)] }, { interests: [1] }, { interests: ['a', 'b', 'c', 'd', 'e', 'f', 'g'] }, { assistMode: 'si' }]) {
    const bad = await mk(patch);
    assert.equal(bad.status.status, 'unreadable', JSON.stringify(patch));
  }
});

// T010: la sesión guarda y recupera lo nuevo del mundo 3D (plan 006): chispas, consejos
// desbloqueados, minijuegos hechos y confianza. Las piezas "por revisar" ya se guardan en el
// inventario; aquí se comprueba que sobreviven a la recarga junto con lo demás.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GameSession } from '../../src/application/game-session.js';
import { MemoryProgressStore } from '../../src/adapters/storage/memory-progress-store.js';
import { createDemoAiAdapter } from '../../src/adapters/ai/demo-ai-adapter.js';
import { PIECE_STATUS } from '../../src/domain/piece.js';
import { CONTENT, SAMPLE_TEXT, NOW } from '../fixtures/world-fixture.js';

/** `world3d` sin `signals` (campo del juego viejo, que se retira en T065): lo demás debe seguir igual. */
const noSignals = (world) => { const { signals, ...rest } = world; return rest; };

function newSession(store = new MemoryProgressStore()) {
  return new GameSession({ content: CONTENT, store, ai: createDemoAiAdapter(), clock: () => NOW });
}

test('una partida nueva empieza sin chispas, sin consejos, sin minijuegos y con confianza 60', () => {
  const session = newSession();
  assert.deepEqual(noSignals(session.world3d), { sparks: 0, tipsUnlocked: [], minigamesDone: [], zonesPresented: [], sparksCollected: [], zoneProposals: {}, boss: { hits: {} }, skills: [], trust: 60 });
});

test('chispas, consejos, minijuegos y confianza sobreviven a una recarga', async () => {
  const store = new MemoryProgressStore();
  const first = newSession(store);
  first.world3d.sparks = 7;
  first.world3d.tipsUnlocked.push('tip-hooks');
  first.world3d.minigamesDone.push('incomeSource:ugc');
  first.world3d.trust = 45;
  await first.saveNow();

  const second = newSession(store);
  assert.deepEqual(await second.loadSavedGame(), { status: 'found' });
  second.continueSavedGame();
  assert.deepEqual(noSignals(second.world3d), { sparks: 7, tipsUnlocked: ['tip-hooks'], minigamesDone: ['incomeSource:ugc'], zonesPresented: [], sparksCollected: [], zoneProposals: {}, boss: { hits: {} }, skills: [], trust: 45 });
});

test('markZonePresented guarda sin duplicados y sobrevive a una recarga', async () => {
  const store = new MemoryProgressStore();
  const first = newSession(store);
  assert.deepEqual(await first.markZonePresented('incomeSource'), { ok: true });
  await first.markZonePresented('incomeSource');
  await first.markZonePresented('niche');
  assert.deepEqual(first.world3d.zonesPresented, ['incomeSource', 'niche']);

  const second = newSession(store);
  await second.loadSavedGame();
  second.continueSavedGame();
  assert.deepEqual(second.world3d.zonesPresented, ['incomeSource', 'niche']);
});

test('zonesPresented inválido o ausente se lee como vacío y no hace ilegible la partida', async () => {
  for (const value of ['no', [1, 2], undefined]) {
    const store = new MemoryProgressStore();
    const saved = newSession(store).toSavedGame();
    saved.world3d.zonesPresented = value;
    await store.save(saved);
    const session = newSession(store);
    assert.deepEqual(await session.loadSavedGame(), { status: 'found' });
    session.continueSavedGame();
    assert.deepEqual(session.world3d.zonesPresented, []);
  }
});

test('las piezas por revisar siguen por revisar tras una recarga', async () => {
  const store = new MemoryProgressStore();
  const first = newSession(store);
  first.inventory.approve('incomeSource', { content: SAMPLE_TEXT.incomeSource, origin: 'catalog', now: NOW });
  first.inventory.approve('niche', { content: SAMPLE_TEXT.niche, origin: 'ai', now: NOW });
  first.inventory.approve('incomeSource', { content: 'Marketing de afiliados', origin: 'catalog', now: NOW });
  assert.equal(first.inventory.get('niche').status, PIECE_STATUS.NEEDS_REVIEW);
  await first.saveNow();

  const second = newSession(store);
  await second.loadSavedGame();
  second.continueSavedGame();
  assert.equal(second.inventory.get('niche').status, PIECE_STATUS.NEEDS_REVIEW);
  assert.equal(second.inventory.get('niche').content, SAMPLE_TEXT.niche);
  assert.equal(second.inventory.get('incomeSource').origin, 'catalog');
});

test('una partida guardada antes del mundo 3D se abre con los valores de partida', async () => {
  const store = new MemoryProgressStore();
  const old = newSession(store).toSavedGame();
  delete old.world3d;
  await store.save(old);
  const session = newSession(store);
  assert.deepEqual(await session.loadSavedGame(), { status: 'found' });
  session.continueSavedGame();
  assert.deepEqual(noSignals(session.world3d), { sparks: 0, tipsUnlocked: [], minigamesDone: [], zonesPresented: [], sparksCollected: [], zoneProposals: {}, boss: { hits: {} }, skills: [], trust: 60 });
});

test('datos del mundo 3D con forma inválida hacen la partida ilegible, sin romper nada', async () => {
  const store = new MemoryProgressStore();
  const bad = newSession(store).toSavedGame();
  bad.world3d = { sparks: -3, tipsUnlocked: 'no', minigamesDone: [], trust: 500 };
  await store.save(bad);
  const session = newSession(store);
  assert.deepEqual(await session.loadSavedGame(), { status: 'unreadable' });
  assert.equal(session.world3d.sparks, 0);
});

test('empezar de nuevo borra lo del mundo 3D', async () => {
  const session = newSession();
  session.world3d.sparks = 4;
  await session.startNewGame();
  assert.equal(session.world3d.sparks, 0);
});

// --- Señales y propuestas guardadas (007, T003, ajuste A12) ---

const PROPOSALS = {
  niche: {
    kind: 'personas',
    items: [{ id: 'p1', mainNiche: 'Cocina', subNiche: 'Rápida', microNiche: 'Para estudiantes', publicLabel: 'Cocina fácil', advantage: 'a', risk: 'r', recommended: true }],
    basedOn: { pieces: { incomeSource: 'UGC AI para marcas' }, input: { theme: 'cena' } },
  },
};

test('zoneProposals sobrevive a guardar y recargar', async () => {
  const store = new MemoryProgressStore();
  const first = newSession(store);
  first.world3d.zoneProposals = structuredClone(PROPOSALS);
  await first.saveNow();
  const second = newSession(store);
  assert.deepEqual(await second.loadSavedGame(), { status: 'found' });
  second.continueSavedGame();
  assert.deepEqual(second.world3d.zoneProposals, PROPOSALS);
  assert.deepEqual(second.toSavedGame().world3d.zoneProposals, PROPOSALS);
});

test('zoneProposals mal formado se lee como {} sin hacer ilegible la partida', async () => {
  for (const zoneProposals of ['no', [1], undefined, null]) {
    const store = new MemoryProgressStore();
    const saved = newSession(store).toSavedGame();
    saved.world3d.zoneProposals = zoneProposals;
    await store.save(saved);
    const session = newSession(store);
    assert.deepEqual(await session.loadSavedGame(), { status: 'found' });
    session.continueSavedGame();
    assert.deepEqual(session.world3d.zoneProposals, {});
  }
});

test('una zona de zoneProposals con forma inválida se descarta sola y las demás se conservan', async () => {
  const bad = (patch) => ({ ...structuredClone(PROPOSALS.niche), ...patch });
  const tooMany = Array.from({ length: 7 }, (_, i) => ({ id: `p${(i % 6) + 1}`, text: 'x' }));
  const cases = {
    unknownKind: bad({ kind: 'otra' }),
    noItems: bad({ items: [] }),
    tooMany: bad({ items: tooMany }),
    longText: bad({ items: [{ id: 'p1', text: 'x'.repeat(301) }] }),
    badId: bad({ items: [{ id: 'zz', text: 'x' }] }),
    badValue: bad({ items: [{ id: 'p1', text: { a: 1 } }] }),
    noBasis: bad({ basedOn: undefined }),
    longBasis: bad({ basedOn: { pieces: { a: 'x'.repeat(501) }, input: {} } }),
  };
  const store = new MemoryProgressStore();
  const saved = newSession(store).toSavedGame();
  saved.world3d.zoneProposals = { ...cases, good: structuredClone(PROPOSALS.niche) };
  await store.save(saved);
  const session = newSession(store);
  assert.deepEqual(await session.loadSavedGame(), { status: 'found' });
  session.continueSavedGame();
  assert.deepEqual(Object.keys(session.world3d.zoneProposals), ['good']);
});

test('una partida de antes de 007 (sin zoneProposals) se abre con {}', async () => {
  const store = new MemoryProgressStore();
  const old = newSession(store).toSavedGame();
  delete old.world3d.zoneProposals;
  await store.save(old);
  const session = newSession(store);
  assert.deepEqual(await session.loadSavedGame(), { status: 'found' });
  session.continueSavedGame();
  assert.deepEqual(session.world3d.zoneProposals, {});
});

// --- Escalada de la especialidad: forma viva y guardada de zoneProposals.niche (007, T057, E1, E3) ---

const item = (name, extra = {}) => ({ name, competition: 'medium', advantage: 'Es fácil de mostrar.', risk: 'Hay mucha oferta.', recommended: false, source: 'ai', ...extra });
const climbBlock = () => ({
  kind: 'nicheBatch',
  basedOn: { pieces: { incomeSource: 'UGC AI para marcas' }, input: {} },
  current: 'tech',
  stalls: {
    tech: {
      items: {
        s1: item('Apps de IA', { recommended: true }), s2: item('IA para estudiar'), s3: item('Gadgets', { source: 'fallback' }),
        s1m1: item('Apps de IA: desde casa', { competition: 'unknown', publicLabel: 'Apps de IA' }),
        o1m1: item('Micro de un subnivel propio'),
      },
      decks: { sub: [['s1', 's2', 's3']], 'micro:s1': [['s1m1']], 'micro:own:1': [['o1m1']] },
      ownSubs: { 1: 'Mi subnicho propio' },
    },
    lifestyle: { items: { s1: item('Rutinas') }, decks: { sub: [['s1']] } },
  },
});
const savedClimb = () => {
  const saved = climbBlock();
  delete saved.stalls.lifestyle;
  delete saved.stalls.tech.ownSubs;
  delete saved.stalls.tech.decks['micro:own:1'];
  delete saved.stalls.tech.items.o1m1;
  return saved;
};

test('al guardar solo se conserva el puesto actual, sin ownSubs, sin mazos propios y sin elementos huérfanos; lo vivo no cambia', async () => {
  const store = new MemoryProgressStore();
  const first = newSession(store);
  first.world3d.zoneProposals = { niche: climbBlock() };
  const live = structuredClone(first.world3d.zoneProposals);
  assert.deepEqual(first.toSavedGame().world3d.zoneProposals, { niche: savedClimb() });
  assert.deepEqual(first.world3d.zoneProposals, live);
  await first.saveNow();
  const second = newSession(store);
  assert.deepEqual(await second.loadSavedGame(), { status: 'found' });
  second.continueSavedGame();
  assert.deepEqual(second.world3d.zoneProposals, { niche: savedClimb() });
});

test('el bloque de la escalada con "Otro" conserva ownMain y exige que exista', () => {
  const session = newSession();
  const other = { ...climbBlock(), current: 'other', ownMain: 'Cine de terror', stalls: { other: { items: { s1: item('Slashers') }, decks: { sub: [['s1']] } } } };
  session.world3d.zoneProposals = { niche: other };
  assert.equal(session.toSavedGame().world3d.zoneProposals.niche.ownMain, 'Cine de terror');
  session.world3d.zoneProposals = { niche: { ...other, ownMain: undefined } };
  assert.deepEqual(session.toSavedGame().world3d.zoneProposals, {});
});

test('una forma inválida de la escalada se descarta sola, sin romper la partida ni las otras zonas', async () => {
  const bad = (patch) => ({ ...savedClimb(), ...patch });
  const withTech = (patch) => bad({ stalls: { tech: { ...savedClimb().stalls.tech, ...patch } } });
  const cases = [
    bad({ current: 'nope' }),
    bad({ basedOn: undefined }),
    bad({ kind: 'nichePaths' }),
    withTech({ items: { ...savedClimb().stalls.tech.items, s1: item('x'.repeat(121)) } }),
    withTech({ items: { ...savedClimb().stalls.tech.items, s1: item('Ok', { competition: 'enorme' }) } }),
    withTech({ items: { ...savedClimb().stalls.tech.items, s1: item('Ok', { source: 'otro' }) } }),
    withTech({ items: { ...savedClimb().stalls.tech.items, s1: item('Ok', { advantage: 'x'.repeat(141) }) } }),
    withTech({ items: { ...savedClimb().stalls.tech.items, s1: item('Ok', { publicLabel: 'x'.repeat(41) }) } }),
    withTech({ decks: { sub: [['s1', 's2', 's3', 's1']] } }),
    withTech({ decks: { sub: [['s1'], ['s2'], ['s3'], ['s1'], ['s2'], ['s3']] } }),
    withTech({ decks: { sub: [['s9']] } }),
    withTech({ decks: { sub: [['s1m1']], 'micro:s1': [['s1']] } }),
    withTech({ decks: { sub: [[]] } }),
    withTech({ decks: { sub: 'no' } }),
  ];
  for (const niche of cases) {
    const store = new MemoryProgressStore();
    const saved = newSession(store).toSavedGame();
    saved.world3d.zoneProposals = { niche, good: structuredClone(PROPOSALS.niche) };
    await store.save(saved);
    const session = newSession(store);
    assert.deepEqual(await session.loadSavedGame(), { status: 'found' });
    session.continueSavedGame();
    assert.deepEqual(Object.keys(session.world3d.zoneProposals), ['good'], JSON.stringify(niche).slice(0, 120));
  }
});

test('los signals guardados en partidas anteriores se ignoran sin error (D80)', async () => {
  const store = new MemoryProgressStore();
  const saved = newSession(store).toSavedGame();
  saved.world3d.signals = ['cooking', 'travel'];
  await store.save(saved);
  const session = newSession(store);
  assert.deepEqual(await session.loadSavedGame(), { status: 'found' });
  session.continueSavedGame();
  assert.deepEqual(session.toSavedGame().world3d.signals ?? [], []);
});

// --- Jefe del Mundo 1 (010, T004): contracts/jefe.md, "Datos que guarda la partida" ---

test('una partida nueva empieza sin golpes ni habilidades', () => {
  const session = newSession();
  assert.deepEqual(session.world3d.boss, { hits: {} });
  assert.deepEqual(session.world3d.skills, []);
});

test('boss.hits, skills y la presentación del jefe sobreviven a toSavedGame y a una recarga', async () => {
  const store = new MemoryProgressStore();
  const first = newSession(store);
  first.world3d.boss.hits['world-1'] = 2;
  first.world3d.skills.push('impulse');
  await first.markZonePresented('boss:world-1');
  const saved = first.toSavedGame();
  assert.deepEqual(saved.world3d.boss, { hits: { 'world-1': 2 } });
  assert.deepEqual(saved.world3d.skills, ['impulse']);
  assert.equal('presented' in saved.world3d.boss, false);

  const second = newSession(store);
  assert.deepEqual(await second.loadSavedGame(), { status: 'found' });
  second.continueSavedGame();
  assert.deepEqual(second.world3d.boss, { hits: { 'world-1': 2 } });
  assert.deepEqual(second.world3d.skills, ['impulse']);
  assert.deepEqual(second.world3d.zonesPresented, ['boss:world-1']);
});

test('una partida vieja sin boss ni skills se abre con valores vacíos y la pelea pendiente', async () => {
  const store = new MemoryProgressStore();
  const saved = newSession(store).toSavedGame();
  delete saved.world3d.boss;
  delete saved.world3d.skills;
  await store.save(saved);
  const session = newSession(store);
  assert.deepEqual(await session.loadSavedGame(), { status: 'found' });
  session.continueSavedGame();
  assert.deepEqual(session.world3d.boss, { hits: {} });
  assert.deepEqual(session.world3d.skills, []);
  assert.equal(session.worlds.get('world-1').bossFight, 'pending');
});

test('boss y skills con forma mala se leen como vacíos; los golpes fuera de 1 o 2 se descartan', async () => {
  for (const [boss, skills, expectedBoss, expectedSkills] of [
    ['no', 'no', { hits: {} }, []],
    [{ hits: 'no' }, [1, 2], { hits: {} }, []],
    [{ hits: { 'world-1': 3, 'world-2': 0, 'world-3': 'x', 'world-4': 1 } }, ['impulse', 'impulse'], { hits: { 'world-4': 1 } }, ['impulse']],
  ]) {
    const store = new MemoryProgressStore();
    const saved = newSession(store).toSavedGame();
    saved.world3d.boss = boss;
    saved.world3d.skills = skills;
    await store.save(saved);
    const session = newSession(store);
    assert.deepEqual(await session.loadSavedGame(), { status: 'found' });
    session.continueSavedGame();
    assert.deepEqual(session.world3d.boss, expectedBoss);
    assert.deepEqual(session.world3d.skills, expectedSkills);
  }
});

test('SAVED_GAME_VERSION no cambia con el jefe', () => {
  assert.equal(newSession().toSavedGame().version, 1);
});

test('collectSparks recoge varias chispas con un solo guardado, sin repetir ids', async () => {
  let saves = 0;
  class CountingStore extends MemoryProgressStore { async save(g) { saves += 1; return super.save(g); } }
  const session = newSession(new CountingStore());
  const ids = Array.from({ length: 10 }, (_, i) => `boss-w1-reward-${i + 1}`);
  const result = await session.collectSparks(ids);
  assert.equal(result.ok, true);
  assert.equal(result.sparks, 10);
  assert.equal(saves, 1);
  assert.equal(session.world3d.tipsUnlocked.length, 1);
  const again = await session.collectSparks(ids);
  assert.equal(again.sparks, 10);
  assert.equal(session.world3d.sparksCollected.length, 10);
  assert.deepEqual(await session.collectSparks(['']), { ok: false, reason: 'invalidSpark' });
});

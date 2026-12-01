// T057 (007, Fase 2b): escalada de la especialidad. Casos de uso de `zoneProposals` (tandas, repaso,
// recomendar puesto), reglas puras de `niche-rules` (respaldo, reparto en tandas, pieza) y la regla de
// oro: ninguna acción de la escalada aprueba (SC-003).
// Contrato: specs/007-mundo-1-zonas/contracts/zonas-jugables.md, "Zona 2: escalada".

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NICHE_RULES, recommendStall, fallbackBatch, refineBatch } from '../../src/application/zones/niche-rules.js';
import { ZONE_RULES, rulesOf } from '../../src/application/zones/index.js';
import { createDemoAiAdapter } from '../../src/adapters/ai/demo-ai-adapter.js';
import { WORLD3D_COMMANDS } from '../../src/application/events.js';
import { setupPlayed, approveDirect, commandsNamed, PLAYED_CONTENT, NICHE_ZONE } from '../fixtures/played-fixture.js';

const FENCE = '```';
const NOTE = (advantage, risk) => ({ advantage, risk });
const RULES_DATA = {
  stalls: [
    { id: 'tech', name: 'Inteligencia artificial y tecnología', shortName: 'IA y tecnología', interest: 'high', competition: 'medium', fallbackSubs: ['Apps de IA', 'Tecnología básica', 'IA para estudiar', 'Gadgets baratos', 'Seguridad digital', 'Tecnología para mayores'] },
    { id: 'lifestyle', name: 'Lifestyle', shortName: 'Lifestyle', interest: 'high', competition: 'high', fallbackSubs: ['Rutinas de mañana', 'Orden en casa', 'Vida en la ciudad', 'Cocina rápida', 'Vida sostenible', 'Planes baratos'] },
    { id: 'travel', name: 'Viajes', shortName: 'Viajes', interest: 'medium', competition: 'high', fallbackSubs: ['Viajar barato', 'Escapadas', 'Viajar en tren', 'Comida local', 'Viajes en solitario', 'Rutas cercanas'] },
    { id: 'financeBusiness', name: 'Finanzas y negocios', shortName: 'Finanzas', interest: 'medium', competition: 'medium', fallbackSubs: ['Finanzas básicas', 'Emprender', 'Productividad', 'Gastos del hogar', 'Ahorro estudiantil', 'Herramientas'] },
  ],
  fallback: { microAngles: ['para empezar de cero', 'en pocos minutos al día', 'desde casa', 'para estudiantes', 'para quien trabaja', 'en fin de semana', 'con poco presupuesto', 'en compañía', 'paso a paso'],
  levelTexts: {
    high: NOTE('Es un tema que mucha gente reconoce.', 'Hay muchas cuentas parecidas.'),
    medium: NOTE('Hay público y todavía caben estilos nuevos.', 'Necesita un toque propio para distinguirse.'),
    low: NOTE('Pocas cuentas lo tratan.', 'El público es más pequeño.'),
    unknownMicro: NOTE('Es un enfoque concreto del subnicho.', 'Su competencia no está medida: compruébala antes de decidir.'),
    unknownOwn: NOTE('Es tu idea: suena a ti.', 'Aún no está medida: compruébala antes de decidir.'),
  } },
};
const ZONE = { ...NICHE_ZONE, proposalKind: 'nicheBatch', instruction: 'Propón opciones.', rulesData: RULES_DATA };
const content = { ...PLAYED_CONTENT, niche: ZONE };
const rules = { niche: NICHE_RULES };

const names = (list) => list.map((n) => ({ name: n, competition: 'medium', advantage: 'Es fácil de mostrar.', risk: 'Hay mucha oferta.' }));
const batchOf = (list, withStar = true) => names(list).map((item, i) => ({ ...item, recommended: withStar && i === 0 }));

/** IA de mentira: `handler(request, n)` devuelve el resultado de `proposeZoneItems`. Anota las llamadas. */
function fakeAi(handler) {
  const calls = [];
  const ai = { ...createDemoAiAdapter(), proposeZoneItems: async (request, opts) => { calls.push({ request, opts }); return handler(request, calls.length, opts); } };
  return { ai, calls };
}
/** Cada llamada trae tres nombres nuevos (`A1`…). */
const counting = (stars = true) => fakeAi((request, n) => ({ ok: true, items: batchOf([`Opción ${n}a`, `Opción ${n}b`, `Opción ${n}c`], stars) }));

function setup(aiBundle = counting()) {
  const s = setupPlayed({ ai: aiBundle.ai, zoneContent: content, rules });
  approveDirect(s.session, ['incomeSource']);
  return { ...s, calls: aiBundle.calls };
}

const SUB = (stallId = 'tech', extra = {}) => ({ stallId, level: 'sub', ...extra });
const MICRO = (parentId, stallId = 'tech', extra = {}) => ({ stallId, level: 'micro', parentId, ...extra });
const block = (session) => session.world3d.zoneProposals.niche;
const idsOf = (batch) => batch.map((item) => item.id);

test('la zona 2 está registrada en ZONE_RULES', () => {
  assert.equal(rulesOf({ rules: 'niche' }, ZONE_RULES), NICHE_RULES);
});

// --- requestNicheBatch ---

test('la primera tanda se guarda y se vuelve a dar sin llamar a la IA', async () => {
  const { proposals, calls, session, commands } = setup();
  const first = await proposals.requestNicheBatch(SUB());
  assert.equal(first.ok, true);
  assert.equal(first.deckKey, 'sub');
  assert.deepEqual(idsOf(first.batch), ['s1', 's2', 's3']);
  assert.equal(first.batchIndex, 0);
  assert.equal(first.total, 1);
  assert.equal(first.exhausted, false);
  assert.equal(first.fromCache, false);
  assert.equal(first.fromFallback, false);
  assert.equal(first.batch.every((i) => i.source === 'ai'), true);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].request.kind, 'nicheBatch');
  assert.deepEqual(calls[0].request.pieces, { incomeSource: 'UGC AI para marcas' });
  assert.equal('signals' in calls[0].request, false);
  assert.equal(calls[0].request.input.level, 'sub');
  assert.equal(calls[0].request.input.mainNiche, 'Inteligencia artificial y tecnología');
  assert.equal(calls[0].request.input.count, 3);
  assert.deepEqual(calls[0].request.input.exclude, []);

  assert.equal(block(session).kind, 'nicheBatch');
  assert.equal(block(session).current, 'tech');
  assert.deepEqual(block(session).basedOn, { pieces: { incomeSource: 'UGC AI para marcas' }, input: {} });
  assert.deepEqual(block(session).stalls.tech.decks.sub, [['s1', 's2', 's3']]);
  assert.equal(commandsNamed(commands, WORLD3D_COMMANDS.SHOW_PROPOSALS).length, 0);

  const again = await proposals.requestNicheBatch(SUB());
  assert.equal(again.ok, true);
  assert.equal(again.fromCache, true);
  assert.deepEqual(idsOf(again.batch), ['s1', 's2', 's3']);
  assert.equal(calls.length, 1);
});

test('fresh pide otra tanda excluyendo todo lo visto del mazo y la agrega', async () => {
  const { proposals, calls } = setup();
  await proposals.requestNicheBatch(SUB());
  const second = await proposals.requestNicheBatch(SUB(), { fresh: true });
  assert.equal(second.ok, true);
  assert.deepEqual(idsOf(second.batch), ['s4', 's5', 's6']);
  assert.equal(second.batchIndex, 1);
  assert.equal(second.total, 2);
  assert.equal(calls.length, 2);
  assert.equal(calls[1].opts.fresh, true);
  assert.deepEqual(calls[1].request.input.exclude, ['Opción 1a', 'Opción 1b', 'Opción 1c']);
  const third = await proposals.requestNicheBatch(SUB(), { fresh: true });
  assert.equal(third.total, 3);
  assert.equal(calls[2].request.input.exclude.length, 6);
});

test('una micro tanda lleva el subnivel pisado y su propio mazo (micro:<id>)', async () => {
  const { proposals, calls, session } = setup();
  const subs = await proposals.requestNicheBatch(SUB());
  const micro = await proposals.requestNicheBatch(MICRO('s2'));
  assert.equal(micro.ok, true);
  assert.equal(micro.deckKey, 'micro:s2');
  assert.deepEqual(idsOf(micro.batch), ['s2m1', 's2m2', 's2m3']);
  assert.equal(calls[1].request.input.level, 'micro');
  assert.equal(calls[1].request.input.subNiche, subs.batch[1].name);
  assert.equal(typeof micro.batch[0].publicLabel, 'string');
  assert.deepEqual(block(session).stalls.tech.decks['micro:s2'], [['s2m1', 's2m2', 's2m3']]);
  assert.equal((await proposals.requestNicheBatch(MICRO('s9'))).ok, false);
});

test('un subnivel propio se anota en el bloque vivo y su mazo es micro:own:<n>', async () => {
  const { proposals, calls, session } = setup();
  await proposals.requestNicheBatch(SUB());
  const own = await proposals.requestNicheBatch({ stallId: 'tech', level: 'micro', parentOwn: 'Mi subnicho propio' });
  assert.equal(own.ok, true);
  assert.equal(own.deckKey, 'micro:own:1');
  assert.deepEqual(idsOf(own.batch), ['o1m1', 'o1m2', 'o1m3']);
  assert.equal(calls[1].request.input.subNiche, 'Mi subnicho propio');
  assert.equal(block(session).stalls.tech.ownSubs[1], 'Mi subnicho propio');
  const again = await proposals.requestNicheBatch({ stallId: 'tech', level: 'micro', parentOwn: 'mi SUBNICHO propio' });
  assert.equal(again.deckKey, 'micro:own:1');
  assert.equal(again.fromCache, true);
  const other = await proposals.requestNicheBatch({ stallId: 'tech', level: 'micro', parentOwn: 'Otro distinto' });
  assert.equal(other.deckKey, 'micro:own:2');
});

test('los textos propios escritos en el piso viajan en exclude', async () => {
  const { proposals, calls } = setup();
  await proposals.requestNicheBatch(SUB('tech', { written: ['Mi idea escrita'] }));
  assert.ok(calls[0].request.input.exclude.includes('Mi idea escrita'));
});

test('con 5 tandas el mazo está agotado: no llama a la IA y repasa con nicheBatchAt', async () => {
  const { proposals, calls } = setup();
  for (let i = 0; i < 5; i += 1) assert.equal((await proposals.requestNicheBatch(SUB(), { fresh: true })).ok, true);
  assert.equal(calls.length, 5);
  const done = await proposals.requestNicheBatch(SUB(), { fresh: true });
  assert.deepEqual(done, { ok: true, deckKey: 'sub', batch: null, batchIndex: 4, total: 5, exhausted: true, fromCache: true, fromFallback: false });
  assert.equal(calls.length, 5);
  const back = proposals.nicheBatchAt('tech', 'sub', 1);
  assert.deepEqual(back.ok && idsOf(back.batch), ['s4', 's5', 's6']);
  assert.equal(back.total, 5);
});

test('nicheBatchAt es puro: sin IA ni guardado; mazo o índice desconocidos dan unknownDeck', async () => {
  const { proposals, calls, session } = setup();
  assert.deepEqual(proposals.nicheBatchAt('tech', 'sub', 0), { ok: false, reason: 'unknownDeck' });
  await proposals.requestNicheBatch(SUB());
  const before = JSON.stringify(session.world3d);
  const at = proposals.nicheBatchAt('tech', 'sub', 0);
  assert.equal(at.ok, true);
  assert.equal(at.batch[0].name, 'Opción 1a');
  assert.equal(JSON.stringify(session.world3d), before);
  assert.equal(calls.length, 1);
  for (const args of [['tech', 'sub', 3], ['tech', 'sub', -1], ['lifestyle', 'sub', 0], ['tech', 'micro:s1', 0], ['tech', 'sub', 'x']]) {
    assert.deepEqual(proposals.nicheBatchAt(...args), { ok: false, reason: 'unknownDeck' });
  }
});

test('una estrella como mucho por tanda: la primera marcada; sin marcas, sin estrella (D80)', async () => {
  const many = fakeAi(() => ({ ok: true, items: names(['Uno', 'Dos', 'Tres']).map((i) => ({ ...i, recommended: true })) }));
  const a = setup(many);
  assert.deepEqual((await a.proposals.requestNicheBatch(SUB())).batch.map((i) => i.recommended), [true, false, false]);
  const none = setup(counting(false));
  assert.deepEqual((await none.proposals.requestNicheBatch(SUB())).batch.map((i) => i.recommended), [false, false, false]);
});

test('los nombres repetidos de la respuesta o de lo ya visto se descartan; ids no vienen de la IA', async () => {
  let n = 0;
  const bundle = fakeAi(() => {
    n += 1;
    return n === 1
      ? { ok: true, items: batchOf(['Uno', 'Dos', 'Tres']).map((i, k) => ({ ...i, id: `p${k}` })) }
      : { ok: true, items: batchOf(['uno', 'DÓS', 'Cuatro', 'Cuatro', 'Cinco']) };
  });
  const { proposals } = setup(bundle);
  const first = await proposals.requestNicheBatch(SUB());
  assert.deepEqual(idsOf(first.batch), ['s1', 's2', 's3']);
  const second = await proposals.requestNicheBatch(SUB(), { fresh: true });
  assert.deepEqual(second.batch.map((i) => i.name).slice(0, 2), ['Cuatro', 'Cinco']); // lo repetido se descartó
  assert.equal(second.batch.length, 3); // y la tercera sale del respaldo
  assert.deepEqual(idsOf(second.batch), ['s4', 's5', 's6']);
});

// --- respaldo, fallos y modo guía ---

test('si la IA falla se usa el respaldo del contenido: se guarda en el mazo, sin estrella y cuenta para las 5', async () => {
  const { proposals, calls, session, commands } = setup(fakeAi(() => ({ ok: false, reason: 'failed' })));
  const first = await proposals.requestNicheBatch(SUB());
  assert.equal(first.ok, true);
  assert.equal(first.fromFallback, true);
  assert.equal(first.fallbackReason, 'failed');
  assert.deepEqual(first.batch.map((i) => i.name), ['Apps de IA', 'Tecnología básica', 'IA para estudiar']);
  assert.equal(first.batch.every((i) => i.source === 'fallback' && i.recommended === false), true);
  assert.deepEqual(first.batch.map((i) => i.competition), ['low', 'low', 'low']);
  assert.equal(first.batch[0].advantage, RULES_DATA.fallback.levelTexts.low.advantage);
  assert.equal(block(session).stalls.tech.items.s1.source, 'fallback');
  const second = await proposals.requestNicheBatch(SUB(), { fresh: true });
  assert.deepEqual(second.batch.map((i) => i.name), ['Gadgets baratos', 'Seguridad digital', 'Tecnología para mayores']);
  assert.equal(second.total, 2);
  const third = await proposals.requestNicheBatch(SUB(), { fresh: true });
  assert.equal(third.ok, false);
  assert.equal(third.reason, 'failed');
  assert.equal(third.canRetry, true);
  assert.equal(third.canOwn, true);
  assert.equal(calls.length, 3);
  assert.equal(commandsNamed(commands, WORLD3D_COMMANDS.PROPOSALS_FAILED).length, 1);
});

test('micro nichos de respaldo: "{subnivel}: {ángulo}", competencia unknown y etiqueta recortada a 40', async () => {
  const { proposals } = setup(fakeAi(() => ({ ok: false, reason: 'failed' })));
  const subs = await proposals.requestNicheBatch(SUB());
  const micro = await proposals.requestNicheBatch(MICRO('s1'));
  assert.equal(micro.fromFallback, true);
  assert.deepEqual(micro.batch.map((i) => i.name), [`${subs.batch[0].name}: para empezar de cero`, `${subs.batch[0].name}: en pocos minutos al día`, `${subs.batch[0].name}: desde casa`]);
  assert.equal(micro.batch[0].competition, 'unknown');
  assert.equal(micro.batch[0].publicLabel, subs.batch[0].name);
  assert.equal(micro.batch[0].risk, RULES_DATA.fallback.levelTexts.unknownMicro.risk);
});

test('reintentar solo tras badAnswer o failed; la aplicación nunca reintenta sola', async () => {
  for (const [reason, canRetry] of [['badAnswer', true], ['failed', true], ['busy', false], ['unavailable', false]]) {
    const { proposals, calls, session } = setup(fakeAi(() => ({ ok: false, reason })));
    const result = await proposals.requestNicheBatch({ stallId: 'other', ownMain: 'Cine de terror', level: 'sub' });
    assert.equal(result.ok, false);
    assert.equal(result.reason, reason);
    assert.equal(result.canRetry, canRetry);
    assert.equal(result.canOwn, true);
    assert.equal(calls.length, 1);
    if (reason === 'unavailable') {
      assert.equal(result.switchedToGuide, true);
      assert.equal(session.aiMode, 'guide');
    }
  }
});

test('una respuesta inválida de la IA (ni una opción) es badAnswer', async () => {
  const { proposals } = setup(fakeAi(() => ({ ok: true, items: [{ nombre: 'x' }] })));
  const result = await proposals.requestNicheBatch({ stallId: 'other', ownMain: 'Cine de terror', level: 'sub' });
  assert.deepEqual([result.ok, result.reason, result.canRetry], [false, 'badAnswer', true]);
});

test('modo guía: tanda de respaldo con guide (pide hasta 9); sin respaldo, guideMode', async () => {
  const { proposals, calls, session } = setup();
  session.aiMode = 'guide';
  const first = await proposals.requestNicheBatch(SUB());
  assert.equal(first.ok, true);
  assert.equal(first.fromFallback, true);
  assert.equal(first.fallbackReason, 'guideMode');
  assert.equal(first.guide.kind, 'nicheBatch');
  assert.equal(first.guide.request.input.count, 9);
  const other = await proposals.requestNicheBatch({ stallId: 'other', ownMain: 'Cine de terror', level: 'sub' });
  assert.equal(other.ok, false);
  assert.equal(other.reason, 'guideMode');
  assert.equal(other.canOwn, true);
  assert.equal(other.guide.kind, 'nicheBatch');
  assert.equal(calls.length, 0);
});

test('readNicheBatchGuideAnswer lee de 3 a 9, las reparte en tandas de 3 y las agrega al mazo', async () => {
  const { proposals, session } = setup();
  session.aiMode = 'guide';
  const nine = Array.from({ length: 9 }, (_, n) => ({ name: `Pegada ${n + 1}`, competition: 'low', advantage: 'Es fácil.', risk: 'Es pequeño.', recommended: n % 3 === 0 }));
  const result = await proposals.readNicheBatchGuideAnswer(SUB(), `${FENCE}json\n${JSON.stringify(nine)}\n${FENCE}`);
  assert.equal(result.ok, true);
  assert.equal(result.total, 3);
  assert.deepEqual(idsOf(result.batch), ['s1', 's2', 's3']);
  assert.deepEqual(block(session).stalls.tech.decks.sub, [['s1', 's2', 's3'], ['s4', 's5', 's6'], ['s7', 's8', 's9']]);
  assert.equal(block(session).stalls.tech.items.s5.source, 'ai');
  const bad = await proposals.readNicheBatchGuideAnswer(SUB(), 'no es json');
  assert.deepEqual([bad.ok, bad.reason, bad.canRetry, bad.canOwn], [false, 'badAnswer', true, true]);
  assert.equal(bad.detail, 'noJson');
});

test('una respuesta pegada no pasa de las 5 tandas del mazo', async () => {
  const { proposals, session } = setup();
  session.aiMode = 'guide';
  const nine = (tag) => JSON.stringify(Array.from({ length: 9 }, (_, n) => ({ name: `${tag} ${n + 1}`, competition: 'low', advantage: 'Es fácil.', risk: 'Es pequeño.', recommended: false })));
  await proposals.readNicheBatchGuideAnswer(SUB(), nine('A'));
  const second = await proposals.readNicheBatchGuideAnswer(SUB(), nine('B'));
  assert.equal(second.total, 5);
  assert.equal(block(session).stalls.tech.decks.sub.length, 5);
});

test('cambiar la fuente de ingreso invalida el bloque: se pide de nuevo y se sustituye', async () => {
  const { proposals, calls, session } = setup();
  await proposals.requestNicheBatch(SUB());
  session.inventory.approve('incomeSource', { content: 'Otra fuente de ingreso', origin: 'catalog', now: new Date('2026-01-01') });
  assert.deepEqual(proposals.nicheBatchAt('tech', 'sub', 0), { ok: false, reason: 'unknownDeck' });
  const next = await proposals.requestNicheBatch(SUB());
  assert.equal(next.fromCache, false);
  assert.equal(calls.length, 2);
  assert.equal(calls[1].request.pieces.incomeSource, 'Otra fuente de ingreso');
  assert.deepEqual(block(session).basedOn.pieces, { incomeSource: 'Otra fuente de ingreso' });
  assert.equal(block(session).stalls.tech.decks.sub.length, 1);
});

test('visitar otro puesto conserva los mazos del anterior (en vivo) y cambiar ownMain borra los de "Otro"', async () => {
  const { proposals, session } = setup();
  await proposals.requestNicheBatch(SUB('tech'));
  await proposals.requestNicheBatch(SUB('lifestyle'));
  assert.equal(block(session).current, 'lifestyle');
  assert.ok(block(session).stalls.tech.decks.sub);
  assert.equal(proposals.nicheBatchAt('tech', 'sub', 0).ok, true);
  await proposals.requestNicheBatch({ stallId: 'other', ownMain: 'Cine de terror', level: 'sub' });
  assert.equal(block(session).ownMain, 'Cine de terror');
  assert.equal(block(session).stalls.other.items.s1.source, 'ai');
  await proposals.requestNicheBatch({ stallId: 'other', ownMain: 'Cocina vegana', level: 'sub' });
  assert.equal(block(session).ownMain, 'Cocina vegana');
  assert.equal(block(session).stalls.other.decks.sub.length, 1);
  assert.equal(block(session).stalls.other.items.s1.name.startsWith('Opción'), true);
  assert.equal(block(session).stalls.tech.decks.sub.length, 1);
});

test('puesto desconocido, "Otro" sin ownMain o micro sin subnivel: invalidDeck sin llamar a la IA', async () => {
  const { proposals, calls } = setup();
  for (const deck of [{ stallId: 'nope', level: 'sub' }, { stallId: 'other', level: 'sub' }, { stallId: 'tech', level: 'otro' }, { stallId: 'tech', level: 'micro' }, null, 'x']) {
    const result = await proposals.requestNicheBatch(deck);
    assert.deepEqual([result.ok, result.reason], [false, 'invalidDeck']);
  }
  assert.equal(calls.length, 0);
});

test('una sola petición en curso: la nueva cancela la anterior', async () => {
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  let n = 0;
  const { ai } = fakeAi(async (request, k, opts) => {
    n += 1;
    if (k === 1) {
      await gate;
      if (opts.signal.aborted) return { ok: false, reason: 'cancelled' };
    }
    return { ok: true, items: batchOf([`Opción ${k}a`, `Opción ${k}b`, `Opción ${k}c`]) };
  });
  const { proposals } = setup({ ai, calls: [] });
  const first = proposals.requestNicheBatch(SUB());
  await new Promise((resolve) => setTimeout(resolve, 5));
  const second = proposals.requestNicheBatch(SUB('lifestyle'));
  release();
  assert.deepEqual(await first, { ok: false, reason: 'cancelled' });
  assert.equal((await second).ok, true);
  assert.equal(n, 2);
});

// --- recomendar puesto ---

test('recommendStall sin IA aplica la regla visible sobre los visitados (o los nueve) y no guarda', async () => {
  const { proposals, session } = setup(fakeAi(() => ({ ok: false, reason: 'failed' })));
  const before = JSON.stringify({ w: session.world3d, i: session.inventory.toData() });
  const passion = await proposals.recommendStall({ answer: 'passion', visitedStallIds: ['travel', 'financeBusiness', 'lifestyle'] });
  assert.deepEqual([passion.ok, passion.stallId, passion.fromAi], [true, 'lifestyle', false]);
  assert.equal(typeof passion.reason, 'string');
  const stand = await proposals.recommendStall({ answer: 'standOut', visitedStallIds: ['travel', 'lifestyle', 'financeBusiness'] });
  assert.equal(stand.stallId, 'financeBusiness');
  const none = await proposals.recommendStall({ answer: 'standOut', visitedStallIds: [] });
  assert.equal(none.stallId, 'tech');
  assert.deepEqual(await proposals.recommendStall({ answer: 'x', visitedStallIds: [] }), { ok: false, reason: 'invalidAnswer' });
  assert.equal(JSON.stringify({ w: session.world3d, i: session.inventory.toData() }), before);
});

test('recommendStall con IA usa su puesto si es uno válido; si no, la regla', async () => {
  const good = setup(fakeAi(() => ({ ok: true, items: [{ stallId: 'travel', reason: 'Dijiste que te gusta viajar.' }] })));
  const ok = await good.proposals.recommendStall({ answer: 'passion', visitedStallIds: ['tech'] });
  assert.deepEqual([ok.ok, ok.stallId, ok.fromAi, ok.reason], [true, 'travel', true, 'Dijiste que te gusta viajar.']);
  assert.equal(good.calls[0].request.kind, 'stallRecommend');
  assert.deepEqual(good.calls[0].request.input.visited, ['Inteligencia artificial y tecnología']);
  assert.equal(good.calls[0].request.input.stallIds.length, 4);
  const bad = setup(fakeAi(() => ({ ok: true, items: [{ stallId: 'inventado', reason: 'x' }] })));
  const fallback = await bad.proposals.recommendStall({ answer: 'passion', visitedStallIds: ['tech'] });
  assert.deepEqual([fallback.ok, fallback.stallId, fallback.fromAi], [true, 'tech', false]);
  const guide = setup();
  guide.session.aiMode = 'guide';
  assert.equal((await guide.proposals.recommendStall({ answer: 'passion', visitedStallIds: [] })).fromAi, false);
  assert.equal(guide.calls.length, 0);
});

// --- reglas puras ---

test('niche-rules.recommendStall: empates, visitados y respuesta inválida', () => {
  assert.equal(recommendStall(RULES_DATA, ['travel', 'lifestyle', 'tech'], 'passion').stallId, 'lifestyle');
  assert.equal(recommendStall(RULES_DATA, ['tech', 'lifestyle'], 'passion').stallId, 'tech');
  assert.equal(recommendStall(RULES_DATA, ['lifestyle', 'travel'], 'standOut').stallId, 'lifestyle');
  assert.equal(recommendStall(RULES_DATA, ['inventado'], 'standOut').stallId, 'tech');
  assert.equal(recommendStall(RULES_DATA, [], 'nope').ok, false);
});

test('niche-rules.fallbackBatch: tandas de tres que no repiten lo visto; "Otro" no tiene de subnichos', () => {
  const first = fallbackBatch(RULES_DATA, { stallId: 'lifestyle', level: 'sub', seen: [] });
  assert.deepEqual(first.map((i) => i.name), ['Rutinas de mañana', 'Orden en casa', 'Vida en la ciudad']);
  assert.deepEqual(first.map((i) => i.competition), ['medium', 'medium', 'medium']);
  const next = fallbackBatch(RULES_DATA, { stallId: 'lifestyle', level: 'sub', seen: ['rutinas de mañana', 'ORDEN en casa'] });
  assert.deepEqual(next.map((i) => i.name), ['Vida en la ciudad', 'Cocina rápida', 'Vida sostenible']);
  assert.equal(fallbackBatch(RULES_DATA, { stallId: 'other', level: 'sub', seen: [] }), null);
  assert.equal(fallbackBatch(RULES_DATA, { stallId: 'lifestyle', level: 'sub', seen: RULES_DATA.stalls[1].fallbackSubs }), null);
  const micro = fallbackBatch(RULES_DATA, { stallId: 'other', level: 'micro', subName: 'Cine de terror', seen: [] });
  assert.equal(micro.length, 3);
  assert.equal(fallbackBatch(RULES_DATA, { stallId: 'tech', level: 'micro', subName: 'X', seen: [] })[0].competition, 'unknown');
});

test('niche-rules.refineBatch: reparte en tandas de 3, una estrella por tanda, ids propios y límite de tandas', () => {
  const items = Array.from({ length: 8 }, (_, n) => ({ name: `Nombre ${n + 1}`, competition: 'low', advantage: 'a', risk: 'r', recommended: n === 1 || n === 2 || n === 4 }));
  const result = refineBatch({ items, level: 'sub', deckKey: 'sub', seen: [], usedIds: [], room: 5 });
  assert.deepEqual(result.map((b) => b.length), [3, 3, 2]);
  assert.deepEqual(result.map((b) => b.map((i) => i.recommended)), [[false, true, false], [false, true, false], [false, false]]);
  assert.deepEqual(result[2].map((i) => i.id), ['s7', 's8']);
  assert.equal(result[0][0].source, 'ai');
  assert.equal(refineBatch({ items, level: 'sub', deckKey: 'sub', seen: [], usedIds: [], room: 1 }).length, 1);
  const micro = refineBatch({ items: items.slice(0, 2), level: 'micro', deckKey: 'micro:own:2', seen: [], usedIds: ['o2m1'], room: 5 });
  assert.deepEqual(micro[0].map((i) => i.id), ['o2m2', 'o2m3']);
  assert.equal(micro[0][0].publicLabel, 'Nombre 1');
});

// --- pieza: prepareApproval y aprobación ---

async function climbReady(options = {}) {
  const s = setup(options.ai);
  const subs = await s.proposals.requestNicheBatch(SUB());
  const micro = await s.proposals.requestNicheBatch(MICRO('s1'));
  const sub2 = await s.proposals.requestNicheBatch(SUB('lifestyle'));
  return { ...s, subs, micro, sub2 };
}
const CLIMB = { type: 'climb', stallId: 'tech', sub: { id: 's1' }, micro: { id: 's1m2' } };

test('prepareApproval con climb arma la pieza con los tres niveles, extras y origin ai', async () => {
  const { zoneFlow, subs, micro } = await climbReady();
  const result = zoneFlow.prepareApproval('niche', CLIMB);
  assert.equal(result.ok, true);
  const { draft } = result;
  assert.equal(draft.content, `Inteligencia artificial y tecnología › ${subs.batch[0].name} › ${micro.batch[1].name}`);
  assert.equal(draft.origin, 'ai');
  assert.deepEqual(draft.editable, ['publicLabel']);
  assert.deepEqual(draft.warnings, []);
  assert.deepEqual(draft.extras, {
    mainNiche: 'Inteligencia artificial y tecnología', subNiche: subs.batch[0].name, microNiche: micro.batch[1].name,
    publicLabel: micro.batch[1].publicLabel, pathAdvantage: micro.batch[1].advantage, pathRisk: micro.batch[1].risk,
    stallId: 'tech', subCompetition: 'medium', microCompetition: 'medium', choiceId: 'tech/s1/s1m2',
  });
});

test('climb: ids inexistentes, micro de otro subnivel, puesto desconocido y formas raras son invalidChoice', async () => {
  const { zoneFlow } = await climbReady();
  const bad = (choice) => zoneFlow.prepareApproval('niche', choice);
  for (const choice of [
    { ...CLIMB, sub: { id: 's9' } },
    { ...CLIMB, micro: { id: 's2m1' } },
    { ...CLIMB, micro: { id: 's1m9' } },
    { ...CLIMB, stallId: 'nope' },
    { ...CLIMB, stallId: 'lifestyle' },
    { ...CLIMB, sub: undefined },
    { ...CLIMB, micro: {} },
    { ...CLIMB, micro: { id: 's1m1', own: 'x'.repeat(5) } },
    { ...CLIMB, sub: { own: 'ab' } },
    { ...CLIMB, sub: { own: 'a'.repeat(81) } },
    { ...CLIMB, micro: { own: 'a'.repeat(121) } },
    { type: 'climb', stallId: 'other', sub: { own: 'Un subnicho' }, micro: { own: 'Un micro nicho' } },
    { type: 'climb', stallId: 'other', ownMain: 'x', sub: { own: 'Un subnicho' }, micro: { own: 'Un micro nicho' } },
  ]) {
    const result = bad(choice);
    assert.equal(result.ok, false, JSON.stringify(choice));
    assert.equal(result.reason, 'invalidChoice');
  }
});

test('climb con subnivel y micro propios: origin player, aviso unmeasured y choiceId own', async () => {
  const { zoneFlow } = await climbReady();
  const result = zoneFlow.prepareApproval('niche', { type: 'climb', stallId: 'tech', sub: { own: 'Mi subnicho propio' }, micro: { own: 'Mi micro nicho propio' } });
  assert.equal(result.ok, true);
  assert.equal(result.draft.origin, 'player');
  assert.deepEqual(result.draft.warnings, ['unmeasured']);
  assert.equal(result.draft.extras.choiceId, 'tech/own/own');
  assert.equal(result.draft.extras.subCompetition, 'unknown');
  assert.equal(result.draft.extras.microCompetition, 'unknown');
  assert.equal(result.draft.extras.publicLabel, 'Mi micro nicho propio');
  assert.equal(result.draft.extras.pathAdvantage, RULES_DATA.fallback.levelTexts.unknownOwn.advantage);
});

test('D87: un nivel propio convertido por la IA guarda su competencia y origin aiEdited', async () => {
  const { zoneFlow } = await climbReady();
  const refined = { competition: 'low', advantage: 'Poca gente lo hace así.', risk: 'Puede ser un tema muy chico.' };
  const result = zoneFlow.prepareApproval('niche', { type: 'climb', stallId: 'tech', sub: { own: 'Mi subnicho propio' }, micro: { own: 'Mi micro nicho propio', refined } });
  assert.equal(result.ok, true);
  assert.equal(result.draft.origin, 'aiEdited');
  assert.equal(result.draft.extras.subCompetition, 'unknown');
  assert.equal(result.draft.extras.microCompetition, 'low');
  assert.equal(result.draft.extras.pathAdvantage, refined.advantage);
  assert.equal(result.draft.extras.pathRisk, refined.risk);
  assert.deepEqual(result.draft.warnings, ['unmeasured']);
  const both = zoneFlow.prepareApproval('niche', { type: 'climb', stallId: 'tech', sub: { own: 'Mi subnicho propio', refined }, micro: { own: 'Mi micro nicho propio', refined: { ...refined, competition: 'high' } } });
  assert.equal(both.draft.extras.subCompetition, 'low');
  assert.equal(both.draft.extras.microCompetition, 'high');
  assert.deepEqual(both.draft.warnings, []);
});

test('D87: un "refined" inválido se ignora y el texto propio queda sin medir', async () => {
  const { zoneFlow } = await climbReady();
  for (const refined of [{ competition: 'enorme', advantage: 'a', risk: 'b' }, { competition: 'low' }, 'low', null]) {
    const result = zoneFlow.prepareApproval('niche', { type: 'climb', stallId: 'tech', sub: { own: 'Mi subnicho propio' }, micro: { own: 'Mi micro nicho propio', refined } });
    assert.equal(result.ok, true);
    assert.equal(result.draft.origin, 'player');
    assert.equal(result.draft.extras.microCompetition, 'unknown');
  }
});

test('climb con un subnivel propio y un micro nicho guardado de su mazo (micro:own:<n>)', async () => {
  const { zoneFlow, proposals } = await climbReady();
  const own = await proposals.requestNicheBatch({ stallId: 'tech', level: 'micro', parentOwn: 'Mi subnicho propio' });
  const choice = { type: 'climb', stallId: 'tech', sub: { own: 'mi subnicho PROPIO' }, micro: { id: 'o1m3' } };
  const result = zoneFlow.prepareApproval('niche', choice);
  assert.equal(result.ok, true);
  assert.equal(result.draft.origin, 'aiEdited');
  assert.equal(result.draft.extras.choiceId, 'tech/own/o1m3');
  assert.equal(result.draft.extras.microNiche, own.batch[2].name);
  assert.equal(zoneFlow.prepareApproval('niche', { ...choice, sub: { own: 'Otro subnicho' } }).reason, 'invalidChoice');
  assert.equal(zoneFlow.prepareApproval('niche', { ...choice, sub: { id: 's1' } }).reason, 'invalidChoice');
});

test('climb en "Otro": ownMain (2 a 80), ids de su torre y origin player', async () => {
  const { zoneFlow, proposals } = await climbReady();
  const subs = await proposals.requestNicheBatch({ stallId: 'other', ownMain: 'Cine de terror', level: 'sub' });
  const result = zoneFlow.prepareApproval('niche', { type: 'climb', stallId: 'other', ownMain: 'Cine de terror', sub: { id: 's1' }, micro: { own: 'Reseñas de películas' } });
  assert.equal(result.ok, true);
  assert.equal(result.draft.content, `Cine de terror › ${subs.batch[0].name} › Reseñas de películas`);
  assert.equal(result.draft.origin, 'aiEdited');
  assert.equal(result.draft.extras.stallId, 'other');
  assert.equal(result.draft.extras.choiceId, 'other/s1/own');
  const own = zoneFlow.prepareApproval('niche', { type: 'climb', stallId: 'other', ownMain: 'Cine de terror', sub: { own: 'Slashers' }, micro: { own: 'Reseñas de películas' } });
  assert.equal(own.draft.origin, 'player');
  for (const ownMain of ['a', 'a'.repeat(81), '', 5]) {
    assert.equal(zoneFlow.prepareApproval('niche', { type: 'climb', stallId: 'other', ownMain, sub: { own: 'Slashers' }, micro: { own: 'Reseñas' } }).ok, false);
  }
});

test('origin en los cuatro casos: ai, aiEdited (etiqueta cambiada), player y catalog', async () => {
  const fallback = await climbReady({ ai: fakeAi(() => ({ ok: false, reason: 'failed' })) });
  const catalog = fallback.zoneFlow.prepareApproval('niche', CLIMB);
  assert.equal(catalog.draft.origin, 'catalog');
  const edited = fallback.zoneFlow.prepareApproval('niche', CLIMB, { publicLabel: 'Mi etiqueta' });
  assert.equal(edited.draft.origin, 'player');
  assert.equal(edited.draft.extras.publicLabel, 'Mi etiqueta');
  const ai = await climbReady();
  assert.equal(ai.zoneFlow.prepareApproval('niche', CLIMB).draft.origin, 'ai');
  assert.equal(ai.zoneFlow.prepareApproval('niche', CLIMB, { publicLabel: 'Mi etiqueta' }).draft.origin, 'aiEdited');
  assert.equal(ai.zoneFlow.prepareApproval('niche', CLIMB, { publicLabel: ai.micro.batch[1].publicLabel }).draft.origin, 'ai');
});

test('solo se edita publicLabel (2 a 40); cualquier otra clave o valor es invalidEdit o publicLabelLength', async () => {
  const { zoneFlow } = await climbReady();
  for (const key of ['mainNiche', 'subNiche', 'microNiche', 'otra']) {
    assert.equal(zoneFlow.prepareApproval('niche', CLIMB, { [key]: 'Texto' }).reason, 'invalidEdit');
  }
  for (const label of ['x', 'x'.repeat(41)]) assert.equal(zoneFlow.prepareApproval('niche', CLIMB, { publicLabel: label }).reason, 'publicLabelLength');
  assert.equal(zoneFlow.prepareApproval('niche', CLIMB, { publicLabel: 5 }).ok, false);
});

test('"Otro" (own) exige los tres niveles cuando la zona usa la escalada', async () => {
  const { zoneFlow } = await climbReady();
  const full = { type: 'own', mainNiche: 'Jardinería urbana', subNiche: 'Huertos en balcón', microNiche: 'Hierbas aromáticas en macetas pequeñas' };
  const ok = zoneFlow.prepareApproval('niche', full);
  assert.equal(ok.ok, true);
  assert.equal(ok.draft.origin, 'player');
  assert.equal(ok.draft.extras.stallId, 'other');
  assert.equal(ok.draft.extras.choiceId, 'own');
  assert.equal(ok.draft.extras.subCompetition, 'unknown');
  assert.deepEqual(ok.draft.warnings, ['unmeasured']);
  assert.deepEqual(ok.draft.editable, ['publicLabel']);
  assert.equal(zoneFlow.prepareApproval('niche', { ...full, subNiche: '' }).ok, false);
  assert.equal(zoneFlow.prepareApproval('niche', { ...full, microNiche: undefined }).ok, false);
  assert.equal(zoneFlow.prepareApproval('niche', { ...full, mainNiche: 'a' }).reason, 'mainNicheRequired');
  assert.equal(zoneFlow.prepareApproval('niche', { ...full, subNiche: 'a'.repeat(81) }).reason, 'fieldTooLong');
  assert.equal(zoneFlow.prepareApproval('niche', full, { subNiche: 'Otro' }).reason, 'invalidEdit');
});

test('aprobar con climb deja el contenido sin etiqueta: cambiar solo la etiqueta no pone "por revisar" a audiencia ni meta', async () => {
  const { session, zoneFlow } = await climbReady();
  const approved = await zoneFlow.approveZoneChoice('niche', { choice: CLIMB });
  assert.equal(approved.ok, true);
  const piece = session.inventory.get('niche');
  assert.equal(piece.status, 'approved');
  assert.equal(piece.extras.stallId, 'tech');
  assert.equal(piece.extras.choiceId, 'tech/s1/s1m2');
  approveDirect(session, ['audience', 'goal90Days']);
  const changed = await zoneFlow.changeZoneChoice('niche', { choice: CLIMB, edits: { publicLabel: 'Otra etiqueta' } });
  assert.equal(changed.ok, true);
  assert.equal(changed.contentChanged, false);
  assert.deepEqual(changed.markedForReview, []);
  assert.deepEqual(['audience', 'goal90Days'].map((id) => session.inventory.get(id).status), ['approved', 'approved']);
  assert.equal(session.inventory.get('niche').extras.publicLabel, 'Otra etiqueta');
  const other = await zoneFlow.changeZoneChoice('niche', { choice: { type: 'climb', stallId: 'tech', sub: { id: 's1' }, micro: { own: 'Otro micro nicho' } } });
  assert.equal(other.contentChanged, true);
  assert.ok(other.markedForReview.includes('audience'));
});

test('ninguna acción de la escalada aprueba ni suma chispas (SC-003)', async () => {
  const { session, proposals, zoneFlow, commands, calls } = setup();
  const inventory = () => JSON.stringify(session.inventory.toData());
  const before = inventory();
  await proposals.requestNicheBatch(SUB());
  await proposals.requestNicheBatch(SUB(), { fresh: true });
  await proposals.requestNicheBatch(MICRO('s1'));
  proposals.nicheBatchAt('tech', 'sub', 0);
  await proposals.recommendStall({ answer: 'passion', visitedStallIds: ['tech'] });
  zoneFlow.prepareApproval('niche', { type: 'climb', stallId: 'tech', sub: { id: 's1' }, micro: { id: 's1m1' } });
  zoneFlow.enterZone('niche');
  zoneFlow.restoreWorld();
  assert.equal(inventory(), before);
  assert.equal(session.inventory.get('niche').status, 'pending');
  assert.equal(session.world3d.sparks, 0);
  for (const name of [WORLD3D_COMMANDS.LIGHT_ZONE, WORLD3D_COMMANDS.SET_CHOSEN, WORLD3D_COMMANDS.SHOW_PROPOSALS]) {
    assert.equal(commandsNamed(commands, name).filter((d) => d.zoneId === 'niche').length, 0, name);
  }
  assert.equal(commandsNamed(commands, WORLD3D_COMMANDS.OPEN_BRIDGE).filter((d) => d.zoneId === 'audience').length, 0);
  assert.ok(calls.length >= 4);
});

// --- zona genérica con la forma nueva ---

test('enterZone y restoreWorld de la zona 2 no fallan con la forma nueva y no emiten showProposals', async () => {
  const { proposals, zoneFlow, commands } = setup();
  await proposals.requestNicheBatch(SUB());
  await proposals.requestNicheBatch(SUB('lifestyle'));
  const entered = zoneFlow.enterZone('niche');
  assert.equal(entered.ok, true);
  assert.equal(entered.zone.proposals, null);
  assert.deepEqual(entered.zone.climb, { current: 'lifestyle', ownMain: null });
  assert.deepEqual(zoneFlow.restoreWorld(), { restored: 1 });
  assert.equal(commandsNamed(commands, WORLD3D_COMMANDS.SHOW_PROPOSALS).length, 0);
});

test('requestProposals de la zona 2 con proposalKind nicheBatch responde useNicheBatch', async () => {
  const { proposals, calls } = setup();
  assert.deepEqual(await proposals.requestProposals('niche', {}), { ok: false, reason: 'useNicheBatch' });
  assert.equal(calls.length, 0);
});

test('sin zoneProposals de la zona 2 o con la IA ausente no lanza: respaldo o fallo con canOwn', async () => {
  const noAi = setupPlayed({ ai: { ...createDemoAiAdapter(), proposeZoneItems: undefined }, zoneContent: content, rules });
  approveDirect(noAi.session, ['incomeSource']);
  const result = await noAi.proposals.requestNicheBatch(SUB());
  assert.equal(result.ok, true);
  assert.equal(result.fromFallback, true);
  assert.equal(result.fallbackReason, 'unavailable');
  const other = await noAi.proposals.requestNicheBatch({ stallId: 'other', ownMain: 'Cine', level: 'sub' });
  assert.deepEqual([other.ok, other.reason, other.canOwn], [false, 'unavailable', true]);
});

test('una tanda de la IA con menos de 3 nombres nuevos se completa con el respaldo hasta tener 3', async () => {
  const dup = fakeAi(() => ({ ok: true, items: batchOf(['Repetido', 'Repetido', 'Otro tema']) }));
  const s = setup(dup);
  const result = await s.proposals.requestNicheBatch(SUB());
  assert.equal(result.ok, true);
  assert.equal(result.batch.length, 3);
  assert.equal(new Set(result.batch.map((item) => item.name)).size, 3);
});

test('los micro nichos de dos subnichos se piden a la vez sin cancelarse entre sí', async () => {
  const slow = fakeAi(async (request) => {
    await new Promise((resolve) => setTimeout(resolve, 5));
    const tag = request.input.level === 'sub' ? 'S' : `M${request.input.subNiche}`;
    return { ok: true, items: batchOf([`${tag} a`, `${tag} b`, `${tag} c`]) };
  });
  const s = setup(slow);
  const subs = (await s.proposals.requestNicheBatch(SUB())).batch;
  const [a, b] = await Promise.all([s.proposals.requestNicheBatch(MICRO(subs[0].id)), s.proposals.requestNicheBatch(MICRO(subs[1].id))]);
  assert.equal(a.ok, true);
  assert.equal(b.ok, true);
  assert.equal(a.batch.length, 3);
  assert.equal(b.batch.length, 3);
  assert.notEqual(a.deckKey, b.deckKey);
});

// --- D86: "Escribir la mía" la convierte la IA (refineOwnOption) ---

const refinedAi = (handler) => fakeAi((request, n) => handler(request, n));
const oneItem = (extra = {}) => ({ ok: true, items: [{ name: 'Recetas rápidas para estudiantes', competition: 'low', advantage: 'Es fácil de mostrar.', risk: 'Hay mucha oferta.', recommended: false, ...extra }] });

test('refineOwnOption pide a la IA UNA opción con el texto del jugador como seed y devuelve su versión', async () => {
  const bundle = refinedAi((request) => (request.input.seed ? oneItem() : { ok: true, items: batchOf(['A1', 'A2', 'A3']) }));
  const { proposals, session, commands } = setup(bundle);
  await proposals.requestNicheBatch(SUB());
  bundle.calls.length = 0;
  commands.length = 0;
  const before = JSON.stringify(session.inventory.toData());
  const result = await proposals.refineOwnOption(SUB(), '  recetas rápidas para estudiantes ');
  assert.equal(result.ok, true);
  assert.equal(result.fromFallback, false);
  assert.deepEqual(result.item, { name: 'Recetas rápidas para estudiantes', competition: 'low', advantage: 'Es fácil de mostrar.', risk: 'Hay mucha oferta.' });
  assert.equal(bundle.calls.length, 1);
  const { request } = bundle.calls[0];
  assert.equal(request.kind, 'nicheBatch');
  assert.equal(request.input.seed, 'recetas rápidas para estudiantes');
  assert.equal(request.input.count, 1);
  assert.equal(request.input.level, 'sub');
  assert.equal(request.input.mainNiche, 'Inteligencia artificial y tecnología');
  assert.equal(JSON.stringify(session.inventory.toData()), before, 'no aprueba nada');
  assert.equal(commandsNamed(commands, WORLD3D_COMMANDS.PROPOSALS_FAILED).length, 0);
});

test('refineOwnOption en el piso de micro nichos lleva el subnicho y devuelve la etiqueta pública', async () => {
  const bundle = refinedAi((request) => (request.input.seed ? oneItem({ name: 'Menús de diez minutos', publicLabel: 'Menús rápidos' }) : { ok: true, items: batchOf(['A1', 'A2', 'A3']) }));
  const { proposals } = setup(bundle);
  const subs = await proposals.requestNicheBatch(SUB());
  const parentId = subs.batch[0].id;
  const result = await proposals.refineOwnOption(MICRO(parentId), 'menús de diez minutos');
  assert.equal(result.ok, true);
  assert.equal(result.item.name, 'Menús de diez minutos');
  assert.equal(result.item.publicLabel, 'Menús rápidos');
  const { request } = bundle.calls.at(-1);
  assert.equal(request.input.level, 'micro');
  assert.equal(request.input.subNiche, subs.batch[0].name);
});

test('refineOwnOption: sin IA, en modo guía, con fallo o con respuesta inválida queda el texto propio, sin avisar de error', async () => {
  for (const make of [
    () => fakeAi(() => ({ ok: false, reason: 'failed' })),
    () => fakeAi(() => ({ ok: false, reason: 'unavailable' })),
    () => fakeAi(() => ({ ok: true, items: [{ name: 'x' }] })),
    () => fakeAi(() => { throw new Error('boom'); }),
  ]) {
    const bundle = make();
    const { proposals, commands } = setup(bundle);
    const result = await proposals.refineOwnOption(SUB(), 'recetas rápidas');
    assert.deepEqual({ ok: result.ok, fromFallback: result.fromFallback, item: result.item }, { ok: true, fromFallback: true, item: null });
    assert.equal(commandsNamed(commands, WORLD3D_COMMANDS.PROPOSALS_FAILED).length, 0);
  }
  const guide = counting();
  const { proposals, session } = setup(guide);
  session.aiMode = 'guide';
  const result = await proposals.refineOwnOption(SUB(), 'recetas rápidas');
  assert.equal(result.fromFallback, true);
  assert.equal(guide.calls.length, 0, 'en modo guía no se llama a la IA');
});

test('refineOwnOption valida el texto y el piso antes de llamar a la IA', async () => {
  const bundle = counting();
  const { proposals } = setup(bundle);
  for (const bad of ['', 'ab', '   ', 'x'.repeat(200), 42, null]) {
    const result = await proposals.refineOwnOption(SUB(), bad);
    assert.deepEqual({ ok: result.ok, reason: result.reason }, { ok: false, reason: 'invalidOwn' });
  }
  const noDeck = await proposals.refineOwnOption({ stallId: 'nope', level: 'sub' }, 'recetas rápidas');
  assert.equal(noDeck.ok, false);
  assert.equal(bundle.calls.length, 0);
});

test('una respuesta de la IA con un nombre ya visto o con promesas no se muestra: queda el texto propio', async () => {
  const bundle = refinedAi((request) => (request.input.seed ? oneItem({ name: 'Opción 1a' }) : { ok: true, items: batchOf(['Opción 1a', 'Opción 1b', 'Opción 1c']) }));
  const { proposals } = setup(bundle);
  await proposals.requestNicheBatch(SUB());
  const result = await proposals.refineOwnOption(SUB(), 'recetas rápidas');
  assert.equal(result.item, null); // el nombre ya estaba en la tanda: se queda lo que escribió
  assert.equal(result.fromFallback, true);
});

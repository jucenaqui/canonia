// T007 (007): propuestas de las zonas con juego propio: pedirlas a la IA, reutilizarlas, fallar con
// elegancia y leer la respuesta pegada del modo guía (FR-046 a FR-049, FR-054).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setupPlayed, spyAi, approveDirect, commandsNamed, PATH_ITEMS, FAKE_RULES } from '../fixtures/played-fixture.js';
import { createDemoAiAdapter } from '../../src/adapters/ai/demo-ai-adapter.js';
import { AI_MODES, AI_REASONS } from '../../src/application/ports.js';
import { WORLD3D_COMMANDS } from '../../src/application/events.js';

const FENCE = '```';
const statusOf = (session, id) => session.inventory.get(id).status;

function fixedAi(items, base = createDemoAiAdapter()) {
  return { ...base, proposeZoneItems: async () => ({ ok: true, items }) };
}

function failingAi(reasons, base = createDemoAiAdapter({ mode: AI_MODES.DIRECT })) {
  const queue = [...reasons];
  const calls = [];
  return {
    ai: { ...base, mode: AI_MODES.DIRECT, proposeZoneItems: async (request, opts) => { calls.push({ request, opts }); return { ok: false, reason: queue.shift() ?? 'failed' }; } },
    calls,
  };
}

// --- Éxito ---

test('pide caminos a la IA, les pone ids p1, p2 y los guarda con su basedOn, sin aprobar nada', async () => {
  const { ai, calls } = spyAi();
  const { proposals, session, commands } = setupPlayed({ ai });
  approveDirect(session, ['incomeSource']);
  const result = await proposals.requestProposals('niche', { theme: 'cenas rápidas' });
  assert.equal(result.ok, true);
  assert.equal(result.fromCache, false);
  assert.equal(result.fromFallback, false);
  assert.deepEqual(result.items.map((i) => i.id), result.items.map((_, i) => `p${i + 1}`));
  assert.equal(calls.length, 1);
  assert.deepEqual(session.world3d.zoneProposals.niche.basedOn, { pieces: { incomeSource: 'UGC AI para marcas' }, input: { theme: 'cenas rápidas' } });
  assert.equal(session.world3d.zoneProposals.niche.kind, 'personas');
  const shown = commandsNamed(commands, WORLD3D_COMMANDS.SHOW_PROPOSALS);
  assert.equal(shown.length, 1);
  assert.deepEqual(shown[0], { zoneId: 'niche', items: result.items, fromCache: false });
  assert.equal(statusOf(session, 'niche'), 'pending');
  assert.equal(session.gates.get('niche').status, 'unresolved');
});

test('los ids de las propuestas los pone la aplicación, nunca la IA (ajuste A6)', async () => {
  const items = PATH_ITEMS.map((item, i) => ({ ...item, id: `evil-${i}` }));
  const { proposals } = setupPlayed({ ai: fixedAi(items) });
  const result = await proposals.requestProposals('niche', {});
  assert.deepEqual(result.items.map((i) => i.id), ['p1', 'p2']);
});

test('la petición lleva piezas aprobadas y la entrada como datos, y nunca más', async () => {
  const { ai, calls } = spyAi();
  const { proposals, session } = setupPlayed({ ai });
  approveDirect(session, ['incomeSource']);
  session.world3d.sparks = 99;
  await proposals.requestProposals('niche', { theme: 'cenas', ignorado: 5, largo: 'x'.repeat(900) });
  const request = calls[0].args[0];
  assert.deepEqual(Object.keys(request).filter((k) => k !== 'signals').sort(), ['input', 'instruction', 'kind', 'pieces', 'worldId']); // `signals` es del juego viejo (T065)
  assert.equal(request.kind, 'personas');
  assert.equal(request.worldId, 'world-1');
  assert.deepEqual(request.pieces, { incomeSource: 'UGC AI para marcas' });
  assert.equal(request.input.theme, 'cenas');
  assert.equal(request.input.ignorado, undefined);
  assert.equal(request.input.largo.length, 500);
  assert.ok(!JSON.stringify(request).includes('sparks'));
});

test('las piezas que la zona necesita salen de proposalPieces, o de sus dependencias si falta', async () => {
  const { ai, calls } = spyAi();
  const { proposals, session } = setupPlayed({ ai });
  approveDirect(session, ['incomeSource', 'niche', 'timeAvailable']);
  await proposals.requestProposals('goal90Days', {});
  assert.deepEqual(Object.keys(calls[0].args[0].pieces).sort(), ['incomeSource', 'niche', 'timeAvailable']);
  await proposals.requestProposals('audience', {});
  assert.deepEqual(Object.keys(calls[1].args[0].pieces).sort(), ['incomeSource', 'niche']);
});

// --- Reutilización (FR-054) ---

test('reutiliza las propuestas si lo que las originó no cambió, sin llamar a la IA', async () => {
  const { ai, calls } = spyAi();
  const { proposals, session, commands } = setupPlayed({ ai });
  approveDirect(session, ['incomeSource']);
  const first = await proposals.requestProposals('niche', { theme: 'a' });
  const second = await proposals.requestProposals('niche', { theme: 'a' });
  assert.equal(calls.length, 1);
  assert.equal(second.ok, true);
  assert.equal(second.fromCache, true);
  assert.deepEqual(second.items, first.items);
  assert.equal(commandsNamed(commands, WORLD3D_COMMANDS.SHOW_PROPOSALS)[1].fromCache, true);
});

test('las pide de nuevo si cambió una pieza de la que dependen o el input', async () => {
  const { ai, calls } = spyAi();
  const { proposals, session } = setupPlayed({ ai });
  approveDirect(session, ['incomeSource']);
  await proposals.requestProposals('niche', { theme: 'a' });
  await proposals.requestProposals('niche', { theme: 'b' });
  assert.equal(calls.length, 2);
  session.inventory.approve('incomeSource', { content: 'Marketing de afiliados', origin: 'catalog', now: '2026-11-18T00:00:00.000Z' });
  await proposals.requestProposals('niche', { theme: 'b' });
  assert.equal(calls.length, 3);
});

test('con fresh: true las pide de nuevo aunque no haya cambiado nada', async () => {
  const { ai, calls } = spyAi();
  const { proposals } = setupPlayed({ ai });
  await proposals.requestProposals('niche', {});
  await proposals.requestProposals('niche', {}, { fresh: true });
  assert.equal(calls.length, 2);
  assert.equal(calls[1].args[1].fresh, true);
});

test('las propuestas guardadas sobreviven a una recarga y se reutilizan', async () => {
  const { ai, calls } = spyAi();
  const first = setupPlayed({ ai });
  await first.proposals.requestProposals('niche', {});
  const { ai: ai2, calls: calls2 } = spyAi();
  const second = setupPlayed({ ai: ai2, store: first.store });
  await second.session.loadSavedGame();
  second.session.continueSavedGame();
  const result = await second.proposals.requestProposals('niche', {});
  assert.equal(calls.length, 1);
  assert.equal(calls2.length, 0);
  assert.equal(result.fromCache, true);
});

// --- Fallos: sin reintento propio (la aplicación solo reintenta tras una acción del jugador) ---

test('un fallo no se reintenta solo: una llamada, proposalsFailed con canGuide, canOwn y canRetry', async () => {
  const { ai, calls } = failingAi([AI_REASONS.BAD_ANSWER, AI_REASONS.BAD_ANSWER]);
  const { proposals, commands, session } = setupPlayed({ ai });
  const result = await proposals.requestProposals('niche', {});
  assert.equal(calls.length, 1);
  assert.equal(result.ok, false);
  assert.equal(result.reason, AI_REASONS.BAD_ANSWER);
  assert.equal(result.canGuide, true);
  assert.equal(result.canOwn, true);
  assert.equal(result.canRetry, true);
  assert.deepEqual(commandsNamed(commands, WORLD3D_COMMANDS.PROPOSALS_FAILED), [{ zoneId: 'niche', reason: AI_REASONS.BAD_ANSWER, canGuide: true, canOwn: true, canRetry: true }]);
  assert.equal(commandsNamed(commands, WORLD3D_COMMANDS.SHOW_PROPOSALS).length, 0);
  assert.deepEqual(session.world3d.zoneProposals, {});
});

test('el reintento lo pide el jugador con fresh: true y funciona si la IA responde', async () => {
  const { ai, calls } = failingAi([AI_REASONS.FAILED]);
  const { proposals } = setupPlayed({ ai });
  assert.equal((await proposals.requestProposals('niche', {})).ok, false);
  ai.proposeZoneItems = async (request, opts) => { calls.push({ request, opts }); return { ok: true, items: PATH_ITEMS }; };
  const again = await proposals.requestProposals('niche', {}, { fresh: true });
  assert.equal(again.ok, true);
  assert.equal(calls.length, 2);
});

test('solo badAnswer y failed se pueden reintentar; busy no', async () => {
  for (const [reason, canRetry] of [[AI_REASONS.FAILED, true], [AI_REASONS.BAD_ANSWER, true], [AI_REASONS.BUSY, false]]) {
    const { ai } = failingAi([reason]);
    const { proposals } = setupPlayed({ ai });
    const result = await proposals.requestProposals('niche', {});
    assert.equal(result.canRetry, canRetry, reason);
  }
});

test('si la IA directa no está disponible, la partida pasa al modo guía y devuelve la pregunta', async () => {
  const { ai } = failingAi([AI_REASONS.UNAVAILABLE]);
  const { proposals, session, commands } = setupPlayed({ ai });
  const result = await proposals.requestProposals('niche', { theme: 'x' });
  assert.equal(result.ok, false);
  assert.equal(result.switchedToGuide, true);
  assert.equal(session.aiMode, AI_MODES.GUIDE);
  assert.equal(result.guide.kind, 'personas');
  assert.equal(result.guide.request.kind, 'personas');
  assert.equal(result.canGuide, true);
  assert.equal(result.canOwn, true);
  assert.equal(commandsNamed(commands, WORLD3D_COMMANDS.PROPOSALS_FAILED).length, 1);
});

test('una llamada cancelada no muestra nada ni emite proposalsFailed', async () => {
  const { ai } = failingAi([AI_REASONS.CANCELLED]);
  const { proposals, commands } = setupPlayed({ ai });
  const result = await proposals.requestProposals('niche', {});
  assert.deepEqual(result, { ok: false, reason: AI_REASONS.CANCELLED });
  assert.equal(commands.filter((c) => c.name === 'proposalsFailed' || c.name === 'showProposals').length, 0);
});

test('una IA que lanza o devuelve basura se trata como fallo, sin excepciones', async () => {
  for (const proposeZoneItems of [async () => { throw new Error('x'); }, async () => null, async () => ({ ok: true, items: 'no' }), async () => ({ ok: true, items: [] }), async () => ({ ok: true, items: [{ a: { b: 1 } }] })]) {
    const { proposals, session } = setupPlayed({ ai: { ...createDemoAiAdapter(), mode: AI_MODES.DIRECT, proposeZoneItems } });
    const result = await proposals.requestProposals('niche', {});
    assert.equal(result.ok, false);
    assert.deepEqual(session.world3d.zoneProposals, {});
  }
});

test('sin la operación proposeZoneItems la zona sigue: modo guía o respuesta propia', async () => {
  const { proposeZoneItems, ...rest } = createDemoAiAdapter();
  const { proposals, commands } = setupPlayed({ ai: { ...rest, mode: AI_MODES.DIRECT } });
  const result = await proposals.requestProposals('niche', {});
  assert.equal(result.ok, false);
  assert.equal(result.canOwn, true);
  assert.equal(commandsNamed(commands, WORLD3D_COMMANDS.PROPOSALS_FAILED).length, 1);
});

test('una zona sin propuestas (tiempo) o desconocida no pide nada', async () => {
  const { ai, calls } = spyAi();
  const { proposals } = setupPlayed({ ai });
  assert.equal((await proposals.requestProposals('timeAvailable', {})).ok, false);
  assert.equal((await proposals.requestProposals('nope', {})).ok, false);
  assert.equal((await proposals.requestProposals('incomeSource', {})).ok, false);
  assert.equal(calls.length, 0);
});

// --- Modo guía ---

test('en modo guía devuelve la pregunta para copiar, sin llamar a la IA directa', async () => {
  const { ai, calls } = spyAi(createDemoAiAdapter({ mode: AI_MODES.GUIDE }));
  const { proposals, session } = setupPlayed({ ai });
  approveDirect(session, ['incomeSource']);
  const result = await proposals.requestProposals('niche', {});
  assert.equal(calls.length, 0);
  assert.equal(result.ok, false);
  assert.equal(result.guide.kind, 'personas');
  assert.equal(result.canGuide, true);
  const prompt = ai.guidePrompt(result.guide.kind, result.guide.request);
  assert.equal(prompt.ok, true);
});

const PASTED_ITEMS = [
  { name: 'Mamá ocupada', balloon: 'Me falta tiempo.', fit: true, fitReason: 'Quiere recetas cortas.' },
  { name: 'Viajero curioso', balloon: 'Quiero comer local.', fit: false, fitReason: 'Su interés es otro.' },
  { name: 'Estudiante de cocina', balloon: 'Quiero cocinar rápido.', fit: true, fitReason: 'Encaja con el tiempo disponible.' },
  { name: 'Oficinista con prisa', balloon: 'No tengo tiempo de cocinar.', fit: true, fitReason: 'Busca ideas simples.' },
];

test('la respuesta pegada se valida, se guarda y se muestra como las demás', async () => {
  const { ai } = spyAi(createDemoAiAdapter({ mode: AI_MODES.GUIDE }));
  const { proposals, session, commands } = setupPlayed({ ai });
  const pasted = `Claro:\n${FENCE}json\n${JSON.stringify(PASTED_ITEMS)}\n${FENCE}`;
  const result = await proposals.readProposalsGuideAnswer('niche', {}, pasted);
  assert.equal(result.ok, true);
  assert.deepEqual(result.items.map((i) => i.id), ['p1', 'p2', 'p3', 'p4']);
  assert.equal(session.world3d.zoneProposals.niche.items.length, 4);
  assert.equal(commandsNamed(commands, WORLD3D_COMMANDS.SHOW_PROPOSALS).length, 1);
  assert.equal(statusOf(session, 'niche'), 'pending');
});

test('una respuesta pegada inválida o con promesas se descarta sin mostrarse ni guardarse', async () => {
  const { ai } = spyAi(createDemoAiAdapter({ mode: AI_MODES.GUIDE }));
  const { proposals, session, commands } = setupPlayed({ ai });
  const promise = PASTED_ITEMS.map((item) => ({ ...item, fitReason: 'Vas a ganar mucho.' }));
  for (const raw of ['', 'hola', '[]', '{"a":1}', JSON.stringify(promise), null, undefined, 'x'.repeat(30000)]) {
    const result = await proposals.readProposalsGuideAnswer('niche', {}, raw);
    assert.equal(result.ok, false);
    assert.equal(result.reason, AI_REASONS.BAD_ANSWER);
    assert.equal(result.canGuide, true);
    assert.equal(result.canOwn, true);
  }
  assert.deepEqual(session.world3d.zoneProposals, {});
  assert.equal(commands.filter((c) => c.name === 'showProposals').length, 0);
});

test('un puerto sin readGuideAnswer, o que lanza, da respuesta inválida sin romper', async () => {
  const base = createDemoAiAdapter({ mode: AI_MODES.GUIDE });
  for (const readGuideAnswer of [undefined, () => { throw new Error('x'); }, () => null]) {
    const { proposals } = setupPlayed({ ai: { ...base, readGuideAnswer } });
    assert.equal((await proposals.readProposalsGuideAnswer('niche', {}, 'x')).reason, AI_REASONS.BAD_ANSWER);
  }
});

// --- Ganchos de las reglas (ajuste A10) ---

test('las reglas pueden filtrar las propuestas de la IA (el detector de metas vive en la aplicación)', async () => {
  const items = [
    { text: 'A', indicator: 'followers', target: 1, deadlineDays: 90, weeklyPosts: 2, incomeLink: null, recommended: true },
    { text: 'B', indicator: 'posts', target: 5, deadlineDays: 90, weeklyPosts: 2, incomeLink: null, recommended: false },
    { text: 'C', indicator: 'sales', target: 1, deadlineDays: 90, weeklyPosts: 2, incomeLink: null, recommended: false },
  ];
  const { proposals } = setupPlayed({ ai: fixedAi(items) });
  const result = await proposals.requestProposals('goal90Days', {});
  assert.deepEqual(result.items.map((i) => i.text), ['A', 'C']);
  assert.deepEqual(result.items.map((i) => i.id), ['p1', 'p2']);
});

test('sin IA, las metas usan el respaldo del contenido (FR-048) y no se guardan como respuesta de la IA', async () => {
  const { ai } = failingAi([AI_REASONS.FAILED]);
  const { proposals, session, commands } = setupPlayed({ ai });
  const result = await proposals.requestProposals('goal90Days', {});
  assert.equal(result.ok, true);
  assert.equal(result.fromFallback, true);
  assert.equal(result.items[0].id, 'p1');
  assert.deepEqual(session.world3d.zoneProposals, {});
  assert.equal(commandsNamed(commands, WORLD3D_COMMANDS.SHOW_PROPOSALS)[0].fromCache, false);
});

test('en modo guía, las metas dan además el respaldo para que la zona se pueda terminar', async () => {
  const { ai } = spyAi(createDemoAiAdapter({ mode: AI_MODES.GUIDE }));
  const { proposals } = setupPlayed({ ai });
  const result = await proposals.requestProposals('goal90Days', {});
  assert.equal(result.ok, true);
  assert.equal(result.fromFallback, true);
  assert.equal(result.guide.kind, 'goals');
});

test('las reglas se toman del registro: sin reglas para la zona no hay filtro ni respaldo, y no falla', async () => {
  const { proposals } = setupPlayed({ ai: fixedAi(PATH_ITEMS), rules: {} });
  assert.equal((await proposals.requestProposals('niche', {})).ok, true);
  assert.ok(FAKE_RULES.goal);
});

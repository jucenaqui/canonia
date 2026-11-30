// T032 (007), parte de aplicación: reglas de la zona 5 (meta a 90 días). Detector de cuatro criterios, trampas que
// nunca se aprueban, respaldo por fuente de ingreso y piso, regla de la recomendada (contenido.md, 5.5.1),
// meta propia rota aprobable con aviso (D72), anuncio del jefe solo la primera vez y puente a la plaza.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GOAL_RULES, detectGoal, sourceKeyOf, fillFallbacks, refineGoals } from '../../src/application/zones/goal-rules.js';
import { ZONE_RULES, rulesOf } from '../../src/application/zones/index.js';
import { WORLD_1_ZONE_CONTENT } from '../../src/content/world-1/zones.js';
import { INCOME_ZONE } from '../../src/content/world-1/zone-income.js';
import { createDemoAiAdapter } from '../../src/adapters/ai/demo-ai-adapter.js';
import { containsPromiseLanguage } from '../../src/adapters/ai/validate.js';
import { WORLD3D_COMMANDS } from '../../src/application/events.js';
import { setupPlayed, spyAi, PLAYED_CONTENT, commandsNamed } from '../fixtures/played-fixture.js';
import { NOW } from '../fixtures/world-fixture.js';

const zone = WORLD_1_ZONE_CONTENT.goal90Days;
const rulesData = zone.rulesData;
const SOURCES = [...INCOME_ZONE.options.map((o) => o.id), 'ownSource'];
const FLOORS = [[2, 2], [5, 3], [10, 5]];
const sourceName = (key) => INCOME_ZONE.options.find((o) => o.id === key)?.name ?? 'Clases particulares';

function piecesFor(source = 'affiliate', floor = 5) {
  const weeklyPosts = FLOORS.find(([f]) => f === floor)[1];
  return {
    incomeSource: { content: sourceName(source), extras: {}, status: 'approved' },
    niche: { content: 'Viajes › Tren', extras: { publicLabel: 'Escapadas en tren' }, status: 'approved' },
    timeAvailable: { content: `${floor} horas a la semana`, extras: { floor: String(floor), weeklyPosts: String(weeklyPosts) }, status: 'approved' },
  };
}
const ctxFor = (source, floor, extra = {}) => ({ zone, rulesData, pieces: piecesFor(source, floor), proposals: [], input: {}, signals: [], ...extra });
const good = (extra = {}) => ({ indicator: 'followers', target: 100, deadlineDays: 90, weeklyPosts: 2, ...extra });
const aiGoal = (extra = {}) => ({ text: null, incomeLink: null, recommended: false, ...good(), ...extra });

test('la zona 5 está registrada en ZONE_RULES con el id "goal"', () => {
  assert.equal(rulesOf({ rules: 'goal' }, ZONE_RULES), GOAL_RULES);
  assert.equal(zone.rules, 'goal');
});

test('la fuente aprobada se reconoce por su texto; cualquier otra es propia', () => {
  for (const source of SOURCES) assert.equal(sourceKeyOf(ctxFor(source, 5)), source);
  const odd = ctxFor('ugc', 5);
  odd.pieces.incomeSource.content = `  ${sourceName('ugc').toUpperCase()}  `;
  assert.equal(sourceKeyOf(odd), 'ugc');
  assert.equal(sourceKeyOf({ rulesData, pieces: {} }), null);
});

// --- Detector ---

test('el detector comprueba número, fecha, tiempo y fuente, y dice en orden lo que falta', () => {
  const ctx = ctxFor('affiliate', 5);
  const ok = detectGoal(ctx, good({ weeklyPosts: 3 }));
  assert.deepEqual(ok, { passed: true, trap: false, criteria: { number: true, date: true, fitsTime: true, tiedToIncome: true }, missing: [] });
  assert.deepEqual(detectGoal(ctx, good({ target: null })).missing, ['number']);
  assert.deepEqual(detectGoal(ctx, good({ target: 0 })).missing, ['number']);
  assert.deepEqual(detectGoal(ctx, good({ target: '100' })).missing, ['number']);
  assert.deepEqual(detectGoal(ctx, good({ deadlineDays: null })).missing, ['date']);
  assert.deepEqual(detectGoal(ctx, good({ deadlineDays: 60 })).missing, ['date']);
  assert.deepEqual(detectGoal(ctx, good({ weeklyPosts: 4 })).missing, ['fitsTime']);
  assert.deepEqual(detectGoal(ctx, good({ weeklyPosts: null })).missing, ['fitsTime']);
  assert.deepEqual(detectGoal(ctx, good({ indicator: 'posts' })).missing, ['tiedToIncome']);
  assert.deepEqual(detectGoal(ctx, good({ indicator: 'portfolioPieces' })).missing, ['tiedToIncome']);
  assert.deepEqual(detectGoal(ctx, { indicator: null, target: null, deadlineDays: null, weeklyPosts: 30 }).missing, ['number', 'date', 'fitsTime', 'tiedToIncome']);
});

test('el tiempo se mide con las publicaciones del piso aprobado (extras.weeklyPosts de la zona 4)', () => {
  for (const [floor, posts] of FLOORS) {
    const ctx = ctxFor('affiliate', floor);
    assert.equal(detectGoal(ctx, good({ weeklyPosts: posts })).passed, true);
    assert.equal(detectGoal(ctx, good({ weeklyPosts: posts + 1 })).criteria.fitsTime, false);
  }
  const noTime = ctxFor('affiliate', 5);
  delete noTime.pieces.timeAvailable;
  assert.equal(detectGoal(noTime, good()).criteria.fitsTime, false);
});

test('seguidores no van con UGC; custom solo con la fuente propia', () => {
  assert.equal(detectGoal(ctxFor('ugc', 5), good()).criteria.tiedToIncome, false);
  assert.equal(detectGoal(ctxFor('ownSource', 5), good({ indicator: 'custom' })).passed, true);
  assert.equal(detectGoal(ctxFor('digital', 5), good({ indicator: 'custom' })).criteria.tiedToIncome, false);
});

test('las trampas se rompen siempre, con cualquier fuente y piso, y su primer fallo es el del contenido', () => {
  for (const trap of rulesData.traps) {
    for (const source of SOURCES) for (const [floor] of FLOORS) {
      const result = GOAL_RULES.detect(ctxFor(source, floor), { goalId: trap.id });
      assert.equal(result.passed, false, trap.id);
      assert.equal(result.trap, true, trap.id);
      assert.equal(result.missing[0], trap.fails, `${trap.id} ${source} ${floor}`);
    }
  }
});

test('el detector entiende ejemplos, plantillas, propuestas y meta propia; lo desconocido da null', () => {
  const ctx = ctxFor('ugc', 2, { proposals: [{ id: 'p1', ...aiGoal({ indicator: 'deals', target: 1 }) }] });
  assert.equal(GOAL_RULES.detect(ctx, { goalId: 'ex-ugc-portfolio' }).passed, true);
  assert.equal(GOAL_RULES.detect(ctx, { goalId: 'fb-ugc-pitches' }).passed, true);
  assert.equal(GOAL_RULES.detect(ctx, { proposalId: 'p1' }).passed, true);
  assert.equal(GOAL_RULES.detect(ctx, { own: { indicator: 'deals', target: 2, deadlineDays: 90, weeklyPosts: 9 } }).missing[0], 'fitsTime');
  assert.equal(GOAL_RULES.detect(ctx, { goalId: 'nope' }), null);
  assert.equal(GOAL_RULES.detect(ctx, { proposalId: 'p9' }), null);
  assert.equal(GOAL_RULES.detect(ctx, { own: { indicator: 'zzz' } }), null);
  assert.equal(GOAL_RULES.detect(ctx, {}), null);
});

// --- Respaldo ---

test('sin IA hay tres metas por fuente y piso, rellenadas, con la ★ primera y recomendada, y todas pasan', () => {
  for (const source of SOURCES) for (const [floor, posts] of FLOORS) {
    const ctx = ctxFor(source, floor);
    const items = GOAL_RULES.fallbackItems(ctx, {});
    assert.equal(items.length, 3, `${source} ${floor}`);
    assert.deepEqual(items.map((i) => i.recommended), [true, false, false]);
    assert.equal(rulesData.fallbacks.find((f) => f.id === items[0].templateId).recommended, true);
    for (const item of items) {
      const template = rulesData.fallbacks.find((f) => f.id === item.templateId);
      assert.equal(item.target, template.targets[floor]);
      assert.equal(item.weeklyPosts, posts);
      assert.equal(item.deadlineDays, 90);
      assert.equal(item.incomeLink, source);
      assert.equal(detectGoal(ctx, item).passed, true, item.templateId);
      assert.ok(item.summary.endsWith(`en 90 días, con ${posts} publicaciones a la semana.`), item.summary);
      assert.ok(!item.summary.includes('{'), item.summary);
      assert.ok(!containsPromiseLanguage(item.summary) && !/garantiz/i.test(item.summary), item.summary);
      assert.ok(item.summary.length <= 300);
    }
  }
});

test('el texto de la plantilla usa la etiqueta del nicho y el singular con 1', () => {
  const affiliate = fillFallbacks(ctxFor('affiliate', 5));
  assert.equal(affiliate[0].summary, 'Sumar 250 seguidores nuevos interesados en Escapadas en tren en 90 días, con 3 publicaciones a la semana.');
  const deals = fillFallbacks(ctxFor('ugc', 2)).find((i) => i.templateId === 'fb-ugc-deals');
  assert.equal(deals.summary, 'Cerrar 1 encargo con una marca en 90 días, con 2 publicaciones a la semana.');
});

test('sin fuente o sin tiempo aprobados no hay respaldo', () => {
  assert.deepEqual(GOAL_RULES.fallbackItems({ rulesData, pieces: {} }), []);
});

// --- Recomendada (contenido.md, 5.5.1) ---

const names = (items) => items.map((i) => i.templateId ?? `${i.indicator}:${i.target}`);

test('5.5.1: si la recomendada de la IA sobrevive, queda primera y siguen las válidas en su orden', () => {
  const items = refineGoals(ctxFor('affiliate', 5), [
    aiGoal({ target: 10 }), aiGoal({ indicator: 'sales', target: 2, recommended: true }),
    aiGoal({ indicator: 'linkClicks', target: 30 }), aiGoal({ target: 20 }),
  ]);
  assert.deepEqual(names(items), ['sales:2', 'followers:10', 'linkClicks:30']);
  assert.deepEqual(items.map((i) => i.recommended), [true, false, false]);
  assert.ok(items.every((i) => i.source === 'ai' && i.summary));
});

test('5.5.1: si la recomendada de la IA se descarta, entra la ★ recomendada y las dos primeras válidas', () => {
  const items = refineGoals(ctxFor('affiliate', 5), [
    aiGoal({ indicator: 'posts', recommended: true }), aiGoal({ indicator: 'sales', target: 2 }),
    aiGoal({ indicator: 'linkClicks', target: 30 }), aiGoal({ target: 20 }),
  ]);
  assert.deepEqual(names(items), ['fb-aff-followers', 'sales:2', 'linkClicks:30']);
  assert.deepEqual(items.map((i) => i.recommended), [true, false, false]);
});

test('5.5.1: con menos de tres válidas se completa sin repetir indicador; la ★ sin estrella si la IA conserva la suya', () => {
  const ctx = ctxFor('affiliate', 5);
  const kept = refineGoals(ctx, [aiGoal({ indicator: 'sales', target: 2, recommended: true }), aiGoal({ weeklyPosts: 9 }), aiGoal({ deadlineDays: 30 })]);
  assert.deepEqual(names(kept), ['sales:2', 'fb-aff-followers', 'fb-aff-clicks']);
  assert.deepEqual(kept.map((i) => i.recommended), [true, false, false]);
  const lost = refineGoals(ctx, [aiGoal({ target: 20 }), aiGoal({ weeklyPosts: 9, recommended: true }), aiGoal({ deadlineDays: 30 })]);
  assert.deepEqual(names(lost), ['fb-aff-followers', 'followers:20', 'fb-aff-clicks']);
  assert.deepEqual(lost.map((i) => i.recommended), [true, false, false]);
});

test('5.5.1: sin ninguna válida quedan las tres plantillas; siempre tres y una recomendada; con 2 horas todas caben', () => {
  const items = refineGoals(ctxFor('digital', 2), [aiGoal({ indicator: 'posts', recommended: true }), aiGoal({ weeklyPosts: 5 }), aiGoal({ indicator: 'deals' })]);
  assert.deepEqual(names(items), ['fb-dig-waitlist', 'fb-dig-followers', 'fb-dig-sales']);
  assert.equal(items.filter((i) => i.recommended).length, 1);
  for (const item of items) assert.ok(item.weeklyPosts <= 2);
});

// --- Pieza ---

test('una plantilla arma la pieza con indicador, número, fecha y fuente; origen catálogo', () => {
  const r = GOAL_RULES.prepare(ctxFor('affiliate', 5), { type: 'fallback', templateId: 'fb-aff-clicks' });
  assert.equal(r.ok, true);
  assert.equal(r.draft.origin, 'catalog');
  assert.equal(r.draft.content, 'Lograr 80 clics en tus enlaces de afiliado, siempre marcados como tales en 90 días, con 3 publicaciones a la semana.');
  const x = r.draft.extras;
  assert.deepEqual([x.indicatorId, x.target, x.deadlineDays, x.deadline, x.weeklyPosts, x.incomeLinkId, x.incomeLink, x.choiceId, x.failedCriteria],
    ['linkClicks', '80', '90', '90 días', '3', 'affiliate', sourceName('affiliate'), 'fb-aff-clicks', '']);
  assert.deepEqual([r.draft.warnings, r.draft.editable], [[], []]);
});

test('una propuesta de la IA arma la pieza con origen ai y el texto lo pone el juego; una plantilla propuesta, catálogo', () => {
  const proposals = [
    { id: 'p1', source: 'ai', ...aiGoal({ target: 250, weeklyPosts: 3, text: 'Texto libre de la IA' }) },
    { id: 'p2', ...fillFallbacks(ctxFor('affiliate', 5))[1] },
  ];
  const ctx = ctxFor('affiliate', 5, { proposals });
  const ai = GOAL_RULES.prepare(ctx, { type: 'proposal', proposalId: 'p1' });
  assert.equal(ai.draft.origin, 'ai');
  assert.equal(ai.draft.content, 'Seguidores nuevos: 250 en 90 días, con 3 publicaciones a la semana.');
  assert.equal(ai.draft.extras.choiceId, 'p1');
  assert.equal(GOAL_RULES.prepare(ctx, { type: 'proposal', proposalId: 'p2' }).draft.origin, 'catalog');
  assert.equal(GOAL_RULES.prepare(ctx, { type: 'proposal', proposalId: 'p7' }).reason, 'unknownProposal');
});

test('ninguna trampa se puede aprobar, venga como venga la elección', () => {
  const ctx = ctxFor('affiliate', 5, { proposals: [{ id: 'p1', templateId: 'trap-viral', ...aiGoal() }] });
  for (const trap of rulesData.traps) {
    for (const choice of [
      { type: 'fallback', templateId: trap.id }, { type: 'proposal', proposalId: trap.id },
      { type: 'goal', goalId: trap.id }, { type: 'own', goalId: trap.id, ...good() },
    ]) assert.equal(GOAL_RULES.prepare(ctx, choice).reason, 'trapGoal', `${trap.id} ${choice.type}`);
  }
  assert.equal(GOAL_RULES.prepare(ctx, { type: 'proposal', proposalId: 'p1' }).reason, 'trapGoal');
});

test('los ejemplos no se aprueban, ni una plantilla de otra fuente, ni una propuesta que no pasa', () => {
  const ctx = ctxFor('affiliate', 5, { proposals: [{ id: 'p1', source: 'ai', ...aiGoal({ weeklyPosts: 20 }) }] });
  assert.equal(GOAL_RULES.prepare(ctx, { type: 'fallback', templateId: 'ex-aff-sales' }).ok, false);
  assert.equal(GOAL_RULES.prepare(ctx, { type: 'fallback', templateId: 'fb-ugc-portfolio' }).ok, false);
  assert.equal(GOAL_RULES.prepare(ctx, { type: 'proposal', proposalId: 'p1' }).ok, false);
  assert.equal(GOAL_RULES.prepare(ctx, { type: 'floor', floor: 5 }).reason, 'invalidChoice');
  assert.equal(GOAL_RULES.prepare(ctx, null).reason, 'invalidChoice');
  assert.equal(GOAL_RULES.prepare(ctx, { type: 'fallback', templateId: 'fb-aff-sales' }, { target: '1' }).reason, 'invalidEdit');
  assert.equal(GOAL_RULES.prepare({ rulesData, pieces: {}, proposals: [] }, { type: 'own', ...good() }).reason, 'missingPieces');
});

test('una meta propia buena se aprueba sin avisos; origen jugador', () => {
  const r = GOAL_RULES.prepare(ctxFor('ownSource', 5), { type: 'own', indicator: 'custom', target: 4, deadlineDays: 90, weeklyPosts: 3, text: '  Talleres   en mi barrio ' });
  assert.equal(r.ok, true);
  assert.equal(r.draft.origin, 'player');
  assert.equal(r.draft.content, 'Talleres en mi barrio (Otro indicador: 4 en 90 días, con 3 publicaciones a la semana.)');
  assert.deepEqual([r.draft.extras.choiceId, r.draft.extras.failedCriteria, r.draft.warnings], ['own', '', []]);
});

test('una meta propia rota se aprueba igual, con failedCriteria y el aviso de la tarjeta (D72)', () => {
  const r = GOAL_RULES.prepare(ctxFor('ugc', 2), { type: 'own', indicator: 'followers', target: null, deadlineDays: null, weeklyPosts: 9 });
  assert.equal(r.ok, true);
  assert.equal(r.draft.extras.failedCriteria, 'number,date,fitsTime,tiedToIncome');
  assert.equal(r.draft.content, 'Seguidores nuevos: sin número, sin fecha, con 9 publicaciones a la semana.');
  assert.equal(r.draft.warnings[0].id, 'brokenGoal');
  assert.equal(r.draft.warnings[0].text, 'No cumple: Número, Fecha (90 días), Cabe en tu tiempo, Va con tu fuente de ingreso. Puedes aprobarla igual; el jefe la revisará contigo.');
  assert.equal(r.draft.extras.deadline, 'Sin fecha');
  assert.notEqual(r.draft.extras.incomeLink, sourceName('ugc'), 'no se dice ligada si no lo va');
});

test('la meta propia valida la forma de sus campos', () => {
  const ctx = ctxFor('affiliate', 5);
  for (const extra of [{ indicator: 'zzz' }, { indicator: undefined }, { target: 100001 }, { target: 0 }, { target: 2.5 }, { target: '5' },
    { deadlineDays: -1 }, { weeklyPosts: 31 }, { weeklyPosts: -1 }, { text: 'x'.repeat(141) }, { text: 5 }]) {
    assert.equal(GOAL_RULES.prepare(ctx, { type: 'own', ...good(), ...extra }).ok, false, JSON.stringify(extra));
  }
});

// --- Flujo: aprobar, puente a la plaza y jefe ---

function setupGoal({ ai = createDemoAiAdapter(), source = 'affiliate', floor = 5 } = {}) {
  const setup = setupPlayed({ ai, zoneContent: { ...PLAYED_CONTENT, goal90Days: zone }, rules: ZONE_RULES });
  const pieces = piecesFor(source, floor);
  for (const id of ['incomeSource', 'niche', 'audience', 'timeAvailable']) {
    const p = pieces[id] ?? { content: 'Audiencia de prueba', extras: {} };
    setup.session.inventory.approve(id, { content: p.content, extras: p.extras, origin: 'catalog', now: NOW });
  }
  return setup;
}

test('con la IA de demostración llegan tres metas buenas y se aprueba una: puente a la plaza y jefe una sola vez', async () => {
  const { zoneFlow, proposals, session, commands } = setupGoal();
  const result = await proposals.requestProposals('goal90Days', {});
  assert.equal(result.ok, true);
  assert.equal(result.items.length, 3);
  assert.equal(result.items.filter((i) => i.recommended).length, 1);
  for (const item of result.items) assert.equal(zoneFlow.checkGoal('goal90Days', { proposalId: item.id }).passed, true);
  assert.equal(session.inventory.get('goal90Days').status, 'pending');

  const first = await zoneFlow.approveZoneChoice('goal90Days', { choice: { type: 'proposal', proposalId: result.items[0].id } });
  assert.equal(first.ok, true);
  assert.equal(session.inventory.get('goal90Days').status, 'approved');
  assert.deepEqual(commandsNamed(commands, WORLD3D_COMMANDS.OPEN_BRIDGE), [{ zoneId: 'plaza' }]);
  assert.equal(commandsNamed(commands, WORLD3D_COMMANDS.ANNOUNCE_BOSS).length, 1);

  const changed = await zoneFlow.changeZoneChoice('goal90Days', { choice: { type: 'fallback', templateId: 'fb-aff-sales' } });
  assert.equal(changed.ok, true);
  zoneFlow.restoreWorld();
  assert.equal(commandsNamed(commands, WORLD3D_COMMANDS.ANNOUNCE_BOSS).length, 1);
});

test('en modo guía las tres metas de respaldo se muestran y se aprueban', async () => {
  const { zoneFlow, proposals, session, commands } = setupGoal({ ai: createDemoAiAdapter({ mode: 'guide' }) });
  session.aiMode = 'guide';
  const result = await proposals.requestProposals('goal90Days', {});
  assert.deepEqual([result.ok, result.fromFallback, result.fallbackReason, Boolean(result.guide)], [true, true, 'guideMode', true]);
  assert.equal(commandsNamed(commands, WORLD3D_COMMANDS.SHOW_PROPOSALS).length, 1);
  const approved = await zoneFlow.approveZoneChoice('goal90Days', { choice: { type: 'fallback', templateId: result.items[0].templateId } });
  assert.equal(approved.ok, true);
  assert.equal(session.inventory.get('goal90Days').origin, 'catalog');
});

test('si la IA falla, el respaldo dice por qué y no se guarda como propuesta', async () => {
  const { proposals, session } = setupGoal({ ai: createDemoAiAdapter({ behavior: 'failed' }) });
  const result = await proposals.requestProposals('goal90Days', {});
  assert.deepEqual([result.fromFallback, result.fallbackReason], [true, 'failed']);
  assert.equal(session.world3d.zoneProposals.goal90Days, undefined);
});

test('checkGoal no guarda ni aprueba ni llama a la IA', () => {
  const { ai, calls } = spyAi();
  const { zoneFlow, session } = setupGoal({ ai });
  const before = JSON.stringify(session.inventory.toData());
  assert.equal(zoneFlow.checkGoal('goal90Days', { goalId: 'trap-viral' }).trap, true);
  assert.equal(JSON.stringify(session.inventory.toData()), before);
  assert.equal(calls.length, 0);
});

test('goalContext da la fuente y el tiempo aprobados a la vista sin escribir', () => {
  const { zoneFlow } = setupGoal({ source: 'ugc', floor: 2 });
  assert.deepEqual(zoneFlow.goalContext('goal90Days'), { ok: true, sourceKey: 'ugc', floor: 2, weeklyPosts: 2 });
});

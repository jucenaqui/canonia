// T014 (007), parte de aplicación: reglas de la zona 2 (nicho). Radar, yunque, pieza nicho, "Otro",
// "Recomiéndame" sin IA, y que recoger o lanzar no aprueba ni suma chispas.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NICHE_ZONE as NICHE_CONTENT } from '../../src/content/world-1/zone-niche.js';
import { NICHE_RULES, radarReading, ladder, recommendSignal } from '../../src/application/zones/niche-rules.js';
import { ZONE_RULES, rulesOf } from '../../src/application/zones/index.js';
import { createDemoAiAdapter } from '../../src/adapters/ai/demo-ai-adapter.js';
import { setupPlayed, approveDirect, PLAYED_CONTENT, PATH_ITEMS } from '../fixtures/played-fixture.js';
import { WORLD3D_EVENTS } from '../../src/application/events.js';

const rulesData = NICHE_CONTENT.rulesData;
const content = { ...PLAYED_CONTENT, niche: { ...NICHE_CONTENT } };
const rules = { niche: NICHE_RULES };
const tick = () => new Promise((resolve) => setTimeout(resolve, 20));

const pathsAi = () => {
  const demo = createDemoAiAdapter();
  return { ...demo, proposeZoneItems: (request, opts) => (request.kind === 'nichePaths' ? Promise.resolve({ ok: true, items: PATH_ITEMS.map((i) => ({ ...i })) }) : demo.proposeZoneItems(request, opts)) };
};

async function setup() {
  const s = setupPlayed({ ai: pathsAi(), zoneContent: content, rules });
  approveDirect(s.session, ['incomeSource']);
  const shown = await s.proposals.requestProposals('niche', {});
  assert.equal(shown.ok, true);
  return { ...s, items: shown.items };
}

test('la zona 2 está registrada en ZONE_RULES', () => {
  assert.equal(rulesOf({ rules: 'niche' }, ZONE_RULES), NICHE_RULES);
});

// --- Radar ---

test('lecturas del radar: nueve señales con niveles del contenido', () => {
  assert.equal(rulesData.signals.length, 9);
  for (const signal of rulesData.signals) {
    const reading = radarReading(rulesData, signal.id);
    assert.equal(reading.name, signal.name);
    assert.ok(['low', 'medium', 'high'].includes(reading.interest));
    assert.ok(['low', 'medium', 'high'].includes(reading.competition));
  }
  assert.equal(radarReading(rulesData, 'ghost'), null);
  assert.deepEqual(radarReading(rulesData, 'tech'), { id: 'tech', name: 'Inteligencia artificial y tecnología', interest: 'high', competition: 'medium' });
});

// --- Yunque ---

test('escalera del yunque: las torres bajan en cada nivel y el micro es la competencia más baja', () => {
  for (const signal of rulesData.signals) {
    const l = ladder(rulesData, signal.id);
    assert.deepEqual(l.levels.map((x) => x.level), ['main', 'sub', 'micro']);
    assert.ok(l.levels[0].height > l.levels[1].height && l.levels[1].height > l.levels[2].height);
    assert.equal(l.levels[0].text, signal.name);
    assert.equal(l.levels[0].competition, signal.competition);
    assert.equal(l.levels[2].competition, 'low');
    assert.equal(l.example, true);
    assert.ok(l.publicLabel.length >= 2 && l.publicLabel.length <= 40);
  }
  assert.equal(ladder(rulesData, 'ghost'), null);
});

test('escalera del yunque: el tema del jugador ocupa el subnivel', () => {
  const l = ladder(rulesData, 'tech', '  IA para estudiar ');
  assert.equal(l.levels[1].text, 'IA para estudiar');
  assert.equal(l.example, false);
  assert.equal(ladder(rulesData, 'tech', 'x'.repeat(200)).example, true);
});

// --- "Recomiéndame" sin IA ---

test('recomendar: passion elige el de más interés; empate, el primero recogido', () => {
  assert.equal(recommendSignal(rulesData, ['travel', 'tech', 'financeBusiness'], 'passion').signalId, 'tech');
  assert.equal(recommendSignal(rulesData, ['lifestyle', 'gaming', 'tech'], 'passion').signalId, 'lifestyle');
  assert.equal(recommendSignal(rulesData, ['gaming', 'lifestyle'], 'passion').signalId, 'gaming');
});

test('recomendar: standOut elige la de menos competencia y, a igualdad, más interés', () => {
  assert.equal(recommendSignal(rulesData, ['lifestyle', 'financeBusiness', 'tech'], 'standOut').signalId, 'tech');
  assert.equal(recommendSignal(rulesData, ['financeBusiness', 'tech'], 'standOut').signalId, 'tech'); // misma competencia, más interés
  assert.equal(recommendSignal(rulesData, ['financeBusiness', 'artPhoto'], 'standOut').signalId, 'financeBusiness'); // empate total: primero
  const r = recommendSignal(rulesData, ['tech'], 'standOut');
  assert.equal(r.rule, 'leastCompetitionThenInterest');
  assert.equal(r.name, 'Inteligencia artificial y tecnología');
});

test('recomendar: sin señales o con respuesta inválida no recomienda', () => {
  assert.deepEqual(recommendSignal(rulesData, [], 'passion'), { ok: false, reason: 'noSignals' });
  assert.deepEqual(recommendSignal(rulesData, ['ghost'], 'passion'), { ok: false, reason: 'noSignals' });
  assert.equal(recommendSignal(rulesData, ['tech'], 'whatever').reason, 'invalidAnswer');
  assert.equal(recommendSignal(rulesData, null, 'passion').ok, false);
});

test('recomendar por la interfaz de reglas usa las señales del contexto', () => {
  const r = NICHE_RULES.recommend({ rulesData, signals: ['travel', 'tech'] }, 'passion');
  assert.equal(r.signalId, 'tech');
});

// --- Pieza nicho (prepare) ---

test('un camino propuesto arma la pieza con tres niveles y etiqueta; origen ai', async () => {
  const { zoneFlow, items } = await setup();
  const r = await zoneFlow.prepareApproval('niche', { type: 'path', proposalId: items[0].id });
  assert.equal(r.ok, true);
  assert.equal(r.draft.content, 'Cocina › Rápida › Para estudiantes');
  assert.equal(r.draft.origin, 'ai');
  assert.deepEqual(r.draft.extras, {
    pathAdvantage: 'Fácil.', pathRisk: 'Mucha oferta.', mainNiche: 'Cocina', subNiche: 'Rápida', microNiche: 'Para estudiantes',
    publicLabel: 'Cocina de estudiante', choiceId: 'p1',
  });
  assert.deepEqual(r.draft.editable, ['publicLabel', 'mainNiche', 'subNiche', 'microNiche']);
});

test('camino desconocido o elección mal formada', async () => {
  const { zoneFlow } = await setup();
  assert.equal((await zoneFlow.prepareApproval('niche', { type: 'path', proposalId: 'p9' })).reason, 'unknownProposal');
  assert.equal((await zoneFlow.prepareApproval('niche', { type: 'weird' })).reason, 'invalidChoice');
});

test('ediciones: etiqueta de 2 a 40, niveles con límites; las ediciones pasan el origen a aiEdited', async () => {
  const { zoneFlow, items } = await setup();
  const choice = { type: 'path', proposalId: items[0].id };
  const edited = await zoneFlow.prepareApproval('niche', choice, { publicLabel: '  Cocina fácil  ' });
  assert.equal(edited.draft.origin, 'aiEdited');
  assert.equal(edited.draft.extras.publicLabel, 'Cocina fácil');
  assert.equal(edited.draft.content, 'Cocina › Rápida › Para estudiantes'); // la etiqueta no entra en content
  const same = await zoneFlow.prepareApproval('niche', choice, { publicLabel: 'Cocina de estudiante' });
  assert.equal(same.draft.origin, 'ai');
  const level = await zoneFlow.prepareApproval('niche', choice, { subNiche: 'Sin horno' });
  assert.equal(level.draft.content, 'Cocina › Sin horno › Para estudiantes');
  assert.equal(level.draft.origin, 'aiEdited');
  assert.equal((await zoneFlow.prepareApproval('niche', choice, { publicLabel: 'x' })).reason, 'publicLabelLength');
  assert.equal((await zoneFlow.prepareApproval('niche', choice, { publicLabel: 'x'.repeat(41) })).reason, 'publicLabelLength');
  assert.equal((await zoneFlow.prepareApproval('niche', choice, { mainNiche: '' })).ok, false);
  assert.equal((await zoneFlow.prepareApproval('niche', choice, { mainNiche: 'a'.repeat(81) })).ok, false);
  assert.equal((await zoneFlow.prepareApproval('niche', choice, { content: 'hack' })).reason, 'invalidEdit');
  assert.equal((await zoneFlow.prepareApproval('niche', choice, { publicLabel: 5 })).ok, false);
});

test('"Otro" se aprueba sin caminos, origen player, y deriva la etiqueta si falta', async () => {
  const s = setupPlayed({ ai: createDemoAiAdapter(), zoneContent: content, rules });
  approveDirect(s.session, ['incomeSource']);
  const own = { type: 'own', mainNiche: 'Jardinería urbana', subNiche: 'Huertos en balcón', microNiche: 'Hierbas aromáticas en macetas pequeñas' };
  const prep = await s.zoneFlow.prepareApproval('niche', own);
  assert.equal(prep.ok, true);
  assert.equal(prep.draft.origin, 'player');
  assert.equal(prep.draft.extras.choiceId, 'own');
  assert.ok(prep.draft.extras.publicLabel.length >= 2 && prep.draft.extras.publicLabel.length <= 40);
  const approved = await s.zoneFlow.approveZoneChoice('niche', { choice: { ...own, publicLabel: 'Huerto de balcón' } });
  assert.equal(approved.ok, true);
  const piece = s.session.inventory.get('niche');
  assert.equal(piece.status, 'approved');
  assert.equal(piece.content, 'Jardinería urbana › Huertos en balcón › Hierbas aromáticas en macetas pequeñas');
  assert.equal(piece.extras.publicLabel, 'Huerto de balcón');
  assert.equal(piece.origin, 'player');
});

test('"Otro": solo el principal basta; campos fuera de límite se rechazan', async () => {
  const { zoneFlow } = await setup();
  const ok = await zoneFlow.prepareApproval('niche', { type: 'own', mainNiche: 'Cine' });
  assert.equal(ok.draft.content, 'Cine');
  assert.equal(ok.draft.extras.publicLabel, 'Cine');
  assert.equal((await zoneFlow.prepareApproval('niche', { type: 'own', mainNiche: '' })).reason, 'mainNicheRequired');
  assert.equal((await zoneFlow.prepareApproval('niche', { type: 'own', mainNiche: 'a' })).reason, 'mainNicheRequired');
  assert.equal((await zoneFlow.prepareApproval('niche', { type: 'own', mainNiche: 'a'.repeat(81) })).reason, 'fieldTooLong');
  assert.equal((await zoneFlow.prepareApproval('niche', { type: 'own', mainNiche: 'Cine', microNiche: 'a'.repeat(121) })).reason, 'fieldTooLong');
  assert.equal((await zoneFlow.prepareApproval('niche', { type: 'own', mainNiche: 'Cine', publicLabel: 'x' })).reason, 'publicLabelLength');
  assert.equal((await zoneFlow.prepareApproval('niche', { type: 'own', mainNiche: 'Cine', publicLabel: 'x'.repeat(41) })).reason, 'publicLabelLength');
  assert.equal((await zoneFlow.prepareApproval('niche', { type: 'own', mainNiche: 42 })).ok, false);
});

test('prepareApproval no escribe nada', async () => {
  const { zoneFlow, session } = await setup();
  const before = JSON.stringify(session.inventory.toData());
  await zoneFlow.prepareApproval('niche', { type: 'path', proposalId: 'p1' });
  assert.equal(JSON.stringify(session.inventory.toData()), before);
});

// --- Refinar propuestas ---

test('refineProposals: máximo 4, uno solo recomendado, descarta caminos fuera de límite', () => {
  const base = (n, extra = {}) => ({ mainNiche: 'A' + n, subNiche: 'B', microNiche: 'C', publicLabel: 'Etiqueta ' + n, advantage: 'v', risk: 'r', recommended: true, ...extra });
  const out = NICHE_RULES.refineProposals({}, [base(1), base(2), base(3, { publicLabel: 'x' }), base(4), base(5), base(6)]);
  assert.equal(out.length, 4);
  assert.equal(out.filter((i) => i.recommended).length, 1);
  assert.equal(out[0].recommended, true);
});

// --- Nada aprueba ni suma chispas salvo approveZoneChoice ---

test('recoger, elegir camino y preparar no aprueban ni suman chispas; solo approveZoneChoice', async () => {
  const { session, events, zoneFlow, items } = await setup();
  const inventory = () => JSON.stringify(session.inventory.toData());
  const before = inventory();
  events.emit(WORLD3D_EVENTS.SIGNAL_COLLECTED, { zoneId: 'niche', signalId: 'tech' });
  events.emit(WORLD3D_EVENTS.CHOSEN_FOR_APPROVAL, { zoneId: 'niche', choice: { type: 'path', proposalId: items[0].id } });
  await tick();
  await zoneFlow.prepareApproval('niche', { type: 'path', proposalId: items[0].id });
  assert.deepEqual(session.world3d.signals, ['tech']);
  assert.equal(session.world3d.sparks, 0);
  assert.equal(inventory(), before);
  assert.equal(session.inventory.get('niche').status, 'pending');

  const approved = await zoneFlow.approveZoneChoice('niche', { choice: { type: 'path', proposalId: items[0].id } });
  assert.equal(approved.ok, true);
  assert.equal(session.inventory.get('niche').status, 'approved');
  assert.equal(session.world3d.sparks, 0);
});

test('cambiar solo la etiqueta pública no marca por revisar a las dependientes; cambiar un nivel sí', async () => {
  const { session, zoneFlow, items } = await setup();
  const choice = { type: 'path', proposalId: items[0].id };
  assert.equal((await zoneFlow.approveZoneChoice('niche', { choice })).ok, true);
  approveDirect(session, ['audience', 'goal90Days']);
  const statuses = () => ['audience', 'goal90Days'].map((id) => session.inventory.get(id).status);
  assert.deepEqual(statuses(), ['approved', 'approved']);

  const label = await zoneFlow.changeZoneChoice('niche', { choice, edits: { publicLabel: 'Otra etiqueta' } });
  assert.equal(label.ok, true);
  assert.equal(label.contentChanged, false);
  assert.deepEqual(label.markedForReview, []);
  assert.deepEqual(statuses(), ['approved', 'approved']);
  assert.equal(session.inventory.get('niche').extras.publicLabel, 'Otra etiqueta');

  const level = await zoneFlow.changeZoneChoice('niche', { choice, edits: { subNiche: 'Sin horno' } });
  assert.equal(level.ok, true);
  assert.equal(level.contentChanged, true);
  assert.ok(level.markedForReview.includes('audience'));
});

// --- Lecturas para la vista (recommendNiche, nicheLadder, nicheRadar) ---

test('recommendNiche, nicheLadder y nicheRadar usan las señales de la sesión y no guardan ni aprueban', async () => {
  const { session, zoneFlow } = await setup();
  assert.deepEqual(zoneFlow.recommendNiche('niche', 'passion'), { ok: false, reason: 'noSignals' });
  await zoneFlow.collectSignal('travel');
  await zoneFlow.collectSignal('tech');
  const before = JSON.stringify({ inv: session.inventory.toData(), w: session.world3d });
  const rec = zoneFlow.recommendNiche('niche', 'passion');
  assert.equal(rec.ok, true);
  assert.equal(rec.signalId, 'tech');
  assert.equal(zoneFlow.recommendNiche('niche', 'x').reason, 'invalidAnswer');
  assert.equal(zoneFlow.nicheLadder('niche', 'tech', 'IA para estudiar').levels[1].text, 'IA para estudiar');
  assert.equal(zoneFlow.nicheRadar('niche', 'tech').competition, 'medium');
  assert.equal(zoneFlow.nicheRadar('niche', 'ghost').ok, false);
  assert.equal(zoneFlow.recommendNiche('nope', 'passion').reason, 'unknownZone');
  assert.equal(zoneFlow.recommendNiche('incomeSource', 'passion').reason, 'notCatalog');
  assert.equal(JSON.stringify({ inv: session.inventory.toData(), w: session.world3d }), before);
});

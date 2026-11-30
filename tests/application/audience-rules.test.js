// T020 (007), parte de aplicación: reglas de la zona 3 (audiencia). Cápsula con principal y secundaria, pieza,
// campos pendientes, personas propias, y que hablar o iluminar no aprueban ni suman chispas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toPlayedContent } from '../../src/content/world-1/zones.js';
import { AUDIENCE_ZONE as AUDIENCE_CONTENT } from '../../src/content/world-1/zone-audience.js';
import { AUDIENCE_RULES, readOwnPersona } from '../../src/application/zones/audience-rules.js';
import { ZONE_RULES, rulesOf } from '../../src/application/zones/index.js';
import { createDemoAiAdapter } from '../../src/adapters/ai/demo-ai-adapter.js';
import { setupPlayed, approveDirect, PLAYED_CONTENT } from '../fixtures/played-fixture.js';
import { WORLD3D_COMMANDS } from '../../src/application/events.js';

const content = { ...PLAYED_CONTENT, audience: toPlayedContent(AUDIENCE_CONTENT) };
const rules = { audience: AUDIENCE_RULES };
const rulesData = content.audience.rulesData;

const PERSONAS = [
  { name: 'Lucía', balloon: 'Quiero empezar, pero no sé por dónde.', age: '25 a 34', sex: 'mujer', countries: 'México', interests: 'aprender', problems: 'poco tiempo', desires: 'resultados simples', spending: 'medio', seeks: 'guías cortas', fit: true, fitReason: 'Busca justo lo que el nicho ofrece.' },
  { name: 'Marcos', balloon: 'Me gustaría ver ejemplos reales.', age: '35 a 44', sex: 'hombre', countries: 'Colombia', interests: 'ahorrar tiempo', problems: null, desires: 'orden', spending: 'medio', seeks: 'ejemplos', fit: true, fitReason: 'Le sirven los ejemplos.' },
  { name: 'Sofía', balloon: 'Solo miro por curiosidad.', age: '18 a 24', sex: 'mujer', countries: null, interests: 'tendencias', problems: null, desires: null, spending: 'poco', seeks: 'entretenimiento', fit: false, fitReason: 'Mira por curiosidad y compra poco.' },
  { name: 'Andrés', balloon: 'Ya sé mucho del tema.', age: '45 a 54', sex: 'hombre', countries: 'Chile', interests: 'avanzado', problems: null, desires: null, spending: 'alto', seeks: 'experto', fit: false, fitReason: 'Busca algo más avanzado.' },
];
const personasAi = (items = PERSONAS) => ({ ...createDemoAiAdapter(), proposeZoneItems: () => Promise.resolve({ ok: true, items: items.map((i) => ({ ...i })) }) });

async function setup(ai = personasAi()) {
  const s = setupPlayed({ ai, zoneContent: content, rules });
  approveDirect(s.session, ['incomeSource', 'niche']);
  const shown = await s.proposals.requestProposals('audience', {});
  assert.equal(shown.ok, true);
  return { ...s, items: shown.items };
}
const capsule = (primaryId, secondaryId, extra = {}) => ({ type: 'capsule', primaryId, ...(secondaryId ? { secondaryId } : {}), ...extra });

test('la zona 3 está registrada en ZONE_RULES', () => {
  assert.equal(rulesOf({ rules: 'audience' }, ZONE_RULES), AUDIENCE_RULES);
});

test('con la IA de demostración las personas llegan con su evaluación y una se puede aprobar', async () => {
  const { zoneFlow, items } = await setup(createDemoAiAdapter());
  assert.ok(items.length >= 4 && items.length <= 6);
  assert.ok(items.every((p) => typeof p.fit === 'boolean' && p.fitReason));
  assert.equal(zoneFlow.prepareApproval('audience', capsule(items[0].id)).ok, true);
});

test('la pieza con una principal: resumen, campos y pendingFields con lo que la IA no sabe', async () => {
  const { zoneFlow, items } = await setup();
  const sofia = items.find((i) => i.name === 'Sofía');
  const r = zoneFlow.prepareApproval('audience', capsule(sofia.id));
  assert.equal(r.ok, true);
  assert.equal(r.draft.origin, 'ai');
  assert.match(r.draft.content, /^Principal: Sofía, 18 a 24/);
  assert.equal(r.draft.extras['primary.name'], 'Sofía');
  assert.equal(r.draft.extras['primary.age'], '18 a 24');
  assert.equal(r.draft.extras['primary.countries'], undefined); // no se inventa
  const pending = r.draft.extras.pendingFields.split(',');
  assert.ok(pending.includes('primary.countries'));
  assert.ok(pending.includes('primary.problems'));
  assert.equal(r.draft.extras.choiceId, sofia.id);
  assert.deepEqual(r.draft.editable, []);
  assert.ok(r.draft.content.length >= 2 && r.draft.content.length <= 500);
  for (const value of Object.values(r.draft.extras)) assert.equal(typeof value, 'string');
});

test('principal y secundaria: ambas en la pieza; nunca más de dos ni la misma dos veces', async () => {
  const { zoneFlow, items } = await setup();
  const [a, b, c] = items;
  const r = zoneFlow.prepareApproval('audience', capsule(a.id, b.id));
  assert.equal(r.ok, true);
  assert.match(r.draft.content, /Principal: Lucía.* · Secundaria: Marcos/);
  assert.equal(r.draft.extras['secondary.name'], 'Marcos');
  assert.equal(r.draft.extras['secondary.age'], '35 a 44');
  assert.equal(zoneFlow.prepareApproval('audience', capsule(a.id, a.id)).reason, 'invalidChoice');
  // la elección solo tiene principal y secundaria: una tercera no entra en la pieza
  const third = zoneFlow.prepareApproval('audience', capsule(a.id, b.id, { tertiaryId: c.id }));
  assert.equal(third.ok, true);
  assert.ok(!third.draft.content.includes(c.name));
});

test('sin principal, prepareApproval devuelve noPrimary; una persona desconocida, unknownProposal', async () => {
  const { zoneFlow, items } = await setup();
  assert.equal(zoneFlow.prepareApproval('audience', { type: 'capsule' }).reason, 'noPrimary');
  assert.equal(zoneFlow.prepareApproval('audience', { type: 'capsule', secondaryId: items[0].id }).reason, 'noPrimary');
  assert.equal(zoneFlow.prepareApproval('audience', capsule('p99')).reason, 'unknownProposal');
  assert.equal(zoneFlow.prepareApproval('audience', capsule(items[0].id, 'p99')).reason, 'unknownProposal');
  assert.equal(zoneFlow.prepareApproval('audience', { type: 'otra' }).reason, 'invalidChoice');
  assert.equal(zoneFlow.prepareApproval('audience', capsule(items[0].id), { x: 'y' }).reason, 'invalidEdit');
});

test('una persona que no brilla en la cápsula da aviso, no bloqueo', async () => {
  const { zoneFlow, items } = await setup();
  const [lucia, , sofia] = items;
  const ok = zoneFlow.prepareApproval('audience', capsule(lucia.id));
  assert.ok(!ok.draft.warnings.includes('personaNotLit'));
  const warned = zoneFlow.prepareApproval('audience', capsule(lucia.id, sofia.id));
  assert.equal(warned.ok, true);
  assert.ok(warned.draft.warnings.includes('personaNotLit'));
  assert.ok(warned.draft.warnings.includes('pendingFields'));
});

test('armar el borrador no aprueba; solo approveZoneChoice fija la pieza y abre el puente a la zona 4', async () => {
  const { zoneFlow, session, items, commands } = await setup();
  zoneFlow.prepareApproval('audience', capsule(items[0].id));
  assert.equal(session.inventory.get('audience').status, 'pending');
  assert.equal(commands.filter((c) => c.name === WORLD3D_COMMANDS.LIGHT_ZONE).length, 0);
  const done = await zoneFlow.approveZoneChoice('audience', { choice: capsule(items[0].id, items[1].id) });
  assert.equal(done.ok, true);
  const piece = session.inventory.get('audience');
  assert.equal(piece.status, 'approved');
  assert.equal(piece.extras['secondary.name'], 'Marcos');
  assert.equal(commands.filter((c) => c.name === WORLD3D_COMMANDS.OPEN_BRIDGE).at(-1).data.zoneId, 'timeAvailable');
});

test('una persona propia se trata igual: campos validados, origen player, sin aviso de desajuste', async () => {
  const { zoneFlow } = await setup();
  const own = { name: 'Ana', age: '32', sex: 'female', countries: 'Perú', interests: 'viajar', problems: 'poco tiempo', spending: 'medium' };
  const r = zoneFlow.prepareApproval('audience', capsule('own-1', null, { ownPersonas: { 'own-1': own } }));
  assert.equal(r.ok, true);
  assert.equal(r.draft.origin, 'player');
  assert.equal(r.draft.extras['primary.sex'], 'Mujer');
  assert.equal(r.draft.extras['primary.spending'], 'Algo');
  assert.equal(r.draft.extras['primary.age'], '32');
  assert.ok(r.draft.extras.pendingFields.split(',').includes('primary.desires'));
  assert.ok(!r.draft.warnings.includes('personaNotLit'));
  assert.equal(zoneFlow.prepareApproval('audience', capsule('own-1')).reason, 'unknownProposal'); // sin sus campos no existe
});

test('sin IA (modo guía) una persona propia se puede aprobar', async () => {
  const s = setupPlayed({ ai: {}, zoneContent: content, rules });
  approveDirect(s.session, ['incomeSource', 'niche']);
  const done = await s.zoneFlow.approveZoneChoice('audience', { choice: capsule('own-1', null, { ownPersonas: { 'own-1': { name: 'Ana', desires: 'ahorrar tiempo' } } }) });
  assert.equal(done.ok, true);
  assert.equal(s.session.inventory.get('audience').origin, 'player');
});

test('persona propia con campos inválidos se rechaza; los campos extra se ignoran', async () => {
  const { zoneFlow } = await setup();
  const base = { name: 'Ana', problems: 'poco tiempo' };
  const prepare = (own) => zoneFlow.prepareApproval('audience', capsule('own-1', null, { ownPersonas: { 'own-1': own } }));
  assert.equal(prepare({ ...base, name: 'A' }).reason, 'invalidPersona');
  assert.equal(prepare({ name: 'Ana' }).reason, 'invalidPersona'); // ni problema ni deseo
  assert.equal(prepare({ ...base, age: '7' }).reason, 'invalidPersona');
  assert.equal(prepare({ ...base, age: '12.5' }).reason, 'invalidPersona');
  assert.equal(prepare({ ...base, sex: 'robot' }).reason, 'invalidPersona');
  assert.equal(prepare({ ...base, spending: 'mucho' }).reason, 'invalidPersona');
  assert.equal(prepare({ ...base, problems: 'x'.repeat(141) }).reason, 'invalidPersona');
  const extra = prepare({ ...base, evil: 'valor-extra' });
  assert.equal(extra.ok, true);
  assert.ok(!JSON.stringify(extra.draft).includes('valor-extra'));
  assert.equal(readOwnPersona(rulesData, { name: 'Ana', desires: 'ahorrar', age: 20 }).persona.fields.age, '20');
});

test('mezcla de IA y persona propia: origen aiEdited; solo viajan las propias que van en la cápsula', async () => {
  const { zoneFlow, items } = await setup();
  const r = zoneFlow.prepareApproval('audience', capsule(items[0].id, 'own-2', {
    ownPersonas: { 'own-1': { name: 'Zoe', problems: 'algo' }, 'own-2': { name: 'Bea', desires: 'ahorrar' } },
  }));
  assert.equal(r.draft.origin, 'aiEdited');
  assert.match(r.draft.content, /Secundaria: Bea/);
  assert.ok(!JSON.stringify(r.draft).includes('Zoe'));
});

test('cambiar de persona principal cambia content', async () => {
  const { zoneFlow, items } = await setup();
  const a = zoneFlow.prepareApproval('audience', capsule(items[0].id));
  const b = zoneFlow.prepareApproval('audience', capsule(items[1].id));
  assert.notEqual(a.draft.content, b.draft.content);
});

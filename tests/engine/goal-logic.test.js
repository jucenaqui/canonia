// T032 (007), parte del motor: metas flotantes, detector, tres metas propuestas y "Mi meta" de la zona 5.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGoalLogic, isGoalDecor } from '../../src/presentation/world3d/games/goal-logic.js';
import { GOAL_ZONE } from '../../src/content/world-1/zone-goal.js';
import { WORLD_1_LAYOUT as L } from '../../src/content/world-1/layout.js';
import { reachOf, solidBox } from '../../src/presentation/world3d/zone-math.js';
import { PIX_LINES } from '../../src/content/world-1/pix-lines.js';

const make = () => createGoalLogic(GOAL_ZONE.rulesData, GOAL_ZONE.screen);
const fixed = L.zoneObjects.goal90Days;
const zone = L.zones.find((z) => z.id === 'goal90Days');
const ITEMS = [
  { id: 'p1', source: 'ai', summary: 'Meta uno.', recommended: true, indicator: 'sales' },
  { id: 'p2', templateId: 'fb-aff-clicks', summary: 'Meta dos.', recommended: false, indicator: 'linkClicks' },
  { id: 'p3', source: 'ai', summary: 'Meta tres.', recommended: false, indicator: 'followers' },
];

/** Los pasillos de los dos puentes (4 m de ancho hasta el centro): el del este y el de la plaza, al norte. */
const inCorridor = (s) => {
  const r = reachOf(s);
  const north = Math.abs(s.x - zone.x) < 2 + r && s.z < zone.z + r;
  const east = Math.abs(s.z - zone.z) < 2 + r && s.x > zone.x - r;
  return north || east;
};

test('tomar una meta la lleva en la mano; tomar otra suelta la anterior', () => {
  const logic = make();
  const trap = fixed.find((s) => s.trapId === 'trap-viral');
  assert.equal(logic.carried, null);
  const first = logic.take(trap);
  assert.deepEqual([first.ok, logic.carried.ref, logic.carried.text, logic.carried.trap], [true, { goalId: 'trap-viral' }, 'Hacerme viral', true]);
  const example = logic.exampleSpecs('affiliate')[0];
  const second = logic.take(example);
  assert.equal(second.previous.spec.id, trap.id);
  assert.equal(logic.carried.example, true);
  assert.equal(logic.take({ kind: 'detector' }).ok, false);
});

test('pasar por el detector suelta la meta; sin meta en la mano no pasa nada', () => {
  const logic = make();
  assert.equal(logic.release(), null);
  logic.take(fixed.find((s) => s.trapId === 'trap-someday'));
  assert.equal(logic.release().ref.goalId, 'trap-someday');
  assert.equal(logic.carried, null);
});

test('la lectura del detector marca cada criterio, elige la frase del primero que falta y explica la trampa', () => {
  const logic = make();
  const broken = logic.verdict({ ok: true, passed: false, trap: true, criteria: { number: true, date: false, fitsTime: false, tiedToIncome: true }, missing: ['date', 'fitsTime'] }, { goalId: 'trap-someday' });
  assert.deepEqual(broken.rows.map((r) => r.ok), [true, false, false, true]);
  assert.deepEqual(broken.rows.map((r) => r.label), ['Número', 'Fecha (90 días)', 'Cabe en tu tiempo', 'Va con tu fuente de ingreso']);
  assert.equal(broken.lineKey, 'goal90Days.broken.date');
  assert.match(broken.explanation, /algún día/);
  const lit = logic.verdict({ ok: true, passed: true, trap: false, criteria: { number: true, date: true, fitsTime: true, tiedToIncome: true }, missing: [] }, { goalId: 'ex-aff-sales' });
  assert.equal(lit.lineKey, 'goal90Days.passed');
  assert.equal(lit.explanation, '');
  for (const key of [broken.lineKey, lit.lineKey]) assert.ok(PIX_LINES[key]);
});

test('las metas de ejemplo son dos, de la fuente aprobada, con rótulo "Ejemplo"', () => {
  const logic = make();
  for (const source of ['ugc', 'affiliate', 'digital', 'subscriptions', 'sponsorships', 'ownSource']) {
    const specs = logic.exampleSpecs(source);
    assert.equal(specs.length, 2, source);
    for (const s of specs) {
      assert.equal(s.kind, 'goal');
      assert.ok(s.name.startsWith('Ejemplo'), s.name);
      assert.equal(GOAL_ZONE.rulesData.examples.find((e) => e.id === s.exampleId).incomeLink, source);
    }
  }
  assert.deepEqual(logic.exampleSpecs(null), []);
});

test('las tres propuestas son objetos elegibles con la recomendada; la elección es proposal o fallback', () => {
  const logic = make();
  const specs = logic.proposalSpecs(ITEMS);
  assert.deepEqual(specs.map((s) => s.id), ['p1', 'fb-aff-clicks', 'p3']);
  assert.equal(specs.filter((s) => s.recommended).length, 1);
  assert.ok(specs.every((s) => s.kind === 'proposal' && s.choosable));
  assert.deepEqual(logic.choiceOf('p1'), { type: 'proposal', proposalId: 'p1' });
  assert.deepEqual(logic.choiceOf('fb-aff-clicks'), { type: 'fallback', templateId: 'fb-aff-clicks' });
  assert.equal(logic.choiceOf('nada'), null);
  assert.deepEqual(logic.proposals.map((p) => p.text), ['Meta uno.', 'Meta dos.', 'Meta tres.']);
});

test('los objetos que pone el juego no tapan los pasillos, caben en la zona y no se pisan', () => {
  const logic = make();
  const dynamic = [...logic.exampleSpecs('affiliate'), ...logic.proposalSpecs(ITEMS), logic.approvedSpec('Una meta aprobada')];
  const all = [...fixed, ...dynamic];
  for (const s of dynamic) {
    assert.ok(!inCorridor(s), `${s.id} tapa un pasillo`);
    assert.ok(Math.abs(s.x - zone.x) < zone.w / 2 - 0.5 && Math.abs(s.z - zone.z) < zone.d / 2 - 0.5, `${s.id} se sale`);
    assert.equal(Boolean(solidBox(s, zone.top)), false);
    for (const other of all) {
      if (other.id === s.id) continue;
      assert.ok(Math.hypot(s.x - other.x, s.z - other.z) >= 2, `${s.id} y ${other.id} muy juntos`);
    }
  }
  assert.equal(new Set(all.map((s) => s.id)).size, all.length);
});

test('las esquirlas del detector son adornos sin choque', () => {
  const logic = make();
  const shards = logic.shardSpecs(fixed.find((s) => s.id === 'detector'));
  assert.ok(shards.length >= 3);
  assert.ok(shards.every((s) => s.decor && !s.solid && isGoalDecor(s)));
});

test('"Mi meta" lee sus campos: número y publicaciones enteros, plazo de 90 o sin plazo, texto corto', () => {
  const logic = make();
  const fields = { indicator: 'followers', target: '120', deadlineDays: '90', weeklyPosts: '3', text: '  Mi   meta ' };
  assert.deepEqual(logic.ownChoice(fields), { ok: true, choice: { type: 'own', indicator: 'followers', target: 120, deadlineDays: 90, weeklyPosts: 3, text: 'Mi meta' } });
  assert.deepEqual(logic.ownChoice({ ...fields, target: '', deadlineDays: '', weeklyPosts: '', text: '' }).choice,
    { type: 'own', indicator: 'followers', target: null, deadlineDays: null, weeklyPosts: null });
  for (const [field, value] of [['indicator', ''], ['target', '0'], ['target', '100001'], ['target', 'abc'], ['weeklyPosts', '31'], ['weeklyPosts', '-1'], ['text', 'x'.repeat(141)]]) {
    const r = logic.ownChoice({ ...fields, [field]: value });
    assert.deepEqual([r.ok, r.field], [false, field], `${field} ${value}`);
  }
});

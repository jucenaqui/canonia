// T032 (007), parte del motor: metas flotantes, detector, tres metas propuestas y "Mi meta" de la zona 5.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGoalLogic, isGoalDecor } from '../../src/presentation/world3d/games/goal-logic.js';
import { GOAL_ZONE } from '../../src/content/world-1/zone-goal.js';
import { WORLD_1_LAYOUT as L } from '../../src/content/world-1/layout.js';
import { solidBox, solidBoxes } from '../../src/presentation/world3d/zone-math.js';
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
  const r = Math.max(s.solid ?? 0, 0.5) + 0.4; // el mismo radio que usa layout.test.js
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

test('las metas de ejemplo son dos, de la fuente aprobada, y se ven igual que las trampas (sin delatarse)', () => {
  const logic = make();
  for (const source of ['ugc', 'affiliate', 'digital', 'subscriptions', 'sponsorships', 'ownSource']) {
    const specs = logic.exampleSpecs(source);
    assert.equal(specs.length, 2, source);
    for (const s of specs) {
      assert.equal(s.kind, 'goal');
      assert.ok(!/ejemplo/i.test(`${s.name} ${s.short} ${s.sign.lines.join(' ')}`), 'el rótulo delata que es un ejemplo');
      assert.equal(s.shape, 'goalPedestal');
      assert.deepEqual(s.sign.lines, [GOAL_ZONE.rulesData.examples.find((e) => e.id === s.exampleId).short]);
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
    if (s.kind !== 'approved') assert.ok(Boolean(solidBox(s, zone.top)), `${s.id} no tiene choque`); // pedestales sólidos (D113)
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

test('práctica: ocho pedestales en dos filas en columnas rectas (D114), la fila trasera más alta y los carteles cortos', () => {
  const logic = make();
  const specs = [...fixed.filter((o) => o.trapId), ...logic.exampleSpecs('digital')];
  assert.equal(specs.length, 8);
  assert.equal(fixed.filter((o) => o.trapId).length, GOAL_ZONE.rulesData.traps.length);
  specs.forEach((s, i) => {
    const back = i % 2;
    assert.ok(Math.abs(s.x - (zone.x + 5.6 - Math.floor(i / 2) * 3.4)) < 0.06, `x del ${i}`);
    assert.equal(s.z, zone.z + (back ? 7.6 : 4.2));
    assert.equal(s.sign.y, back ? 2.5 : 1.8);
    assert.equal(s.sign.lines.length, 1);
    assert.ok(s.sign.lines[0].length > 0 && s.sign.lines[0].length <= 28, s.sign.lines[0]);
    assert.equal(s.solid, 0.5);
  });
  assert.deepEqual(specs.slice(0, 6).map((s) => s.sign.lines[0]), ['Hacerme viral', 'Ser famoso', 'Gustarle a todo el mundo', 'Cien ventas algún día', 'Publicar 3 veces al día', 'Publicar 24 veces']);
});

test('los carteles fijos son adornos con foco apagado; el tablero "Cómo se juega" tiene cuatro líneas y no tapa el pasillo del puente', () => {
  const logic = make();
  const signs = logic.signSpecs();
  assert.deepEqual(signs.map((s) => s.id), ['sign-how-to', 'sign-practice']);
  assert.ok(signs.every((s) => s.decor && !s.solid && !isGoalDecor(s) && s.sign.lines.length >= 2));
  const board = signs[0];
  assert.deepEqual(board.sign.lines, ['Cómo se juega', '1. Practica: ¿buena o trampa?', '2. Elige una de tus 3 metas', '3. Pruébala 90 días y apruébala']);
  assert.ok(Math.abs(board.z - zone.z) > 2 + 0.5, 'el tablero tapa el pasillo del puente');
  assert.ok(board.x <= zone.x + zone.w / 2, 'el tablero queda sobre la plataforma');
  assert.deepEqual(signs[1].sign.lines, ['PRÁCTICA', '¿Buena meta o trampa?']);
});

test('las tres metas del jugador: pedestales dorados con su cartel y el cartel de grupo; el tablero no cambia', () => {
  const logic = make();
  const specs = logic.proposalSpecs(ITEMS);
  assert.ok(specs.every((s) => s.shape === 'goalPedestalGold'));
  assert.deepEqual(specs.map((s) => s.sign.lines[0]), ['★ Meta recomendada', 'Meta 2', 'Meta 3']);
  const group = logic.proposalsSignSpec();
  assert.deepEqual(group.sign.lines, ['TUS 3 METAS', 'Hechas para ti: elige una']);
  assert.ok(group.decor && !isGoalDecor(group));
});

test('la apuesta de la práctica: "aguanta" o "trampa" se compara con el detector; sin apuesta no se juzga; nunca hay otra consecuencia', () => {
  const logic = make();
  const trap = fixed.find((s) => s.trapId === 'trap-someday');
  assert.equal(logic.setGuess(true), false, 'sin meta en la mano no hay apuesta');
  logic.take(trap);
  assert.equal(logic.carried.guess, null);
  assert.equal(logic.setGuess('sí'), false);
  assert.equal(logic.setGuess(true), true);
  const broken = logic.verdict({ ok: true, passed: false, trap: true, criteria: { number: true, date: false, fitsTime: true, tiedToIncome: true } }, { goalId: 'trap-someday' });
  const wrong = logic.judge(broken, logic.carried.guess, 'trap-someday');
  assert.deepEqual([wrong.guessed, wrong.correct, wrong.lines[0]], [true, false, 'No era así.']);
  assert.match(wrong.lines[1], /Le falta: fecha \(90 días\)/);
  assert.match(wrong.lines.at(-1), /algún día/);
  const right = logic.judge(broken, false, 'trap-someday');
  assert.deepEqual([right.correct, right.lines[0]], [true, '¡Acertaste!']);
  const lit = logic.verdict({ ok: true, passed: true, trap: false, criteria: { number: true, date: true, fitsTime: true, tiedToIncome: true } }, { goalId: 'ex-dig-sales' });
  const good = logic.judge(lit, true, 'ex-dig-sales');
  assert.deepEqual([good.correct, good.lines[0]], [true, '¡Acertaste!']);
  assert.match(good.lines.at(-1), /aguanta/);
  assert.deepEqual(logic.judge(lit, null, 'ex-dig-sales'), { guessed: false, correct: null, lines: [] });
  // tomar otra meta empieza sin apuesta
  logic.take(fixed.find((s) => s.trapId === 'trap-viral'));
  assert.equal(logic.carried.guess, null);
});

test('al tomar una propuesta para los 90 días se saca número y unidad; sin número no hay minijuego', () => {
  const logic = make();
  logic.proposalSpecs([
    { id: 'p1', source: 'ai', summary: 'Meta uno.', recommended: true, indicator: 'waitlist', target: 50 },
    { id: 'p2', templateId: 'fb-spo-deals', summary: 'Meta dos.', indicator: 'deals', target: 1 },
    { id: 'p3', source: 'ai', summary: 'Meta tres.', indicator: 'followers' },
  ]);
  assert.deepEqual(logic.ninetyOf('p1'), { target: 50, unit: 'personas interesadas', indicator: 'waitlist' });
  assert.deepEqual(logic.ninetyOf('fb-spo-deals'), { target: 1, unit: 'acuerdo con marcas', indicator: 'deals' });
  assert.equal(logic.ninetyOf('p3'), null);
  assert.equal(logic.ninetyOf('nada'), null);
});

test('el arco detector es sólido en sus pilares y su base baja, y deja libre el hueco y el paso por la rampa', () => {
  const det = fixed.find((o) => o.id === 'detector');
  const boxes = solidBoxes(det, zone.top);
  assert.ok(boxes.length >= 5);
  const hit = (x, z, y = zone.top) => boxes.some((b) => x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ && y < b.maxY && y + 1.5 > b.minY);
  assert.equal(hit(det.x - 0.26, det.z - 0.96, zone.top + 1.5), true, 'pilar norte');
  assert.equal(hit(det.x - 0.26, det.z + 0.96, zone.top + 1.5), true, 'pilar sur');
  assert.equal(hit(det.x - 0.26, det.z, zone.top + 0.8), false, 'el hueco entre pilares está libre (sobre la rampa)');
  assert.equal(hit(det.x + 1.2, det.z + 0.8, zone.top + 0.45), false, 'se camina sobre la base, junto al hueco');
  // ningún escalón de la base pasa de 0,35 m: cruzando el hueco de este a oeste con el cuerpo (radio 0,3) se sube y se baja de poco en poco
  let feet = zone.top;
  for (let x = det.x + 2.2; x >= det.x - 2.2; x -= 0.05) {
    const under = boxes.filter((b) => x + 0.3 > b.minX && x - 0.3 < b.maxX && det.z + 0.3 > b.minZ && det.z - 0.3 < b.maxZ);
    const wall = under.find((b) => b.maxY - zone.top >= 2);
    assert.equal(wall, undefined, `bloqueado en x ${x.toFixed(2)}`);
    const top = Math.max(zone.top, ...under.map((b) => b.maxY));
    assert.ok(top - feet <= 0.35 + 1e-9, `escalón de ${(top - feet).toFixed(2)} m en x ${x.toFixed(2)}`);
    feet = top;
  }
});

test('los pedestales de práctica y dorados chocan; las trampas y los ejemplos tienen los suyos', () => {
  const logic = make();
  for (const s of [...fixed.filter((o) => o.trapId), ...logic.exampleSpecs('digital'), ...logic.proposalSpecs(ITEMS)]) {
    const [box] = solidBoxes(s, zone.top);
    assert.ok(box && box.maxX - box.minX >= 0.99 && box.maxY - zone.top >= 0.89, s.id);
  }
});

test('los carteles grandes se aclaran cerca de la cámara y cuando tapan al personaje', async () => {
  const { signOpacity } = await import('../../src/presentation/world3d/sign-fade.js');
  const camera = { x: 0, y: 3, z: 10 }; const avatar = { x: 0, y: 0, z: 0 };
  assert.equal(signOpacity({ camera, sign: { x: 8, y: 3, z: 0 }, width: 1.4 }), 1, 'lejos: visible');
  assert.equal(signOpacity({ camera, sign: { x: 1, y: 3, z: 8 }, width: 1.4 }), 0, 'a menos de 3,5 m: invisible');
  assert.equal(signOpacity({ camera, sign: { x: 0, y: 1.2, z: 3 }, width: 1.4, avatar }) < 0.05, true, 'entre la cámara y el personaje: casi invisible');
  assert.equal(signOpacity({ camera, sign: { x: 4, y: 2, z: 3 }, width: 1.4, avatar }), 1, 'a un lado de la línea de visión: visible');
});

test('las frases fijas de la práctica (D113) tienen clave en PIX_LINES, para que suenen con la voz grabada y no con la del navegador', async () => {
  const { GOAL_TRAPS } = await import('../../src/content/world-1/zone-goal.js');
  const known = new Set(Object.values(PIX_LINES));
  const s = GOAL_ZONE.screen;
  const fixedLines = [...Object.values(s.messages), s.practice.right, s.practice.wrong, s.practice.exampleExplanation, ...GOAL_TRAPS.map((t) => t.explanation)];
  for (const line of fixedLines) assert.ok(known.has(line), `sin audio: ${line}`);
});

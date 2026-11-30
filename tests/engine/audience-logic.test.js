// T020 (007), parte de presentación: lógica pura de la zona 3 (plaza, ficha, cápsula, "Otra persona").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAudienceLogic, AUDIENCE_SLOTS, isPersonaSpec } from '../../src/presentation/world3d/games/audience-logic.js';
import { AUDIENCE_ZONE } from '../../src/content/world-1/zone-audience.js';
import { WORLD_1_LAYOUT as L, zoneRailSegments, railColliderBoxes } from '../../src/content/world-1/layout.js';
import { reachOf } from '../../src/presentation/world3d/zone-math.js';
import { PHYSICS3D } from '../../src/presentation/world3d/physics3d.js';

const d = AUDIENCE_ZONE.rulesData;
const make = () => createAudienceLogic({ ownFields: d.ownFields, valueLabels: d.valueLabels });
const ITEMS = [
  { id: 'p1', name: 'Lucía', balloon: 'Quiero empezar, pero no sé por dónde.', age: '25 a 34', countries: 'México', seeks: 'guías cortas', spending: 'medio', fit: true, fitReason: 'Busca justo lo que el nicho ofrece.' },
  { id: 'p2', name: 'Marcos', balloon: 'Me gustaría ver ejemplos reales.', age: '35 a 44', countries: 'Colombia', seeks: 'ejemplos', spending: 'medio', fit: true, fitReason: 'Le sirven los ejemplos.' },
  { id: 'p3', name: 'Sofía', balloon: 'Solo miro por curiosidad.', age: '18 a 24', countries: null, seeks: null, spending: 'poco', fit: false, fitReason: 'Compra poco.' },
  { id: 'p4', name: 'Andrés', balloon: 'Ya sé mucho del tema.', age: null, countries: 'Chile', seeks: 'contenido experto', spending: 'alto', fit: false, fitReason: 'Busca algo más avanzado.' },
];
const loaded = () => { const l = make(); l.setPersonas(ITEMS); return l; };

test('la plaza muestra una persona por propuesta (como mucho 6), cada una con su globo y su acción', () => {
  const logic = loaded();
  const specs = logic.plazaSpecs();
  assert.equal(specs.length, 4);
  for (const spec of specs) {
    assert.ok(isPersonaSpec(spec));
    assert.ok(spec.name.length > 0 && spec.action.startsWith('Hablar con'));
  }
  assert.equal(specs[0].name, 'Quiero empezar, pero no sé por dónde.'); // el globo es el cartel
  assert.equal(new Set(specs.map((s) => s.color)).size, 4); // color propio
  const many = Array.from({ length: 8 }, (_, k) => ({ id: `q${k}`, name: `X${k}`, balloon: 'Hola' }));
  assert.equal(logic.setPersonas(many).length, 6);
});

test('se ilumina solo lo que la IA dijo que encaja; la ficha corta deja null donde falta el dato', () => {
  const logic = loaded();
  assert.deepEqual(logic.litIds(), ['p1', 'p2']);
  assert.equal(logic.fitOf('p3'), 'notLit');
  const sheet = logic.sheet('p3');
  assert.deepEqual(sheet.rows, ['18 a 24', null, null, 'poco']); // edad, país, qué busca, gasto
  assert.equal(sheet.fitReason, 'Compra poco.');
  assert.equal(logic.sheet('nadie'), null);
});

test('la primera persona de la cápsula es la principal y la segunda la secundaria, nunca más de dos', () => {
  const logic = loaded();
  assert.equal(logic.capsuleAdd('p1').role, 'primary');
  assert.equal(logic.capsuleAdd('p2').role, 'secondary');
  assert.deepEqual(logic.capsuleAdd('p3'), { ok: false, reason: 'full' });
  assert.deepEqual(logic.capsuleAdd('p1'), { ok: false, reason: 'duplicate' });
  assert.deepEqual(logic.capsuleAdd('x'), { ok: false, reason: 'unknownPersona' });
  assert.deepEqual(logic.capsule, { primaryId: 'p1', secondaryId: 'p2', ids: ['p1', 'p2'] });
});

test('sacar, cambiar y reordenar', () => {
  const logic = loaded();
  logic.capsuleAdd('p1');
  logic.capsuleAdd('p2');
  assert.deepEqual(logic.capsuleMakePrimary('p2'), { ok: true, changed: true });
  assert.equal(logic.capsule.primaryId, 'p2');
  assert.equal(logic.capsule.secondaryId, 'p1');
  assert.equal(logic.capsuleMakePrimary('p2').changed, false);
  assert.equal(logic.capsuleRemove('p2').ok, true); // sale la principal: la secundaria sube
  assert.deepEqual(logic.capsule, { primaryId: 'p1', secondaryId: null, ids: ['p1'] });
  assert.equal(logic.capsuleRemove('p2').reason, 'notInCapsule');
  assert.equal(logic.capsuleSwap('p1', 'p3').warn, true); // cambia por otra que no brilla: aviso
  assert.equal(logic.capsule.primaryId, 'p3');
  assert.equal(logic.capsuleSwap('p1', 'p4').reason, 'notInCapsule');
});

test('sin principal no hay elección; llevar una no iluminada avisa pero no bloquea', () => {
  const logic = loaded();
  assert.equal(logic.canApprove, false);
  assert.deepEqual(logic.choice(), { ok: false, reason: 'noPrimary' });
  const added = logic.capsuleAdd('p4');
  assert.deepEqual([added.ok, added.warn], [true, true]);
  assert.deepEqual(logic.choice(), { ok: true, choice: { type: 'capsule', primaryId: 'p4', ownPersonas: {} } });
  logic.capsuleAdd('p1');
  assert.equal(logic.choice().choice.secondaryId, 'p1');
});

test('las personas en la cápsula salen de la plaza; al sacarlas vuelven', () => {
  const logic = loaded();
  logic.capsuleAdd('p1');
  assert.equal(logic.plazaSpecs().length, 3);
  logic.capsuleRemove('p1');
  assert.equal(logic.plazaSpecs().length, 4);
});

test('nuevas propuestas reemplazan a las anteriores y la cápsula conserva solo lo que sigue existiendo', () => {
  const logic = loaded();
  logic.capsuleAdd('p1');
  logic.capsuleAdd('p3');
  logic.setPersonas(ITEMS.slice(0, 2));
  assert.deepEqual(logic.capsule.ids, ['p1']);
  // los ids se reparten de nuevo: si p1 ya es otra persona, no se queda en la cápsula
  logic.setPersonas([{ id: 'p1', name: 'Nora', balloon: 'Hola', fit: true, fitReason: 'x' }]);
  assert.deepEqual(logic.capsule.ids, []);
});

test('"Otra persona": se trata igual, sin evaluar (ni brilla ni avisa), y su globo es el problema o el deseo', () => {
  const logic = loaded();
  const bad = logic.addOwn({ name: 'Ana' });
  assert.deepEqual([bad.ok, bad.reason], [false, 'needProblemOrDesire']);
  assert.equal(logic.addOwn({ name: '', problems: 'algo' }).field, 'name');
  assert.equal(logic.addOwn({ name: 'Ana', problems: 'algo', age: '7' }).reason, 'range');
  assert.equal(logic.addOwn({ name: 'Ana', problems: 'algo', spending: 'mucho' }).reason, 'invalid');
  assert.equal(logic.ownCount, 0);
  const made = logic.addOwn({ name: 'Ana', desires: 'Ahorrar tiempo', age: '32', countries: 'Perú', spending: 'medium' });
  assert.equal(made.ok, true);
  assert.equal(made.persona.id, 'own-1');
  assert.equal(logic.fitOf('own-1'), 'unevaluated');
  assert.equal(logic.isLit('own-1'), false);
  assert.equal(logic.litIds().includes('own-1'), false);
  assert.equal(logic.capsuleAdd('own-1').warn, false); // sin evaluar: no hay aviso de desajuste
  assert.equal(logic.personaSpec('own-1').name, 'Ahorrar tiempo');
  assert.deepEqual(logic.sheet('own-1').rows, ['32', 'Perú', 'Ahorrar tiempo', 'Algo']);
  const { choice } = logic.choice();
  assert.equal(choice.primaryId, 'own-1');
  assert.deepEqual(choice.ownPersonas['own-1'], { name: 'Ana', desires: 'Ahorrar tiempo', age: '32', countries: 'Perú', spending: 'medium' });
  assert.equal(logic.addOwn({ name: 'Bea', problems: 'algo' }).ok, true);
  assert.equal(logic.addOwn({ name: 'Cris', problems: 'algo' }).reason, 'limit'); // caben dos
});

test('las personas propias sobreviven a nuevas propuestas y conviven con las de la IA', () => {
  const logic = make();
  logic.addOwn({ name: 'Ana', problems: 'No tengo tiempo' });
  logic.setPersonas(ITEMS);
  assert.equal(logic.plazaSpecs().length, 5);
});

test('se llega caminando a cada persona de la plaza, propias incluidas, y al resto de la zona 3', () => {
  const zone = L.zones.find((z) => z.id === 'audience');
  const logic = make();
  logic.setPersonas(Array.from({ length: 6 }, (_, i) => ({ id: `p${i + 1}`, name: `P${i}`, balloon: `Globo ${i}`, fit: true, fitReason: 'x' })));
  logic.addOwn({ name: 'Ana', problems: 'algo' });
  logic.addOwn({ name: 'Bea', problems: 'algo' });
  const people = logic.plazaSpecs();
  assert.equal(people.length, 8);
  const objects = [...L.zoneObjects.audience, ...people];
  const R = PHYSICS3D.RADIUS;
  const solids = objects.filter((o) => o.solid).map((o) => ({ minX: o.x - o.solid, maxX: o.x + o.solid, minZ: o.z - o.solid, maxZ: o.z + o.solid }));
  const rails = railColliderBoxes(zoneRailSegments(zone, L.bridges));
  const blocked = (x, z) => [...solids, ...rails].some((b) => x + R > b.minX && x - R < b.maxX && z + R > b.minZ && z - R < b.maxZ);
  const step = 0.2;
  const key = (i, j) => `${i},${j}`;
  const start = [Math.round(zone.x / step), Math.round((zone.z - zone.d / 2 + 1) / step)];
  assert.ok(!blocked(start[0] * step, start[1] * step));
  const seen = new Set([key(...start)]);
  const queue = [start];
  while (queue.length) {
    const [i, j] = queue.pop();
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ni = i + di;
      const nj = j + dj;
      const x = ni * step;
      const z = nj * step;
      if (seen.has(key(ni, nj)) || blocked(x, z) || Math.abs(x - zone.x) > zone.w / 2 || Math.abs(z - zone.z) > zone.d / 2) continue;
      seen.add(key(ni, nj));
      queue.push([ni, nj]);
    }
  }
  for (const o of objects) {
    const reachable = [...seen].some((k) => { const [i, j] = k.split(',').map(Number); return Math.hypot(i * step - o.x, j * step - o.z) <= reachOf(o); });
    assert.ok(reachable, `no se llega al alcance de ${o.id}`);
  }
});

test('las personas no tapan el pasillo de los puentes ni se pisan entre sí', () => {
  const sites = [...AUDIENCE_SLOTS.plaza, ...AUDIENCE_SLOTS.own];
  for (const s of sites) assert.ok(s.x < 23.6 || s.x > 28.4, `(${s.x}, ${s.z}) tapa el pasillo central`);
  for (let i = 0; i < sites.length; i++) {
    for (let j = i + 1; j < sites.length; j++) assert.ok(Math.hypot(sites[i].x - sites[j].x, sites[i].z - sites[j].z) >= 2.5, `sitios ${i} y ${j} muy juntos`);
  }
  const fixed = L.zoneObjects.audience;
  for (const s of sites) for (const o of fixed) assert.ok(Math.hypot(s.x - o.x, s.z - o.z) >= 2.5, `(${s.x}, ${s.z}) muy cerca de ${o.id}`);
});

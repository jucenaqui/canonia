// T026 (007), parte del motor: balanza, torre y "otra cantidad" de la zona 4, y que los pisos se alcancen y se pisen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTimeLogic, isFloorSpec } from '../../src/presentation/world3d/games/time-logic.js';
import { createTimeGame } from '../../src/presentation/world3d/games/time-game.js';
import { TIME_ZONE } from '../../src/content/world-1/zone-time.js';
import { WORLD_1_LAYOUT as L, zoneRailSegments, railColliderBoxes } from '../../src/content/world-1/layout.js';
import { reachOf, solidBox } from '../../src/presentation/world3d/zone-math.js';
import { PHYSICS3D } from '../../src/presentation/world3d/physics3d.js';

const make = () => createTimeLogic(TIME_ZONE.rulesData, TIME_ZONE.screen);

test('la balanza parte de cero: 112 horas libres; resta los bloques', () => {
  const logic = make();
  assert.deepEqual(logic.blockIds, ['work', 'family', 'rest', 'study', 'other']);
  assert.deepEqual([logic.balance().free, logic.balance().floor], [112, 10]);
  logic.setBlock('work', 48); logic.setBlock('family', 20); logic.setBlock('rest', 30);
  const b = logic.balance();
  assert.deepEqual([b.used, b.free, b.floor], [98, 14, 10]);
});

test('los bloques son enteros de 0 a 80; lo que no es número queda en 0', () => {
  const logic = make();
  assert.equal(logic.setBlock('work', 200), 80);
  assert.equal(logic.setBlock('work', -4), 0);
  assert.equal(logic.setBlock('work', '12.6'), 13);
  assert.equal(logic.setBlock('work', 'abc'), 0);
  assert.equal(logic.setBlock('work', ''), 0);
  assert.equal(logic.nudgeBlock('work', 1), 1);
  assert.equal(logic.nudgeBlock('work', -5), 0);
  assert.equal(logic.setBlock('ghost', 3), 0);
  logic.setBlock('study', 9); logic.clearBlocks();
  assert.equal(logic.balance().used, 0);
});

test('la balanza señala un piso sin elegirlo, y con cero o menos horas libres ninguno', () => {
  const logic = make();
  const pointedAt = (free) => {
    logic.clearBlocks();
    let rest = 112 - free;
    for (const id of logic.blockIds) { const v = Math.min(80, rest); logic.setBlock(id, v); rest -= v; }
    return logic.balance();
  };
  assert.deepEqual([pointedAt(11).floor, pointedAt(10).floor], [10, 10]);
  assert.deepEqual([pointedAt(9).floor, pointedAt(5).floor], [5, 5]);
  assert.deepEqual([pointedAt(4).floor, pointedAt(1).floor], [2, 2]);
  assert.deepEqual([pointedAt(0).floor, pointedAt(0).over], [null, true]);
  logic.clearBlocks(); for (const id of logic.blockIds) logic.setBlock(id, 80);
  assert.deepEqual([logic.balance().free, logic.balance().floor], [-288, null]);
});

test('otra cantidad: 1 a 40 horas, con la rutina del piso más cercano', () => {
  const logic = make();
  assert.deepEqual(logic.ownChoice('8'), { ok: true, choice: { type: 'own', hoursPerWeek: 8 }, floor: 10 });
  assert.equal(logic.ownChoice('3').floor, 2);
  assert.equal(logic.ownChoice('4').floor, 5);
  assert.equal(logic.ownChoice(' 40 ').floor, 10);
  assert.deepEqual([logic.summaryOf(1), logic.summaryOf(8)], ['1 hora a la semana', '8 horas a la semana']);
  for (const bad of ['0', '41', '-1', '2.5', 'dos', '', null, undefined]) assert.deepEqual(logic.ownChoice(bad), { ok: false, reason: 'outOfRange' }, String(bad));
});

test('las elecciones no llevan nada de los bloques', () => {
  const logic = make();
  logic.setBlock('work', 47);
  assert.deepEqual(logic.floorChoice(5), { type: 'floor', floor: 5 });
  assert.equal(logic.floorChoice(3), null);
  assert.deepEqual(Object.keys(logic.ownChoice('6').choice), ['type', 'hoursPerWeek']);
});

test('la torre tiene tres pisos que suben, cada uno con su rutina, y su id es el choiceId', () => {
  const specs = make().floorSpecs();
  assert.deepEqual(specs.map((s) => s.id), ['2', '5', '10']);
  assert.ok(specs.every((s) => isFloorSpec(s) && s.choosable && s.solid > 0 && s.action));
  assert.deepEqual(specs.map((s) => s.short), TIME_ZONE.rulesData.floors.map((f) => f.routine));
  const heights = specs.map((s) => s.height);
  assert.ok(heights[0] < heights[1] && heights[1] < heights[2]);
  const apex = PHYSICS3D.JUMP_SPEED ** 2 / (2 * PHYSICS3D.GRAVITY);
  heights.reduce((below, h) => { assert.ok(h - below < apex - 0.5, `escalón de ${h - below} m`); return h; }, 0);
});

test('los pisos caben en la zona, no se solapan con los objetos fijos y se llega caminando a cada objeto', () => {
  const zone = L.zones.find((z) => z.id === 'timeAvailable');
  const objects = [...L.zoneObjects.timeAvailable, ...make().floorSpecs()];
  const boxes = objects.map((o) => ({ id: o.id, box: solidBox(o, zone.top) })).filter((o) => o.box);
  for (const { id, box } of boxes) {
    assert.ok(box.minX >= zone.x - zone.w / 2 && box.maxX <= zone.x + zone.w / 2 && box.minZ >= zone.z - zone.d / 2 && box.maxZ <= zone.z + zone.d / 2, `${id} se sale`);
  }
  for (const [i, a] of boxes.entries()) {
    for (const b of boxes.slice(i + 1)) {
      assert.ok(a.box.maxX <= b.box.minX || b.box.maxX <= a.box.minX || a.box.maxZ <= b.box.minZ || b.box.maxZ <= a.box.minZ, `${a.id} se solapa con ${b.id}`);
    }
  }
  const R = PHYSICS3D.RADIUS;
  const solids = [...boxes.map((b) => b.box), ...railColliderBoxes(zoneRailSegments(zone, L.bridges))];
  const blocked = (x, z) => solids.some((b) => x + R > b.minX && x - R < b.maxX && z + R > b.minZ && z - R < b.maxZ);
  const step = 0.2;
  const bridge = L.bridges.find((b) => b.to === 'timeAvailable');
  const start = [Math.round(bridge.x / step), Math.round((zone.z - zone.d / 2 + 1) / step)];
  const seen = new Set([start.join(',')]); const queue = [start];
  while (queue.length) {
    const [i, j] = queue.pop();
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ni = i + di; const nj = j + dj; const x = ni * step; const z = nj * step; const k = `${ni},${nj}`;
      if (seen.has(k) || blocked(x, z) || Math.abs(x - zone.x) > zone.w / 2 || Math.abs(z - zone.z) > zone.d / 2) continue;
      seen.add(k); queue.push([ni, nj]);
    }
  }
  for (const o of objects) {
    const reachable = [...seen].some((k) => { const [i, j] = k.split(',').map(Number); return Math.hypot(i * step - o.x, j * step - o.z) <= reachOf(o); });
    assert.ok(reachable, `no se llega al alcance de ${o.id}`);
  }
});

test('el juego pone los pisos; pisar uno solo pide la tarjeta (no aprueba) y no usa la IA', () => {
  const added = []; const requests = []; const said = []; const stars = [];
  const forbidden = () => { throw new Error('la zona 4 no pide nada a la IA ni informa señales'); };
  const game = createTimeGame({
    zoneId: 'timeAvailable', container: null, content: { rulesData: TIME_ZONE.rulesData, screen: TIME_ZONE.screen },
    runtime: { addObjects: (_zone, specs) => added.push(...specs), markRecommended: (_zone, id) => stars.push(id) },
    say: (key) => said.push(key), requestApproval: (choice) => requests.push(choice), setScreenOpen: () => {},
    requestProposals: forbidden, checkGoal: forbidden, reportSignal: forbidden,
  });
  assert.deepEqual(added.map((s) => s.id), ['2', '5', '10']);
  game.onAction({ zoneId: 'timeAvailable', id: '5', kind: 'floor', spec: added[1] });
  assert.deepEqual(requests, [{ type: 'floor', floor: 5 }]);
  assert.deepEqual(said, ['timeAvailable.floor.5']);
  game.onCommand('setChosen', { zoneId: 'timeAvailable', optionId: '5' });
  assert.deepEqual(stars, [null]);
  game.destroy();
});

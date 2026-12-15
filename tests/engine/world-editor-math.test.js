import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WORLD_1_LAYOUT as L } from '../../src/content/world-1/layout.js';
import { railColliderBoxes } from '../../src/content/world-1/layout.js';
import { solidBoxes } from '../../src/presentation/world3d/zone-math.js';
import { placeShape, entryOf, boxesOfPlace, insidePlace } from '../../src/presentation/world3d/world-editor-math.js';

test('la entrada de cada lugar queda en el borde de su puente, mirando hacia dentro', () => {
  const niche = entryOf(L, 'niche');
  assert.ok(Math.abs(niche.x - 16.3) < 0.01 && niche.z === -23 && niche.dirX === 1);
  const hall = entryOf(L, 'hall');
  assert.equal(hall.dirZ, -1);
  for (const id of ['hall', ...L.zones.map((z) => z.id)]) assert.ok(entryOf(L, id), id);
  assert.equal(entryOf(L, 'nada'), null);
});

test('torre del nicho: forma del anexo, entrada del layout mirando al norte', () => {
  const s = placeShape(L, 'nicheTower');
  assert.deepEqual([s.cx, s.cz, s.w, s.d, s.top], [26, -55.95, 22, 34, 1]);
  const e = entryOf(L, 'nicheTower');
  assert.deepEqual(e, { x: 26, y: 1, z: -41.8, dirX: 0, dirZ: -1 });
  assert.ok(insidePlace(L, 'nicheTower', 26, -55, 0) && !insidePlace(L, 'nicheTower', 26, -10, 0));
  const inside = { minX: 25, maxX: 27, minZ: -60, maxZ: -59, minY: 1, maxY: 3 };
  assert.deepEqual(boxesOfPlace(L, 'nicheTower', [inside], new Set()), [{ ...inside, nombre: 'un objeto' }]);
});

test('cajas del lugar: solo las de dentro y sin el suelo', () => {
  const floor = { minX: 10, maxX: 42, minZ: -32, maxZ: -14, minY: 0.2, maxY: 1 };
  const inside = { minX: 20, maxX: 21, minZ: -20, maxZ: -19, minY: 1, maxY: 3 };
  const outside = { minX: 0, maxX: 1, minZ: 0, maxZ: 1, minY: 0, maxY: 3 };
  const got = boxesOfPlace(L, 'niche', [floor, inside, outside], new Set([floor]));
  assert.deepEqual(got, [{ ...inside, nombre: 'un objeto' }]);
  assert.ok(insidePlace(L, 'hall', 0, 0) && !insidePlace(L, 'hall', 30, 30));
});

test('las cajas llevan su nombre y las barandas no cuentan como objetos', () => {
  const columna = { minX: -1, maxX: 1, minZ: -1, maxZ: 1, minY: 0, maxY: 7, nombre: 'una columna' };
  const baranda = { minX: 2, maxX: 3, minZ: -1, maxZ: 1, minY: -1, maxY: 0.9, nombre: 'una baranda', baranda: true };
  assert.deepEqual(boxesOfPlace(L, 'hall', [columna, baranda], new Set()), [columna]);
  for (const b of railColliderBoxes([{ x1: 0, z1: 0, x2: 5, z2: 0, y: 0 }, { x1: 0, z1: 0, x2: 3, z2: 3, y: 0 }])) assert.ok(b.baranda && b.nombre === 'una baranda');
});

test('los objetos de zona se nombran por su tipo', () => {
  assert.equal(solidBoxes({ x: 0, z: 0, solid: 1, height: 2, kind: 'option' }, 0)[0].nombre, 'una máquina');
  assert.equal(solidBoxes({ x: 0, z: 0, solid: 1, height: 2, shape: 'goalPedestal', kind: 'good' }, 0)[0].nombre, 'un pedestal');
  assert.equal(solidBoxes({ x: 0, z: 0, solid: 1, height: 2 }, 0)[0].nombre, 'un objeto');
  assert.ok(solidBoxes({ x: 0, z: 0, solids: [{ dx: 0, dz: 0, hx: 1, hz: 1, h: 2 }], kind: 'detector' }, 0).every((b) => b.nombre === 'el detector'));
});

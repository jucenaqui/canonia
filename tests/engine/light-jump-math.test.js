// Salto de luz del momento de luz nueva: tiempos, arco, puntos de celebración y textos flotantes ocultos.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WORLD_1_LAYOUT } from '../../src/content/world-1/layout.js';
import { TRAIT_OF_ZONE } from '../../src/presentation/world3d/hero-light-math.js';
import {
  JUMP, jumpTiming, jumpState, arcPoint, trailPoints, celebrationPointOf, behindYaw, normalizeAngle,
} from '../../src/presentation/world3d/light-jump-math.js';
import { hideFloatingText } from '../../src/presentation/world3d/floating-text.js';

test('el salto dura 1 s: 0,25 se desvanece, 0,5 de estela y 0,25 reaparece; reducido, solo fundido', () => {
  assert.deepEqual(jumpTiming(), { vanishEnd: 0.25, landAt: 0.75, total: 1 });
  const reduced = jumpTiming({ reduced: true });
  assert.equal(reduced.vanishEnd, reduced.landAt);
  assert.ok(reduced.total < 0.6);
});

test('las fases van en orden y el cuerpo llega justo al final de la estela', () => {
  assert.equal(jumpState(0.1).phase, 'vanish');
  assert.ok(jumpState(0.1).alpha < 1 && jumpState(0.1).alpha > 0);
  const arc = jumpState(0.5);
  assert.equal(arc.phase, 'arc'); assert.equal(arc.alpha, 0); assert.equal(arc.landed, false);
  assert.ok(arc.trail > 0 && arc.trail < 1);
  const appear = jumpState(0.85);
  assert.equal(appear.phase, 'appear'); assert.equal(appear.landed, true); assert.ok(appear.flash > 0);
  assert.equal(jumpState(1).done, true);
  assert.equal(jumpState(1).alpha, 1);
});

test('con movimiento reducido no hay estela en ningún instante', () => {
  for (let t = 0; t < 0.6; t += 0.02) assert.equal(jumpState(t, { reduced: true }).trail, null);
  assert.equal(jumpState(0.1, { reduced: true }).phase, 'vanish');
  assert.equal(jumpState(0.3, { reduced: true }).landed, true);
});

test('el arco sale y llega a los puntos y sube en medio, desde cualquier altura', () => {
  const from = { x: 26, y: 12, z: -50 }; const to = { x: 24.6, y: 1, z: -23 };
  assert.deepEqual(arcPoint(from, to, 0), from);
  const end = arcPoint(from, to, 1);
  assert.ok(Math.abs(end.x - to.x) < 1e-9 && Math.abs(end.y - to.y) < 1e-9 && Math.abs(end.z - to.z) < 1e-9);
  assert.ok(arcPoint({ x: 0, y: 1, z: 0 }, { x: 10, y: 1, z: 0 }, 0.5).y > 1 + JUMP.peak * 0.9);
});

test('la estela tiene la cabeza en el arco y la cola se apaga, y no aparece antes de salir', () => {
  const from = { x: 0, y: 1, z: 0 }; const to = { x: 10, y: 1, z: 0 };
  const points = trailPoints(from, to, 0.6, 28);
  assert.equal(points.length, 28);
  assert.equal(points[0].fade, 1);
  assert.ok(points.at(-1).fade < points[0].fade);
  assert.ok(trailPoints(from, to, 0.05, 28).some((p) => p.fade === 0), 'al inicio parte de la cola aún no sale');
});

test('cada zona tiene punto de celebración dentro de su plataforma, libre de objetos y con cámara detrás del rumbo', () => {
  for (const zone of WORLD_1_LAYOUT.zones) {
    const p = celebrationPointOf(WORLD_1_LAYOUT, zone.id);
    assert.ok(p, zone.id);
    assert.ok(Math.abs(p.x - zone.x) <= zone.w / 2 - 3 && Math.abs(p.z - zone.z) <= zone.d / 2 - 3, `${zone.id} con margen al borde`);
    assert.equal(p.y, zone.top);
    for (const o of WORLD_1_LAYOUT.zoneObjects[zone.id] ?? []) assert.ok(Math.hypot(o.x - p.x, o.z - p.z) > 4.5, `${zone.id}: ${o.id} lejos`);
    assert.ok(Math.abs(normalizeAngle(p.cameraYaw - behindYaw(p.face))) < 1e-9);
  }
  for (const stall of WORLD_1_LAYOUT.nicheStalls) assert.ok(Math.hypot(stall.x - 24.6, stall.z + 23) > 3.5, `puesto ${stall.id}`);
  for (const zoneId of Object.keys(TRAIT_OF_ZONE)) assert.ok(WORLD_1_LAYOUT.celebrationSpots[zoneId], zoneId);
});

test('en la torre de la zona 2 el punto es el del piso base; sin dato se usa el centro de la zona; zona desconocida, null', () => {
  const base = WORLD_1_LAYOUT.nicheTower.base;
  const p = celebrationPointOf(WORLD_1_LAYOUT, 'niche', { inAnnex: true });
  assert.ok(Math.abs(p.x - base.x) <= base.w / 2 - 3 && Math.abs(p.z - base.z) <= base.d / 2 - 3);
  assert.equal(p.y, base.top);
  assert.equal(celebrationPointOf(WORLD_1_LAYOUT, 'audience', { inAnnex: true }).x, WORLD_1_LAYOUT.celebrationSpots.audience.x);
  const bare = celebrationPointOf({ zones: [{ id: 'z', x: 5, z: 6, top: 2 }] }, 'z');
  assert.deepEqual([bare.x, bare.y, bare.z, bare.face], [5, 2, 6, 0]);
  assert.equal(celebrationPointOf(WORLD_1_LAYOUT, 'nada'), null);
});

test('los textos flotantes se ocultan y se devuelven; el avatar y lo ya oculto no se tocan', () => {
  const node = (props = {}) => ({ visible: true, children: [], userData: {}, ...props });
  const sprite = node({ isSprite: true });
  const sign = node({ material: { map: { userData: { floatingText: true } } } });
  const portal = node({ material: { map: { userData: {} } } });
  const alreadyHidden = node({ isSprite: true, visible: false });
  const hero = node({ userData: { keepFloating: true }, children: [node({ isSprite: true })] });
  const root = node({ children: [sprite, node({ children: [sign, portal] }), alreadyHidden, hero] });
  const hidden = hideFloatingText(root);
  assert.equal(hidden.count, 2);
  assert.deepEqual([sprite.visible, sign.visible, portal.visible, hero.children[0].visible], [false, false, true, true]);
  sprite.visible = true; hidden.enforce();
  assert.equal(sprite.visible, false);
  hidden.restore();
  assert.deepEqual([sprite.visible, sign.visible, alreadyHidden.visible], [true, true, false]);
});

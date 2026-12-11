import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adPlace, AD_LIMITS } from '../../src/presentation/world3d/ad-place.js';
import { WORLD_1_LAYOUT as L } from '../../src/content/world-1/layout.js';

const near = (a, b, e = 0.06) => assert.ok(Math.abs(a - b) <= e, `${a} != ${b}`);
const front = (yaw) => ({ x: Math.sin(yaw), z: Math.cos(yaw) }); // +Z local con rotation.y = yaw
const WALLS = ['N', 'S', 'E', 'O'];
const SIDES = ['izq', 'cen', 'der'];
const zone = (id) => L.zones.find((z) => z.id === id);

test('zonas rectangulares: fuera del borde y mirando al centro, 4 paredes x 3 tramos', () => {
  for (const id of ['incomeSource', 'audience']) {
    const z = zone(id);
    for (const pared of WALLS) for (const tramo of SIDES) {
      const p = adPlace(L, { lugar: id, pared, tramo, corrido: 0, alto: 4 });
      const dx = p.x - z.x, dz = p.z - z.z;
      assert.ok(Math.abs(dx) >= z.w / 2 + 0.9 || Math.abs(dz) >= z.d / 2 + 0.9, `${id} ${pared} ${tramo} fuera del borde`);
      const f = front(p.yaw);
      const len = Math.hypot(dx, dz);
      // el frente apunta hacia dentro: componente hacia el centro positiva y, en tramo central, exacta
      assert.ok(f.x * -dx + f.z * -dz > 0, `${id} ${pared} ${tramo} no mira dentro`);
      if (tramo === 'cen') { near(f.x, -dx / len, 1e-6); near(f.z, -dz / len, 1e-6); }
      near(p.y, z.top + 4);
    }
  }
});

test('sala redonda: radio + 0,6 y mira al centro, 4 paredes x 3 tramos', () => {
  for (const pared of WALLS) for (const tramo of SIDES) {
    const p = adPlace(L, { lugar: 'hall', pared, tramo, corrido: 0, alto: 3 });
    near(Math.hypot(p.x - L.plaza.x, p.z - L.plaza.z), L.plaza.radius + 0.6);
    const f = front(p.yaw), len = Math.hypot(p.x, p.z);
    near(f.x, -p.x / len, 0.01); near(f.z, -p.z / len, 0.01);
    near(p.y, L.plaza.top + 3);
  }
});

test('pared norte en la sala y en una zona', () => {
  const h = adPlace(L, { lugar: 'hall', pared: 'N', tramo: 'cen', corrido: 0, alto: 2 });
  near(h.x, 0); near(h.z, -(L.plaza.radius + 0.6)); near(front(h.yaw).z, 1, 1e-6);
  const z = zone('niche');
  const n = adPlace(L, { lugar: 'niche', pared: 'N', tramo: 'cen', corrido: 0, alto: 2 });
  near(n.x, z.x); near(n.z, z.z - z.d / 2 - 1);
});

test('izq y der quedan a lados opuestos mirando la pared desde dentro', () => {
  const get = (lugar, pared, tramo) => adPlace(L, { lugar, pared, tramo, corrido: 0, alto: 2 });
  for (const lugar of ['incomeSource', 'goal90Days']) {
    // Norte: se mira hacia -z, la derecha es +x
    assert.ok(get(lugar, 'N', 'der').x > get(lugar, 'N', 'izq').x);
    // Sur: se mira hacia +z, la derecha es -x
    assert.ok(get(lugar, 'S', 'der').x < get(lugar, 'S', 'izq').x);
    // Este: se mira hacia +x, la derecha es +z
    assert.ok(get(lugar, 'E', 'der').z > get(lugar, 'E', 'izq').z);
    // Oeste: se mira hacia -x, la derecha es -z
    assert.ok(get(lugar, 'O', 'der').z < get(lugar, 'O', 'izq').z);
  }
  // Sala: norte, derecha = +x
  assert.ok(get('hall', 'N', 'der').x > get('hall', 'N', 'izq').x);
});

test('el corrido se recorta a +-14 y mueve hacia la derecha', () => {
  const base = { lugar: 'timeAvailable', pared: 'N', tramo: 'cen', alto: 2 };
  const a = adPlace(L, { ...base, corrido: 14 }), b = adPlace(L, { ...base, corrido: 99 });
  assert.deepEqual(a, b);
  const c = adPlace(L, { ...base, corrido: -14 }), d = adPlace(L, { ...base, corrido: -99 });
  assert.deepEqual(c, d);
  near(a.x - c.x, 28);
  assert.deepEqual(adPlace(L, { ...base, corrido: undefined }), adPlace(L, { ...base, corrido: 0 }));
});

test('torre del nicho: rectángulo del anexo, suelo del piso base, mirando adentro', () => {
  const a = L.zoneAnnexes.find((x) => x.zoneId === 'niche');
  for (const pared of WALLS) for (const tramo of SIDES) {
    const p = adPlace(L, { lugar: 'nicheTower', pared, tramo, corrido: 0, alto: 3 });
    const dx = p.x - a.x, dz = p.z - a.z;
    assert.ok(Math.abs(dx) >= a.w / 2 + 0.9 || Math.abs(dz) >= a.d / 2 + 0.9, `${pared} ${tramo} fuera del borde`);
    const f = front(p.yaw);
    assert.ok(f.x * -dx + f.z * -dz > 0, `${pared} ${tramo} no mira dentro`);
    near(p.y, L.nicheTower.base.top + 3);
  }
  const n = adPlace(L, { lugar: 'nicheTower', pared: 'N', tramo: 'cen', corrido: 0, alto: 3 });
  near(n.z, a.z - a.d / 2 - 1);
});

test('lugar o pared desconocidos devuelven null; límites exportados', () => {
  assert.equal(adPlace(L, { lugar: 'nada', pared: 'N', tramo: 'cen', alto: 2 }), null);
  assert.equal(adPlace(L, { lugar: 'hall', pared: 'X', tramo: 'cen', alto: 2 }), null);
  assert.deepEqual([AD_LIMITS.ALTO.min, AD_LIMITS.ALTO.max, AD_LIMITS.ANCHO.min, AD_LIMITS.ANCHO.max, AD_LIMITS.ANCHO.porDefecto, AD_LIMITS.SEGUNDOS.min, AD_LIMITS.SEGUNDOS.max, AD_LIMITS.CORRIDO.max], [1.5, 12, 2, 10, 6.4, 4, 20, 14]);
});

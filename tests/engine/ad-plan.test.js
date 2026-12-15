// 009 (A015): plan de pantallas a partir de la lista del servidor.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planAds, adPlaceHasBody } from '../../src/presentation/world3d/ad-plan.js';
import { adPlace } from '../../src/presentation/world3d/ad-place.js';
import { WORLD_1_LAYOUT as L } from '../../src/content/world-1/layout.js';
import { ADS_FIXTURE } from '../fixtures/ads.js';

test('sin pantallas si la lista viene vacía, rota o nula', () => {
  assert.deepEqual(planAds(L, { pantallas: [], anuncios: {} }), []);
  assert.deepEqual(planAds(L, null), []);
  assert.deepEqual(planAds(L, undefined), []);
  assert.deepEqual(planAds(L, { pantallas: 'x', anuncios: 3 }), []);
});

test('la posición de cada pantalla es la de adPlace; ancho y segundos vienen de la pantalla', () => {
  const plan = planAds(L, ADS_FIXTURE);
  assert.deepEqual(plan.map((p) => p.id), ['p1', 'p2']); // p3 (lugar inexistente) y p4 (anuncio inexistente) se descartan
  for (const spec of plan) {
    const pantalla = ADS_FIXTURE.pantallas.find((p) => p.id === spec.id);
    const at = adPlace(L, pantalla);
    assert.deepEqual({ x: spec.x, y: spec.y, z: spec.z, yaw: spec.yaw }, { x: at.x, y: at.y, z: at.z, yaw: at.yaw });
    assert.equal(spec.width, pantalla.ancho);
    assert.equal(spec.seconds, pantalla.segundos);
  }
  assert.deepEqual(plan[0].ads.map((a) => a.id), ['a1', 'a2']);
  assert.equal(plan[0].ads[1].tipo, 'video');
});

test('el ancho se limita a lo permitido', () => {
  const list = { pantallas: [{ id: 'x', lugar: 'hall', pared: 'S', tramo: 'cen', corrido: 0, alto: 4, ancho: 99, segundos: 7, anuncios: ['a1'] }], anuncios: ADS_FIXTURE.anuncios };
  assert.equal(planAds(L, list)[0].width, 10);
});

test('cada pantalla se ve solo en su lugar', () => {
  const zone = L.zones.find((z) => z.id === 'incomeSource');
  const inHall = { x: L.plaza.x, z: L.plaza.z };
  const inZone = { x: zone.x, z: zone.z };
  assert.equal(adPlaceHasBody(L, 'hall', inHall), true);
  assert.equal(adPlaceHasBody(L, 'hall', inZone), false);
  assert.equal(adPlaceHasBody(L, 'incomeSource', inZone), true);
  assert.equal(adPlaceHasBody(L, 'incomeSource', inHall), false);
  assert.equal(adPlaceHasBody(L, 'hall', null), false);
  assert.equal(adPlaceHasBody(L, 'nicheTower', { x: 26, z: -55 }), true);
  assert.equal(adPlaceHasBody(L, 'nicheTower', inHall), false);
  assert.equal(adPlaceHasBody(L, 'nicheTower', { x: 26, z: -80 }), false);
});

test('adSceneFlags: sin pantallas todo igual que el juego sin anuncios; con ellas, según el lugar', async () => {
  const { adSceneFlags } = await import('../../src/presentation/world3d/ad-plan.js');
  assert.deepEqual(adSceneFlags([]), { calmBeam: false, smallReactor: false, hideRingHolos: false, hideZoneHolos: false });
  assert.deepEqual(adSceneFlags(planAds(L, { pantallas: [], anuncios: {} })), adSceneFlags([]));
  const plan = planAds(L, ADS_FIXTURE); // una de la sala y una de zona
  assert.deepEqual(adSceneFlags(plan), { calmBeam: true, smallReactor: true, hideRingHolos: true, hideZoneHolos: true });
  assert.deepEqual(adSceneFlags(plan.filter((p) => p.lugar !== 'hall')), { calmBeam: true, smallReactor: false, hideRingHolos: false, hideZoneHolos: true });
});

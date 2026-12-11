import { test } from 'node:test';
import assert from 'node:assert/strict';
import { avisosDe, chocaConCaja, huella, AVISO_OBJETO, AVISO_ENTRADA } from '../../admin/aviso-logic.js';
import { WORLD_1_LAYOUT } from '../../src/content/world-1/layout.js';
import { adPlace } from '../../src/presentation/world3d/ad-place.js';

const zona = WORLD_1_LAYOUT.zones[0];
const base = { lugar: zona.id, pared: 'N', tramo: 'cen', corrido: 0, alto: 7, ancho: 6.4, segundos: 7, anuncios: [], encendida: true };
const lejos = { cajas: [], entrada: { x: zona.x, y: zona.top ?? 0, z: zona.z + zona.d / 2, dirX: 0, dirZ: -1 } };

test('sin cajas ni entrada cerca no hay aviso', () => {
  assert.deepEqual(avisosDe(base, lejos), []);
});

test('una caja que cruza la pantalla a su altura da aviso; por encima o al lado no', () => {
  const pos = adPlace(WORLD_1_LAYOUT, base);
  const caja = (dy, dx = 0) => ({ minX: pos.x - 1 + dx, maxX: pos.x + 1 + dx, minZ: pos.z - 1, maxZ: pos.z + 1, minY: pos.y - 1 + dy, maxY: pos.y + 1 + dy });
  assert.deepEqual(avisosDe(base, { ...lejos, cajas: [caja(0)] }), [AVISO_OBJETO]);
  assert.deepEqual(avisosDe(base, { ...lejos, cajas: [caja(10)] }), []);
  assert.deepEqual(avisosDe(base, { ...lejos, cajas: [caja(0, 8)] }), []);
});

test('la pantalla tiene giro: una caja pegada a su lado girado se separa bien', () => {
  const lado = { ...base, pared: 'E' };
  const h = huella(WORLD_1_LAYOUT, lado);
  // Caja justo detrás de la pantalla (más allá de su grosor): no choca.
  const detras = { minX: h.x + 1, maxX: h.x + 3, minZ: h.z - 1, maxZ: h.z + 1, minY: h.yMin, maxY: h.yMax };
  assert.equal(chocaConCaja(h, detras), false);
  const dentro = { minX: h.x - 0.05, maxX: h.x + 0.05, minZ: h.z - 1, maxZ: h.z + 1, minY: h.yMin, maxY: h.yMax };
  assert.equal(chocaConCaja(h, dentro), true);
});

test('sobre la entrada por debajo de 2,5 m avisa; más alto, no', () => {
  const pos = adPlace(WORLD_1_LAYOUT, { ...base, alto: 2 });
  const entrada = { x: pos.x, y: zona.top ?? 0, z: pos.z, dirX: 0, dirZ: -1 };
  assert.deepEqual(avisosDe({ ...base, alto: 2 }, { cajas: [], entrada }), [AVISO_ENTRADA]);
  const alta = adPlace(WORLD_1_LAYOUT, { ...base, alto: 9 });
  assert.deepEqual(avisosDe({ ...base, alto: 9 }, { cajas: [], entrada: { ...entrada, x: alta.x, z: alta.z } }), []);
});

test('lugar o pared desconocidos no rompen', () => {
  assert.deepEqual(avisosDe({ ...base, lugar: 'nada' }, lejos), []);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { avisosDe, chocesDe, avisoChoque, chocaConCaja, huella, AVISO_OBJETO, AVISO_ENTRADA, AVISO_ENTRADA_PORTICO } from '../../admin/aviso-logic.js';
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
  assert.deepEqual(avisosDe(base, { ...lejos, cajas: [caja(0)] }), [avisoChoque([caja(0)])]);
  assert.match(avisosDe(base, { ...lejos, cajas: [caja(0)] })[0], /^Choca con /);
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

test('pórtico bajo sobre la entrada da el aviso del pórtico; alto, no', () => {
  const portico = { lugar: 'hall', forma: 'portico', alto: 1.6, ancho: 6.4, anuncios: [], encendida: true };
  const pos = adPlace(WORLD_1_LAYOUT, portico);
  const info = { cajas: [], entrada: { x: pos.x, y: pos.floorY, z: pos.z } };
  assert.deepEqual(avisosDe(portico, info), [AVISO_ENTRADA_PORTICO]);
  const alto = { ...portico, alto: 5 }; // borde de abajo a 5 - 1,8 = 3,2 m sobre el suelo del puente
  assert.deepEqual(avisosDe(alto, info), []);
  // Con borde de abajo entre 2,2 y 2,5 m el pórtico pasa, una pared no.
  const medio = { ...portico, alto: 2.3 + 6.4 * 9 / 32 };
  assert.deepEqual(avisosDe(medio, info), []);
  assert.deepEqual(avisosDe({ ...medio, forma: 'pared', pared: 'S', tramo: 'cen' }, { cajas: [], entrada: { x: adPlace(WORLD_1_LAYOUT, { ...medio, forma: 'pared', pared: 'S', tramo: 'cen' }).x, y: 0, z: adPlace(WORLD_1_LAYOUT, { ...medio, forma: 'pared', pared: 'S', tramo: 'cen' }).z } }), [AVISO_ENTRADA]);
});

test('cinta: su huella es una franja delgada; un objeto bajo ella no la toca', () => {
  const cinta = { lugar: 'hall', forma: 'cinta', pared: 'S', tramo: 'cen', alto: 1.4, ancho: 12, anuncios: [], encendida: true };
  const h = huella(WORLD_1_LAYOUT, cinta);
  assert.ok(Math.abs((h.yMax - h.yMin) - 0.7) < 1e-9);
  assert.ok(Math.abs(h.hw - 6.1) < 1e-9);
  const bajo = { minX: h.x - 1, maxX: h.x + 1, minZ: h.z - 1, maxZ: h.z + 1, minY: 0, maxY: 0.9 };
  assert.equal(chocaConCaja(h, bajo), false);
  assert.equal(chocaConCaja(h, { ...bajo, maxY: 1.5 }), true);
});

test('tótem: su huella parte del borde de abajo y es vertical', () => {
  const totem = { lugar: 'goal90Days', forma: 'totem', pared: 'N', tramo: 'cen', alto: 0.4, ancho: 1.4, anuncios: [], encendida: true };
  const h = huella(WORLD_1_LAYOUT, totem);
  const top = WORLD_1_LAYOUT.zones.find((z) => z.id === 'goal90Days').top ?? 0;
  assert.ok(Math.abs(h.yMin - (top + 0.4)) < 0.1);
  assert.ok(Math.abs((h.yMax - h.yMin) - 1.4 * 16 / 9) < 1e-9);
});

test('el aviso dice con qué choca: el primero por nombre, y "y otros" si son varios; sin nombre, "un objeto"', () => {
  const pos = adPlace(WORLD_1_LAYOUT, base);
  const caja = (nombre, dx = 0) => ({ minX: pos.x - 1 + dx, maxX: pos.x + 1 + dx, minZ: pos.z - 1, maxZ: pos.z + 1, minY: pos.y - 1, maxY: pos.y + 1, ...(nombre ? { nombre } : {}) });
  assert.deepEqual(avisosDe(base, { ...lejos, cajas: [caja('una columna')] }), ['Choca con una columna. Súbela o muévela a un lado.']);
  assert.deepEqual(avisosDe(base, { ...lejos, cajas: [caja('una columna'), caja('una cápsula')] }), ['Choca con una columna y otros. Súbela o muévela a un lado.']);
  assert.deepEqual(avisosDe(base, { ...lejos, cajas: [caja()] }), ['Choca con un objeto. Súbela o muévela a un lado.']);
});

test('chocesDe devuelve solo las cajas que chocan', () => {
  const pos = adPlace(WORLD_1_LAYOUT, base);
  const choca = { minX: pos.x - 1, maxX: pos.x + 1, minZ: pos.z - 1, maxZ: pos.z + 1, minY: pos.y - 1, maxY: pos.y + 1, nombre: 'un pedestal' };
  const lejana = { ...choca, minX: pos.x + 20, maxX: pos.x + 22, nombre: 'otra' };
  assert.deepEqual(chocesDe(base, { ...lejos, cajas: [choca, lejana] }), [choca]);
  assert.deepEqual(chocesDe(base, { ...lejos, cajas: [lejana] }), []);
  assert.deepEqual(chocesDe(base, null), []);
});

test('cinta: la huella usa su grosor', () => {
  const cinta = { lugar: 'hall', forma: 'cinta', pared: 'S', tramo: 'cen', alto: 1.4, ancho: 12, grosor: 2, anuncios: [], encendida: true };
  const h = huella(WORLD_1_LAYOUT, cinta);
  assert.ok(Math.abs((h.yMax - h.yMin) - 2) < 1e-9);
});

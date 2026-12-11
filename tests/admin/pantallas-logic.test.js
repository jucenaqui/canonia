import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  paredDeEnfrente, agregarPantalla, ponerPared, ponerTramo, correr, subir, ponerAncho, ponerSegundos,
  alternarAnuncio, alternarEncendida, quitar, indiceTrasQuitar, describir, limpiarAnuncios, paraGuardar,
} from '../../admin/pantallas-logic.js';

const entradaSur = { dirX: 0, dirZ: -1 }; // entra mirando al norte

test('la pared de enfrente es la que mira quien entra', () => {
  assert.equal(paredDeEnfrente(entradaSur), 'N');
  assert.equal(paredDeEnfrente({ dirX: 0, dirZ: 1 }), 'S');
  assert.equal(paredDeEnfrente({ dirX: 1, dirZ: 0.2 }), 'E');
  assert.equal(paredDeEnfrente({ dirX: -1, dirZ: 0 }), 'O');
});

test('agregar llena centro, izquierda, derecha en la pared de enfrente, sin tope', () => {
  let lista = [];
  const tramos = [];
  for (let i = 0; i < 7; i += 1) { lista = agregarPantalla(lista, 'niche', entradaSur).lista; }
  for (const p of lista) { assert.equal(p.pared, 'N'); assert.equal(p.lugar, 'niche'); tramos.push(p.tramo); }
  assert.deepEqual(tramos.slice(0, 3), ['cen', 'izq', 'der']);
  assert.equal(lista.length, 7);
  assert.equal(new Set(lista.map((p) => p.id)).size, 7);
  assert.ok(lista[3].alto > lista[0].alto, 'la cuarta va más arriba');
  assert.ok(lista.every((p) => p.alto <= 12 && p.ancho === 6.4 && p.segundos === 7 && p.encendida));
});

test('cambiar de pared o tramo vuelve el corrimiento a 0', () => {
  let l = agregarPantalla([], 'hall', entradaSur).lista;
  l = correr(l, 0, 3);
  assert.equal(l[0].corrido, 3);
  assert.equal(ponerPared(l, 0, 'E')[0].corrido, 0);
  assert.equal(ponerTramo(l, 0, 'der')[0].tramo, 'der');
  assert.equal(ponerPared(l, 0, 'X'), l);
});

test('correr, subir y medidas respetan los límites', () => {
  let l = agregarPantalla([], 'hall', entradaSur).lista;
  for (let i = 0; i < 20; i += 1) l = correr(l, 0, -1);
  assert.equal(l[0].corrido, -14);
  for (let i = 0; i < 40; i += 1) l = subir(l, 0, 0.5);
  assert.equal(l[0].alto, 12);
  assert.equal(subir(l, 0, -50)[0].alto, 1.5);
  assert.equal(ponerAncho(l, 0, 99)[0].ancho, 10);
  assert.equal(ponerAncho(l, 0, 0.1)[0].ancho, 2);
  assert.equal(ponerSegundos(l, 0, 100)[0].segundos, 20);
  assert.equal(ponerSegundos(l, 0, 1)[0].segundos, 4);
});

test('anuncios, encendido y quitar no mutan la lista original', () => {
  const l0 = agregarPantalla([], 'hall', entradaSur).lista;
  const l1 = alternarAnuncio(l0, 0, 'a'.repeat(16), true);
  assert.deepEqual(l1[0].anuncios, ['a'.repeat(16)]);
  assert.deepEqual(l0[0].anuncios, []);
  assert.deepEqual(alternarAnuncio(l1, 0, 'a'.repeat(16), false)[0].anuncios, []);
  assert.equal(alternarEncendida(l0, 0)[0].encendida, false);
  assert.equal(quitar(l1, 0).length, 0);
  assert.equal(indiceTrasQuitar(2, 2), 1);
  assert.equal(indiceTrasQuitar(0, 0), 0);
});

test('texto descriptivo y datos a guardar', () => {
  let l = agregarPantalla([], 'hall', { dirX: 0, dirZ: 1 }).lista;
  assert.equal(describir(l[0]), 'Pared sur, centro, a 7.0 m de alto, mirando hacia dentro.');
  l = correr(l, 0, -2);
  assert.match(describir(l[0]), /corrida 2 m a la izquierda/);
  assert.deepEqual(Object.keys(paraGuardar(l)[0]).sort(), ['alto', 'ancho', 'anuncios', 'corrido', 'encendida', 'pared', 'segundos', 'tramo']);
  assert.deepEqual(limpiarAnuncios(alternarAnuncio(l, 0, 'b'.repeat(16), true), ['c'.repeat(16)])[0].anuncios, []);
});

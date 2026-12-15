import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  paredDeEnfrente, agregarPantalla, ponerPared, ponerTramo, correr, subir, ponerAncho, ponerSegundos,
  alternarAnuncio, alternarEncendida, ponerForma, ponerDistancia, ponerGiroY, ponerGiroX, controlesDe, quitar, indiceTrasQuitar, describir, limpiarAnuncios, paraGuardar, eliminarPantalla, ubicacionCorta,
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
  assert.deepEqual(Object.keys(paraGuardar(l)[0]).sort(), ['alto', 'ancho', 'anuncios', 'corrido', 'distancia', 'encendida', 'forma', 'giroX', 'giroY', 'grosor', 'pared', 'segundos', 'tramo']);
  assert.deepEqual(limpiarAnuncios(alternarAnuncio(l, 0, 'b'.repeat(16), true), ['c'.repeat(16)])[0].anuncios, []);
});

test('formas: al cambiar de forma el alto y el ancho pasan a lo normal de esa forma', () => {
  let l = agregarPantalla([], 'hall', entradaSur).lista;
  assert.equal(l[0].forma, 'pared');
  assert.deepEqual([l[0].distancia, l[0].giroY, l[0].giroX], [0, 0, 0]);
  l = ponerForma(l, 0, 'totem');
  assert.deepEqual([l[0].forma, l[0].alto, l[0].ancho], ['totem', 0.4, 1.4]);
  l = ponerForma(l, 0, 'cinta');
  assert.deepEqual([l[0].forma, l[0].alto, l[0].ancho], ['cinta', 1.4, 12]);
  assert.equal(ponerForma(l, 0, 'raro'), l);
  assert.equal(ponerAncho(l, 0, 99)[0].ancho, 24); // la cinta llega a 24 m
  assert.equal(ponerAncho(ponerForma(l, 0, 'totem'), 0, 99)[0].ancho, 3);
});

test('formas: distancia y giros se recortan a sus límites; "Recto" los deja en 0', () => {
  let l = agregarPantalla([], 'hall', entradaSur).lista;
  assert.equal(ponerDistancia(l, 0, 99)[0].distancia, 8);
  assert.equal(ponerDistancia(l, 0, -3)[0].distancia, 0);
  assert.equal(ponerGiroY(l, 0, 99)[0].giroY, 45);
  assert.equal(ponerGiroY(l, 0, -99)[0].giroY, -45);
  assert.equal(ponerGiroX(l, 0, 99)[0].giroX, 30);
  assert.equal(ponerGiroX(l, 0, -99)[0].giroX, -30);
  l = ponerGiroY(ponerGiroX(l, 0, 12), 0, -20);
  assert.equal(ponerGiroY(l, 0, 0)[0].giroY, 0);
  assert.equal(ponerGiroX(l, 0, 0)[0].giroX, 0);
});

test('formas: el pórtico no usa pared, tramo ni corrimiento; describir y guardar cuentan la forma', () => {
  assert.equal(controlesDe('portico').pared, false);
  assert.equal(controlesDe('portico').tramo, false);
  assert.equal(controlesDe('portico').corrido, false);
  for (const f of ['pared', 'cinta', 'totem']) assert.equal(controlesDe(f).pared, true);
  let l = ponerForma(agregarPantalla([], 'hall', entradaSur).lista, 0, 'portico');
  l = ponerGiroX(ponerGiroY(ponerDistancia(correr(l, 0, 3), 0, 1.5), 0, -10), 0, 5);
  assert.match(describir(l[0]), /^Pórtico sobre el puente de salida/);
  assert.match(describir(l[0]), /1\.5 m más afuera/);
  assert.match(describir(l[0]), /Girada 10° a la izquierda/);
  assert.match(describir(l[0]), /Inclinada 5° hacia abajo/);
  assert.equal(paraGuardar(l)[0].corrido, 0);
  assert.match(describir(ponerForma(l, 0, 'cinta')[0]), /^Cinta en la pared/);
  assert.match(describir(ponerForma(l, 0, 'totem')[0]), /^Tótem en el suelo/);
  assert.match(describir({ ...l[0], forma: undefined }), /^Pared /); // pantalla vieja sin forma
});

test('formas: cada pantalla recuerda los valores de las formas que ya tuvo', () => {
  let l = agregarPantalla([], 'hall', entradaSur).lista;
  l = ponerAncho(ponerDistancia(ponerGiroY(ponerGiroX(subir(l, 0, 1), 0, 7), 0, -12), 0, 2.5), 0, 6);
  const antes = l[0];
  l = ponerForma(l, 0, 'portico');
  l = ponerForma(l, 0, 'cinta');
  assert.deepEqual([l[0].alto, l[0].ancho, l[0].distancia], [1.4, 12, 0]); // cinta nueva: valores normales
  l = ponerForma(l, 0, 'pared');
  for (const k of ['alto', 'ancho', 'corrido', 'distancia', 'giroY', 'giroX', 'pared', 'tramo']) assert.equal(l[0][k], antes[k], k);
  assert.equal(l[0].forma, 'pared');
  assert.equal('memoria' in paraGuardar(l)[0], false); // no se envía al servidor
});

test('eliminarPantalla: la selección pasa a la vecina y no muta', () => {
  const l = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  let r = eliminarPantalla(l, 1, 1);
  assert.deepEqual(r.lista.map((p) => p.id), ['a', 'c']); assert.equal(r.indice, 1);
  r = eliminarPantalla(l, 2, 2); assert.equal(r.indice, 1);
  r = eliminarPantalla(l, 2, 0); assert.equal(r.indice, 1); // borra otra anterior: la elegida sigue siendo 'c'
  assert.equal(r.lista[r.indice].id, 'c');
  r = eliminarPantalla(l, 0, 2); assert.equal(r.indice, 0);
  r = eliminarPantalla([{ id: 'a' }], 0, 0); assert.deepEqual(r, { lista: [], indice: 0 });
  r = eliminarPantalla(l, 0, 9); assert.equal(r.lista, l);
  assert.equal(l.length, 3);
});

test('ubicacionCorta resume forma y lugar', () => {
  assert.equal(ubicacionCorta({ forma: 'pared', pared: 'N', tramo: 'cen' }), 'Pared norte · centro');
  assert.equal(ubicacionCorta({ forma: 'cinta', pared: 'E', tramo: 'izq' }), 'Cinta este · izquierda');
  assert.equal(ubicacionCorta({ forma: 'portico' }), 'Pórtico · salida');
});

import { ponerGrosor } from '../../admin/pantallas-logic.js';
test('grosor: ponerGrosor acota, controlesDe lo muestra solo en la cinta, la memoria y paraGuardar lo llevan', () => {
  let l = ponerForma(agregarPantalla([], 'hall', entradaSur).lista, 0, 'cinta');
  assert.equal(l[0].grosor, 0.7);
  assert.equal(ponerGrosor(l, 0, 9)[0].grosor, 3);
  assert.equal(ponerGrosor(l, 0, 0.1)[0].grosor, 0.5);
  assert.equal(ponerGrosor(l, 0, 1.46)[0].grosor, 1.5);
  assert.deepEqual(['pared', 'portico', 'cinta', 'totem'].map((f) => controlesDe(f).grosor), [false, false, true, false]);
  l = ponerGrosor(l, 0, 2);
  l = ponerForma(ponerForma(l, 0, 'pared'), 0, 'cinta');
  assert.equal(l[0].grosor, 2); // la memoria por forma lo recupera
  assert.equal(paraGuardar(l)[0].grosor, 2);
  assert.equal(paraGuardar([{ ...l[0], grosor: undefined }])[0].grosor, 0.7);
  assert.match(describir(l[0]), /2\.0 m de grosor/);
});

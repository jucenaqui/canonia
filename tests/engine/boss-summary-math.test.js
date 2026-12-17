// Resumen del Mundo 1: cómo se parte el contenido de nicho y audiencia para las tarjetas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nicheOf, audienceOf, needsMore, TRAIT_OF_ZONE } from '../../src/presentation/screens/boss-summary-math.js';

test('nicho: el último nivel va en grande y la ruta debajo', () => {
  const r = nicheOf('Moda y belleza › Moda sostenible y de segunda mano para oficina › Tutoriales de arreglos de costura');
  assert.equal(r.main, 'Tutoriales de arreglos de costura');
  assert.equal(r.path, 'Moda y belleza › Moda sostenible y de segunda mano para oficina');
  assert.deepEqual(nicheOf('Bienestar'), { main: 'Bienestar', path: '' });
  assert.deepEqual(nicheOf(''), { main: '', path: '' });
});

test('audiencia: nombre, edad y país primero; luego problema y deseo, aunque lleven comas', () => {
  const a = audienceOf('Principal: Elena, 28, España, le interesa la moda, el trabajo, problema: gasta mucho, no sabe arreglar, desea: verse bien, gasto: 60 € al mes · Secundaria: Marta, 40, México');
  assert.equal(a.name, 'Elena');
  assert.equal(a.age, '28');
  assert.equal(a.country, 'España');
  assert.equal(a.interests, 'la moda, el trabajo');
  assert.equal(a.problem, 'gasta mucho, no sabe arreglar');
  assert.equal(a.desire, 'verse bien');
  assert.equal(a.spending, '60 € al mes');
});

test('audiencia: sin campos opcionales no inventa nada', () => {
  const a = audienceOf('Principal: Lucía, 25 a 34, México');
  assert.deepEqual([a.name, a.age, a.country, a.problem, a.desire], ['Lucía', '25 a 34', 'México', '', '']);
});

test('ver más solo para textos largos; cada pieza tiene su rasgo de luz', () => {
  assert.equal(needsMore('corto', 60), false);
  assert.equal(needsMore('x'.repeat(61), 60), true);
  assert.equal(TRAIT_OF_ZONE.niche, 'flow');
});

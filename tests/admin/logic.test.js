import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addModel, moveItem, removeItem, parseTope, validateSettings, usesDefaults, usagePercent } from '../../admin/logic.js';

test('subir y bajar no se salen de la lista y no mutan', () => {
  const l = ['a/x:free', 'b/y:free', 'c/z:free'];
  assert.deepEqual(moveItem(l, 1, -1), ['b/y:free', 'a/x:free', 'c/z:free']);
  assert.deepEqual(moveItem(l, 0, -1), l);
  assert.deepEqual(moveItem(l, 2, 1), l);
  assert.equal(l[0], 'a/x:free');
  assert.deepEqual(removeItem(l, 1), ['a/x:free', 'c/z:free']);
});

test('añadir valida, evita duplicados y avisa si es de pago (D109)', () => {
  assert.ok(addModel([], '  ').error);
  assert.ok(addModel([], 'sin barra').error);
  assert.ok(addModel(['a/x:free'], 'a/x:free').error);
  assert.deepEqual(addModel([], ' a/x:free ').list, ['a/x:free']);
  assert.equal(addModel([], 'a/x:free').warning, undefined);
  assert.match(addModel([], 'a/x').warning, /pago/);
  assert.ok(addModel(Array.from({ length: 10 }, (_, i) => `a/m${i}:free`), 'b/n:free').error);
});

test('validateSettings', () => {
  const ok = { modelos: ['a/x:free'], topeJugador: 5, topeRed: 10, topeTotal: 100 };
  assert.deepEqual(validateSettings(ok), []);
  assert.equal(validateSettings({ ...ok, modelos: [] }).length, 1);
  assert.deepEqual(validateSettings({ ...ok, modelos: ['a/x'] }), []); // D109: de pago permitido
  assert.equal(validateSettings({ ...ok, topeJugador: NaN, topeTotal: 0 }).length, 2);
});

test('parseTope, usesDefaults y usagePercent', () => {
  assert.equal(parseTope(' 12 '), 12);
  assert.ok(Number.isNaN(parseTope('1.5')));
  assert.ok(Number.isNaN(parseTope('-3')));
  const d = { modelos: ['a/x:free'], topeJugador: 1, topeRed: 2, topeTotal: 3 };
  assert.equal(usesDefaults({ ...d }, d), true);
  assert.equal(usesDefaults({ ...d, topeRed: 9 }, d), false);
  assert.equal(usagePercent(50, 200), 25);
  assert.equal(usagePercent(500, 200), 100);
  assert.equal(usagePercent(1, 0), 0);
});

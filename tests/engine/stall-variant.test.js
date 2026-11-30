import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stallVariantFromSearch, applyStallVariant } from '../../src/presentation/world3d/stall-variant.js';

test('el selector de puesto: modelo por defecto y código solo como respaldo si se pide', () => {
  assert.equal(stallVariantFromSearch(''), 'modelo');
  assert.equal(stallVariantFromSearch(undefined), 'modelo');
  assert.equal(stallVariantFromSearch('?puesto=codigo'), 'codigo');
  assert.equal(stallVariantFromSearch('?x=1&puesto=modelo'), 'modelo');
  assert.equal(stallVariantFromSearch('?puesto=otra'), 'modelo');
});

test('la variante solo cambia el modelo de los puestos', () => {
  const stall = { id: 'tech', kind: 'stall', model: 'maquina', height: 2, solid: 0.8 };
  assert.equal(applyStallVariant(stall, 'codigo').model, undefined);
  assert.equal(applyStallVariant(stall, 'modelo').model, 'puesto');
  assert.equal(applyStallVariant(stall, 'modelo').height, 2.3);
  assert.equal(applyStallVariant(stall, 'codigo').height, 2);
  assert.equal(stall.model, 'maquina');
  const other = { id: 'other', kind: 'other', model: 'terminal' };
  assert.equal(applyStallVariant(other, 'modelo'), other);
});

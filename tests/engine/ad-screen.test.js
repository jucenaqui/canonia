import test from 'node:test';
import assert from 'node:assert/strict';
import { pickAdIds, adSlot, safeAdUrl, adHost } from '../../src/presentation/world3d/ad-math.js';
import { adScreenEnabled } from '../../src/presentation/world3d/ad-flag.js';

test('adScreenEnabled solo con ?anuncio=1', () => {
  assert.equal(adScreenEnabled('?anuncio=1'), true);
  assert.equal(adScreenEnabled('?x=2&anuncio=1'), true);
  assert.equal(adScreenEnabled(''), false);
  assert.equal(adScreenEnabled('?anuncio=0'), false);
  assert.equal(adScreenEnabled(undefined), false);
});

test('pickAdIds acepta ids y posiciones, sin repetir, con respaldo', () => {
  assert.deepEqual(pickAdIds(undefined), ['nubo', 'lumen']);
  assert.deepEqual(pickAdIds(['aro', 'nubo']), ['aro', 'nubo']);
  assert.deepEqual(pickAdIds([2, 'aro', 0]), ['aro', 'nubo']);
  assert.deepEqual(pickAdIds(['x']), ['nubo', 'lumen']);
});

test('adSlot rota con desfase y sin fundido si hay un solo anuncio', () => {
  assert.deepEqual(adSlot(0, 2), { idx: 0, next: 1, k: 0 });
  assert.equal(adSlot(7.5, 2).idx, 1);
  assert.equal(adSlot(14, 2).idx, 0);
  assert.ok(adSlot(6.5, 2).k > 0);
  assert.equal(adSlot(6.9, 1).k, 0);
  assert.equal(adSlot(-1, 3).idx, 2);
});

test('pickAdIds conoce el anuncio en video y TAP separa toque de arrastre', async () => {
  assert.deepEqual(pickAdIds(['pulso', 'nubo', 'lumen']), ['pulso', 'nubo', 'lumen']);
  assert.deepEqual(pickAdIds([3]), ['pulso']);
  assert.equal(adSlot(0, 3).idx, 0);
  const { TAP } = await import('../../src/presentation/world3d/controls.js');
  assert.ok(TAP.maxMove > 0 && TAP.maxMs > 0);
});

test('safeAdUrl solo acepta https sin usuario ni clave y no añade nada', () => {
  assert.equal(safeAdUrl('https://nubo.example/microfono'), 'https://nubo.example/microfono');
  assert.equal(safeAdUrl('  https://aro.example/oferta?x=1 '), 'https://aro.example/oferta?x=1');
  for (const bad of ['http://a.example', 'javascript:alert(1)', 'data:text/html,hi', '//a.example', 'https://user:pw@a.example', '', '  ', null, undefined, 42, 'no es url']) assert.equal(safeAdUrl(bad), null, String(bad));
  assert.equal(safeAdUrl('http://localhost:8000/assets/ads/demo.html#nubo'), 'http://localhost:8000/assets/ads/demo.html#nubo');
  assert.equal(safeAdUrl('http://127.0.0.1:8000/x'), 'http://127.0.0.1:8000/x');
  assert.equal(safeAdUrl('http://localhost.evil.example/x'), null);
  assert.equal(adHost('https://pulso.example/live'), 'pulso.example');
  assert.equal(adHost('http://x.example'), null);
});

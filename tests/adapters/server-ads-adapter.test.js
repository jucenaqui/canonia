// 009 (A015): el adaptador de anuncios del servidor, con un servidor simulado.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServerAdsAdapter, ADS_TIMEOUT_MS } from '../../src/adapters/ads/server-ads-adapter.js';
import { ADS_FIXTURE } from '../fixtures/ads.js';

const EMPTY = { pantallas: [], anuncios: {} };
const reply = (body, ok = true) => async () => ({ ok, json: async () => body });

test('respuesta válida: devuelve pantallas y anuncios, pidiendo solo la ruta propia y sin datos del jugador', async () => {
  let call = null;
  const ads = createServerAdsAdapter({ fetchFn: async (url, init) => { call = { url, init }; return { ok: true, json: async () => ADS_FIXTURE }; } });
  const list = await ads.listar();
  assert.equal(list.pantallas.length, ADS_FIXTURE.pantallas.length);
  assert.deepEqual(Object.keys(list.anuncios), ['a1', 'a2']);
  assert.equal(call.url, '/api/anuncios');
  assert.equal(call.init.method, 'GET');
  assert.equal(call.init.body, undefined);
  assert.equal(call.init.headers, undefined);
});

test('error del servidor, red caída o respuesta rara: lista vacía y no lanza', async () => {
  assert.deepEqual(await createServerAdsAdapter({ fetchFn: reply({}, false) }).listar(), EMPTY);
  assert.deepEqual(await createServerAdsAdapter({ fetchFn: async () => { throw new Error('sin red'); } }).listar(), EMPTY);
  assert.deepEqual(await createServerAdsAdapter({ fetchFn: async () => ({ ok: true, json: async () => { throw new Error('no es json'); } }) }).listar(), EMPTY);
  assert.deepEqual(await createServerAdsAdapter({ fetchFn: reply('texto') }).listar(), EMPTY);
  assert.deepEqual(await createServerAdsAdapter({ fetchFn: reply({ pantallas: 3, anuncios: [] }) }).listar(), EMPTY);
  assert.deepEqual(await createServerAdsAdapter({ fetchFn: reply(EMPTY) }).listar(), EMPTY);
});

test('tiempo agotado: corta con AbortController y devuelve lista vacía', async () => {
  let aborted = false;
  const never = (url, { signal }) => new Promise((resolve, reject) => { signal.addEventListener('abort', () => { aborted = true; reject(new Error('abortado')); }); });
  const list = await createServerAdsAdapter({ fetchFn: never, timeoutMs: 20 }).listar();
  assert.deepEqual(list, EMPTY);
  assert.equal(aborted, true);
  assert.equal(ADS_TIMEOUT_MS, 5000);
});

test('dentro de Claude: lista vacía sin llamar a fetch', async () => {
  let calls = 0;
  const ads = createServerAdsAdapter({ insideClaude: true, fetchFn: async () => { calls += 1; return { ok: true, json: async () => ADS_FIXTURE }; } });
  assert.deepEqual(await ads.listar(), EMPTY);
  assert.equal(calls, 0);
});

test('sin fetch disponible: lista vacía', async () => {
  assert.deepEqual(await createServerAdsAdapter({ fetchFn: null }).listar(), EMPTY);
});

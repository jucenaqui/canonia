// 008 (S012 a S015): elección del modo de IA del servidor, cambio desde la pausa y paso al modo guía si falla.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detectAiMode, chooseAiAdapter, createAiPrefs, createAiSwitch, composeApp, fetchServerStatus } from '../../src/main.js';
import { createServerAiAdapter } from '../../src/adapters/ai/server-ai-adapter.js';
import { setupFlows } from '../fixtures/gate-fixture.js';
import { CONTENT } from '../fixtures/world-fixture.js';

class FakeStorage {
  constructor() { this.data = new Map(); }
  getItem(k) { return this.data.get(k) ?? null; }
  setItem(k, v) { this.data.set(k, String(v)); }
  removeItem(k) { this.data.delete(k); }
}

function serverEnv({ available = true, protocol = 'https:', calls = [] } = {}) {
  return {
    location: { protocol },
    fetch: async (url, init) => {
      calls.push({ url, init });
      return { ok: true, json: async () => ({ disponible: available }) };
    },
  };
}

test('fuera de Claude sin servidor (archivo local o sin IA), demostración', async () => {
  assert.equal((await detectAiMode({ location: { protocol: 'file:' }, fetch: async () => { throw new Error('no'); } })).mode, 'demo');
  assert.equal((await detectAiMode(serverEnv({ available: false }), { prefs: createAiPrefs(() => new FakeStorage()) })).mode, 'demo');
  assert.equal((await detectAiMode({ location: { protocol: 'https:' }, fetch: async () => { throw new Error('caído'); } })).mode, 'demo');
});

test('solo consulta la propia dirección: GET /api/ia/estado, relativa', async () => {
  const calls = [];
  await fetchServerStatus(serverEnv({ calls }));
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, '/api/ia/estado');
  assert.equal(calls[0].init.method, 'GET');
});

test('con servidor: sin responder el aviso, guía; aceptado, servidor; rechazado, guía', async () => {
  const storage = new FakeStorage();
  const prefs = createAiPrefs(() => storage);
  const first = await detectAiMode(serverEnv(), { prefs });
  assert.deepEqual([first.mode, first.server, first.notice], ['guide', true, null]);
  prefs.setNotice(true);
  assert.equal((await detectAiMode(serverEnv(), { prefs })).mode, 'server');
  prefs.setNotice(false);
  assert.equal((await detectAiMode(serverEnv(), { prefs })).mode, 'guide');
});

test('dentro de Claude no cambia nada ni se llama al servidor', async () => {
  const calls = [];
  const env = { ...serverEnv({ calls }), claude: { use: async () => null } };
  const result = await detectAiMode(env, { prefs: createAiPrefs(() => new FakeStorage()) });
  assert.equal(result.mode, 'guide');
  assert.equal(result.server, false);
  assert.equal(calls.length, 0);
});

test('el identificador del jugador es al azar, se guarda y se reutiliza', () => {
  const storage = new FakeStorage();
  const id = createAiPrefs(() => storage).playerId();
  assert.match(id, /^[0-9a-f]{32}$/);
  assert.equal(createAiPrefs(() => storage).playerId(), id);
  assert.match(createAiPrefs(() => { throw new Error('sin almacenamiento'); }).playerId(), /^[0-9a-f]{32}$/);
});

test('el adaptador del modo servidor cumple el puerto', async () => {
  const ai = chooseAiAdapter({ mode: 'server', playerId: 'a'.repeat(32) }, { fetchFn: async () => ({ json: async () => ({ ok: false, motivo: 'unavailable' }) }) });
  assert.equal(ai.mode, 'server');
});

test('composeApp en modo servidor con aviso aceptado usa la IA del servidor', async () => {
  const storage = new FakeStorage();
  createAiPrefs(() => storage).setNotice(true);
  const app = await composeApp({ env: serverEnv(), content: CONTENT, getStorage: () => storage });
  assert.equal(app.aiMode, 'server');
  assert.equal(app.session.aiMode, 'server');
  assert.equal(app.aiSwitch.available, true);
});

test('la pausa cambia entre servidor y guía; encender sin aviso aceptado no cambia nada', async () => {
  const storage = new FakeStorage();
  const app = await composeApp({ env: serverEnv(), content: CONTENT, getStorage: () => storage });
  const sw = app.aiSwitch;
  assert.equal(app.session.aiMode, 'guide');
  assert.equal(sw.noticeAnswered(), false);
  assert.equal(sw.select(true), false, 'sin aviso aceptado no se enciende');
  assert.equal(app.session.aiMode, 'guide');
  sw.answer(true);
  assert.equal(app.session.aiMode, 'server');
  assert.equal(app.session.ai.mode, 'server');
  sw.select(false);
  assert.equal(app.session.aiMode, 'guide');
  assert.equal(app.session.ai.mode, 'guide');
  assert.equal(createAiPrefs(() => storage).notice(), 'no', 'apagarla se recuerda');
});

test('sin servidor no hay interruptor en la pausa', async () => {
  const app = await composeApp({ env: {}, content: CONTENT, getStorage: () => new FakeStorage() });
  assert.equal(app.aiSwitch.available, false);
  assert.equal(app.aiSwitch.select(true), false);
  assert.equal(app.session.aiMode, 'demo');
});

test('si la IA del servidor falla en una puerta, pasa al modo guía y lo aprobado sigue', async () => {
  for (const fetchFn of [
    async () => { throw new TypeError('sin conexión'); },
    async () => ({ status: 200, json: async () => ({ ok: false, motivo: 'unavailable' }) }),
  ]) {
    const ai = createServerAiAdapter({ fetchFn, playerId: 'b'.repeat(32) });
    const { gateFlow, session } = setupFlows({ ai });
    assert.equal(session.aiMode, 'server');
    await gateFlow.approvePiece('incomeSource', { text: 'Reseñas de libros', origin: 'ai' });
    const failed = await gateFlow.requestOptions('niche');
    assert.deepEqual(failed, { ok: false, reason: 'unavailable', switchedToGuide: true });
    assert.equal(session.aiMode, 'guide');
    assert.equal(session.inventory.get('incomeSource').content, 'Reseñas de libros');
    assert.deepEqual(await gateFlow.requestOptions('niche'), { ok: false, reason: 'unavailable', guide: true });
  }
});

test('createAiSwitch deja el modo guía tras un fallo y se puede volver a encender desde la pausa', async () => {
  const storage = new FakeStorage();
  const prefs = createAiPrefs(() => storage);
  prefs.setNotice(true);
  const detected = await detectAiMode(serverEnv(), { prefs });
  const session = { aiMode: 'guide', ai: null };
  const sw = createAiSwitch({ session, detected, prefs });
  session.aiMode = 'guide'; // como tras un fallo: el flujo lo cambia sin tocar lo guardado
  assert.equal(sw.isServer(), false);
  assert.equal(sw.select(true), true);
  assert.equal(session.aiMode, 'server');
});

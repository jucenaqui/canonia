// 008 (S004 a S006): el adaptador de la IA del servidor, con un servidor simulado.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServerAiAdapter } from '../../src/adapters/ai/server-ai-adapter.js';
import { isAiPort, AI_MODES } from '../../src/application/ports.js';
import { NICHE_OPTIONS } from '../fixtures/gate-fixture.js';

const REQUEST = {
  gateId: 'niche', instruction: 'Propón nichos', approvedPieces: {}, playerContext: { interests: [] },
  exclude: [], fixedChoices: null, extrasWanted: ['publicLabel'],
};
const reply = (body, status = 200) => async () => ({ status, json: async () => body });

function adapterWith(fetchFn, extra = {}) {
  return createServerAiAdapter({ fetchFn, playerId: 'jugador-de-prueba-01', ...extra });
}

test('cumple el puerto y tiene el modo servidor', () => {
  const ai = adapterWith(reply({}));
  assert.ok(isAiPort(ai));
  assert.equal(ai.mode, 'server');
  assert.equal(AI_MODES.SERVER, 'server');
});

test('envía solo operación, datos, nueva y jugador (nunca un texto para la IA) y valida la respuesta', async () => {
  const calls = [];
  const ai = adapterWith(async (url, init) => {
    calls.push({ url, init });
    return { status: 200, json: async () => ({ ok: true, texto: JSON.stringify(NICHE_OPTIONS) }) };
  });
  const result = await ai.proposeOptions({ ...REQUEST, exclude: ['Otra'] }, { fresh: false });
  assert.equal(result.ok, true);
  assert.equal(calls[0].url, '/api/ia');
  assert.equal(calls[0].init.method, 'POST');
  const body = JSON.parse(calls[0].init.body);
  assert.deepEqual(Object.keys(body).sort(), ['datos', 'jugador', 'nueva', 'operacion']);
  assert.equal(body.operacion, 'proposeOptions');
  assert.equal(body.nueva, true);
  assert.equal(body.jugador, 'jugador-de-prueba-01');
  assert.equal(body.datos.instruction, 'Propón nichos');
});

test('una respuesta del servidor que no pasa la validación es failed', async () => {
  const result = await adapterWith(reply({ ok: true, texto: 'No puedo ayudar con eso.' })).proposeOptions(REQUEST);
  assert.deepEqual(result, { ok: false, reason: 'failed' });
});

test('traduce los motivos del servidor; rejected cuenta como failed', async () => {
  const cases = [['unavailable', 'unavailable'], ['busy', 'busy'], ['failed', 'failed'], ['rejected', 'failed'], ['raro', 'failed']];
  for (const [motivo, reason] of cases) {
    const result = await adapterWith(reply({ ok: false, motivo }, 503)).proposeOptions(REQUEST);
    assert.deepEqual(result, { ok: false, reason }, motivo);
  }
});

test('respuesta que no es JSON, error de red y 429 sin cuerpo', async () => {
  const notJson = async () => ({ status: 502, json: async () => { throw new SyntaxError('x'); } });
  assert.deepEqual(await adapterWith(notJson).proposeOptions(REQUEST), { ok: false, reason: 'failed' });
  assert.deepEqual(await adapterWith(async () => { throw new TypeError('Failed to fetch'); }).proposeOptions(REQUEST), { ok: false, reason: 'unavailable' });
  const limited = async () => ({ status: 429, json: async () => { throw new Error('vacío'); } });
  assert.deepEqual(await adapterWith(limited).proposeOptions(REQUEST), { ok: false, reason: 'busy' });
  assert.deepEqual(await createServerAiAdapter({ fetchFn: null }).proposeOptions(REQUEST), { ok: false, reason: 'unavailable' });
});

test('tiempo agotado: corta la espera y devuelve failed', async () => {
  const hang = (url, init) => new Promise((_, reject) => init.signal.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' }))));
  const result = await adapterWith(hang, { timeoutMs: 20 }).proposeOptions(REQUEST);
  assert.deepEqual(result, { ok: false, reason: 'failed' });
});

test('cancelación: antes de empezar y a mitad de la espera', async () => {
  let called = 0;
  const hang = (url, init) => { called += 1; return new Promise((_, reject) => init.signal.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })))); };
  const early = new AbortController();
  early.abort();
  assert.deepEqual(await adapterWith(hang).proposeOptions(REQUEST, { signal: early.signal }), { ok: false, reason: 'cancelled' });
  assert.equal(called, 0);
  const late = new AbortController();
  const pending = adapterWith(hang).proposeOptions(REQUEST, { signal: late.signal });
  setTimeout(() => late.abort(), 10);
  assert.deepEqual(await pending, { ok: false, reason: 'cancelled' });
});

test('reviewWorld sigue sin estar disponible y las zonas piden badAnswer si la respuesta no sirve', async () => {
  const ai = adapterWith(reply({ ok: true, texto: '[]' }));
  assert.deepEqual(await ai.reviewWorld(), { ok: false, reason: 'failed' });
  const zone = await ai.proposeZoneItems({ kind: 'personas', worldId: 'w', instruction: 'x', pieces: {}, input: {} });
  assert.equal(zone.ok, false);
});

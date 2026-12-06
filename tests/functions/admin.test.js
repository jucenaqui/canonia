// 008 (S023 a S025): ajustes de IA en D1, verificación de Cloudflare Access y API de administración.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handleSettingsRequest, handleUsageRequest } from '../../functions/_lib/admin.js';
import { handleAiRequest } from '../../functions/_lib/ia-core.js';
import { hasAccess } from '../../functions/_lib/access.js';
import { fakeOpenRouter, GOOD_TEXT, makeEnv, makeRequest, validBody } from './fake-env.js';

const NOW = Date.UTC(2026, 11, 5, 12);
const TEAM = 'equipo-prueba';
const AUD = 'aud-de-prueba';
const b64 = (data) => Buffer.from(data).toString('base64url');

const pair = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const otherPair = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const publicJwk = { ...(await crypto.subtle.exportKey('jwk', pair.publicKey)), kid: 'k1' };

async function token({ key = pair.privateKey, kid = 'k1', claims = {} } = {}) {
  const head = b64(JSON.stringify({ alg: 'RS256', kid, typ: 'JWT' }));
  const body = b64(JSON.stringify({ aud: [AUD], iss: `https://${TEAM}.cloudflareaccess.com`, exp: NOW / 1000 + 3600, iat: NOW / 1000, ...claims }));
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(`${head}.${body}`));
  return `${head}.${body}.${Buffer.from(sig).toString('base64url')}`;
}
const certsFetch = () => { const calls = []; return { calls, fetchFn: async (url) => { calls.push(url); return { ok: true, json: async () => ({ keys: [publicJwk] }) }; } }; };
const adminEnv = (extra = {}) => makeEnv({ ACCESS_EQUIPO: TEAM, ACCESS_AUD: AUD, ...extra });
const req = (method, path, jwt, body) => new Request(`https://canonia.pages.dev${path}`, {
  method, headers: { ...(jwt ? { 'cf-access-jwt-assertion': jwt } : {}), 'content-type': 'application/json' }, body: body === undefined || method === 'GET' ? undefined : JSON.stringify(body),
});
const GOOD = { modelos: ['a/uno:free', 'b/dos:free'], topeJugador: 10, topeRed: 20, topeTotal: 30 };

test('Access: token válido pasa y consulta las claves del equipo', async () => {
  const { fetchFn, calls } = certsFetch();
  assert.equal(await hasAccess(req('GET', '/x', await token()), adminEnv(), { fetchFn, now: NOW }), true);
  assert.equal(calls[0], `https://${TEAM}.cloudflareaccess.com/cdn-cgi/access/certs`);
});

test('Access: rechaza caducado, audiencia mala, emisor malo, firma ajena, sin token y sin configurar', async () => {
  const { fetchFn } = certsFetch();
  const check = async (jwt, env = adminEnv()) => hasAccess(req('GET', '/x', jwt), env, { fetchFn, now: NOW });
  assert.equal(await check(await token({ claims: { exp: NOW / 1000 - 10 } })), false);
  assert.equal(await check(await token({ claims: { aud: ['otra'] } })), false);
  assert.equal(await check(await token({ claims: { iss: 'https://otro.cloudflareaccess.com' } })), false);
  assert.equal(await check(await token({ key: otherPair.privateKey })), false);
  assert.equal(await check(await token({ kid: 'desconocido' })), false);
  assert.equal(await check(null), false);
  assert.equal(await check('a.b.c'), false);
  assert.equal(await check(await token(), makeEnv()), false);
  assert.equal(await check(await token(), makeEnv({ ACCESS_EQUIPO: TEAM })), false);
});

test('API: sin acceso válido responde 403 { ok: false } en todas las rutas', async () => {
  const { fetchFn } = certsFetch();
  for (const [fn, method] of [[handleSettingsRequest, 'GET'], [handleSettingsRequest, 'PUT'], [handleUsageRequest, 'GET']]) {
    const res = await fn(req(method, '/api/admin/x', null, GOOD), adminEnv(), { fetchFn, now: NOW });
    assert.equal(res.status, 403);
    assert.deepEqual(await res.json(), { ok: false });
  }
});

test('GET ajustes devuelve los valores por defecto de env y porDefecto true', async () => {
  const { fetchFn } = certsFetch();
  const res = await handleSettingsRequest(req('GET', '/api/admin/ajustes-ia', await token()), adminEnv({ TOPE_TOTAL: '500' }), { fetchFn, now: NOW });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { modelos: ['modelo/a:free', 'modelo/b:free'], topeJugador: 60, topeRed: 120, topeTotal: 500, porDefecto: true });
});

test('PUT guarda, GET lo devuelve y el siguiente pedido de IA usa los nuevos modelos y topes', async () => {
  const env = adminEnv();
  const { fetchFn } = certsFetch();
  const jwt = await token();
  const put = await handleSettingsRequest(req('PUT', '/api/admin/ajustes-ia', jwt, GOOD), env, { fetchFn, now: NOW });
  assert.equal(put.status, 200);
  assert.deepEqual(await put.json(), { ok: true, ajustes: GOOD });
  const got = await (await handleSettingsRequest(req('GET', '/api/admin/ajustes-ia', jwt), env, { fetchFn, now: NOW })).json();
  assert.deepEqual(got, { ...GOOD, porDefecto: false });

  const or = fakeOpenRouter([GOOD_TEXT]);
  const res = await handleAiRequest(makeRequest(validBody()), env, { fetchFn: or.fetchFn, now: NOW });
  assert.equal((await res.json()).ok, true);
  assert.equal(or.calls[0].body.model, 'a/uno:free');

  // El tope nuevo (total 30, jugador 10) rige: tras 10 usos del mismo jugador, responde ocupado.
  let last;
  for (let i = 0; i < 10; i += 1) last = await handleAiRequest(makeRequest(validBody()), env, { fetchFn: or.fetchFn, now: NOW });
  assert.equal(last.status, 429);
});

test('PUT rechaza modelos repetidos, mal formados, listas fuera de rango y topes inválidos', async () => {
  const { fetchFn } = certsFetch();
  const jwt = await token();
  const bad = [
    { ...GOOD, modelos: ['a/uno:free', 'a/uno:free'] },
    { ...GOOD, modelos: ['sin barra:free'] },
    { ...GOOD, modelos: [] },
    { ...GOOD, modelos: Array.from({ length: 11 }, (_, i) => `a/m${i}:free`) },
    { ...GOOD, modelos: 'a/uno:free' },
    { ...GOOD, modelos: [5] },
    { ...GOOD, topeJugador: 0 },
    { ...GOOD, topeJugador: 1001 },
    { ...GOOD, topeRed: 5001 },
    { ...GOOD, topeTotal: 1001 },
    { ...GOOD, topeTotal: 1.5 },
    { ...GOOD, topeTotal: '30' },
    { modelos: GOOD.modelos },
  ];
  for (const body of bad) {
    const env = adminEnv();
    const res = await handleSettingsRequest(req('PUT', '/api/admin/ajustes-ia', jwt, body), env, { fetchFn, now: NOW });
    const data = await res.json();
    assert.equal(res.status, 400, JSON.stringify(body));
    assert.equal(data.ok, false);
    assert.ok(data.errores.length >= 1 && data.errores.every((e) => typeof e === 'string'));
    const after = await (await handleSettingsRequest(req('GET', '/api/admin/ajustes-ia', jwt), env, { fetchFn, now: NOW })).json();
    assert.equal(after.porDefecto, true);
  }
  const notJson = await handleSettingsRequest(new Request('https://x.test/api/admin/ajustes-ia', { method: 'PUT', headers: { 'cf-access-jwt-assertion': jwt, 'content-type': 'application/json' }, body: 'no es json' }), adminEnv(), { fetchFn, now: NOW });
  assert.equal(notJson.status, 400);
});

test('GET uso-hoy cuenta total y por operación, sin datos de jugadores', async () => {
  const env = adminEnv();
  const { fetchFn } = certsFetch();
  const or = fakeOpenRouter([GOOD_TEXT]);
  await handleAiRequest(makeRequest(validBody()), env, { fetchFn: or.fetchFn, now: NOW });
  const bad = fakeOpenRouter(['no es json']);
  await handleAiRequest(makeRequest(validBody()), env, { fetchFn: bad.fetchFn, now: NOW });
  const res = await handleUsageRequest(req('GET', '/api/admin/uso-hoy', await token()), env, { fetchFn, now: NOW });
  const data = await res.json();
  assert.equal(res.status, 200);
  assert.equal(data.fecha, '2026-12-05');
  assert.equal(data.tope, 950);
  assert.equal(data.total, 1 + 2);
  assert.deepEqual(data.porOperacion.proposeOptions, { ok: 1, fallos: 1 });
  assert.deepEqual(Object.keys(data).sort(), ['fecha', 'porOperacion', 'tope', 'total']);
  assert.equal((await handleUsageRequest(req('POST', '/api/admin/uso-hoy', await token()), env, { fetchFn, now: NOW })).status, 405);
});

test('Access: rechaza nbf en el futuro y alg distinto de RS256 (S027)', async () => {
  const { fetchFn } = certsFetch();
  const check = async (jwt) => hasAccess(req('GET', '/x', jwt), adminEnv(), { fetchFn, now: NOW });
  assert.equal(await check(await token({ claims: { nbf: NOW / 1000 + 3600 } })), false);
  const good = await token();
  const none = `${b64(JSON.stringify({ alg: 'none', kid: 'k1' }))}.${good.split('.')[1]}.x`;
  assert.equal(await check(none), false);
  assert.equal(await check(await token({ claims: { aud: AUD } })), true); // aud como texto suelto también vale
});

test('PUT desde otro sitio se rechaza aunque traiga la sesión de Access (CSRF, S027)', async () => {
  const { fetchFn } = certsFetch();
  const env = adminEnv();
  const put = async (headers) => handleSettingsRequest(new Request('https://canonia.pages.dev/api/admin/ajustes-ia', {
    method: 'PUT', headers: { 'cf-access-jwt-assertion': await token(), ...headers }, body: JSON.stringify(GOOD),
  }), env, { fetchFn, now: NOW });
  assert.equal((await put({ 'content-type': 'application/json', origin: 'https://malo.example' })).status, 403);
  assert.equal((await put({ 'content-type': 'application/json', 'sec-fetch-site': 'cross-site' })).status, 403);
  assert.equal((await put({ 'content-type': 'text/plain' })).status, 403);
  const ok = await put({ 'content-type': 'application/json', origin: 'https://canonia.pages.dev', 'sec-fetch-site': 'same-origin' });
  assert.equal(ok.status, 200);
});

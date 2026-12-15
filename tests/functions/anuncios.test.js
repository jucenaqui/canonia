// 009 (A009): servidor del panel de anuncios con D1 y R2 simulados. Sin internet.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handleAdminAds, handleAdminScreens, handlePublicFile, handlePublicList, rangeOf } from '../../functions/_lib/anuncios-api.js';
import { checkLink, newId } from '../../functions/_lib/anuncios.js';

const NOW = Date.UTC(2026, 11, 10, 12);
const TEAM = 'equipo-prueba';
const AUD = 'aud-de-prueba';
const b64 = (d) => Buffer.from(d).toString('base64url');
const pair = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const publicJwk = { ...(await crypto.subtle.exportKey('jwk', pair.publicKey)), kid: 'k1' };
async function token() {
  const head = b64(JSON.stringify({ alg: 'RS256', kid: 'k1', typ: 'JWT' }));
  const body = b64(JSON.stringify({ aud: [AUD], iss: `https://${TEAM}.cloudflareaccess.com`, exp: NOW / 1000 + 3600 }));
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', pair.privateKey, new TextEncoder().encode(`${head}.${body}`));
  return `${head}.${body}.${Buffer.from(sig).toString('base64url')}`;
}
const fetchFn = async () => ({ ok: true, json: async () => ({ keys: [publicJwk] }) });
const opts = { fetchFn, now: NOW };

/** D1 falsa con las sentencias de anuncios-api.js. */
function fakeDb() {
  const anuncios = new Map();
  const pantallas = new Map();
  const exec = (sql, a) => {
    if (sql.startsWith('INSERT INTO anuncios')) anuncios.set(a[0], Object.fromEntries(['id', 'marca', 'tipo', 'archivo', 'portada', 'boton', 'enlace', 'desde', 'hasta', 'encendido'].map((k, i) => [k, a[i]])));
    else if (sql.startsWith('UPDATE anuncios')) Object.assign(anuncios.get(a[6]), { marca: a[0], boton: a[1], enlace: a[2], desde: a[3], hasta: a[4], encendido: a[5] });
    else if (sql.startsWith('DELETE FROM anuncios')) anuncios.delete(a[0]);
    else if (sql.startsWith('DELETE FROM pantallas')) { for (const [k, s] of pantallas) if (s.lugar === a[0]) pantallas.delete(k); }
    else if (sql.startsWith('INSERT INTO pantallas')) pantallas.set(a[0], Object.fromEntries(['id', 'lugar', 'forma', 'pared', 'tramo', 'corrido', 'alto', 'ancho', 'grosor', 'distancia', 'giroY', 'giroX', 'segundos', 'anuncios', 'encendida'].map((k, i) => [k, a[i]])));
  };
  const rowsOf = (sql, a) => {
    if (sql.includes('FROM anuncios')) return [...anuncios.values()].filter((r) => !sql.includes('WHERE id') || r.id === a[0]);
    if (sql.includes('WHERE encendida = 1')) return [...pantallas.values()].filter((s) => s.encendida === 1);
    return [...pantallas.values()].filter((s) => s.lugar === a[0]);
  };
  const stmt = (sql) => ({ bind: (...a) => ({ sql, a, async first() { return rowsOf(sql, a)[0] ?? null; }, async all() { return { results: rowsOf(sql, a) }; }, async run() { exec(sql, a); return { success: true }; } }) });
  return { anuncios, pantallas, prepare: stmt, async batch(list) { for (const s of list) exec(s.sql, s.a); return []; } };
}

function fakeR2() {
  const store = new Map();
  return { store, async put(k, v, o) { store.set(k, { body: v, httpMetadata: o?.httpMetadata, size: v.length }); },
    async get(k) { return store.get(k) ?? null; }, async delete(keys) { for (const k of [].concat(keys)) store.delete(k); } };
}

const env = () => ({ ACCESS_EQUIPO: TEAM, ACCESS_AUD: AUD, DB: fakeDb(), ANUNCIOS: fakeR2() });
const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3, 4]);
const MP4 = Uint8Array.from([0, 0, 0, 0x18, 0x66, 0x74, 0x79, 0x70, 1, 2, 3, 4]);
const file = (bytes, type, name = 'f') => new File([bytes], name, { type });

function adForm(extra = {}, files = {}) {
  const f = new FormData();
  const fields = { tipo: 'imagen', marca: 'Marca X', boton: 'Ver', enlace: 'https://marca.example/promo', desde: '2026-12-01', hasta: '2026-12-31', ...extra };
  for (const [k, v] of Object.entries(fields)) if (v !== undefined) f.set(k, v);
  const all = { archivo: file(PNG, 'image/png'), portada: file(PNG, 'image/png'), ...files };
  for (const [k, v] of Object.entries(all)) if (v) f.set(k, v);
  return f;
}
async function call(fn, e, method, path, { body, jwt = true, headers = {} } = {}) {
  const h = { ...headers };
  if (jwt) h['cf-access-jwt-assertion'] = await token();
  if (typeof body === 'string') h['content-type'] = 'application/json';
  return fn(new Request(`https://canonia.pages.dev${path}`, { method, headers: h, body }), e, opts);
}
const postAd = (e, form, extra) => call(handleAdminAds, e, 'POST', '/api/admin/anuncios', { body: form, ...extra });
async function seedAd(e, extra) { const r = await postAd(e, adForm(extra)); assert.equal(r.status, 201); return (await r.json()).anuncio.id; }

test('sin Access: las rutas de administración rechazan (403) y la lista pública no necesita Access', async () => {
  const e = env();
  for (const [fn, m, p] of [[handleAdminAds, 'GET', '/api/admin/anuncios'], [handleAdminAds, 'POST', '/api/admin/anuncios'], [handleAdminAds, 'DELETE', '/api/admin/anuncios?id=x'], [handleAdminScreens, 'GET', '/api/admin/pantallas?lugar=hall'], [handleAdminScreens, 'PUT', '/api/admin/pantallas?lugar=hall']]) {
    const res = await call(fn, e, m, p, { jwt: false });
    assert.equal(res.status, 403, `${m} ${p}`);
  }
  assert.equal((await handlePublicList(new Request('https://canonia.pages.dev/api/anuncios'), e, opts)).status, 200);
});

test('origen ajeno en un cambio: 403 aunque traiga Access', async () => {
  const e = env();
  const res = await postAd(e, adForm(), { headers: { origin: 'https://malo.example' } });
  assert.equal(res.status, 403);
  assert.equal(e.DB.anuncios.size, 0);
});

test('crear: guarda fila y archivos en R2; la lista admin no expone claves de R2', async () => {
  const e = env();
  const id = await seedAd(e);
  assert.deepEqual([...e.ANUNCIOS.store.keys()].sort(), [`${id}/archivo`, `${id}/portada`]);
  const list = await (await call(handleAdminAds, e, 'GET', '/api/admin/anuncios')).json();
  assert.equal(list.anuncios.length, 1);
  assert.equal(list.anuncios[0].archivo, `/api/anuncios/archivo/${id}`);
});

test('crear: rechaza tipos, tamaños, enlaces, fechas, marca y portada mala; no guarda nada', async () => {
  const e = env();
  const big = (n, t, sig) => file(Uint8Array.from({ length: n }, (_, i) => sig[i] ?? 0), t);
  const cases = [
    adForm({}, { archivo: file(Uint8Array.from([0x47, 0x49, 0x46, 0x38]), 'image/gif') }),
    adForm({}, { archivo: file(PNG, 'image/jpeg') }), // tipo declarado no coincide con los bytes
    adForm({}, { archivo: big(1024 * 1024 + 1, 'image/png', PNG) }),
    adForm({}, { portada: null }),
    adForm({}, { portada: file(MP4, 'video/mp4') }),
    adForm({ enlace: 'http://marca.example' }),
    adForm({ enlace: 'https://user:clave@marca.example' }),
    adForm({ enlace: 'javascript:alert(1)' }),
    adForm({ desde: '2026-13-01' }),
    adForm({ desde: '2026-12-31', hasta: '2026-12-01' }),
    adForm({ marca: '' }),
    adForm({ marca: 'x'.repeat(61) }),
    adForm({ boton: 'x'.repeat(31) }),
    adForm({ tipo: 'audio' }),
    adForm({ tipo: 'video' }, { archivo: file(MP4, 'video/mp4') }), // sin duración
    adForm({ tipo: 'video', duracion: '16' }, { archivo: file(MP4, 'video/mp4') }),
    adForm({ tipo: 'video', duracion: '10' }, { archivo: big(8 * 1024 * 1024 + 1, 'video/mp4', MP4) }),
  ];
  for (const [i, form] of cases.entries()) {
    const res = await postAd(e, form);
    assert.equal(res.status, 400, `caso ${i}`);
    assert.equal((await res.json()).ok, false);
  }
  assert.equal(e.DB.anuncios.size, 0);
  assert.equal(e.ANUNCIOS.store.size, 0);
});

test('crear: video válido de 15 s y botón por defecto', async () => {
  const e = env();
  const res = await postAd(e, adForm({ tipo: 'video', duracion: '15', boton: '', enlace: '' }, { archivo: file(MP4, 'video/mp4') }));
  assert.equal(res.status, 201);
  const row = [...e.DB.anuncios.values()][0];
  assert.equal(row.boton, 'Conócelo');
  assert.equal(row.enlace, null);
});

test('editar: cambia campos y apaga; valida; 404 si no existe', async () => {
  const e = env();
  const id = await seedAd(e);
  const put = (body, q = `?id=${id}`) => call(handleAdminAds, e, 'PUT', `/api/admin/anuncios${q}`, { body: JSON.stringify(body) });
  assert.equal((await put({ marca: 'Nueva', encendido: false })).status, 200);
  assert.equal(e.DB.anuncios.get(id).marca, 'Nueva');
  assert.equal(e.DB.anuncios.get(id).encendido, 0);
  assert.equal((await put({ enlace: 'http://x.example' })).status, 400);
  assert.equal((await put({ hasta: '2026-11-01' })).status, 400);
  assert.equal((await put({ marca: 'A' }, '?id=0123456789abcdef')).status, 404);
});

test('borrar: quita la fila y limpia los dos objetos de R2', async () => {
  const e = env();
  const id = await seedAd(e);
  const res = await call(handleAdminAds, e, 'DELETE', `/api/admin/anuncios?id=${id}`);
  assert.equal(res.status, 200);
  assert.equal(e.DB.anuncios.size, 0);
  assert.equal(e.ANUNCIOS.store.size, 0);
  assert.equal((await call(handleAdminAds, e, 'DELETE', `/api/admin/anuncios?id=${id}`)).status, 404);
});

const screen = (anuncios, extra = {}) => ({ pared: 'N', tramo: 'cen', corrido: 0, alto: 4, ancho: 6.4, segundos: 7, anuncios, ...extra });
const putScreens = (e, lugar, pantallas) => call(handleAdminScreens, e, 'PUT', `/api/admin/pantallas?lugar=${lugar}`, { body: JSON.stringify({ pantallas }) });

test('pantallas: PUT reemplaza todas las de un lugar y no toca las de otro; GET las devuelve', async () => {
  const e = env();
  const id = await seedAd(e);
  assert.equal((await putScreens(e, "hall", [screen([id]), screen([id], { pared: "S" })])).status, 200);
  assert.equal((await putScreens(e, 'niche', [screen([id])])).status, 200);
  assert.equal((await putScreens(e, 'hall', [screen([id], { pared: 'E' })])).status, 200);
  const hall = await (await call(handleAdminScreens, e, 'GET', '/api/admin/pantallas?lugar=hall')).json();
  assert.equal(hall.pantallas.length, 1);
  assert.equal(hall.pantallas[0].pared, 'E');
  assert.deepEqual(hall.pantallas[0].anuncios, [id]);
  const niche = await (await call(handleAdminScreens, e, 'GET', '/api/admin/pantallas?lugar=niche')).json();
  assert.equal(niche.pantallas.length, 1);
  assert.equal((await putScreens(e, 'hall', [])).status, 200);
  assert.equal(e.DB.pantallas.size, 1);
});

test('pantallas: acepta el lugar nicheTower (torre del nicho)', async () => {
  const e = env();
  const id = await seedAd(e);
  assert.equal((await putScreens(e, 'nicheTower', [screen([id])])).status, 200);
  const got = await (await call(handleAdminScreens, e, 'GET', '/api/admin/pantallas?lugar=nicheTower')).json();
  assert.equal(got.pantallas.length, 1);
});

test('pantallas: rechaza lugar, pared, tramo, rangos y anuncios inexistentes sin cambiar nada', async () => {
  const e = env();
  const id = await seedAd(e);
  await putScreens(e, 'hall', [screen([id])]);
  const bads = [
    screen([id], { pared: 'X' }), screen([id], { tramo: 'medio' }), screen([id], { corrido: 14.5 }), screen([id], { corrido: -15 }),
    screen([id], { alto: 1.4 }), screen([id], { alto: 12.1 }), screen([id], { ancho: 1.9 }), screen([id], { ancho: 10.1 }),
    screen([id], { segundos: 3 }), screen([id], { segundos: 21 }), screen([id], { segundos: 7.5 }), screen(['0123456789abcdef']), screen(['no-es-id']),
  ];
  for (const [i, s] of bads.entries()) assert.equal((await putScreens(e, 'hall', [s])).status, 400, `caso ${i}`);
  assert.equal((await putScreens(e, 'sotano', [screen([id])])).status, 400);
  assert.equal((await call(handleAdminScreens, e, 'GET', '/api/admin/pantallas')).status, 400);
  assert.equal(e.DB.pantallas.size, 1); // lo guardado al inicio sigue
});

test('pública: solo pantallas encendidas con anuncios vigentes y encendidos; sin claves de R2; caché corta', async () => {
  const e = env();
  const vigente = await seedAd(e, { marca: 'Vigente' });
  const vencido = await seedAd(e, { marca: 'Vencido', desde: '2026-01-01', hasta: '2026-12-09' });
  const futuro = await seedAd(e, { marca: 'Futuro', desde: '2026-12-11', hasta: '2026-12-31' });
  const apagado = await seedAd(e, { marca: 'Apagado', encendido: '0' });
  await putScreens(e, 'hall', [screen([vencido, vigente, futuro, apagado]), screen([vencido, apagado], { pared: 'S' }), screen([vigente], { pared: 'E', encendida: false })]);
  const res = await handlePublicList(new Request('https://canonia.pages.dev/api/anuncios'), e, opts);
  assert.equal(res.headers.get('cache-control'), 'public, max-age=60');
  const data = await res.json();
  assert.equal(data.pantallas.length, 1);
  assert.deepEqual(data.pantallas[0].anuncios, [vigente]);
  assert.deepEqual(Object.keys(data.anuncios), [vigente]);
  const a = data.anuncios[vigente];
  assert.deepEqual(Object.keys(a).sort(), ['archivo', 'boton', 'enlace', 'marca', 'portada', 'tipo']);
  assert.equal(a.archivo, `/api/anuncios/archivo/${vigente}`);
  assert.ok(!JSON.stringify(data).includes('/archivo"') || !JSON.stringify(data).includes(`${vigente}/archivo`));
  assert.equal(data.pantallas[0].encendida, undefined);
});

test('pública: sin base de datos o con error devuelve vacío o 500, nunca lanza', async () => {
  const empty = await (await handlePublicList(new Request('https://canonia.pages.dev/api/anuncios'), {}, opts)).json();
  assert.deepEqual(empty, { pantallas: [], anuncios: {} });
  const broken = { DB: { prepare() { throw new Error('x'); } } };
  assert.equal((await handlePublicList(new Request('https://canonia.pages.dev/api/anuncios'), broken, opts)).status, 500);
});

test('archivo y portada: sirve desde R2 con su tipo si está vigente; 404 si vencido, apagado, borrado o id raro', async () => {
  const e = env();
  const id = await seedAd(e);
  const get = (kind, i, o = opts) => handlePublicFile(new Request(`https://canonia.pages.dev/api/anuncios/${kind}/${i}`), e, kind, i, o);
  const ok = await get('archivo', id);
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get('content-type'), 'image/png');
  assert.equal(ok.headers.get('x-content-type-options'), 'nosniff');
  assert.equal((await get('portada', id)).status, 200);
  assert.equal((await get('otra', id)).status, 404);
  assert.equal((await get('archivo', '../../etc')).status, 404);
  assert.equal((await get('archivo', '0123456789abcdef')).status, 404);
  assert.equal((await get('archivo', id, { now: Date.UTC(2027, 0, 5) })).status, 404); // vencido
  await call(handleAdminAds, e, 'PUT', `/api/admin/anuncios?id=${id}`, { body: JSON.stringify({ encendido: false }) });
  assert.equal((await get('archivo', id)).status, 404); // apagado
});

test('admin: sirve portada y archivo de anuncios apagados o vencidos; exige Access; 404 si no existe', async () => {
  const e = env();
  const id = await seedAd(e, { desde: '2020-01-01', hasta: '2020-01-02', encendido: 'false' });
  const get = (q, o) => call(handleAdminAds, e, 'GET', `/api/admin/anuncios?${q}`, o);
  for (const kind of ['portada', 'archivo']) {
    const res = await get(`id=${id}&archivo=${kind}`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('content-type'), 'image/png');
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  }
  assert.equal((await get(`id=${id}&archivo=portada`, { jwt: false })).status, 403);
  assert.equal((await get(`id=${id}&archivo=otra`)).status, 404);
  assert.equal((await get('id=../../x&archivo=portada')).status, 404);
  assert.equal((await get('id=0123456789abcdef&archivo=portada')).status, 404);
  assert.equal((await get('')).status, 200); // la lista sigue igual
});

test('utilidades: ids al azar de 16 hex y enlaces solo https', () => {
  assert.match(newId(), /^[0-9a-f]{16}$/);
  assert.notEqual(newId(), newId());
  assert.equal(checkLink('').valor, null);
  assert.equal(checkLink('https://a.example/x?y=1').ok, true);
  assert.equal(checkLink('ftp://a.example').ok, false);
});

test('Range: tramos con offset, sin fin o por sufijo quedan acotados al tamaño; 416 si no cabe (A022)', async () => {
  assert.deepEqual(rangeOf({ offset: 2, length: 3 }, 10), { offset: 2, length: 3 });
  assert.deepEqual(rangeOf({ offset: 4 }, 10), { offset: 4, length: 6 });
  assert.deepEqual(rangeOf({ offset: 8, length: 50 }, 10), { offset: 8, length: 2 });
  assert.deepEqual(rangeOf({ suffix: 3 }, 10), { offset: 7, length: 3 });
  assert.deepEqual(rangeOf({ suffix: 99 }, 10), { offset: 0, length: 10 });
  assert.equal(rangeOf(undefined, 10), null);
  const e = env();
  const id = await seedAd(e);
  const key = e.DB.anuncios.get(id).archivo;
  const obj = e.ANUNCIOS.store.get(key);
  e.ANUNCIOS.get = async () => ({ ...obj, range: { suffix: 3 } });
  const res = await handlePublicFile(new Request('https://canonia.pages.dev/x', { headers: { range: 'bytes=-3' } }), e, 'archivo', id, opts);
  assert.equal(res.status, 206);
  assert.equal(res.headers.get('content-range'), 'bytes 5-7/8');
  assert.equal(res.headers.get('content-length'), '3');
  e.ANUNCIOS.get = async () => ({ ...obj, range: { offset: 20 } });
  const far = await handlePublicFile(new Request('https://canonia.pages.dev/x', { headers: { range: 'bytes=20-' } }), e, 'archivo', id, opts);
  assert.equal(far.status, 416);
  assert.equal(far.headers.get('content-range'), 'bytes */8');
});

// ---- Formas de pantalla (D124) ----
const getScreens = async (e, lugar) => (await (await call(handleAdminScreens, e, 'GET', `/api/admin/pantallas?lugar=${lugar}`)).json()).pantallas;

test('formas: sin forma, distancia ni giros se guarda como pared con valores por defecto', async () => {
  const e = env();
  const id = await seedAd(e);
  assert.equal((await putScreens(e, 'hall', [screen([id])])).status, 200);
  const [p] = await getScreens(e, 'hall');
  assert.deepEqual([p.forma, p.distancia, p.giroY, p.giroX], ['pared', 0, 0, 0]);
});

test('formas: guarda y devuelve forma, distancia y giros, en el panel y en la lista pública', async () => {
  const e = env();
  const id = await seedAd(e);
  const r = await putScreens(e, 'goal90Days', [
    screen([id], { forma: 'cinta', ancho: 24, alto: 1.4, distancia: 2.5, giroY: -30, giroX: 12 }),
    screen([id], { forma: 'totem', ancho: 1.4, alto: 0.4 }),
    { forma: 'portico', alto: 4, ancho: 6.4, segundos: 7, anuncios: [id] }, // el pórtico no necesita pared ni tramo
  ]);
  assert.equal(r.status, 200);
  const got = await getScreens(e, 'goal90Days');
  assert.deepEqual(got.map((p) => p.forma), ['cinta', 'totem', 'portico']);
  assert.deepEqual([got[0].distancia, got[0].giroY, got[0].giroX, got[0].ancho], [2.5, -30, 12, 24]);
  const pub = await (await handlePublicList(new Request('https://canonia.pages.dev/api/anuncios'), e, opts)).json();
  assert.deepEqual(pub.pantallas.map((p) => p.forma), ['cinta', 'totem', 'portico']);
  assert.deepEqual([pub.pantallas[0].distancia, pub.pantallas[0].giroY, pub.pantallas[0].giroX], [2.5, -30, 12]);
});

test('formas: el ancho por defecto depende de la forma', async () => {
  const e = env();
  const id = await seedAd(e);
  await putScreens(e, 'hall', [{ forma: 'totem', pared: 'N', tramo: 'cen', alto: 0.4, anuncios: [id] }, { forma: 'cinta', pared: 'N', tramo: 'cen', alto: 1.4, anuncios: [id] }]);
  const got = await getScreens(e, 'hall');
  assert.deepEqual(got.map((p) => p.ancho), [1.4, 12]);
});

test('formas: rechaza forma desconocida y valores fuera de los límites de cada forma', async () => {
  const e = env();
  const id = await seedAd(e);
  const bads = [
    screen([id], { forma: 'techo' }),
    screen([id], { distancia: 8.1 }), screen([id], { distancia: -1 }),
    screen([id], { giroY: 46 }), screen([id], { giroY: -46 }), screen([id], { giroX: 31 }), screen([id], { giroX: -31 }),
    screen([id], { ancho: 11 }), // pared: máximo 10
    screen([id], { forma: 'cinta', ancho: 24.1, alto: 1.4 }), screen([id], { forma: 'cinta', alto: 0.4 }),
    screen([id], { forma: 'totem', ancho: 3.1, alto: 0.4 }), screen([id], { forma: 'totem', ancho: 0.9, alto: 0.4 }),
    screen([id], { forma: 'totem', ancho: 1.4, alto: 3.1 }), screen([id], { forma: 'totem', ancho: 1.4, alto: -0.1 }),
    screen([id], { distancia: 'lejos' }),
  ];
  for (const [i, s] of bads.entries()) assert.equal((await putScreens(e, 'hall', [s])).status, 400, `caso ${i}`);
  assert.equal(e.DB.pantallas.size, 0);
  // Estos sí valen: la cinta llega a 24 m y baja a 0,5 m; el tótem puede tocar el suelo.
  assert.equal((await putScreens(e, 'hall', [screen([id], { forma: 'cinta', ancho: 24, alto: 0.5 }), screen([id], { forma: 'totem', ancho: 3, alto: 0 })])).status, 200);
});

test('formas: una fila de antes de la migración (sin columnas nuevas) se lee con los valores por defecto', async () => {
  const e = env();
  const id = await seedAd(e);
  const hoy = new Date().toISOString().slice(0, 10);
  e.DB.pantallas.set('0123456789abcdef', { id: '0123456789abcdef', lugar: 'hall', pared: 'N', tramo: 'cen', corrido: 0, alto: 4, ancho: 6.4, segundos: 7, anuncios: JSON.stringify([id]), encendida: 1 });
  const [p] = await getScreens(e, 'hall');
  assert.deepEqual([p.forma, p.distancia, p.giroY, p.giroX], ['pared', 0, 0, 0]);
  const pub = await (await handlePublicList(new Request('https://canonia.pages.dev/api/anuncios'), e, opts)).json();
  assert.deepEqual([pub.pantallas[0].forma, pub.pantallas[0].distancia, pub.pantallas[0].giroY, pub.pantallas[0].giroX], ['pared', 0, 0, 0]);
  assert.ok(hoy);
});

test('formas: schema.sql y la migración 0002 traen las cuatro columnas', async () => {
  const { readFileSync } = await import('node:fs');
  const schema = readFileSync(new URL('../../functions/schema.sql', import.meta.url), 'utf8');
  const migration = readFileSync(new URL('../../functions/migrations/0002-pantallas-formas.sql', import.meta.url), 'utf8');
  assert.match(schema, /forma TEXT NOT NULL DEFAULT 'pared'/);
  for (const c of ['distancia REAL NOT NULL DEFAULT 0', 'giroY REAL NOT NULL DEFAULT 0', 'giroX REAL NOT NULL DEFAULT 0']) assert.ok(schema.includes(c), c);
  assert.equal((migration.match(/ALTER TABLE pantallas ADD COLUMN/g) ?? []).length, 4);
});

test('grosor de la cinta: por defecto 0,7, se guarda y se devuelve; fuera de 0,5 a 3 se rechaza', async () => {
  const e = env();
  const id = await seedAd(e);
  assert.equal((await putScreens(e, 'hall', [screen([id], { forma: 'cinta', ancho: 12, alto: 1.4 }), screen([id], { forma: 'cinta', ancho: 12, alto: 1.4, grosor: 2.4 })])).status, 200);
  const got = await getScreens(e, 'hall');
  assert.deepEqual(got.map((p) => p.grosor), [0.7, 2.4]);
  const pub = await (await handlePublicList(new Request('https://canonia.pages.dev/api/anuncios'), e, opts)).json();
  assert.deepEqual(pub.pantallas.map((p) => p.grosor), [0.7, 2.4]);
  for (const g of [0.4, 3.1, '1', null]) {
    const r = await putScreens(e, 'hall', [screen([id], { forma: 'cinta', ancho: 12, alto: 1.4, grosor: g })]);
    assert.equal(r.status === 200, g === null ? true : false, String(g));
  }
  assert.equal((await putScreens(e, 'hall', [screen([id], { forma: 'cinta', ancho: 12, alto: 1.4, grosor: 3 }), screen([id], { forma: 'cinta', ancho: 12, alto: 1.4, grosor: 0.5 })])).status, 200);
});

test('grosor: una fila sin la columna se devuelve con 0,7; schema.sql y la migración 0003 la traen', async () => {
  const e = env();
  const id = await seedAd(e);
  e.DB.pantallas.set('0123456789abcdef', { id: '0123456789abcdef', lugar: 'hall', pared: 'N', tramo: 'cen', corrido: 0, alto: 4, ancho: 6.4, segundos: 7, anuncios: JSON.stringify([id]), encendida: 1 });
  assert.equal((await getScreens(e, 'hall'))[0].grosor, 0.7);
  const { readFileSync } = await import('node:fs');
  const schema = readFileSync(new URL('../../functions/schema.sql', import.meta.url), 'utf8');
  const migration = readFileSync(new URL('../../functions/migrations/0003-pantallas-grosor.sql', import.meta.url), 'utf8');
  assert.ok(schema.includes('grosor REAL NOT NULL DEFAULT 0.7'));
  assert.match(migration, /ALTER TABLE pantallas ADD COLUMN grosor REAL NOT NULL DEFAULT 0\.7;/);
});

// Rutas del panel de anuncios (spec 009): pública, de archivos y de administración (Access + origen).
import { guarded } from './admin.js';
import { json } from './ia-core.js';
import {
  PLACES, LIMITS, checkAdFields, checkDuration, checkFile, checkScreens, currentAds, datesInOrder,
  isCurrent, isId, newId, screenShape, todayOf,
} from './anuncios.js';

const MAX_FORM = LIMITS.videoBytes + LIMITS.imagenBytes + 64 * 1024;
const MAX_JSON = 256 * 1024;
const noDb = () => json({ ok: false, errores: ['La base de datos no está conectada.'] }, 503);
const bad = (errores, status = 400) => json({ ok: false, errores }, status);

/** GET /api/anuncios (público, sin datos del jugador). */
export async function handlePublicList(request, env = {}, opts = {}) {
  if (request.method !== 'GET') return json({ ok: false }, 405);
  const empty = { pantallas: [], anuncios: {} };
  try {
    const data = env.DB?.prepare ? await currentAds(env.DB, opts.now ?? Date.now()) : empty;
    return new Response(JSON.stringify(data), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=60' } });
  } catch { return json({ ok: false }, 500); }
}

/** GET /api/anuncios/archivo/<id> y /portada/<id> (público, solo si está vigente). */
export async function handlePublicFile(request, env = {}, kind, id, opts = {}) {
  if (request.method !== 'GET') return json({ ok: false }, 405);
  const notFound = () => new Response('No encontrado', { status: 404, headers: { 'cache-control': 'no-store' } });
  try {
    if ((kind !== 'archivo' && kind !== 'portada') || !isId(id) || !env.DB?.prepare || !env.ANUNCIOS?.get) return notFound();
    const ad = await env.DB.prepare('SELECT * FROM anuncios WHERE id = ?').bind(id).first();
    if (!ad || !isCurrent(ad, todayOf(opts.now ?? Date.now()))) return notFound();
    return await serveObject(request, env, ad[kind], 'public, max-age=300', notFound);
  } catch { return notFound(); }
}

/** Tramo pedido según lo que devolvió R2 ({ offset, length } o { suffix }), acotado al tamaño real. */
export function rangeOf(r, size) {
  if (!r || !Number.isFinite(size)) return null;
  if (typeof r.suffix === 'number') { const length = Math.min(Math.max(r.suffix, 0), size); return { offset: size - length, length }; }
  const offset = Math.max(Number(r.offset ?? 0), 0);
  const length = Math.min(Number(r.length ?? size - offset), size - offset);
  return { offset, length };
}

/** Sirve un objeto de R2 con su tipo guardado (siempre de la lista permitida), nosniff y Range acotado. */
async function serveObject(request, env, key, cacheControl, notFound) {
  const range = request.headers.get('range');
  const obj = await env.ANUNCIOS.get(key, range ? { range: request.headers } : undefined);
  if (!obj) return notFound();
  const headers = new Headers({
    'content-type': obj.httpMetadata?.contentType ?? 'application/octet-stream',
    'cache-control': cacheControl, 'x-content-type-options': 'nosniff', 'accept-ranges': 'bytes',
  });
  const part = range && obj.size !== undefined ? rangeOf(obj.range, obj.size) : null;
  if (part && !(part.length > 0)) {
    return new Response(null, { status: 416, headers: { 'content-range': `bytes */${obj.size}`, 'cache-control': 'no-store' } });
  }
  let status = 200;
  if (part) {
    headers.set('content-range', `bytes ${part.offset}-${part.offset + part.length - 1}/${obj.size}`);
    headers.set('content-length', String(part.length));
    status = 206;
  } else if (obj.size !== undefined) headers.set('content-length', String(obj.size));
  return new Response(obj.body, { status, headers });
}

const publicRow = (a) => ({ id: a.id, marca: a.marca, tipo: a.tipo, boton: a.boton, enlace: a.enlace ?? null, desde: a.desde, hasta: a.hasta, encendido: a.encendido === 1,
  archivo: `/api/anuncios/archivo/${a.id}`, portada: `/api/anuncios/portada/${a.id}` });

async function createAd(request, env) {
  if (!env.ANUNCIOS?.put) return bad(['El almacén de archivos no está conectado.'], 503);
  if (Number(request.headers.get('content-length') ?? 0) > MAX_FORM) return bad(['El envío es demasiado grande.'], 413);
  let form;
  try { form = await request.formData(); } catch { return bad(['El envío no tiene el formato esperado.']); }
  const tipo = String(form.get('tipo') ?? '');
  if (tipo !== 'imagen' && tipo !== 'video') return bad(['El tipo debe ser imagen o video.']);
  const fields = checkAdFields(Object.fromEntries(['marca', 'boton', 'enlace', 'desde', 'hasta', 'encendido'].map((k) => [k, form.get(k)])));
  const errores = [...fields.errores];
  if (!errores.length && !datesInOrder(fields.valores.desde, fields.valores.hasta)) errores.push('La fecha de inicio no puede ser después de la de fin.');
  if (tipo === 'video') { const d = checkDuration(form.get('duracion')); if (!d.ok) errores.push(d.error); }
  const archivo = await checkFile(form.get('archivo'), tipo, tipo === 'video' ? 'el video' : 'la imagen');
  if (!archivo.ok) errores.push(archivo.error);
  const portada = await checkFile(form.get('portada'), 'imagen', 'la portada');
  if (!portada.ok) errores.push(portada.error);
  if (errores.length) return bad(errores);

  const id = newId();
  const keys = { archivo: `${id}/archivo`, portada: `${id}/portada` };
  const v = fields.valores;
  await env.ANUNCIOS.put(keys.archivo, archivo.bytes, { httpMetadata: { contentType: archivo.type } });
  try {
    await env.ANUNCIOS.put(keys.portada, portada.bytes, { httpMetadata: { contentType: portada.type } });
    await env.DB.prepare('INSERT INTO anuncios (id, marca, tipo, archivo, portada, boton, enlace, desde, hasta, encendido) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(id, v.marca, tipo, keys.archivo, keys.portada, v.boton, v.enlace, v.desde, v.hasta, v.encendido).run();
  } catch (e) {
    await env.ANUNCIOS.delete([keys.archivo, keys.portada]).catch(() => {});
    throw e;
  }
  return json({ ok: true, anuncio: publicRow({ id, marca: v.marca, tipo, boton: v.boton, enlace: v.enlace, desde: v.desde, hasta: v.hasta, encendido: v.encendido }) }, 201);
}

async function editAd(request, env, id) {
  if (!isId(id)) return bad(['Falta el anuncio.']);
  const current = await env.DB.prepare('SELECT * FROM anuncios WHERE id = ?').bind(id).first();
  if (!current) return json({ ok: false, errores: ['Ese anuncio no existe.'] }, 404);
  const raw = await request.text();
  if (raw.length > MAX_JSON) return bad(['El envío es demasiado grande.']);
  let body;
  try { body = JSON.parse(raw); } catch { return bad(['El envío no tiene el formato esperado.']); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return bad(['El envío no tiene el formato esperado.']);
  const fields = checkAdFields(body, { partial: true });
  const errores = [...fields.errores];
  const next = { ...current, ...fields.valores };
  if (!errores.length && !datesInOrder(next.desde, next.hasta)) errores.push('La fecha de inicio no puede ser después de la de fin.');
  if (errores.length) return bad(errores);
  await env.DB.prepare('UPDATE anuncios SET marca = ?, boton = ?, enlace = ?, desde = ?, hasta = ?, encendido = ? WHERE id = ?')
    .bind(next.marca, next.boton, next.enlace ?? null, next.desde, next.hasta, next.encendido, id).run();
  return json({ ok: true, anuncio: publicRow(next) });
}

async function deleteAd(env, id) {
  if (!isId(id)) return bad(['Falta el anuncio.']);
  const ad = await env.DB.prepare('SELECT * FROM anuncios WHERE id = ?').bind(id).first();
  if (!ad) return json({ ok: false, errores: ['Ese anuncio no existe.'] }, 404);
  if (env.ANUNCIOS?.delete) await env.ANUNCIOS.delete([ad.archivo, ad.portada]);
  await env.DB.prepare('DELETE FROM anuncios WHERE id = ?').bind(id).run();
  return json({ ok: true });
}

/** GET /api/admin/anuncios?id=<id>&archivo=portada|archivo: sirve el archivo de cualquier anuncio (vigente o no). */
async function adminFile(request, env, id, kind) {
  const notFound = () => new Response('No encontrado', { status: 404, headers: { 'cache-control': 'no-store' } });
  if ((kind !== 'archivo' && kind !== 'portada') || !isId(id) || !env.ANUNCIOS?.get) return notFound();
  const ad = await env.DB.prepare('SELECT * FROM anuncios WHERE id = ?').bind(id).first();
  if (!ad) return notFound();
  return serveObject(request, env, ad[kind], 'private, no-store', notFound);
}

/** GET, POST (multipart), PUT ?id= y DELETE ?id= en /api/admin/anuncios */
export function handleAdminAds(request, env = {}, opts = {}) {
  return guarded(request, env, opts, ['GET', 'POST', 'PUT', 'DELETE'], async () => {
    if (!env.DB?.prepare) return noDb();
    const id = new URL(request.url).searchParams.get('id');
    if (request.method === 'GET') {
      const kind = new URL(request.url).searchParams.get('archivo');
      if (kind !== null) return adminFile(request, env, id, kind);
      const rows = (await env.DB.prepare('SELECT * FROM anuncios ORDER BY desde DESC').bind().all()).results ?? [];
      return json({ anuncios: rows.map(publicRow) });
    }
    if (request.method === 'POST') return createAd(request, env);
    if (request.method === 'PUT') return editAd(request, env, id);
    return deleteAd(env, id);
  }, ['application/json', 'multipart/form-data']);
}

const screenOut = (s) => {
  let anuncios; try { anuncios = JSON.parse(s.anuncios); } catch { anuncios = []; }
  return { id: s.id, lugar: s.lugar, ...screenShape(s), anuncios, encendida: s.encendida === 1 };
};

/** GET y PUT /api/admin/pantallas?lugar= */
export function handleAdminScreens(request, env = {}, opts = {}) {
  return guarded(request, env, opts, ['GET', 'PUT'], async () => {
    if (!env.DB?.prepare) return noDb();
    const lugar = new URL(request.url).searchParams.get('lugar');
    if (!PLACES.includes(lugar)) return bad(['Ese lugar no existe.']);
    if (request.method === 'GET') {
      const rows = (await env.DB.prepare('SELECT * FROM pantallas WHERE lugar = ?').bind(lugar).all()).results ?? [];
      return json({ lugar, pantallas: rows.map(screenOut) });
    }
    const raw = await request.text();
    if (raw.length > MAX_JSON) return bad(['El envío es demasiado grande.']);
    let body;
    try { body = JSON.parse(raw); } catch { return bad(['El envío no tiene el formato esperado.']); }
    const known = new Set(((await env.DB.prepare('SELECT id FROM anuncios').bind().all()).results ?? []).map((a) => a.id));
    const checked = checkScreens(lugar, body?.pantallas, known);
    if (!checked.ok) return bad(checked.errores);
    const insert = env.DB.prepare('INSERT INTO pantallas (id, lugar, forma, pared, tramo, corrido, alto, ancho, grosor, distancia, giroY, giroX, segundos, anuncios, encendida) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    await env.DB.batch([
      env.DB.prepare('DELETE FROM pantallas WHERE lugar = ?').bind(lugar),
      ...checked.pantallas.map((s) => insert.bind(s.id, s.lugar, s.forma, s.pared, s.tramo, s.corrido, s.alto, s.ancho, s.grosor, s.distancia, s.giroY, s.giroX, s.segundos, JSON.stringify(s.anuncios), s.encendida)),
    ]);
    return json({ ok: true, pantallas: checked.pantallas.map((s) => screenOut({ ...s, anuncios: JSON.stringify(s.anuncios) })) });
  });
}

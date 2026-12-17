// Lógica del servidor de IA (008), en funciones puras que reciben `env` y un `fetch` inyectable.
// - Solo acepta las operaciones del juego, con datos de forma y tamaño acotados; nunca texto libre.
// - Arma la instrucción con el mismo código del juego (src/adapters/ai/prompts.js); el texto de la tarea sale
//   de la lista blanca por id (src/content/ai-instructions.js), nunca del navegador.
// - Prueba los modelos de `env.MODELOS` en orden hasta que uno devuelva algo que pasa la validación.
// - Cuenta usos en D1 sin guardar ningún texto (FR-007).

import { OPERATIONS } from '../../src/adapters/ai/operations.js';
import { configOf, isConfigured } from './config.js';
import { hasValidShape, MAX_BODY_BYTES } from './shape.js';
import { trustedData } from './trusted.js';
import { askModel } from './openrouter.js';
import { effectiveEnv } from './ajustes.js';
import { bump, dayOf, digest, purgeOld, readCount } from './uso.js';

const STATUS = { ok: 200, rejected: 400, forbidden: 403, tooLarge: 413, busy: 429, failed: 502, unavailable: 503, method: 405 };
const PLAYER_ID = /^[A-Za-z0-9_-]{8,64}$/;

export function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

// Cada fallo se anota (sin datos del jugador) para poder ver desde el registro en vivo por qué no llegó una respuesta.
const fail = (motivo, status = STATUS[motivo]) => { console.log(JSON.stringify({ evento: 'ia_fallo', motivo, estado: status })); return json({ ok: false, motivo }, status); };

/**
 * Lo que se devuelve al navegador: solo lo que la validación aceptó, vuelto a escribir como JSON.
 * Así el texto suelto de la IA (lo que haya fuera o alrededor del JSON) nunca sale del servidor (FR-002).
 */
export const PACK = Object.freeze({
  proposeOptions: (r) => r.options,
  commentOnAnswer: (r) => ({ comment: r.comment }),
  recommend: (r) => ({ index: r.index, reason: r.reason }),
  explainRecommendation: (r) => ({ reason: r.reason }),
  explainOther: (r) => ({ fields: r.sheet.fields, examples: r.sheet.examples }),
  proposeZoneItems: (r) => r.items,
  reviewWorld: (r) => ({ solid: r.solid, observations: r.observations, deduced: r.deduced }),
});

/** Lee la respuesta de la IA y devuelve su versión limpia en texto, o null si no sirve. */
export function packAnswer(operacion, text, datos) {
  try {
    const spec = OPERATIONS[operacion];
    const first = spec.read(text, datos);
    if (first?.ok !== true) return null;
    const packed = JSON.stringify(PACK[operacion](first));
    return spec.read(packed, datos)?.ok === true ? packed : null;
  } catch {
    return null;
  }
}

/** Clave de red para el tope: IPv4 entera; IPv6 por su bloque /64 (una casa o servidor tiene millones de IPv6). */
export function networkOf(ip) {
  const value = String(ip ?? '').trim().toLowerCase();
  if (!value.includes(':')) return value || 'sin-red';
  const [head, tail = ''] = value.split('::');
  const left = head ? head.split(':') : [];
  const right = value.includes('::') && tail ? tail.split(':') : [];
  const missing = Math.max(0, 8 - left.length - right.length);
  const full = value.includes('::') ? [...left, ...Array(missing).fill('0'), ...right] : left;
  return `${full.slice(0, 4).map((g) => (g.replace(/^0+/, '') || '0')).join(':')}::/64`;
}

/** ¿El pedido viene del propio sitio del juego? */
export function isSameOrigin(request, extraOrigins = []) {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  let own;
  try { own = new URL(request.url).origin; } catch { return false; }
  return origin === own || extraOrigins.includes(origin);
}

/** Atiende `POST /api/ia`. Nunca lanza: todo fallo vuelve como respuesta con `motivo`. */
export async function handleAiRequest(request, baseEnv = {}, { fetchFn = globalThis.fetch, now = Date.now() } = {}) {
  try {
    if (request.method !== 'POST') return fail('method', STATUS.method);
    const env = await effectiveEnv(baseEnv, now);
    const config = configOf(env);
    if (!isSameOrigin(request, config.extraOrigins)) return fail('rejected', STATUS.forbidden);

    const declared = Number(request.headers.get('content-length'));
    if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) return fail('rejected', STATUS.tooLarge);
    const raw = await request.text();
    if (new TextEncoder().encode(raw).length > MAX_BODY_BYTES) return fail('rejected', STATUS.tooLarge);

    let body;
    try { body = JSON.parse(raw); } catch { return fail('rejected'); }
    if (body === null || typeof body !== 'object' || Array.isArray(body)) return fail('rejected');
    const { operacion, datos, nueva, jugador } = body;
    if (typeof operacion !== 'string' || !Object.hasOwn(OPERATIONS, operacion)) return fail('rejected');
    if (typeof jugador !== 'string' || !PLAYER_ID.test(jugador)) return fail('rejected');
    if (nueva !== undefined && typeof nueva !== 'boolean') return fail('rejected');
    if (!hasValidShape(operacion, datos)) return fail('rejected');

    // La instrucción y las opciones fijas salen de la lista blanca del servidor; id desconocido, se rechaza.
    const trusted = trustedData(operacion, datos);
    if (trusted === null) return fail('rejected');

    const spec = OPERATIONS[operacion];
    let prompt;
    try { prompt = spec.build(trusted); } catch { return fail('rejected'); }

    if (!isConfigured(env)) return fail('unavailable');
    const db = env.DB;
    const day = dayOf(now);
    const salt = String(env.SAL ?? '');
    const playerKey = await digest(jugador, day, salt);
    const netKey = await digest(networkOf(request.headers.get('cf-connecting-ip')), day, salt);

    if ((await readCount(db, day, 'total')) >= config.topeTotal) return fail('unavailable');
    if ((await readCount(db, day, 'jugador', playerKey)) >= config.topeJugador
      || (await readCount(db, day, 'red', netKey)) >= config.topeRed) return fail('busy');

    await purgeOld(db, day);
    await bump(db, day, 'jugador', playerKey);
    await bump(db, day, 'red', netKey);
    await bump(db, day, 'operacion', operacion);

    let busy = false;
    for (const model of config.models.slice(0, config.maxIntentos)) {
      if ((await readCount(db, day, 'total')) >= config.topeTotal) { busy = true; break; }
      await bump(db, day, 'total');
      const answer = await askModel({ env, fetchFn, model, prompt, timeoutMs: config.esperaModeloMs });
      if (!answer.ok) { busy = busy || answer.busy; continue; }
      const packed = packAnswer(operacion, answer.text, trusted);
      if (packed !== null) {
        await bump(db, day, 'resultado', 'ok');
        await bump(db, day, 'op_ok', operacion);
        return json({ ok: true, texto: packed });
      }
      busy = false;
    }
    const motivo = busy ? 'busy' : 'failed';
    await bump(db, day, 'resultado', motivo);
    await bump(db, day, 'op_fallo', operacion);
    return fail(motivo);
  } catch (error) {
    console.log(JSON.stringify({ evento: 'ia_excepcion', nombre: String(error?.name ?? ''), mensaje: String(error?.message ?? '').slice(0, 120) }));
    return fail('failed');
  }
}

/** Atiende `GET /api/ia/estado`: ¿hay IA disponible hoy? Sin datos del jugador. */
export async function handleStatusRequest(_request, baseEnv = {}, { now = Date.now() } = {}) {
  try {
    const env = await effectiveEnv(baseEnv, now);
    if (!isConfigured(env)) return json({ disponible: false });
    const { topeTotal } = configOf(env);
    const used = await readCount(env.DB, dayOf(now), 'total');
    return json({ disponible: used < topeTotal });
  } catch {
    return json({ disponible: false });
  }
}

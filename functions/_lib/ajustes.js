// Ajustes de la IA guardados en D1 (D108, FR-012/FR-014): lista de modelos y topes.
// Sin fila guardada (o si D1 falla) se usan las variables de wrangler.toml. Caché corta en memoria.

import { configOf, modelsOf } from './config.js';

const KEY = 'ia';
const CACHE_MS = 30_000;
const cache = new WeakMap(); // db -> { at, value }

const MODEL_ID = /^[a-z0-9][a-z0-9._-]*\/[a-z0-9][a-z0-9._:-]*$/i;
const LIMITS = Object.freeze({ topeJugador: [1, 1000], topeRed: [1, 5000], topeTotal: [1, 1000] });
const LABELS = { topeJugador: 'El tope por jugador', topeRed: 'El tope por conexión', topeTotal: 'El tope total diario' };

/** Valores actuales de wrangler.toml, con la forma de los ajustes. */
export function defaultsOf(env = {}) {
  const c = configOf(env);
  return { modelos: modelsOf(env), topeJugador: c.topeJugador, topeRed: c.topeRed, topeTotal: c.topeTotal };
}

/** Valida lo que manda el panel. Devuelve { ok, ajustes } o { ok: false, errores } en español. */
export function validateSettings(input) {
  const errores = [];
  if (input === null || typeof input !== 'object' || Array.isArray(input)) return { ok: false, errores: ['Los ajustes no tienen el formato esperado.'] };
  const { modelos } = input;
  let list = [];
  if (!Array.isArray(modelos)) errores.push('La lista de modelos debe ser una lista.');
  else {
    list = modelos.map((m) => (typeof m === 'string' ? m.trim() : m));
    if (list.length < 1 || list.length > 10) errores.push('Debe haber entre 1 y 10 modelos.');
    for (const m of list) {
      if (typeof m !== 'string' || m.length > 120 || !MODEL_ID.test(m)) errores.push(`"${typeof m === 'string' ? m.slice(0, 60) : '?'}" no tiene la forma de un modelo (proveedor/nombre).`);
    }
    if (new Set(list).size !== list.length) errores.push('Hay modelos repetidos.');
  }
  const ajustes = { modelos: list };
  for (const [name, [min, max]] of Object.entries(LIMITS)) {
    const v = input[name];
    if (!Number.isInteger(v) || v < min || v > max) errores.push(`${LABELS[name]} debe ser un número entero entre ${min} y ${max}.`);
    ajustes[name] = v;
  }
  return errores.length ? { ok: false, errores } : { ok: true, ajustes };
}

async function readStored(db) {
  const row = await db.prepare('SELECT valor FROM ajustes WHERE clave = ?').bind(KEY).first();
  if (!row?.valor) return null;
  const checked = validateSettings(JSON.parse(row.valor));
  return checked.ok ? checked.ajustes : null;
}

/** Ajustes guardados (o null), con caché de 30 s. Nunca lanza. */
export async function storedSettings(env = {}, now = Date.now()) {
  const db = env.DB;
  if (!db?.prepare) return null;
  const hit = cache.get(db);
  if (hit && now - hit.at < CACHE_MS && now >= hit.at) return hit.value;
  let value = null;
  try { value = await readStored(db); } catch { return hit?.value ?? null; }
  cache.set(db, { at: now, value });
  return value;
}

/** Ajustes en vigor: los de D1 si existen, si no los de `env`. */
export async function currentSettings(env = {}, now = Date.now()) {
  const stored = await storedSettings(env, now);
  return stored ? { ajustes: stored, porDefecto: false } : { ajustes: defaultsOf(env), porDefecto: true };
}

/** Copia de `env` con los ajustes de D1 encima de las variables, para el resto del servidor. */
export async function effectiveEnv(env = {}, now = Date.now()) {
  const stored = await storedSettings(env, now);
  if (!stored) return env;
  return {
    ...env,
    MODELOS: stored.modelos.join(','),
    TOPE_JUGADOR: String(stored.topeJugador),
    TOPE_RED: String(stored.topeRed),
    TOPE_TOTAL: String(stored.topeTotal),
  };
}

/** Guarda ya validados y vacía la caché para que el cambio rija en el siguiente pedido. */
export async function saveSettings(env, ajustes) {
  await env.DB.prepare('INSERT INTO ajustes (clave, valor) VALUES (?, ?) ON CONFLICT (clave) DO UPDATE SET valor = excluded.valor')
    .bind(KEY, JSON.stringify(ajustes)).run();
  cache.delete(env.DB);
}

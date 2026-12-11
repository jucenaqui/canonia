// API de administración (/api/admin/*), protegida con Cloudflare Access (FR-012 a FR-014, D108).
// Sin datos de jugadores: solo ajustes y contadores agregados.

import { OPERATIONS } from '../../src/adapters/ai/operations.js';
import { hasAccess } from './access.js';
import { currentSettings, saveSettings, validateSettings } from './ajustes.js';
import { json } from './ia-core.js';
import { dayOf, readCount } from './uso.js';

const MAX_BODY = 8 * 1024;
const denied = () => json({ ok: false }, 403);

/**
 * Defensa contra pedidos desde otro sitio (CSRF) en los cambios: la cookie de Access va con SameSite=None
 * por defecto, así que un PUT solo se acepta con cuerpo JSON y desde la misma página (Origin y
 * Sec-Fetch-Site, si el navegador los manda, deben ser del mismo origen).
 */
export function isSameOriginWrite(request, types = ['application/json']) {
  const type = String(request.headers.get('content-type') ?? '').toLowerCase();
  if (request.method !== 'DELETE' && !types.some((t) => type.startsWith(t))) return false;
  const site = request.headers.get('sec-fetch-site');
  if (site !== null && site !== 'same-origin') return false;
  const origin = request.headers.get('origin');
  if (origin !== null && origin !== new URL(request.url).origin) return false;
  return true;
}

export async function guarded(request, env, opts, methods, run, writeTypes) {
  if (!(await hasAccess(request, env, opts))) return denied();
  if (!methods.includes(request.method)) return json({ ok: false }, 405);
  if (request.method !== 'GET' && !isSameOriginWrite(request, writeTypes)) return denied();
  try { return await run(); } catch { return json({ ok: false }, 500); }
}

/** GET y PUT /api/admin/ajustes-ia */
export function handleSettingsRequest(request, env = {}, opts = {}) {
  return guarded(request, env, opts, ['GET', 'PUT'], async () => {
    if (!env.DB?.prepare) return json({ ok: false, errores: ['La base de datos no está conectada.'] }, 503);
    const now = opts.now ?? Date.now();
    if (request.method === 'GET') {
      const { ajustes, porDefecto } = await currentSettings(env, now);
      return json({ ...ajustes, porDefecto });
    }
    const raw = await request.text();
    if (new TextEncoder().encode(raw).length > MAX_BODY) return json({ ok: false, errores: ['El envío es demasiado grande.'] }, 400);
    let body;
    try { body = JSON.parse(raw); } catch { return json({ ok: false, errores: ['Los ajustes no tienen el formato esperado.'] }, 400); }
    const checked = validateSettings(body);
    if (!checked.ok) return json({ ok: false, errores: checked.errores }, 400);
    await saveSettings(env, checked.ajustes);
    return json({ ok: true, ajustes: checked.ajustes });
  });
}

/** GET /api/admin/uso-hoy */
export function handleUsageRequest(request, env = {}, opts = {}) {
  return guarded(request, env, opts, ['GET'], async () => {
    if (!env.DB?.prepare) return json({ ok: false }, 503);
    const now = opts.now ?? Date.now();
    const day = dayOf(now);
    const { ajustes } = await currentSettings(env, now);
    const porOperacion = {};
    for (const op of Object.keys(OPERATIONS)) {
      porOperacion[op] = { ok: await readCount(env.DB, day, 'op_ok', op), fallos: await readCount(env.DB, day, 'op_fallo', op) };
    }
    return json({ fecha: day, total: await readCount(env.DB, day, 'total'), tope: ajustes.topeTotal, porOperacion });
  });
}

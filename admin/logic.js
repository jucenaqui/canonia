// Lógica pura de la página "Ajustes de IA" (S026). Sin DOM: se prueba aparte.

export const MAX_MODELOS = 10;
export const MODEL_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._\-]*\/[A-Za-z0-9][A-Za-z0-9._\-:]*$/;

export function isFree(id) { return typeof id === 'string' && id.endsWith(':free'); }

/** Mueve un elemento (delta -1 sube, +1 baja). Devuelve una lista nueva. */
export function moveItem(list, index, delta) {
  const to = index + delta;
  if (index < 0 || index >= list.length || to < 0 || to >= list.length) return [...list];
  const out = [...list];
  [out[index], out[to]] = [out[to], out[index]];
  return out;
}

export function removeItem(list, index) {
  return list.filter((_, i) => i !== index);
}

/** Añade un id. Devuelve { list, error?, warning? }. */
export function addModel(list, rawId) {
  const id = String(rawId ?? '').trim();
  if (!id) return { list, error: 'Escribe el identificador de la IA.' };
  if (!MODEL_ID_RE.test(id)) return { list, error: 'Ese identificador no parece válido. Mira el ejemplo de abajo.' };
  if (list.includes(id)) return { list, error: 'Esa IA ya está en la lista.' };
  if (list.length >= MAX_MODELOS) return { list, error: `Como máximo ${MAX_MODELOS} IA en la lista.` };
  return { list: [...list, id], warning: isFree(id) ? undefined : 'Esta IA es de pago: cada uso gasta créditos de OpenRouter (con el tope mensual de tu clave).' };
}

/** Valida los ajustes antes de enviarlos. Devuelve una lista de errores (vacía si todo bien). */
export function validateSettings({ modelos, topeJugador, topeRed, topeTotal }) {
  const errors = [];
  if (!Array.isArray(modelos) || modelos.length === 0) errors.push('La lista de IA no puede quedar vacía.');
  const topes = [['por jugador', topeJugador], ['por conexión', topeRed], ['totales', topeTotal]];
  for (const [name, v] of topes) {
    if (!Number.isInteger(v) || v < 1) errors.push(`El tope de usos ${name} debe ser un número entero mayor que 0.`);
  }
  return errors;
}

/** Convierte el texto de un campo en entero, o NaN si no es un entero limpio. */
export function parseTope(text) {
  const s = String(text ?? '').trim();
  return /^\d+$/.test(s) ? Number(s) : NaN;
}

/** Compara con los valores por defecto del servidor. */
export function usesDefaults(current, porDefecto) {
  if (!porDefecto) return false;
  return current.topeJugador === porDefecto.topeJugador && current.topeRed === porDefecto.topeRed
    && current.topeTotal === porDefecto.topeTotal
    && current.modelos.length === porDefecto.modelos.length
    && current.modelos.every((m, i) => m === porDefecto.modelos[i]);
}

/** Porcentaje 0..100 de la barra de uso. */
export function usagePercent(total, tope) {
  if (!Number.isFinite(total) || !Number.isFinite(tope) || tope <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((total / tope) * 100)));
}

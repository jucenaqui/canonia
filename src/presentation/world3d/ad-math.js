// Lógica pura de las pantallas de anuncio (sin three.js ni DOM): qué anuncios rotan y cuál toca.

export const AD_IDS = ['nubo', 'lumen', 'aro', 'pulso'];

/** Ids de anuncios para una pantalla: ids o posiciones, sin repetir; sin lista válida, los dos primeros. */
export function pickAdIds(list) {
  const fallback = AD_IDS.slice(0, 2);
  if (!Array.isArray(list) || !list.length) return fallback;
  const chosen = [];
  for (const k of list) {
    const id = typeof k === 'number' ? AD_IDS[k] : AD_IDS.find((x) => x === k);
    if (id && !chosen.includes(id)) chosen.push(id);
  }
  return chosen.length ? chosen : fallback;
}

/** Qué anuncio toca y cuánto va del fundido (0 a 1) en el segundo `time`; con un solo anuncio no hay fundido. */
export function adSlot(time, count, seconds = 7, fade = 0.9) {
  const total = seconds * count;
  const cycle = ((time % total) + total) % total;
  const idx = Math.floor(cycle / seconds); const local = cycle - idx * seconds;
  const k = count > 1 && local > seconds - fade ? (local - (seconds - fade)) / fade : 0;
  return { idx, next: (idx + 1) % count, k };
}

/**
 * Enlace del anunciante: solo https, o http en localhost (sin usuario ni clave). Devuelve la dirección tal cual o null si no sirve.
 * No se le añade nada (sin parámetros de rastreo, D65).
 */
export function safeAdUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  try {
    const url = new URL(value.trim());
    // Solo https; http únicamente en la máquina local (para probar sin certificado).
    const local = url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    if ((url.protocol !== 'https:' && !local) || url.username || url.password || !url.hostname) return null;
    return url.href;
  } catch { return null; }
}

/** Nombre del sitio de un enlace (para decir adónde se va), o null. */
export function adHost(value) {
  const href = safeAdUrl(value);
  return href ? new URL(href).hostname : null;
}

/** Ancho de cada anuncio en la cinta: su 16:9 a lo alto de la franja de 0,7 m. */
export const STRIP_TILE_W = 0.7 * (16 / 9);

/**
 * Qué anuncio queda bajo el punto `x` (local, desde el centro de la franja) con la franja desplazada `scroll` metros.
 * La franja avanza hacia +x: lo que se ve en `x` salió antes del inicio.
 */
export function stripAdIndex(x, length, scroll, count, tile = STRIP_TILE_W) {
  if (!count) return -1;
  const along = x + length / 2 - scroll;
  return ((Math.floor(along / tile) % count) + count) % count;
}

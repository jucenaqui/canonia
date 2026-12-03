// Interruptor de la maqueta de publicidad (D93): `?anuncio=1`. Lógica pura, sin three.js ni DOM.

/** @param {string | null | undefined} search Cadena de consulta de la URL (p. ej. location.search). */
export function adScreenEnabled(search) {
  try { return new URLSearchParams(String(search ?? '')).get('anuncio') === '1'; } catch { return false; }
}

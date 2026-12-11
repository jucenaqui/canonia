// Anuncios del servidor (spec 009): pide la lista pública a la propia dirección de la página, sin datos del jugador (D65).
// Nunca lanza: cualquier fallo, tardanza o lista vacía deja el juego sin pantallas.

export const ADS_ENDPOINT = '/api/anuncios';
export const ADS_TIMEOUT_MS = 5000;

const empty = () => ({ pantallas: [], anuncios: {} });

/** Deja solo lo que el juego sabe dibujar; lo demás se descarta. */
function clean(body) {
  if (!body || !Array.isArray(body.pantallas) || !body.anuncios || typeof body.anuncios !== 'object') return empty();
  const pantallas = body.pantallas.filter((p) => p && typeof p.id === 'string' && typeof p.lugar === 'string' && Array.isArray(p.anuncios));
  return pantallas.length ? { pantallas, anuncios: body.anuncios } : empty();
}

/**
 * @param {{ fetchFn?: typeof fetch, endpoint?: string, timeoutMs?: number, insideClaude?: boolean }} [deps]
 * @returns {import('../../application/ports.js').AdsPort}
 */
export function createServerAdsAdapter({ fetchFn = globalThis.fetch?.bind(globalThis), endpoint = ADS_ENDPOINT, timeoutMs = ADS_TIMEOUT_MS, insideClaude = false } = {}) {
  return {
    async listar() {
      if (insideClaude || typeof fetchFn !== 'function') return empty();
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const response = await fetchFn(endpoint, { method: 'GET', signal: controller.signal });
        if (!response?.ok) return empty();
        return clean(await response.json());
      } catch {
        return empty();
      } finally {
        clearTimeout(timer);
      }
    },
  };
}

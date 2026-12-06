// Ajustes del servidor leídos de las variables de Cloudflare, con valores por defecto.

export const DEFAULTS = Object.freeze({
  topeJugador: 60,   // usos por jugador al día
  topeRed: 120,      // usos por conexión al día
  topeTotal: 950,    // usos de todos al día (95 % del límite de 1.000)
  maxIntentos: 3,    // modelos distintos que se prueban por pedido
  esperaModeloMs: 12000,
});

function number(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

/**
 * Lista de modelos de `env.MODELOS` (separados por comas), sin vacíos ni repetidos. Solo se aceptan los
 * gratuitos (terminan en ":free", FR-004): uno de pago escrito por error se ignora y no gasta créditos.
 */
export function modelsOf(env) {
  return [...new Set(String(env?.MODELOS ?? '').split(',').map((m) => m.trim()).filter((m) => m.endsWith(':free')))];
}

export function configOf(env = {}) {
  return {
    topeJugador: number(env.TOPE_JUGADOR, DEFAULTS.topeJugador),
    topeRed: number(env.TOPE_RED, DEFAULTS.topeRed),
    topeTotal: number(env.TOPE_TOTAL, DEFAULTS.topeTotal),
    maxIntentos: Math.max(1, number(env.MAX_INTENTOS, DEFAULTS.maxIntentos)),
    esperaModeloMs: number(env.ESPERA_MODELO_MS, DEFAULTS.esperaModeloMs),
    models: modelsOf(env),
    extraOrigins: String(env.ORIGENES ?? '').split(',').map((o) => o.trim()).filter(Boolean),
  };
}

/**
 * Falta algo para poder atender (clave, sal, modelos o base de contadores). Sin sal no se atiende: el
 * resumen de una dirección IPv4 sin sal se podría revertir probando todas (FR-007).
 */
export function isConfigured(env = {}) {
  return Boolean(env.OPENROUTER_API_KEY) && Boolean(env.SAL) && modelsOf(env).length > 0 && Boolean(env.DB?.prepare);
}

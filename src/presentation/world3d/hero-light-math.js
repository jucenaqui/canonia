// Silueta de luz del protagonista (D88, D90, D92): qué rasgos están encendidos según lo aprobado, y las curvas de
// la celebración. Lógica pura, sin three.js. Diseño: docs/arte/3d/maquetas/evolucion-avatar.html y
// docs/diseno/evolucion-avatar.md, sección 3 (Mundo 1).

/** Qué zona enciende qué rasgo. */
export const TRAIT_OF_ZONE = Object.freeze({
  incomeSource: 'core',
  niche: 'flow',
  audience: 'audience',
  timeAvailable: 'bands',
  goal90Days: 'star',
});
/** Orden en que se encienden los rasgos. */
export const TRAIT_KEYS = Object.freeze(['core', 'flow', 'audience', 'bands', 'star']);
/** Clave de la frase de PIX de cada rasgo (content/world-1/pix-lines.js). */
export const TRAIT_PIX_KEY = Object.freeze(Object.fromEntries(Object.entries(TRAIT_OF_ZONE).map(([zone, key]) => [key, `avatar.trait.${zone}`])));

export const DEFAULT_FLOW_COLOR = 0x19c6e6;
/** Latidos por segundo de los brazaletes según las horas del piso (2, 5 o 10), como la maqueta. */
export const BEAT_OF_FLOOR = Object.freeze({ 2: 1.6, 5: 3.2, 10: 5.6 });
export const DEFAULT_FLOOR = 5;

/** El piso (2, 5 o 10) más cercano a unas horas; en empate, el menor. Sin horas legibles, el de en medio. */
export function nearestFloorOf(hours) {
  const value = Number(hours);
  if (!Number.isFinite(value) || value <= 0) return DEFAULT_FLOOR;
  return [2, 5, 10].reduce((best, floor) => (Math.abs(floor - value) < Math.abs(best - value) ? floor : best), 2);
}

/** Color del puesto de nicho elegido. Lo guardado es "<puesto>/<sub>/<micro>"; con un camino propio, se busca por el nombre del nicho principal. */
export function nicheColorOf(extras, stalls) {
  const list = Array.isArray(stalls) ? stalls : [];
  const stallId = String(extras?.choiceId ?? '').split('/')[0];
  const byId = list.find((s) => s.id === stallId);
  if (byId) return byId.color;
  const main = String(extras?.mainNiche ?? '').trim().toLowerCase();
  const byName = main ? list.find((s) => s.name.toLowerCase() === main || s.short.toLowerCase() === main) : null;
  return byName?.color ?? DEFAULT_FLOW_COLOR;
}

/**
 * Estado de la silueta a partir de lo aprobado.
 * @param {{ pieceOf: (zoneId: string) => { status: string, content: string | null, extras?: Record<string, string> }, worldClosed?: boolean, stalls?: readonly { id: string, short: string, name: string, color: number }[] }} input
 * @returns {{ on: Record<string, boolean>, review: Record<string, boolean>, nicheColor: number, beat: number, full: boolean }}
 */
export function lightStateOf({ pieceOf, worldClosed = false, stalls = [] }) {
  const on = {};
  const review = {};
  for (const [zoneId, key] of Object.entries(TRAIT_OF_ZONE)) {
    const piece = pieceOf(zoneId);
    on[key] = Boolean(piece) && piece.status !== 'pending' && piece.content !== null && piece.content !== undefined;
    review[key] = on[key] && piece.status === 'needsReview';
  }
  const time = pieceOf('timeAvailable');
  const floor = nearestFloorOf(time?.extras?.floor ?? time?.extras?.hoursPerWeek);
  return {
    on, review,
    nicheColor: on.flow ? nicheColorOf(pieceOf('niche')?.extras, stalls) : DEFAULT_FLOW_COLOR,
    beat: BEAT_OF_FLOOR[floor],
    full: Boolean(worldClosed),
  };
}

/**
 * Qué hay que celebrar al pasar de un estado a otro: rasgos que se encienden (con frase de PIX) y el nicho
 * que cambia de color (solo destello). Al cargar la partida no hay estado anterior que comparar: no se llama.
 * @returns {{ key: string, phrase: boolean }[]}
 */
export function newTraits(prev, next) {
  const found = [];
  for (const key of TRAIT_KEYS) {
    if (next.on[key] && !prev.on[key]) found.push({ key, phrase: true });
    else if (key === 'flow' && next.on.flow && prev.on.flow && next.nicheColor !== prev.nicheColor) found.push({ key, phrase: false });
  }
  if (next.full && !prev.full) found.push({ key: 'full', phrase: false });
  return found;
}

export const CELEBRATION_SECONDS = 2.6;
export const POP_SECONDS = 0.9;

/** Crece desde 0 con un pequeño rebote (pasa un poco de 1 y vuelve). Sin movimiento: sube suave hasta 1. */
export function popScale(elapsed, { reduced = false } = {}) {
  if (!(elapsed > 0)) return 0;
  const x = Math.min(1, elapsed / (reduced ? 0.5 : POP_SECONDS));
  if (reduced) return 1 - (1 - x) ** 2;
  const c1 = 1.9; const c3 = c1 + 1;
  return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2;
}

/** Destello del rasgo recién encendido: 1 al empezar y baja a 0 en la celebración. */
export function flashAmount(elapsed) {
  if (!(elapsed >= 0) || elapsed >= CELEBRATION_SECONDS) return 0;
  return (1 - elapsed / CELEBRATION_SECONDS) ** 2;
}

/** Parpadeo suave de un rasgo "por revisar" (D52): entre 0,55 y 1. */
export function reviewBlink(time) {
  return 0.775 + 0.225 * Math.sin(time * 4);
}

/**
 * Una chispa de la ráfaga, en el sistema del avatar (x, y, z en metros desde sus pies). `seed` va de 0 a 1.
 * Sale de alrededor del cuerpo, sube y se abre; `fade` baja a 0 al final.
 */
export function burstSpark(seed, elapsed) {
  const progress = Math.min(1, Math.max(0, elapsed / CELEBRATION_SECONDS));
  const angle = seed * 97.13;
  const radius = 0.22 + 0.28 * ((seed * 13.7) % 1) + 0.25 * progress;
  const speed = 0.35 + 0.5 * ((seed * 7.3) % 1);
  return {
    x: Math.cos(angle + elapsed * 1.6) * radius,
    y: 0.1 + ((seed * 5.1) % 1) * 0.9 + elapsed * speed * 0.55,
    z: Math.sin(angle + elapsed * 1.6) * radius,
    fade: Math.max(0, 1 - progress ** 2),
  };
}

// Tarjeta "Tu influencer" (D127): lógica pura. Cuántas luces hay, qué filas se ven encendidas o apagadas, la frase de PIX
// según el avance y la etiqueta "NUEVO" del botón de la pausa. Sin DOM ni three.js.

import { TRAIT_KEYS, TRAIT_OF_ZONE } from '../world3d/hero-light-math.js';

/** Orden de las filas: rasgo → zona que lo enciende. */
export const CARD_TRAITS = Object.freeze(TRAIT_KEYS.map((key) => ({
  key,
  zoneId: Object.keys(TRAIT_OF_ZONE).find((zone) => TRAIT_OF_ZONE[zone] === key),
})));

/** Cuántos rasgos están encendidos (0 a 5). */
export function litCountOf(light) {
  return TRAIT_KEYS.filter((key) => Boolean(light?.on?.[key])).length;
}

/**
 * Una fila por rasgo. `value` es lo que decidió el jugador (texto plano); apagada, `value` es null.
 * @param {{ light: { on: Record<string, boolean> }, pieceOf: (zoneId: string) => ({ content: string | null } | null), texts: { rows: Record<string, { trait: string, zone: string }>, off: string } }} input
 */
export function cardRowsOf({ light, pieceOf, texts }) {
  return CARD_TRAITS.map(({ key, zoneId }) => {
    const names = texts.rows[key];
    const on = Boolean(light?.on?.[key]);
    let value = null;
    if (on) {
      let piece = null;
      try { piece = pieceOf(zoneId); } catch { piece = null; }
      value = piece && piece.content !== null && piece.content !== undefined ? String(piece.content) : null;
    }
    const shown = on && value !== null;
    return {
      key, zoneId, on: shown,
      label: shown ? `${names.trait} · ${names.zone}` : `${names.trait} · ${texts.off}`,
      value: shown ? value : null,
    };
  });
}

/** Frase de PIX según el avance: de 0 a 5 luces, y la del mundo cerrado. */
export function pixLineOf({ lit, closed = false, texts }) {
  if (closed) return texts.pixClosed;
  const count = Math.max(0, Math.min(TRAIT_KEYS.length, Math.floor(Number(lit) || 0)));
  return texts.pix[count];
}

/** Qué barritas van encendidas y de qué color: la primera es dorada, las demás celestes, las apagadas grises. */
export function barsOf(lit) {
  const count = Math.max(0, Math.min(TRAIT_KEYS.length, Math.floor(Number(lit) || 0)));
  return TRAIT_KEYS.map((_, index) => (index >= count ? 'off' : index === 0 ? 'gold' : 'cyan'));
}

/** La etiqueta "NUEVO" se ve hasta que el jugador abre la tarjeta por primera vez. */
export function newBadgeVisible(seen) {
  return seen !== true;
}

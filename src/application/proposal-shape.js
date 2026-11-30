// Forma de las propuestas de las zonas con juego propio (007, contrato "Datos que guarda la sesión").
// Comprobación de forma, sin IA: sirve para lo que llega del puerto y para lo que se lee de una partida
// guardada. La aplicación no puede importar el filtro de promesas (está en adapters/): lo guardado ya
// pasó por él y siempre se muestra como texto.

import { GUIDE_KINDS } from './ports.js';

export const PROPOSAL_KINDS = Object.freeze([GUIDE_KINDS.NICHE_PATHS, GUIDE_KINDS.PERSONAS, GUIDE_KINDS.GOALS]);
export const MAX_PROPOSAL_ITEMS = 6;
export const MAX_ITEM_TEXT = 300;
export const MAX_BASIS_TEXT = 500;
const ITEM_ID = /^p[1-6]$/;
const MAX_KEYS = 20;

const isPlain = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

function validValue(value) {
  return value === null || typeof value === 'boolean'
    || (typeof value === 'number' && Number.isFinite(value))
    || (typeof value === 'string' && value.length <= MAX_ITEM_TEXT);
}

/**
 * Copia limpia de una lista de elementos, o null si algún elemento no cumple.
 * @param {unknown} items
 * @param {{ requireId?: boolean }} [options]
 */
export function cleanItems(items, { requireId = false } = {}) {
  if (!Array.isArray(items) || items.length < 1 || items.length > MAX_PROPOSAL_ITEMS) return null;
  const result = [];
  for (const item of items) {
    if (!isPlain(item)) return null;
    const entries = Object.entries(item);
    if (entries.length > MAX_KEYS || !entries.every(([key, value]) => key.length <= 40 && validValue(value))) return null;
    if (requireId && !(typeof item.id === 'string' && ITEM_ID.test(item.id))) return null;
    result.push({ ...item });
  }
  return result;
}

/** Texto plano por clave, con límites: sirve para `input` y para las piezas de `basedOn`. */
function cleanStringMap(value, { maxKeys, strict }) {
  if (!isPlain(value)) return strict ? null : {};
  const result = {};
  const entries = Object.entries(value);
  if (entries.length > maxKeys) return strict ? null : {};
  for (const [key, text] of entries) {
    if (typeof text !== 'string' || key.length === 0 || key.length > 80) {
      if (strict) return null;
      continue;
    }
    if (text.length > MAX_BASIS_TEXT) {
      if (strict) return null;
      result[key] = text.slice(0, MAX_BASIS_TEXT);
      continue;
    }
    const trimmed = text.trim();
    if (trimmed) result[key] = trimmed;
  }
  return result;
}

/** `input` del juego como `{ clave: texto }`: lo que no sea texto se ignora y se recorta a 500. */
export function normalizeInput(input) {
  return cleanStringMap(input, { maxKeys: 8, strict: false });
}

export function sameMap(a, b) {
  const keysA = Object.keys(a ?? {}).sort();
  const keysB = Object.keys(b ?? {}).sort();
  return keysA.length === keysB.length && keysA.every((key, i) => key === keysB[i] && a[key] === b[key]);
}

export function sameBasis(a, b) {
  return Boolean(a && b) && sameMap(a.pieces, b.pieces) && sameMap(a.input, b.input);
}

function readBasis(value) {
  if (!isPlain(value)) return null;
  const pieces = cleanStringMap(value.pieces, { maxKeys: 10, strict: true });
  const input = cleanStringMap(value.input ?? {}, { maxKeys: 8, strict: true });
  return pieces && input ? { pieces, input } : null;
}

/**
 * Lectura tolerante de `world3d.zoneProposals`: nunca lanza. Una zona con forma inválida se
 * descarta sola y las demás se conservan.
 */
export function readProposalsState(saved) {
  const result = {};
  if (!isPlain(saved)) return result;
  for (const [zoneId, entry] of Object.entries(saved)) {
    if (!zoneId || zoneId.length > 80 || !isPlain(entry)) continue;
    if (!PROPOSAL_KINDS.includes(entry.kind)) continue;
    const items = cleanItems(entry.items, { requireId: true });
    const basedOn = readBasis(entry.basedOn);
    if (!items || !basedOn) continue;
    result[zoneId] = { kind: entry.kind, items, basedOn };
  }
  return result;
}

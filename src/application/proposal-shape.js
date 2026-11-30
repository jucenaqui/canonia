// Forma de las propuestas de las zonas con juego propio (007, contrato "Datos que guarda la sesión").
// Comprobación de forma, sin IA: sirve para lo que llega del puerto y para lo que se lee de una partida
// guardada. La aplicación no puede importar el filtro de promesas (está en adapters/): lo guardado ya
// pasó por él y siempre se muestra como texto.

import { GUIDE_KINDS } from './ports.js';

export const PROPOSAL_KINDS = Object.freeze([GUIDE_KINDS.NICHE_BATCH, GUIDE_KINDS.PERSONAS, GUIDE_KINDS.GOALS]);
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
    if (entry.kind === GUIDE_KINDS.NICHE_BATCH) {
      const climb = readNicheClimbState(entry);
      if (climb) result[zoneId] = climb;
      continue;
    }
    const items = cleanItems(entry.items, { requireId: true });
    const basedOn = readBasis(entry.basedOn);
    if (!items || !basedOn) continue;
    result[zoneId] = { kind: entry.kind, items, basedOn };
  }
  return result;
}

// --- Escalada de la especialidad (007, E1, E3) ---------------------------------------------------

const STALL_KEY = /^[A-Za-z][A-Za-z0-9]{0,39}$/;
const SUB_ITEM_ID = /^s([1-9]|1[0-5])$/;
const MICRO_ITEM_ID = /^s([1-9]|1[0-5])m([1-9]|1[0-5])$/;
const MICRO_DECK = /^micro:(s([1-9]|1[0-5]))$/;
const MAX_DECKS = 7;
const MAX_BATCHES = 5;
const MAX_BATCH_IDS = 3;
const COMPETITIONS = ['high', 'medium', 'low', 'unknown'];
const SOURCES = ['ai', 'fallback'];

const text = (value, max, min = 1) => typeof value === 'string' && value.trim().length >= min && value.length <= max;

function readClimbItem(item) {
  if (!isPlain(item)) return null;
  if (!text(item.name, 120) || !text(item.advantage, 140) || !text(item.risk, 140)) return null;
  if (!COMPETITIONS.includes(item.competition) || !SOURCES.includes(item.source) || typeof item.recommended !== 'boolean') return null;
  if (item.publicLabel !== undefined && !text(item.publicLabel, 40, 2)) return null;
  return {
    name: item.name, competition: item.competition, advantage: item.advantage, risk: item.risk,
    ...(item.publicLabel !== undefined ? { publicLabel: item.publicLabel } : {}),
    recommended: item.recommended, source: item.source,
  };
}

/**
 * Lo que se guarda en disco del bloque de la escalada (contrato, "Datos que guarda la sesión"): solo el puesto
 * actual, sin `ownSubs`, sin mazos `micro:own:*` y sin elementos que ningún mazo conservado cite. No lanza.
 * Devuelve una copia superficial nueva o null; la validación estricta la hace `readNicheClimbState`.
 */
function pruneNicheClimb(block) {
  if (!isPlain(block) || !isPlain(block.stalls) || typeof block.current !== 'string') return null;
  const stall = block.stalls[block.current];
  if (!isPlain(stall) || !isPlain(stall.decks) || !isPlain(stall.items)) return null;
  const decks = {};
  const cited = new Set();
  for (const [key, deck] of Object.entries(stall.decks)) {
    if (key.startsWith('micro:own:')) continue;
    decks[key] = deck;
    if (!Array.isArray(deck)) continue;
    for (const batch of deck) if (Array.isArray(batch)) for (const id of batch) cited.add(id);
  }
  const items = {};
  for (const [id, item] of Object.entries(stall.items)) if (cited.has(id)) items[id] = item;
  return { ...block, stalls: { [block.current]: { items, decks } } };
}

/**
 * Lectura tolerante del bloque `world3d.zoneProposals.niche` de la escalada: nunca lanza. Poda lo que no se guarda
 * y comprueba la forma; una forma inválida da `null` (se descarta solo este bloque).
 */
export function readNicheClimbState(saved) {
  try {
    const block = pruneNicheClimb(saved);
    if (!block || block.kind !== GUIDE_KINDS.NICHE_BATCH) return null;
    const basedOn = readBasis(block.basedOn);
    if (!basedOn) return null;
    const { current } = block;
    if (!STALL_KEY.test(current)) return null;
    let ownMain;
    if (block.ownMain !== undefined && block.ownMain !== null) {
      if (!text(block.ownMain, 80, 2)) return null;
      ownMain = block.ownMain;
    }
    if (current === 'other' && ownMain === undefined) return null;

    const stall = block.stalls[current];
    const deckKeys = Object.keys(stall.decks);
    if (deckKeys.length < 1 || deckKeys.length > MAX_DECKS) return null;
    const items = {};
    for (const [id, item] of Object.entries(stall.items)) {
      if (!SUB_ITEM_ID.test(id) && !MICRO_ITEM_ID.test(id)) return null;
      const read = readClimbItem(item);
      if (!read) return null;
      items[id] = read;
    }
    const decks = {};
    for (const [key, deck] of Object.entries(stall.decks)) {
      const micro = MICRO_DECK.exec(key);
      if (key !== 'sub' && !micro) return null;
      if (!Array.isArray(deck) || deck.length < 1 || deck.length > MAX_BATCHES) return null;
      const idPattern = key === 'sub' ? SUB_ITEM_ID : new RegExp(`^${micro[1]}m([1-9]|1[0-5])$`);
      const seen = new Set();
      decks[key] = [];
      for (const batch of deck) {
        if (!Array.isArray(batch) || batch.length < 1 || batch.length > MAX_BATCH_IDS) return null;
        for (const id of batch) {
          if (typeof id !== 'string' || !idPattern.test(id) || !items[id] || seen.has(id)) return null;
          seen.add(id);
        }
        decks[key].push([...batch]);
      }
    }
    return { kind: GUIDE_KINDS.NICHE_BATCH, basedOn, current, ...(ownMain !== undefined ? { ownMain } : {}), stalls: { [current]: { items, decks } } };
  } catch {
    return null;
  }
}

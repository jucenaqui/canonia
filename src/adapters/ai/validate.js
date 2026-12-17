// Validación de las respuestas de la IA (T038). Toda respuesta es no confiable (research R8):
// se comprueba su forma, se limpian caracteres de control y se descarta lo que no cumple
// (002/FR-043). Lo mismo vale para la IA directa y para la respuesta pegada en modo guía.

export const LIMITS = Object.freeze({
  optionText: 300,
  pros: 300,
  risks: 300,
  publicLabel: 40,
  publicLabelMin: 2,
  comment: 600,
  reason: 400,
  maxOptions: 3,
  maxRawOptions: 6,
});

// Controles y caracteres invisibles o que cambian el sentido de lectura (B4).
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F​-‏‪-‮⁦-⁩﻿]/g;

// Lenguaje de promesa: vale para todo texto libre, también el de las metas.
const PROMISE_LANGUAGE_PATTERNS = [
  /garantiz/i,
  /seguro\s+que\s+(ganar|tendr)/i,
  /vas\s+a\s+ganar/i,
  /dinero\s+(f[aá]cil|r[aá]pido)/i,
  /(ganar|ganas|cobrar|cobras|ingresar|ingresas|facturar|facturas)\s+(\S+\s+)?\d[\d.,]*\s*(al|por|cada)\s+mes/i,
];

// Cifras de dinero.
const MONEY_PATTERNS = [
  /[$€]\s*\d/,
  /\d[\d.,]*\s*(k|mil|millones)?\s*(\$|€|usd|eur|d[oó]lares|euros|pesos)(?![a-z])/i,
];

// Número de seguidores: una meta lo lleva por definición (007); el resto de textos, no.
const FOLLOWER_PATTERNS = [/\d[\d.,]*\s*(k|mil|millones)?\s*seguidores/i];

/** true si el texto suena a promesa de ingresos o resultados, o trae cifras de dinero o seguidores (M3). */
export function containsPromise(text) {
  const value = String(text ?? '');
  return [...PROMISE_LANGUAGE_PATTERNS, ...MONEY_PATTERNS, ...FOLLOWER_PATTERNS].some((re) => re.test(value));
}

/**
 * Filtro de los textos libres de una meta (007): lenguaje de promesa y cifras de dinero, pero
 * acepta un número de seguidores, porque la meta lo lleva por definición.
 */
export function containsPromiseLanguage(text) {
  const value = String(text ?? '');
  return [...PROMISE_LANGUAGE_PATTERNS, ...MONEY_PATTERNS].some((re) => re.test(value));
}

/** Texto plano limpio, o null si no es texto, queda vacío o excede el límite. */
export function cleanText(value, max) {
  if (typeof value !== 'string') return null;
  const text = value.replace(CONTROL_CHARS, '').replace(/[ \t]+/g, ' ').trim();
  if (!text || text.length > max) return null;
  return text;
}

/** Como `cleanText`, pero un texto largo se recorta en un límite de palabra en vez de descartarse. */
export function fitText(value, max) {
  const text = cleanText(value, Infinity);
  if (text === null || text.length <= max) return text;
  const space = Math.max(text.lastIndexOf(' ', max), text.lastIndexOf('\n', max));
  const cut = text.slice(0, space >= max / 2 ? space : max)
    .replace(/[\uD800-\uDBFF]$/, '')
    .replace(/[\s,;:(\-–—]+$/, '');
  return cut || null;
}

function normalizeKey(text) {
  return text.toLocaleLowerCase('es').replace(/\s+/g, ' ').trim();
}

function isRecommended(value) {
  return value === true || value === 'true';
}

/**
 * Deja exactamente una recomendada: si la IA marcó varias, la primera marcada; si no marcó ninguna,
 * la primera de la lista. Recibe elementos ya limpios.
 */
function markOneRecommended(items) {
  const chosen = Math.max(items.findIndex((item) => item.recommended), 0);
  return items.map((item, index) => ({ ...item, recommended: index === chosen }));
}

function cleanOption(item, { extrasWanted, fixedByKey }) {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
  let text = fitText(item.text, LIMITS.optionText);
  const pros = fitText(item.pros, LIMITS.pros);
  const risks = fitText(item.risks, LIMITS.risks);
  if (!text || !pros || !risks) return null;
  if (fixedByKey) {
    text = fixedByKey.get(normalizeKey(text)) ?? null;
    if (!text) return null;
  }
  const option = { text, pros, risks, recommended: isRecommended(item.recommended) };
  if (extrasWanted.includes('publicLabel')) {
    const label = fitText(item.extras?.publicLabel ?? item.publicLabel, LIMITS.publicLabel);
    if (!label || label.length < LIMITS.publicLabelMin) return null;
    option.extras = { publicLabel: label };
  }
  return option;
}

/**
 * Valida una lista de opciones (contracts/puertos.md, `proposeOptions`).
 * Quita las inválidas, repetidas o ya mostradas; deja una sola recomendada entre las que
 * quedan, y devuelve como máximo tres, conservando la recomendada.
 * @param {unknown} value
 * @param {{ exclude?: string[], extrasWanted?: string[], fixedChoices?: { values: string[] } | null }} [rules]
 * @returns {{ ok: true, options: object[] } | { ok: false }}
 */
export function validateOptions(value, { exclude = [], extrasWanted = [], fixedChoices = null } = {}) {
  if (!Array.isArray(value) || value.length === 0) return { ok: false };
  const fixedByKey = fixedChoices?.values?.length
    ? new Map(fixedChoices.values.map((v) => [normalizeKey(v), v]))
    : null;
  const seen = new Set(exclude.map(normalizeKey));
  const options = [];
  for (const item of value.slice(0, LIMITS.maxRawOptions)) {
    const option = cleanOption(item, { extrasWanted, fixedByKey });
    if (!option) continue;
    const key = normalizeKey(option.text);
    if (seen.has(key)) continue;
    seen.add(key);
    options.push(option);
  }
  if (options.length === 0) return { ok: false };
  return { ok: true, options: capKeepingRecommended(markOneRecommended(options), LIMITS.maxOptions) };
}

/** Valida la recomendación (`recommend`). */
export function validateRecommendation(value, optionCount) {
  const index = Number.isInteger(value?.index) ? value.index : Number.NaN;
  const reason = cleanText(value?.reason, LIMITS.reason);
  if (!(index >= 0 && index < optionCount) || !reason) return { ok: false };
  return { ok: true, index, reason };
}

/** Valida el comentario a una respuesta escrita (`commentOnAnswer`). Sin comentario es válido. */
export function validateComment(value) {
  if (value?.comment === null || value?.comment === undefined || value?.comment === '') return { ok: true, comment: null };
  const comment = cleanText(value.comment, LIMITS.comment);
  return comment ? { ok: true, comment } : { ok: false };
}

const MAX_FAILED_STARTS = 60;

/** Posición del cierre que empareja con la llave o corchete de `start` (sin mirar dentro de textos), o -1. */
function closingIndex(text, start) {
  let depth = 0;
  let inString = false;
  for (let i = start; i < text.length; i += 1) {
    const char = text[i];
    if (inString) {
      if (char === '\\') i += 1;
      else if (char === '"') inString = false;
    } else if (char === '"') inString = true;
    else if (char === '[' || char === '{') depth += 1;
    else if (char === ']' || char === '}') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

/** Quita las comas que quedan justo antes de un cierre, sin tocar los textos. */
function withoutTrailingCommas(json) {
  return json.replace(/("(?:\\.|[^"\\])*")|,(?=\s*[\]}])/g, (match, string) => string ?? '');
}

/** Todos los bloques JSON legibles de un texto, de izquierda a derecha y sin entrar en los ya leídos. */
function jsonBlocks(text) {
  const blocks = [];
  let failed = 0;
  for (let i = 0; i < text.length && failed < MAX_FAILED_STARTS; i += 1) {
    if (text[i] !== '[' && text[i] !== '{') continue;
    const end = closingIndex(text, i);
    if (end >= 0) {
      try {
        blocks.push(JSON.parse(withoutTrailingCommas(text.slice(i, end + 1))));
        i = end;
        continue;
      } catch { /* no es JSON: se sigue buscando dentro */ }
    }
    failed += 1;
  }
  return blocks;
}

/** Primer valor (el propio no; sus hijos, hasta dos niveles) que es un objeto y cumple `matches`. */
function unwrap(value, matches, depth = 2) {
  if (value === null || typeof value !== 'object' || depth === 0) return null;
  for (const child of Object.values(value)) {
    if (child === null || typeof child !== 'object') continue;
    if (!Array.isArray(child) && matches(child)) return child;
    const found = unwrap(child, matches, depth - 1);
    if (found) return found;
  }
  return null;
}

/** Listas con al menos un objeto que trae un bloque: el propio o las de un envoltorio (`{"paths": [...]}`). */
function objectLists(value, depth = 3) {
  if (value === null || typeof value !== 'object') return [];
  if (Array.isArray(value) && value.some(isObject)) return [value];
  if (depth === 0) return [];
  return Object.values(value).flatMap((child) => objectLists(child, depth - 1));
}

function pickBlock(blocks, kind) {
  if (kind === 'array') {
    const lists = blocks.flatMap((block) => objectLists(block));
    if (lists.length > 0) {
      return lists.reduce((best, list) => (list.filter(isObject).length > best.filter(isObject).length ? list : best));
    }
    return blocks.find(Array.isArray) ?? null;
  }
  return blocks.find(isObject) ?? blocks.flatMap((block) => objectLists(block))[0]?.find(isObject) ?? null;
}

/**
 * Extrae el bloque JSON de una respuesta: tolera texto alrededor, marcas de código, objetos
 * envolventes, comas finales y comillas tipográficas. Devuelve null si no hay un bloque legible.
 * Las comillas tipográficas solo se convierten si el texto tal cual no trae un bloque: dentro de un
 * texto JSON válido son parte de la frase.
 * @param {unknown} text
 * @param {'array'|'object'} kind
 */
export function extractJson(text, kind) {
  if (typeof text !== 'string') return null;
  const plain = text.replace(/```(?:json)?/gi, '');
  const curly = plain.replace(/[“”„‟″]/g, '"');
  const variants = [plain, curly, curly.replace(/[«»]/g, '"').replace(/[‘’‚‛′]/g, "'")];
  let fallback = null;
  for (const variant of variants) {
    const found = pickBlock(jsonBlocks(variant), kind);
    if (found === null) continue;
    // Una lista sin objetos ("[1]" suelto en el texto) solo vale si no hay nada mejor.
    if (kind !== 'array' || found.some(isObject)) return found;
    fallback ??= found;
  }
  return fallback;
}

// --- Tareas de zona (006, T022) ---

export const ZONE_LIMITS = Object.freeze({ sheetField: 300, example: 300, maxExamples: 2 });

/** Valida el porqué de una recomendación: `{ "reason": "..." }`. */
export function validateRecommendReason(value) {
  const source = typeof value?.reason === 'string' ? value : unwrap(value, (v) => typeof v.reason === 'string');
  const reason = requiredText(source?.reason, LIMITS.reason);
  return reason ? { ok: true, reason } : { ok: false };
}

/**
 * Valida la ficha de una opción "Otra": `{ fields: { [fieldId]: texto }, examples: [texto] }`.
 * Descarta campos desconocidos o inválidos (sin inventar nada en su lugar) y exige al menos un campo.
 * @param {unknown} value
 * @param {string[]} fieldIds Ids de los campos que pide la ficha de la fase.
 * @returns {{ ok: true, sheet: { fields: Record<string,string>, examples: string[] } } | { ok: false }}
 */
export function validateOtherSheet(value, fieldIds) {
  if (!isObject(value)) return { ok: false };
  const sheet = isObject(value.fields) ? value : (unwrap(value, (v) => isObject(v.fields)) ?? value);
  const source = isObject(sheet.fields) ? sheet.fields : {};
  const fields = {};
  for (const id of fieldIds) {
    const text = requiredText(source[id], ZONE_LIMITS.sheetField);
    if (text) fields[id] = text;
  }
  if (Object.keys(fields).length === 0) return { ok: false };
  const examples = (Array.isArray(sheet.examples) ? sheet.examples : [])
    .map((example) => requiredText(example, ZONE_LIMITS.example))
    .filter(Boolean)
    .slice(0, ZONE_LIMITS.maxExamples);
  return { ok: true, sheet: { fields, examples } };
}

// --- Propuestas de las zonas con juego propio (007, T005) ---
// Se validan por campos estructurados. El adaptador no conoce el piso ni la fuente aprobados: el
// detector de metas vive en la aplicación (contrato, A10).

// Los límites del nicho son los de la zona 2 (contenido.md 2.4 y `application/zones/niche-rules.js`).
export const ITEM_LIMITS = Object.freeze({
  mainNiche: 80, subNiche: 80, microNiche: 120, advantage: 300, risk: 300,
  name: 60, balloon: 120, personaField: 300, fitReason: 300,
  goalText: 300, incomeLink: 300,
  maxPersonas: 6, minPersonas: 4, maxGoals: 5, minGoals: 3, maxRawItems: 10,
  maxTarget: 1000000, maxDeadlineDays: 365, maxWeeklyPosts: 30,
});

/** Indicadores de una meta (contrato 007). `custom` es el que escribe el jugador; antes se llamaba `other`. */
export const GOAL_INDICATORS = Object.freeze([
  'followers', 'posts', 'sales', 'subscribers', 'custom',
  'portfolioPieces', 'brandPitches', 'deals', 'linkClicks', 'waitlist',
]);

/** Lee como mucho `maxRawItems` elementos: lo que sobra se ignora. */
function rawItems(value) {
  return Array.isArray(value) && value.length > 0 ? value.slice(0, ITEM_LIMITS.maxRawItems) : null;
}

const isObject = (item) => item !== null && typeof item === 'object' && !Array.isArray(item);

/**
 * Texto libre opcional: null si falta o es inválido; `undefined` si trae promesa (el elemento se descarta).
 * La promesa se busca en el texto completo, antes de recortar.
 */
function optionalText(value, max, hasPromise = containsPromise) {
  if (value === undefined || value === null || value === '') return null;
  const text = cleanText(value, Infinity);
  if (text === null) return null;
  return hasPromise(text) ? undefined : fitText(text, max);
}

function requiredText(value, max, hasPromise = containsPromise) {
  return optionalText(value, max, hasPromise) ?? null;
}

/** Texto, o lista de textos unida con comas, o null. `undefined` si trae promesa. */
function textOrList(value, max) {
  if (Array.isArray(value)) {
    const parts = value.map((v) => cleanText(v, Infinity)).filter(Boolean);
    return optionalText(parts.join(', '), max);
  }
  return optionalText(typeof value === 'number' ? String(value) : value, max);
}

function toBoolean(value) {
  if (value === true || value === 'true') return true;
  if (value === false || value === 'false') return false;
  return null;
}

function toNumber(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' && /^\s*\d+([.,]\d+)?\s*$/.test(value)) return Number(value.replace(',', '.'));
  return null;
}

function uniqueBy(items, keyOf) {
  const seen = new Set();
  const result = [];
  for (const item of items) {
    const key = normalizeKey(keyOf(item));
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(item);
  }
  return result;
}

/** Quita lo que sobra por encima de `max`, sin perder la única recomendada (si la hay). */
function capKeepingRecommended(items, max) {
  if (items.length <= max) return items;
  const recommended = items.find((i) => i.recommended);
  const others = items.filter((i) => i !== recommended).slice(0, max - (recommended ? 1 : 0));
  return items.filter((i) => i === recommended || others.includes(i));
}

const PERSONA_OPTIONAL = ['age', 'sex', 'countries', 'interests', 'problems', 'desires', 'spending', 'seeks'];

function cleanPersona(item) {
  if (!isObject(item)) return null;
  const name = requiredText(item.name, ITEM_LIMITS.name);
  const balloon = requiredText(item.balloon, ITEM_LIMITS.balloon);
  const fit = toBoolean(item.fit);
  const fitReason = requiredText(item.fitReason, ITEM_LIMITS.fitReason);
  if (!name || !balloon || fit === null || !fitReason) return null;
  const persona = { name, balloon, fit, fitReason };
  for (const field of PERSONA_OPTIONAL) {
    const text = textOrList(item[field], ITEM_LIMITS.personaField);
    if (text === undefined) return null; // trae promesa: se descarta la persona entera
    persona[field] = text;
  }
  return persona;
}

/**
 * Personas: de 4 a 6, distintas. Los campos que la IA no conoce van como null; nunca se inventan.
 * @returns {{ ok: true, items: object[] } | { ok: false }}
 */
export function validatePersonas(value) {
  const list = rawItems(value);
  if (!list) return { ok: false };
  const personas = uniqueBy(list.map(cleanPersona).filter(Boolean), (p) => p.name);
  if (personas.length < ITEM_LIMITS.minPersonas) return { ok: false };
  return { ok: true, items: personas.slice(0, ITEM_LIMITS.maxPersonas) };
}

function cleanGoal(item) {
  if (!isObject(item)) return null;
  const indicator = typeof item.indicator === 'string' ? item.indicator.trim() : '';
  const target = toNumber(item.target);
  const deadlineDays = toNumber(item.deadlineDays);
  const weeklyPosts = toNumber(item.weeklyPosts);
  if (!GOAL_INDICATORS.includes(indicator)) return null;
  if (target === null || target <= 0 || target > ITEM_LIMITS.maxTarget) return null;
  if (deadlineDays === null || !Number.isInteger(deadlineDays) || deadlineDays < 1 || deadlineDays > ITEM_LIMITS.maxDeadlineDays) return null;
  if (weeklyPosts === null || !Number.isInteger(weeklyPosts) || weeklyPosts < 0 || weeklyPosts > ITEM_LIMITS.maxWeeklyPosts) return null;
  // Textos libres: sin lenguaje de promesa ni dinero, pero el número de seguidores vale (decisión 007).
  const text = optionalText(item.text, ITEM_LIMITS.goalText, containsPromiseLanguage);
  const incomeLink = optionalText(item.incomeLink, ITEM_LIMITS.incomeLink, containsPromiseLanguage);
  if (text === undefined || incomeLink === undefined) return null;
  return { text, indicator, target, deadlineDays, weeklyPosts, incomeLink, recommended: isRecommended(item.recommended) };
}

/**
 * Metas: de 3 a 5, con una sola recomendada (si la IA marca ninguna o varias, ver `markOneRecommended`),
 * con los campos del detector como datos
 * (indicador, objetivo numérico, plazo y publicaciones por semana). El texto visible de la meta lo arma
 * el juego a partir de esos campos. El detector lo pasa la aplicación, no el adaptador (contrato, A10).
 * @returns {{ ok: true, items: object[] } | { ok: false }}
 */
export function validateGoals(value) {
  const list = rawItems(value);
  if (!list) return { ok: false };
  const goals = list.map(cleanGoal).filter(Boolean);
  if (goals.length < ITEM_LIMITS.minGoals) return { ok: false };
  return { ok: true, items: capKeepingRecommended(markOneRecommended(goals), ITEM_LIMITS.maxGoals) };
}

// --- Escalada de la especialidad (007, D77 a D80): tandas de subnichos y micro nichos. ---

export const NICHE_BATCH_LIMITS = Object.freeze({
  subName: 80, microName: 120, detail: 140, labelMax: 40, labelMin: 2, nameMin: 3,
  minDirect: 2, maxDirect: 3, minGuide: 3, maxGuide: 9, maxRaw: 15, reason: 160,
});

const BATCH_COMPETITION = ['high', 'medium', 'low'];

/** Nombre normalizado para comparar: minúsculas, sin tildes y con espacios simples. */
export function normalizeName(text) {
  return String(text ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('es').replace(/\s+/g, ' ').trim();
}

/** Texto limpio entre `min` y `max` caracteres (sin recortar), o null; `undefined` si trae promesa. */
function strictText(value, min, max) {
  const text = cleanText(value, max);
  if (text === null || text.length < min) return null;
  return containsPromise(text) ? undefined : text;
}

function cleanBatchItem(item, level) {
  if (!isObject(item)) return null;
  const name = strictText(item.name, NICHE_BATCH_LIMITS.nameMin, level === 'micro' ? NICHE_BATCH_LIMITS.microName : NICHE_BATCH_LIMITS.subName);
  const advantage = strictText(item.advantage, 3, NICHE_BATCH_LIMITS.detail);
  const risk = strictText(item.risk, 3, NICHE_BATCH_LIMITS.detail);
  if (!name || !advantage || !risk || !BATCH_COMPETITION.includes(item.competition)) return null;
  const result = { name, competition: item.competition, advantage, risk, recommended: isRecommended(item.recommended) };
  if (level === 'micro' && item.publicLabel !== undefined && item.publicLabel !== null) {
    const label = strictText(item.publicLabel, NICHE_BATCH_LIMITS.labelMin, NICHE_BATCH_LIMITS.labelMax);
    if (label === undefined) return null; // la etiqueta trae promesa: se descarta la opción
    if (label) result.publicLabel = label;
  }
  return result;
}

/**
 * D86: texto del jugador que la IA convierte en UNA opción (`input.seed`). Es solo un dato: se limpia, se acota (3 a 80 en
 * sub y 3 a 120 en micro) y pasa el filtro de promesas. `null` si no hay seed; `undefined` si hay pero no sirve.
 * @returns {string | null | undefined}
 */
export function seedOf(request) {
  const raw = request?.input?.seed;
  if (raw === undefined || raw === null) return null;
  if (typeof raw !== 'string') return undefined;
  const max = request?.input?.level === 'micro' ? NICHE_BATCH_LIMITS.microName : NICHE_BATCH_LIMITS.subName;
  const text = strictText(raw, NICHE_BATCH_LIMITS.nameMin, max);
  return text === null ? undefined : text;
}

function batchContext(request, mode) {
  const level = request?.input?.level === 'micro' ? 'micro' : 'sub';
  const exclude = new Set((Array.isArray(request?.input?.exclude) ? request.input.exclude : []).map(normalizeName));
  return { level, exclude, guide: mode === 'guide' };
}

/**
 * Tandas de la escalada. IA directa: las 3 primeras válidas (con menos de 2, falla). Modo guía: de 3 a 9.
 * Descarta nombres repetidos dentro de la respuesta y de `request.input.exclude`. No reparte en tandas ni
 * corrige la estrella: eso es de la aplicación (E5).
 * @param {unknown} value
 * @param {{ request?: object, mode?: 'direct'|'guide' }} [context]
 * @returns {{ ok: true, items: object[] } | { ok: false }}
 */
export function validateNicheBatch(value, { request, mode = 'direct' } = {}) {
  if (!Array.isArray(value) || value.length === 0) return { ok: false };
  const { level, exclude, guide } = batchContext(request, mode);
  const seen = new Set(exclude);
  const items = [];
  for (const raw of value.slice(0, NICHE_BATCH_LIMITS.maxRaw)) {
    const item = cleanBatchItem(raw, level);
    if (!item) continue;
    const key = normalizeName(item.name);
    if (seen.has(key)) continue;
    seen.add(key);
    items.push(item);
  }
  if (!guide && request?.input?.seed !== undefined && request?.input?.seed !== null) { // D86: convertir el texto del jugador = una sola opción
    return items.length >= 1 ? { ok: true, items: items.slice(0, 1) } : { ok: false };
  }
  const min = guide ? NICHE_BATCH_LIMITS.minGuide : NICHE_BATCH_LIMITS.minDirect;
  if (items.length < min) return { ok: false };
  return { ok: true, items: items.slice(0, guide ? NICHE_BATCH_LIMITS.maxGuide : NICHE_BATCH_LIMITS.maxDirect) };
}

/**
 * "Recomiéndame" de la escalada: un solo elemento con un `stallId` de `request.input.stallIds`.
 * @returns {{ ok: true, items: { stallId: string, reason: string }[] } | { ok: false }}
 */
export function validateStallRecommend(value, { request } = {}) {
  if (!Array.isArray(value) || value.length !== 1 || !isObject(value[0])) return { ok: false };
  const stallIds = Array.isArray(request?.input?.stallIds) ? request.input.stallIds : [];
  const { stallId } = value[0];
  const reason = strictText(value[0].reason, 3, NICHE_BATCH_LIMITS.reason);
  if (typeof stallId !== 'string' || !stallIds.includes(stallId) || !reason) return { ok: false };
  return { ok: true, items: [{ stallId, reason }] };
}

/** Por qué una respuesta no sirvió: se muestra al jugador para que sepa qué pedirle a la IA. */
export const ANSWER_PROBLEMS = Object.freeze({
  NO_JSON: 'noJson',
  MISSING_FIELDS: 'missingFields',
  TOO_FEW: 'tooFew',
});

/**
 * Motivo del rechazo de una lista ya leída: pocos elementos (o repetidos o ya vistos), o elementos a
 * los que les faltan campos obligatorios (o que traen promesas).
 * @param {'options'|'nicheBatch'|'personas'|'goals'} kind
 * @param {unknown[]} list
 * @param {{ extrasWanted?: string[], fixedChoices?: { values: string[] } | null }} [rules]
 */
export function listProblem(kind, list, { extrasWanted = [], fixedChoices = null, request, mode = 'direct' } = {}) {
  if (kind === 'nicheBatch') {
    const min = mode === 'guide' ? NICHE_BATCH_LIMITS.minGuide : NICHE_BATCH_LIMITS.minDirect;
    if (list.length < min) return ANSWER_PROBLEMS.TOO_FEW;
    const level = request?.input?.level === 'micro' ? 'micro' : 'sub';
    const valid = list.slice(0, NICHE_BATCH_LIMITS.maxRaw).map((i) => cleanBatchItem(i, level)).filter(Boolean).length;
    return valid < min ? ANSWER_PROBLEMS.MISSING_FIELDS : ANSWER_PROBLEMS.TOO_FEW;
  }
  const [min, clean] = {
    personas: [ITEM_LIMITS.minPersonas, cleanPersona],
    goals: [ITEM_LIMITS.minGoals, cleanGoal],
    options: [1, (item) => cleanOption(item, {
      extrasWanted,
      fixedByKey: fixedChoices?.values?.length ? new Map(fixedChoices.values.map((v) => [normalizeKey(v), v])) : null,
    })],
  }[kind];
  if (list.length < min) return ANSWER_PROBLEMS.TOO_FEW;
  const valid = list.slice(0, ITEM_LIMITS.maxRawItems).map(clean).filter(Boolean).length;
  return valid < min ? ANSWER_PROBLEMS.MISSING_FIELDS : ANSWER_PROBLEMS.TOO_FEW;
}

/** Valida las propuestas de una zona según su `kind` (los valores de `GUIDE_KINDS`). */
export function validateZoneItems(kind, value, { request, mode = 'direct' } = {}) {
  switch (kind) {
    case 'nicheBatch': return validateNicheBatch(value, { request, mode });
    case 'stallRecommend': return validateStallRecommend(value, { request });
    case 'personas': return validatePersonas(value);
    case 'goals': return validateGoals(value);
    default: return { ok: false };
  }
}

// --- Revisión del mundo por la IA (010) ---

export const REVIEW_LIMITS = Object.freeze({ explanation: 280, listMin: 1, listMax: 3, itemMin: 2, itemMax: 40 });

// Cifras de mercado o de crecimiento y promesas que el filtro general no cubre (FR-014, D66).
// Un plazo o una frecuencia («90 días», «3 veces por semana», «5 horas») sí pasa: no es cifra de mercado (T017).
const REVIEW_FIGURE_PATTERNS = [
  /%|por\s+ciento/i,
  /\d[\d.,]*\s*(k|mil|millones|x)(?![a-z])/i,
  /\d[\d.,]*\s*veces\s+m[aá]s/i,
  /\d[\d.,]*\s*(nuev[oa]s\s+)?(ventas|clientes|visitas|ingresos|suscriptores|vistas|likes|fans|personas|usuarios|compradores|seguidores)/i,
  /\b\d{1,3}(?:[.,]\d{3})+\b|\b\d{4,}\b/,
  /(crec\w*|aument\w*)\s+(un\s+|hasta\s+|el\s+)?\d/i,
  /\b(duplic|tripl|multiplic)\w*/i,
  /(asegurad[oa]s?|sin\s+riesgo|[eé]xito\s+(seguro|asegurado)|resultados?\s+(seguros?|asegurados?))/i,
];

/** true si el texto trae promesas o cifras de mercado, de crecimiento o de dinero. */
function hasReviewClaim(text) {
  return containsPromise(text) || REVIEW_FIGURE_PATTERNS.some((re) => re.test(text));
}

function reviewExplanation(value) {
  const text = cleanText(value, REVIEW_LIMITS.explanation);
  return text !== null && !hasReviewClaim(text) ? text : null;
}

function reviewList(value) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  const out = [];
  for (const raw of value) {
    const text = cleanText(raw, REVIEW_LIMITS.itemMax);
    if (text === null || text.length < REVIEW_LIMITS.itemMin || hasReviewClaim(text)) continue;
    const key = normalizeKey(text);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(text);
    if (out.length === REVIEW_LIMITS.listMax) break;
  }
  return out;
}

/**
 * Valida la revisión del mundo: `solid` por pieza, `observations` por criterio y `deduced` con listas.
 * Descarta lo que no cumple; si no queda ningún mercado o ninguna plataforma, la respuesta no sirve.
 * @param {unknown} value
 * @param {{ pieces?: Record<string, string>, criteria?: { id: string }[] }} request Lo que se pidió: define las piezas y criterios válidos.
 */
export function validateReview(value, request) {
  if (!isObject(value) || !Array.isArray(value.solid) || !Array.isArray(value.observations) || !isObject(value.deduced)) return { ok: false };
  const pieceIds = new Set(Object.keys(request?.pieces ?? {}));
  const criterionIds = new Set((request?.criteria ?? []).map((c) => c.id));
  const solid = [];
  const seenSolid = new Set();
  for (const item of value.solid) {
    if (!isObject(item) || typeof item.pieceId !== 'string' || !pieceIds.has(item.pieceId) || seenSolid.has(item.pieceId)) continue;
    const explanation = reviewExplanation(item.explanation);
    if (explanation === null) continue;
    seenSolid.add(item.pieceId);
    solid.push({ pieceId: item.pieceId, explanation });
  }
  const observations = [];
  for (const item of value.observations) {
    if (!isObject(item) || typeof item.criterionId !== 'string' || !criterionIds.has(item.criterionId) || !Array.isArray(item.pieceIds)) continue;
    const ids = [...new Set(item.pieceIds.filter((id) => typeof id === 'string' && pieceIds.has(id)))];
    const explanation = reviewExplanation(item.explanation);
    if (ids.length === 0 || explanation === null) continue;
    observations.push({ criterionId: item.criterionId, pieceIds: ids, explanation });
  }
  const markets = reviewList(value.deduced.markets);
  const platforms = reviewList(value.deduced.platforms);
  if (markets.length === 0 || platforms.length === 0) return { ok: false };
  return { ok: true, solid, observations, deduced: { markets, platforms } };
}

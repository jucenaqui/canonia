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
  maxPaths: 4, minPaths: 2, maxPersonas: 6, minPersonas: 4, maxGoals: 5, minGoals: 3, maxRawItems: 10,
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

function cleanPath(item) {
  if (!isObject(item)) return null;
  const mainNiche = requiredText(item.mainNiche, ITEM_LIMITS.mainNiche);
  const subNiche = requiredText(item.subNiche, ITEM_LIMITS.subNiche);
  const microNiche = requiredText(item.microNiche, ITEM_LIMITS.microNiche);
  const label = requiredText(item.publicLabel, LIMITS.publicLabel);
  const advantage = requiredText(item.advantage, ITEM_LIMITS.advantage);
  const risk = requiredText(item.risk, ITEM_LIMITS.risk);
  if (!mainNiche || !subNiche || !microNiche || !label || label.length < LIMITS.publicLabelMin || !advantage || !risk) return null;
  return { mainNiche, subNiche, microNiche, publicLabel: label, advantage, risk, recommended: isRecommended(item.recommended) };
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

/**
 * Caminos de nicho: de 2 a 4, distintos, con uno solo recomendado.
 * @returns {{ ok: true, items: object[] } | { ok: false }}
 */
export function validateNichePaths(value) {
  const list = rawItems(value);
  if (!list) return { ok: false };
  const paths = uniqueBy(list.map(cleanPath).filter(Boolean), (p) => `${p.mainNiche}|${p.subNiche}|${p.microNiche}`);
  if (paths.length < ITEM_LIMITS.minPaths) return { ok: false };
  return { ok: true, items: capKeepingRecommended(markOneRecommended(paths), ITEM_LIMITS.maxPaths) };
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

/** Por qué una respuesta no sirvió: se muestra al jugador para que sepa qué pedirle a la IA. */
export const ANSWER_PROBLEMS = Object.freeze({
  NO_JSON: 'noJson',
  MISSING_FIELDS: 'missingFields',
  TOO_FEW: 'tooFew',
});

/**
 * Motivo del rechazo de una lista ya leída: pocos elementos (o repetidos o ya vistos), o elementos a
 * los que les faltan campos obligatorios (o que traen promesas).
 * @param {'options'|'nichePaths'|'personas'|'goals'} kind
 * @param {unknown[]} list
 * @param {{ extrasWanted?: string[], fixedChoices?: { values: string[] } | null }} [rules]
 */
export function listProblem(kind, list, { extrasWanted = [], fixedChoices = null } = {}) {
  const [min, clean] = {
    nichePaths: [ITEM_LIMITS.minPaths, cleanPath],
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
export function validateZoneItems(kind, value) {
  switch (kind) {
    case 'nichePaths': return validateNichePaths(value);
    case 'personas': return validatePersonas(value);
    case 'goals': return validateGoals(value);
    default: return { ok: false };
  }
}

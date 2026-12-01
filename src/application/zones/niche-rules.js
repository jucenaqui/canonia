// Reglas de la zona 2, nicho (007, T015): pieza nicho y
// "No sé, recomiéndame" sin IA. Código puro: no importa nada, no conoce pantalla ni IA.
//
// Elección (`choice`) y ediciones (`edits`), según contracts/zonas-jugables.md:
//   { type: 'own', mainNiche, subNiche?, microNiche?, publicLabel? } "Otro, dime cuál"
//   edits: { publicLabel?, mainNiche?, subNiche?, microNiche? }       (textos; ninguna otra clave)
//
// Pieza que arma `prepare`:
//   content  "Principal › Subnicho › Micro nicho" (solo los niveles con texto). La etiqueta pública NO va
//            aquí: cambiar solo la etiqueta no deja "por revisar" a audiencia ni meta (A9, recomendado).
//   extras   mainNiche, subNiche, microNiche, publicLabel (2 a 40), choiceId; en un camino, también
//            pathAdvantage y pathRisk.
//   origin   'ai' (camino sin tocar), 'aiEdited' (camino con ediciones que cambian algo), 'player' ("Otro").
//
// Esta regla nunca aprueba ni suma chispas: solo arma un borrador. Aprobar es de `approveZoneChoice`.

const FIELD_LIMITS = Object.freeze({
  mainNiche: { min: 2, max: 80 },
  subNiche: { min: 0, max: 80 },
  microNiche: { min: 0, max: 120 },
});
const LABEL_MIN = 2;
const LABEL_MAX = 40;
const LEVEL_FIELDS = Object.freeze(['mainNiche', 'subNiche', 'microNiche']);
const EDITABLE = Object.freeze(['publicLabel', 'mainNiche', 'subNiche', 'microNiche']);
const LEVEL_RANK = Object.freeze({ low: 1, medium: 2, high: 3 });
const SEPARATOR = ' › ';

export const NICHE_RECOMMEND_ANSWERS = Object.freeze(['passion', 'standOut']);

const fail = (reason, field) => (field ? { ok: false, reason, field } : { ok: false, reason });
const isPlain = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const clean = (value) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : null);

// --- Pieza nicho -----------------------------------------------------------------------------------

function readLevels(source) {
  const levels = {};
  for (const field of LEVEL_FIELDS) {
    const value = source[field] === undefined || source[field] === null ? '' : clean(source[field]);
    if (value === null) return fail('invalidChoice', field);
    levels[field] = value;
  }
  return { ok: true, levels };
}

function checkLevels(levels, reason) {
  for (const field of LEVEL_FIELDS) {
    const { min, max } = FIELD_LIMITS[field];
    const length = levels[field].length;
    if (length > max) return fail(reason === 'edit' ? 'invalidEdit' : 'fieldTooLong', field);
    if (length < min) return fail(reason === 'edit' ? 'invalidEdit' : 'mainNicheRequired', field);
  }
  return null;
}

const validLabel = (label) => typeof label === 'string' && label.length >= LABEL_MIN && label.length <= LABEL_MAX;

/** Etiqueta pública de respaldo para "Otro" sin etiqueta: el nivel más concreto, recortado a 40. */
function deriveLabel(levels) {
  const text = levels.microNiche || levels.subNiche || levels.mainNiche;
  if (text.length <= LABEL_MAX) return text;
  const cut = text.slice(0, LABEL_MAX);
  const lastSpace = cut.lastIndexOf(' ');
  return (lastSpace >= 10 ? cut.slice(0, lastSpace) : cut).trim();
}

const contentOf = (levels) => LEVEL_FIELDS.map((field) => levels[field]).filter(Boolean).join(SEPARATOR);

/**
 * Arma el borrador de la pieza nicho. No escribe nada.
 * @returns {{ ok: true, draft: object } | { ok: false, reason: string, field?: string }}
 */
function prepare(ctx, choice, edits = {}) {
  if (!isPlain(choice)) return fail('invalidChoice');
  if (edits !== undefined && edits !== null && !isPlain(edits)) return fail('invalidEdit');
  // Escalada (D77 a D80): `climb`, y "Otro" con los tres niveles cuando la zona ya usa `nicheBatch`.
  if (choice.type === 'climb') return prepareClimb(ctx, choice, edits ?? {});
  if (choice.type === 'own' && ctx?.zone?.proposalKind === 'nicheBatch') return prepareOwnThreeLevels(ctx, choice, edits ?? {});

  let base; // niveles y etiqueta de partida, antes de las ediciones
  let extras = {};
  let origin;
  if (choice.type === 'own') {
    const read = readLevels(choice);
    if (!read.ok) return fail('invalidChoice', read.field);
    const label = choice.publicLabel === undefined || choice.publicLabel === null || clean(choice.publicLabel) === ''
      ? null : clean(choice.publicLabel);
    if (choice.publicLabel !== undefined && choice.publicLabel !== null && label === null && clean(choice.publicLabel) !== '') {
      return fail('invalidChoice', 'publicLabel');
    }
    const checked = checkLevels(read.levels, 'own');
    if (checked) return checked;
    if (label !== null && !validLabel(label)) return fail('publicLabelLength', 'publicLabel');
    base = { levels: read.levels, publicLabel: label ?? deriveLabel(read.levels) };
    origin = 'player';
  } else {
    return fail('invalidChoice');
  }

  // Ediciones: solo las cuatro claves permitidas, siempre texto.
  const levels = { ...base.levels };
  let publicLabel = base.publicLabel;
  for (const [key, raw] of Object.entries(edits ?? {})) {
    if (!EDITABLE.includes(key)) return fail('invalidEdit', key);
    const value = clean(raw);
    if (value === null) return fail('invalidEdit', key);
    if (key === 'publicLabel') {
      if (!validLabel(value)) return fail('publicLabelLength', 'publicLabel');
      publicLabel = value;
    } else {
      levels[key] = value;
    }
  }
  const checkedEdited = checkLevels(levels, choice.type === 'own' ? 'own' : 'edit');
  if (checkedEdited) return checkedEdited;
  if (!validLabel(publicLabel)) return fail('publicLabelLength', 'publicLabel');

  extras = { ...extras, mainNiche: levels.mainNiche, subNiche: levels.subNiche, microNiche: levels.microNiche, publicLabel, choiceId: 'own' };
  return {
    ok: true,
    draft: { content: contentOf(levels), extras, origin, warnings: [], editable: [...EDITABLE] },
  };
}

/** Deja los caminos válidos (límites de texto y etiqueta) y exactamente uno recomendado, como mucho 4. */
function refineProposals(ctx, items) {
  const valid = items.filter((item) => {
    const read = readLevels(item);
    if (!read.ok || checkLevels(read.levels, 'own') !== null) return false;
    return validLabel(clean(item.publicLabel));
  }).slice(0, 4);
  let marked = false;
  return valid.map((item) => {
    const recommended = item.recommended === true && !marked;
    if (recommended) marked = true;
    return { ...item, recommended };
  });
}

/**
 * Reglas de la zona 2. Además de la interfaz común (`prepare`, `refineProposals`), exponen `recommendStall`. No hay
 * `fallbackItems`: sin IA, la salida es "Otro" (FR-048).
 */
export const NICHE_RULES = Object.freeze({
  prepare,
  refineProposals,
  recommendStall: (ctx, visitedIds, answer) => recommendStall(ctx?.rulesData, visitedIds, answer),
});

// =================================================================================================
// Escalada de la especialidad (007, Fase 2b, D77 a D80). Solo añade: lo de arriba sigue para el juego
// viejo hasta su retirada (T065). Todo es puro: la aplicación (`zone-proposals.js`) pone los guardados.
//
// Datos del contenido que se leen de `rulesData` (contenido.md, sección 2):
//   stalls               [{ id, name, interest, competition, fallbackSubs }]  nueve puestos oficiales; `fallbackSubs` son
//                        los seis temas de respaldo (lista plana de textos o dos tandas de tres).
//   fallback.microAngles los nueve ángulos de los micro nichos de respaldo (lista plana o tres tandas).
//   fallback.levelTexts  { high, medium, low, unknownMicro, unknownOwn }: cada uno `{ advantage, risk }` (tipo por nivel).
//
// Forma viva del bloque (`ctx.climb`): ver `proposal-shape.js` y el contrato, "Datos que guarda la sesión".
// =================================================================================================

export const MAX_BATCHES_PER_DECK = 5;
export const BATCH_SIZE = 3;
export const OTHER_STALL = 'other';
const MAIN_MAX = 80;
const SUB_MAX = 80;
const MICRO_MAX = 120;
const OWN_MIN = 3;
const DETAIL_MAX = 140;
const MAX_ID_INDEX = 15;
const MAX_EXCLUDE = 20;
const SUB_ID = /^s([1-9]|1[0-5])$/;
const COMPETITION_LEVELS = Object.freeze(['high', 'medium', 'low', 'unknown']);
const KNOWN_SOURCES = Object.freeze(['ai', 'fallback']);
const STALL_REASONS = Object.freeze({
  mostInterest: 'Es el que más interés tiene entre los puestos que viste.',
  leastCompetitionThenInterest: 'Es donde hay menos competencia entre los puestos que viste.',
});

/** Nombre normalizado para comparar: minúsculas, sin tildes y con espacios simples. */
export function normalizeName(text) {
  return String(text ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('es').replace(/\s+/g, ' ').trim();
}

const flat = (list) => (Array.isArray(list) ? list.flat().filter((t) => typeof t === 'string' && t.trim()) : []);
const textIn = (value, min, max) => {
  const text = clean(value);
  return text !== null && text.length >= min && text.length <= max ? text : null;
};
const levelOr = (value, fallback) => (COMPETITION_LEVELS.includes(value) ? value : fallback);
const NOTE_KEYS = Object.freeze({ unknown: 'unknownMicro', ownUnknown: 'unknownOwn' });
const notesOf = (rulesData, key) => {
  const note = rulesData?.fallback?.levelTexts?.[NOTE_KEYS[key] ?? key];
  return isPlain(note) ? { advantage: clean(note.advantage) ?? '', risk: clean(note.risk) ?? '' } : { advantage: '', risk: '' };
};

/** Los puestos oficiales del contenido: `rulesData.stalls`, en el orden de la tabla. */
export function stallsOf(rulesData) {
  const list = Array.isArray(rulesData?.stalls) ? rulesData.stalls : [];
  return list.filter((s) => isPlain(s) && typeof s.id === 'string' && s.id && s.id !== OTHER_STALL && typeof s.name === 'string' && s.name);
}

/** Recorta un texto a 40 caracteres por palabras (la regla de la etiqueta pública de respaldo). */
export function labelFrom(text) {
  const value = clean(text) ?? '';
  if (value.length <= LABEL_MAX) return value;
  const cut = value.slice(0, LABEL_MAX);
  const lastSpace = cut.lastIndexOf(' ');
  return (lastSpace >= 10 ? cut.slice(0, lastSpace) : cut).replace(/[\s,;:(\-–—]+$/, '').trim();
}

// --- "Recomiéndame" de un puesto, sin IA -----------------------------------------------------------

/**
 * Entre los puestos visitados (o los nueve si no hay ninguno): `passion` el de más interés; `standOut` el de menos
 * competencia y, a igualdad, el de más interés. En empate, el primero que se visitó (o de la tabla).
 * @returns {{ ok: true, stallId: string, name: string, rule: string, reason: string } | { ok: false, reason: 'invalidAnswer'|'noStalls' }}
 */
export function recommendStall(rulesData, visitedIds, answer) {
  if (!NICHE_RECOMMEND_ANSWERS.includes(answer)) return fail('invalidAnswer');
  const stalls = stallsOf(rulesData).filter((s) => LEVEL_RANK[s.interest] && LEVEL_RANK[s.competition]);
  const byId = new Map(stalls.map((s) => [s.id, s]));
  const visited = [...new Set(Array.isArray(visitedIds) ? visitedIds : [])].map((id) => byId.get(id)).filter(Boolean);
  const pool = visited.length > 0 ? visited : stalls;
  if (pool.length === 0) return fail('noStalls');
  let best = pool[0];
  for (const candidate of pool.slice(1)) {
    const ci = LEVEL_RANK[candidate.interest];
    const bi = LEVEL_RANK[best.interest];
    const cc = LEVEL_RANK[candidate.competition];
    const bc = LEVEL_RANK[best.competition];
    const better = answer === 'passion' ? ci > bi : cc < bc || (cc === bc && ci > bi);
    if (better) best = candidate;
  }
  const rule = answer === 'passion' ? 'mostInterest' : 'leastCompetitionThenInterest';
  return { ok: true, stallId: best.id, name: best.name, rule, reason: STALL_REASONS[rule] };
}

// --- Piso de la torre (`deck`) ---------------------------------------------------------------------

/**
 * Resuelve un piso: `deck = { stallId, ownMain?, level: 'sub'|'micro', parentId?, parentOwn?, written? }`.
 * `climb` es el bloque vivo (o null). No escribe nada: si el subnivel propio es nuevo, lo devuelve en `newOwnSub`.
 */
export function describeDeck(rulesData, climb, deck) {
  const invalid = fail('invalidDeck');
  if (!isPlain(deck) || typeof deck.stallId !== 'string') return invalid;
  if (deck.level !== 'sub' && deck.level !== 'micro') return invalid;
  let mainNiche;
  let ownMain = null;
  if (deck.stallId === OTHER_STALL) {
    ownMain = textIn(deck.ownMain, 2, MAIN_MAX);
    if (!ownMain) return invalid;
    mainNiche = ownMain;
  } else {
    const stall = stallsOf(rulesData).find((s) => s.id === deck.stallId);
    if (!stall) return invalid;
    mainNiche = stall.name;
  }
  const resetOther = deck.stallId === OTHER_STALL && Boolean(climb) && climb.ownMain !== ownMain;
  const stallBlock = resetOther ? null : climb?.stalls?.[deck.stallId] ?? null;
  const written = (Array.isArray(deck.written) ? deck.written : []).map((t) => clean(t)).filter(Boolean).slice(0, MAX_EXCLUDE);
  const base = { ok: true, stallId: deck.stallId, ownMain, level: deck.level, mainNiche, subNiche: null, parentId: null, ownN: null, newOwnSub: null, resetOther, written, stallBlock };
  if (deck.level === 'sub') return { ...base, deckKey: 'sub' };

  const hasId = deck.parentId !== undefined && deck.parentId !== null;
  const hasOwn = deck.parentOwn !== undefined && deck.parentOwn !== null;
  if (hasId === hasOwn) return invalid;
  if (hasId) {
    if (typeof deck.parentId !== 'string' || !SUB_ID.test(deck.parentId)) return invalid;
    const parent = stallBlock?.items?.[deck.parentId];
    if (!hasBatchId(stallBlock, 'sub', deck.parentId) || !isPlain(parent) || typeof parent.name !== 'string') return invalid;
    return { ...base, deckKey: `micro:${deck.parentId}`, subNiche: parent.name, parentId: deck.parentId };
  }
  const text = textIn(deck.parentOwn, OWN_MIN, SUB_MAX);
  if (!text) return invalid;
  const owns = isPlain(stallBlock?.ownSubs) ? Object.entries(stallBlock.ownSubs) : [];
  const found = owns.find(([, value]) => normalizeName(value) === normalizeName(text));
  if (found) return { ...base, deckKey: `micro:own:${found[0]}`, subNiche: found[1], ownN: Number(found[0]) };
  const next = owns.reduce((max, [key]) => Math.max(max, Number(key) || 0), 0) + 1;
  if (next > MAX_ID_INDEX) return invalid;
  return { ...base, deckKey: `micro:own:${next}`, subNiche: text, ownN: next, newOwnSub: text };
}

function hasBatchId(stallBlock, deckKey, id) {
  return (stallBlock?.decks?.[deckKey] ?? []).some((batch) => batch.includes(id));
}

/** Nombres que la IA no debe repetir: lo visto en el mazo y lo escrito en ese piso (máx. 20, cada uno ≤ 120). */
export function excludeNames(stallBlock, deckKey, written = []) {
  const items = stallBlock?.items ?? {};
  const seen = new Set();
  const names = [];
  const ids = (stallBlock?.decks?.[deckKey] ?? []).flat();
  for (const text of [...ids.map((id) => items[id]?.name), ...written]) {
    const name = clean(text);
    if (!name || name.length > MICRO_MAX || seen.has(normalizeName(name))) continue;
    seen.add(normalizeName(name));
    names.push(name);
  }
  return names.slice(-MAX_EXCLUDE);
}

// --- Tandas ----------------------------------------------------------------------------------------

function idPrefix(deckKey) {
  if (deckKey === 'sub') return 's';
  const own = /^micro:own:(\d+)$/.exec(deckKey);
  if (own) return `o${own[1]}m`;
  const sub = /^micro:(s\d+)$/.exec(deckKey);
  return sub ? `${sub[1]}m` : null;
}

function cleanBatchItem(item, level) {
  if (!isPlain(item)) return null;
  const name = textIn(item.name, OWN_MIN, level === 'micro' ? MICRO_MAX : SUB_MAX);
  const advantage = textIn(item.advantage, 1, DETAIL_MAX);
  const risk = textIn(item.risk, 1, DETAIL_MAX);
  if (!name || !advantage || !risk || !COMPETITION_LEVELS.includes(item.competition)) return null;
  const result = { name, competition: item.competition, advantage, risk, recommended: item.recommended === true };
  if (level === 'micro') result.publicLabel = textIn(item.publicLabel, LABEL_MIN, LABEL_MAX) ?? labelFrom(name);
  return result;
}

/**
 * Deja lo que llega de la IA (o del respaldo) listo para guardar: descarta lo ya visto y las repetidas, reparte en
 * tandas de 3 en orden, deja como mucho UNA recomendada por tanda (la primera marcada; el juego no inventa estrella),
 * completa `publicLabel` en `micro`, pone `source` y los ids (la IA no es fuente de ids, A6).
 * @param {{ items: object[], level: 'sub'|'micro', deckKey: string, seen?: string[], usedIds?: string[], room: number, source?: 'ai'|'fallback' }} args
 * @returns {object[][]} tandas de `{ id, name, competition, advantage, risk, publicLabel?, recommended, source }`
 */
export function refineBatch({ items, level, deckKey, seen = [], usedIds = [], room, source = 'ai' }) {
  const prefix = idPrefix(deckKey);
  if (!prefix || !Array.isArray(items) || !(room > 0)) return [];
  const known = new Set(seen.map(normalizeName));
  const used = new Set(usedIds);
  const valid = [];
  for (const raw of items) {
    const item = cleanBatchItem(raw, level);
    if (!item || known.has(normalizeName(item.name))) continue;
    known.add(normalizeName(item.name));
    valid.push(item);
  }
  const nextId = () => {
    for (let n = 1; n <= MAX_ID_INDEX; n += 1) if (!used.has(`${prefix}${n}`)) return `${prefix}${n}`;
    return null;
  };
  const batches = [];
  for (let start = 0; start < valid.length && batches.length < room; start += BATCH_SIZE) {
    const chunk = valid.slice(start, start + BATCH_SIZE);
    const starred = source === 'ai' ? chunk.findIndex((item) => item.recommended) : -1;
    const batch = [];
    for (const [index, item] of chunk.entries()) {
      const id = nextId();
      if (!id) break;
      used.add(id);
      batch.push({ id, ...item, recommended: index === starred, source });
    }
    if (batch.length > 0) batches.push(batch);
  }
  return batches;
}

/**
 * Siguiente tanda de respaldo que aún no está en el mazo (nombres normalizados), sin estrella.
 * Subnichos: los temas de respaldo del puesto, con la competencia un nivel por debajo del puesto. Micro nichos:
 * "{subnivel}: {ángulo}" con competencia `unknown`. "Otro" no tiene subnichos de respaldo (E14).
 * @returns {object[] | null} hasta 3 elementos sin id, o null si no queda respaldo
 */
export function fallbackBatch(rulesData, { stallId, level, subName, seen = [] }) {
  const known = new Set(seen.map(normalizeName));
  let candidates;
  if (level === 'sub') {
    const stall = stallsOf(rulesData).find((s) => s.id === stallId);
    if (!stall) return null;
    const lowered = { high: 'medium', medium: 'low', low: 'low' }[stall.competition] ?? 'unknown';
    const notes = notesOf(rulesData, lowered);
    candidates = flat(stall.fallbackSubs).map((name) => ({ name, competition: lowered, ...notes }));
  } else if (level === 'micro') {
    const sub = clean(subName);
    if (!sub) return null;
    const notes = notesOf(rulesData, 'unknown');
    const label = labelFrom(sub);
    candidates = flat(rulesData?.fallback?.microAngles).map((angle) => ({ name: `${sub}: ${angle}`.slice(0, MICRO_MAX), competition: 'unknown', ...notes, publicLabel: label }));
  } else {
    return null;
  }
  const picked = [];
  for (const candidate of candidates) {
    const key = normalizeName(candidate.name);
    if (known.has(key)) continue;
    known.add(key);
    picked.push({ ...candidate, recommended: false });
    if (picked.length >= BATCH_SIZE) break;
  }
  return picked.length > 0 ? picked : null;
}

// --- Pieza de la escalada --------------------------------------------------------------------------

/** D86: el texto del jugador ("Escribir la mía") ya limpio y dentro de rango para el piso, o `null`. Es solo un dato para la IA. */
export function ownSeedText(value, level) {
  return typeof value === 'string' ? textIn(value, OWN_MIN, level === 'micro' ? MICRO_MAX : SUB_MAX) : null;
}

/** Una elección de nivel: `{ id }` (opción guardada) u `{ own: texto }`. Nunca las dos. */
function readLevelChoice(value, max) {
  if (!isPlain(value)) return null;
  const hasId = value.id !== undefined;
  const hasOwn = value.own !== undefined;
  if (hasId === hasOwn) return null;
  if (hasId) return typeof value.id === 'string' && value.id ? { id: value.id } : null;
  const text = textIn(value.own, OWN_MIN, max);
  if (!text) return null;
  // D87: `refined` (opcional) es la lectura de la IA sobre lo que escribió el jugador; si no sirve, se ignora.
  const r = value.refined;
  const advantage = isPlain(r) ? clean(r.advantage) : null;
  const risk = isPlain(r) ? clean(r.risk) : null;
  if (isPlain(r) && COMPETITION_LEVELS.includes(r.competition) && advantage && risk) return { own: text, refined: { competition: r.competition, advantage, risk } };
  return { own: text };
}

const levelFail = (field) => fail('invalidChoice', field);

function originOf({ hasAi, hasOwn, labelChanged }) {
  if (hasAi) return hasOwn || labelChanged ? 'aiEdited' : 'ai';
  return hasOwn || labelChanged ? 'player' : 'catalog';
}

/** Arma el borrador de la pieza a partir de los tres niveles ya resueltos (`item` null = texto propio). */
function buildClimbDraft(ctx, { own, stallId, main, sub, micro, hasOwnMain, startLabel = null, edits }) {
  const ownNotes = notesOf(ctx?.rulesData, 'ownUnknown');
  const hasAi = [sub.item, micro.item].some((item) => item?.source === 'ai') || Boolean(sub.refined) || Boolean(micro.refined);
  const hasOwn = hasOwnMain || !sub.item || !micro.item || Boolean(sub.refined) || Boolean(micro.refined);

  const defaultLabel = startLabel
    ?? (micro.item ? (textIn(micro.item.publicLabel, LABEL_MIN, LABEL_MAX) ?? labelFrom(micro.item.name)) : labelFrom(micro.name));
  let publicLabel = defaultLabel;
  for (const [key, raw] of Object.entries(edits ?? {})) {
    if (key !== 'publicLabel') return fail('invalidEdit', key);
    const value = clean(raw);
    if (value === null) return fail('invalidEdit', key);
    if (!validLabel(value)) return fail('publicLabelLength', 'publicLabel');
    publicLabel = value;
  }
  if (!validLabel(publicLabel)) return fail('publicLabelLength', 'publicLabel');

  const extras = {
    mainNiche: main, subNiche: sub.name, microNiche: micro.name, publicLabel,
    stallId: own ? OTHER_STALL : stallId,
    subCompetition: sub.item ? levelOr(sub.item.competition, 'unknown') : levelOr(sub.refined?.competition, 'unknown'),
    microCompetition: micro.item ? levelOr(micro.item.competition, 'unknown') : levelOr(micro.refined?.competition, 'unknown'),
    choiceId: own ? 'own' : `${stallId}/${sub.item ? sub.id : 'own'}/${micro.item ? micro.id : 'own'}`,
  };
  const advantage = micro.item ? clean(micro.item.advantage) : micro.refined?.advantage ?? ownNotes.advantage;
  const risk = micro.item ? clean(micro.item.risk) : micro.refined?.risk ?? ownNotes.risk;
  if (advantage) extras.pathAdvantage = advantage;
  if (risk) extras.pathRisk = risk;
  return {
    ok: true,
    draft: {
      content: [main, sub.name, micro.name].join(SEPARATOR),
      extras,
      origin: originOf({ hasAi, hasOwn, labelChanged: publicLabel !== defaultLabel }),
      warnings: (!sub.item && !sub.refined) || (!micro.item && !micro.refined) ? ['unmeasured'] : [],
      editable: ['publicLabel'],
    },
  };
}

/** Elección `{ type: 'climb', stallId, ownMain?, sub, micro }` resuelta con el bloque vivo (`ctx.climb`). */
function prepareClimb(ctx, choice, edits) {
  const stallId = choice.stallId;
  if (typeof stallId !== 'string') return levelFail('stallId');
  let main;
  let ownMain = null;
  if (stallId === OTHER_STALL) {
    ownMain = textIn(choice.ownMain, 2, MAIN_MAX);
    if (!ownMain) return levelFail('ownMain');
    main = ownMain;
  } else {
    const stall = stallsOf(ctx?.rulesData).find((s) => s.id === stallId);
    if (!stall) return levelFail('stallId');
    main = stall.name;
  }
  const subChoice = readLevelChoice(choice.sub, SUB_MAX);
  if (!subChoice) return levelFail('sub');
  const microChoice = readLevelChoice(choice.micro, MICRO_MAX);
  if (!microChoice) return levelFail('micro');

  const climb = ctx?.climb ?? null;
  const stallBlock = stallId === OTHER_STALL && climb?.ownMain !== ownMain ? null : climb?.stalls?.[stallId] ?? null;
  const itemOf = (id) => {
    const item = stallBlock?.items?.[id];
    return isPlain(item) && typeof item.name === 'string' && KNOWN_SOURCES.includes(item.source) ? item : null;
  };

  const sub = { item: null, id: null, name: null };
  let microDeckKey;
  if (subChoice.id !== undefined) {
    const item = SUB_ID.test(subChoice.id) && hasBatchId(stallBlock, 'sub', subChoice.id) ? itemOf(subChoice.id) : null;
    if (!item) return levelFail('sub');
    Object.assign(sub, { item, id: subChoice.id, name: item.name });
    microDeckKey = `micro:${subChoice.id}`;
  } else {
    sub.name = subChoice.own;
    sub.refined = subChoice.refined ?? null;
    const owns = isPlain(stallBlock?.ownSubs) ? Object.entries(stallBlock.ownSubs) : [];
    const found = owns.find(([, value]) => normalizeName(value) === normalizeName(subChoice.own));
    microDeckKey = found ? `micro:own:${found[0]}` : null;
  }

  const micro = { item: null, id: null, name: null };
  if (microChoice.id !== undefined) {
    const item = microDeckKey && hasBatchId(stallBlock, microDeckKey, microChoice.id) ? itemOf(microChoice.id) : null;
    if (!item) return levelFail('micro');
    Object.assign(micro, { item, id: microChoice.id, name: item.name });
  } else {
    micro.name = microChoice.own;
    micro.refined = microChoice.refined ?? null;
  }
  return buildClimbDraft(ctx, { own: false, stallId, main, sub, micro, hasOwnMain: stallId === OTHER_STALL, edits });
}

/** "Otro, dime cuál" cuando la zona usa la escalada: los tres niveles son obligatorios (FR-019, E7). */
function prepareOwnThreeLevels(ctx, choice, edits) {
  const read = readLevels(choice);
  if (!read.ok) return fail('invalidChoice', read.field);
  const { levels } = read;
  if (levels.mainNiche.length > MAIN_MAX) return fail('fieldTooLong', 'mainNiche');
  if (levels.mainNiche.length < 2) return fail('mainNicheRequired', 'mainNiche');
  if (levels.subNiche.length > SUB_MAX) return fail('fieldTooLong', 'subNiche');
  if (levels.subNiche.length < OWN_MIN) return fail('subNicheRequired', 'subNiche');
  if (levels.microNiche.length > MICRO_MAX) return fail('fieldTooLong', 'microNiche');
  if (levels.microNiche.length < OWN_MIN) return fail('microNicheRequired', 'microNiche');
  let startLabel = null;
  if (choice.publicLabel !== undefined && choice.publicLabel !== null && clean(choice.publicLabel) !== '') {
    startLabel = clean(choice.publicLabel);
    if (!validLabel(startLabel)) return fail('publicLabelLength', 'publicLabel');
  }
  return buildClimbDraft(ctx, {
    own: true, stallId: OTHER_STALL, main: levels.mainNiche,
    sub: { item: null, id: null, name: levels.subNiche }, micro: { item: null, id: null, name: levels.microNiche },
    hasOwnMain: true, startLabel, edits,
  });
}

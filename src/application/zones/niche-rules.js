// Reglas de la zona 2, nicho (007, T015): lecturas del radar, escalera del yunque, pieza nicho y
// "No sé, recomiéndame" sin IA. Código puro: no importa nada, no conoce pantalla ni IA.
//
// Elección (`choice`) y ediciones (`edits`), según contracts/zonas-jugables.md:
//   { type: 'path', proposalId }                                    un camino propuesto (ids p1… de la aplicación)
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
const DEFAULT_HEIGHTS = Object.freeze({ main: 1, sub: 0.6, micro: 0.3 });
const SEPARATOR = ' › ';

export const NICHE_RECOMMEND_ANSWERS = Object.freeze(['passion', 'standOut']);

const fail = (reason, field) => (field ? { ok: false, reason, field } : { ok: false, reason });
const isPlain = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const clean = (value) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : null);

/** Las señales oficiales del contenido: `rulesData.signals` (con lecturas) o `rulesData.niches` ({ id, name }). */
export function nicheList(rulesData) {
  const list = Array.isArray(rulesData?.signals) ? rulesData.signals : Array.isArray(rulesData?.niches) ? rulesData.niches : [];
  return list.filter((n) => isPlain(n) && typeof n.id === 'string' && n.id && typeof n.name === 'string' && n.name);
}

const heightsOf = (rulesData) => ({ ...DEFAULT_HEIGHTS, ...(isPlain(rulesData?.ladderHeights) ? rulesData.ladderHeights : {}) });

// --- Radar -----------------------------------------------------------------------------------------

/** Lectura del radar de una señal: `{ id, name, interest, competition }` (niveles 'low' | 'medium' | 'high') o null. */
export function radarReading(rulesData, signalId) {
  const found = nicheList(rulesData).find((n) => n.id === signalId);
  if (!found) return null;
  const interest = LEVEL_RANK[found.interest] ? found.interest : null;
  const competition = LEVEL_RANK[found.competition] ? found.competition : null;
  return { id: found.id, name: found.name, interest, competition };
}

// --- Yunque ----------------------------------------------------------------------------------------

/**
 * Escalera del yunque para una señal: tres niveles con torres que bajan. Funciona sin IA con el ejemplo fijo
 * del contenido. Si el jugador eligió un tema, este ocupa el subnivel (el micro nivel sigue siendo el de muestra).
 * @returns {{ signalId: string, publicLabel: string, example: boolean, levels: { level: 'main'|'sub'|'micro', text: string, height: number, competition: string|null }[] } | null}
 */
export function ladder(rulesData, signalId, topic) {
  const reading = radarReading(rulesData, signalId);
  const example = rulesData?.ladders?.[signalId];
  if (!reading || !isPlain(example)) return null;
  const heights = heightsOf(rulesData);
  const chosenTopic = clean(topic);
  const useTopic = chosenTopic && chosenTopic.length <= FIELD_LIMITS.subNiche.max;
  return {
    signalId,
    publicLabel: String(example.publicLabel ?? ''),
    example: !useTopic,
    levels: [
      { level: 'main', text: reading.name, height: heights.main, competition: reading.competition },
      { level: 'sub', text: useTopic ? chosenTopic : String(example.sub ?? ''), height: heights.sub, competition: null },
      { level: 'micro', text: String(example.micro ?? ''), height: heights.micro, competition: 'low' },
    ],
  };
}

// --- "No sé, recomiéndame" sin IA -----------------------------------------------------------------

/**
 * Recomienda entre las señales recogidas, con la regla visible de contenido.md (sin pesos ocultos):
 *   passion  → la de más interés.
 *   standOut → la de menos competencia y, a igualdad, la de más interés.
 *   empate   → la primera que se recogió.
 * @param {object} rulesData
 * @param {string[]} collected ids en el orden en que se recogieron
 * @param {'passion'|'standOut'} answer
 * @returns {{ ok: true, signalId: string, name: string, rule: string } | { ok: false, reason: 'noSignals'|'invalidAnswer' }}
 */
export function recommendSignal(rulesData, collected, answer) {
  if (!NICHE_RECOMMEND_ANSWERS.includes(answer)) return fail('invalidAnswer');
  const seen = new Set();
  const readings = [];
  for (const id of Array.isArray(collected) ? collected : []) {
    if (typeof id !== 'string' || seen.has(id)) continue;
    seen.add(id);
    const reading = radarReading(rulesData, id);
    if (reading && reading.interest && reading.competition) readings.push(reading);
  }
  if (readings.length === 0) return fail('noSignals');
  let best = readings[0];
  for (const candidate of readings.slice(1)) {
    const ci = LEVEL_RANK[candidate.interest];
    const bi = LEVEL_RANK[best.interest];
    const cc = LEVEL_RANK[candidate.competition];
    const bc = LEVEL_RANK[best.competition];
    const better = answer === 'passion' ? ci > bi : cc < bc || (cc === bc && ci > bi);
    if (better) best = candidate; // en empate se queda la primera recogida
  }
  return { ok: true, signalId: best.id, name: best.name, rule: answer === 'passion' ? 'mostInterest' : 'leastCompetitionThenInterest' };
}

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

  let base; // niveles y etiqueta de partida, antes de las ediciones
  let extras = {};
  let origin;
  if (choice.type === 'path') {
    const items = Array.isArray(ctx?.proposals) ? ctx.proposals : [];
    const item = items.find((p) => p?.id === choice.proposalId);
    if (!item) return fail('unknownProposal');
    const read = readLevels(item);
    if (!read.ok) return fail('invalidChoice', read.field);
    const label = clean(item.publicLabel);
    base = { levels: read.levels, publicLabel: label };
    for (const [key, source] of [['pathAdvantage', item.advantage], ['pathRisk', item.risk]]) {
      if (typeof source === 'string' && source.trim()) extras[key] = source.trim();
    }
    origin = 'ai';
  } else if (choice.type === 'own') {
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

  const changed = LEVEL_FIELDS.some((field) => levels[field] !== base.levels[field]) || publicLabel !== base.publicLabel;
  if (choice.type === 'path' && changed) origin = 'aiEdited';

  extras = { ...extras, mainNiche: levels.mainNiche, subNiche: levels.subNiche, microNiche: levels.microNiche, publicLabel, choiceId: choice.type === 'path' ? choice.proposalId : 'own' };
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
 * Reglas de la zona 2. Además de la interfaz común (`prepare`, `refineProposals`), exponen las lecturas puras
 * para la vista: `recommend(ctx, answer)` y `ladder(ctx, signalId, topic)`. No hay `fallbackItems`: sin IA, la
 * salida es "Otro" (FR-048); la escalera de muestra solo enseña.
 */
export const NICHE_RULES = Object.freeze({
  prepare,
  refineProposals,
  recommend: (ctx, answer) => recommendSignal(ctx?.rulesData, ctx?.signals, answer),
  ladder: (ctx, signalId, topic) => ladder(ctx?.rulesData, signalId, topic),
  reading: (ctx, signalId) => radarReading(ctx?.rulesData, signalId),
});

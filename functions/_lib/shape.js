// Forma y tamaño de los datos que acepta el servidor. Nunca se reenvía texto libre a la IA:
// solo estos campos, ya acotados, llegan a las instrucciones de prompts.js.

export const MAX_BODY_BYTES = 32 * 1024;
const MAX_STRING = 2000;
const MAX_ITEMS = 60;
const MAX_DEPTH = 6;
const OPERATIONS_WITH_ZONE_KINDS = ['nicheBatch', 'stallRecommend', 'personas', 'goals'];

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isText = (v) => typeof v === 'string';
const isTextList = (v) => Array.isArray(v) && v.every(isText);
const isTextMap = (v) => isObject(v) && Object.values(v).every(isText);

/** Recorre el valor: solo JSON simple, cadenas y listas acotadas, sin claves peligrosas. */
export function withinLimits(value, depth = 0) {
  if (depth > MAX_DEPTH) return false;
  if (value === null || typeof value === 'boolean') return true;
  if (typeof value === 'number') return Number.isFinite(value);
  if (typeof value === 'string') return value.length <= MAX_STRING;
  if (Array.isArray(value)) return value.length <= MAX_ITEMS && value.every((v) => withinLimits(v, depth + 1));
  if (isObject(value)) {
    const keys = Object.keys(value);
    return keys.length <= MAX_ITEMS && keys.every((k) => k !== '__proto__' && k.length <= 80 && withinLimits(value[k], depth + 1));
  }
  return false;
}

const MAX_REVIEW_PIECE = 600;
const MAX_REVIEW_CRITERIA = 12;
const PIECE_KEY = /^[A-Za-z0-9_]{1,40}$/;
/** Revisión del mundo (010): solo piezas e ids de criterios; instrucción y descripciones las pone el servidor. */
const reviewLike = (d) => noInstruction(d) && isText(d.worldId) && d.worldId.length <= 40
  && isObject(d.pieces) && Object.keys(d.pieces).length >= 1 && Object.keys(d.pieces).length <= 5
  && Object.entries(d.pieces).every(([k, v]) => PIECE_KEY.test(k) && isText(v) && v.length <= MAX_REVIEW_PIECE)
  && Array.isArray(d.criteria) && d.criteria.length <= MAX_REVIEW_CRITERIA && d.criteria.every((c) => isObject(c) && isText(c.id) && c.id.length <= 40)
  && (d.deduce === undefined || isTextList(d.deduce));

const optionLike = (o) => isObject(o) && isText(o.text) && isText(o.pros) && isText(o.risks);
// `instruction` y `fixedChoices` que mande el navegador se ignoran: el servidor los busca por id (trusted.js).
const noInstruction = (d) => d.instruction === undefined || isText(d.instruction);
const common = (d) => noInstruction(d) && isText(d.gateId) && (d.approvedPieces === undefined || isTextMap(d.approvedPieces))
  && (d.playerContext === undefined || (isObject(d.playerContext) && (d.playerContext.interests === undefined || isTextList(d.playerContext.interests))));

/** Comprobaciones de cada operación sobre los datos ya acotados. */
const SHAPES = {
  proposeOptions: (d) => common(d)
    && (d.exclude === undefined || isTextList(d.exclude))
    && (d.extrasWanted === undefined || isTextList(d.extrasWanted))
    && (d.fixedChoices == null || (isObject(d.fixedChoices) && isTextList(d.fixedChoices.values))),
  commentOnAnswer: (d) => common(d) && isText(d.answer),
  recommend: (d) => common(d) && Array.isArray(d.options) && d.options.length >= 1 && d.options.every(optionLike),
  explainRecommendation: (d) => noInstruction(d) && isText(d.zoneId) && isObject(d.recommended) && isText(d.recommended.text)
    && Array.isArray(d.options) && d.options.every((o) => isObject(o) && isText(o.text))
    && Array.isArray(d.answers) && d.answers.every((a) => isObject(a) && isText(a.question) && isText(a.answer))
    && isText(d.draftReason ?? ''),
  explainOther: (d) => noInstruction(d) && isText(d.zoneId) && isText(d.text)
    && Array.isArray(d.sheetFields) && d.sheetFields.every((f) => isObject(f) && isText(f.id) && isText(f.label)),
  reviewWorld: (d) => reviewLike(d),
  proposeZoneItems: (d) => OPERATIONS_WITH_ZONE_KINDS.includes(d.kind) && noInstruction(d)
    && (d.pieces === undefined || isTextMap(d.pieces)) && (d.input === undefined || isObject(d.input)),
};

/** ¿Los datos de la operación tienen la forma y el tamaño permitidos? */
export function hasValidShape(operation, datos) {
  if (!Object.hasOwn(SHAPES, operation) || !isObject(datos) || !withinLimits(datos)) return false;
  try {
    return SHAPES[operation](datos);
  } catch {
    return false;
  }
}

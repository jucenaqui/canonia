// Reglas de la zona 3, audiencia (007, T021): cápsula con una persona principal y, si se quiere, una secundaria.
// Código puro: no importa nada, no conoce pantalla ni IA.
//
// Elección (`choice`), según contracts/zonas-jugables.md:
//   { type: 'capsule', primaryId, secondaryId?, ownPersonas? }
//   Los ids son los de las propuestas de la IA (p1, p2…) o los de las personas propias (own-1, own-2…).
//   `ownPersonas` lleva, por id, los campos de "Otra persona" de las que van en la cápsula. Las personas propias
//   solo viven en el juego hasta aprobar: aquí se validan y se pasan a la pieza como texto plano.
//   Esta zona no permite ediciones en la tarjeta: `edits` debe venir vacío.
//
// Pieza que arma `prepare`:
//   content  "Principal: Lucía, 25 a 34, México, le interesa… · Secundaria: …" (como mucho 500 caracteres).
//   extras   primary.<campo> y secondary.<campo> (age, sex, countries, interests, problems, desires, spending),
//            pendingFields (los que faltan, separados por comas: nunca se inventan, FR-027), choiceId (la principal).
//   origin   'ai' (todas de la IA), 'player' (todas propias) o 'aiEdited' (mezcla).
//   warnings 'personaNotLit' si la IA dijo que una persona de la cápsula no encaja con el nicho (aviso, no bloqueo);
//            'pendingFields' si queda algún dato por completar. Una persona propia no se evalúa: no avisa.
//
// Esta regla nunca aprueba ni suma chispas: solo arma un borrador. Aprobar es de `approveZoneChoice`.

const DEFAULT_FIELDS = Object.freeze(['age', 'sex', 'countries', 'interests', 'problems', 'desires', 'spending']);
const DEFAULT_OWN = Object.freeze({
  name: { required: true, min: 2, max: 30 },
  age: { required: false, min: 13, max: 99 },
  sex: { required: false, options: ['female', 'male', 'other', 'any'] },
  countries: { required: false, max: 80 },
  interests: { required: false, max: 120 },
  problems: { required: false, max: 140, oneOf: 'problemOrDesire' },
  desires: { required: false, max: 140, oneOf: 'problemOrDesire' },
  spending: { required: false, options: ['low', 'medium', 'high'] },
});
const OWN_ID = /^own-\d{1,2}$/;
const PERSONA_LINE_MAX = 240;
const CONTENT_MAX = 500;

const fail = (reason, field) => (field ? { ok: false, reason, field } : { ok: false, reason });
const isPlain = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const clean = (value) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '');
const text = (value) => (typeof value === 'number' && Number.isFinite(value) ? String(value) : clean(value));

const fieldsOf = (rulesData) => (Array.isArray(rulesData?.pieceFields) && rulesData.pieceFields.length ? rulesData.pieceFields.filter((f) => typeof f === 'string') : [...DEFAULT_FIELDS]);
const ownRulesOf = (rulesData) => (isPlain(rulesData?.ownFields) ? rulesData.ownFields : DEFAULT_OWN);
const labelOf = (rulesData, key, fallback) => (typeof rulesData?.summaryLabels?.[key] === 'string' ? rulesData.summaryLabels[key] : fallback);

/**
 * Valida los campos de una persona propia y los devuelve como texto plano por campo de la pieza.
 * @returns {{ ok: true, persona: { name: string, fields: Record<string, string> } } | { ok: false, reason: string, field?: string }}
 */
export function readOwnPersona(rulesData, raw) {
  if (!isPlain(raw)) return fail('invalidPersona');
  const rules = ownRulesOf(rulesData);
  const labels = isPlain(rulesData?.valueLabels) ? rulesData.valueLabels : {};
  const out = {};
  for (const [key, rule] of Object.entries(rules)) {
    const value = raw[key] === undefined || raw[key] === null ? '' : text(raw[key]);
    if (!value) {
      if (rule.required) return fail('invalidPersona', key);
      continue;
    }
    if (rule.options) {
      if (!rule.options.includes(value)) return fail('invalidPersona', key);
      out[key] = typeof labels[key]?.[value] === 'string' ? labels[key][value] : value;
      continue;
    }
    if (key === 'age') {
      const n = Number(value);
      if (!Number.isInteger(n) || n < (rule.min ?? 0) || n > (rule.max ?? 120)) return fail('invalidPersona', key);
      out[key] = String(n);
      continue;
    }
    if (value.length < (rule.min ?? 1) || value.length > (rule.max ?? 140)) return fail('invalidPersona', key);
    out[key] = value;
  }
  const oneOf = Object.entries(rules).filter(([, rule]) => rule.oneOf).map(([key]) => key);
  if (oneOf.length && !oneOf.some((key) => out[key])) return fail('invalidPersona', oneOf[0]);
  const { name, ...fields } = out;
  return { ok: true, persona: { name, fields } };
}

/** Persona de la IA como `{ name, fields, fit }`; los campos desconocidos quedan fuera (nunca se inventan). */
function readAiPersona(rulesData, item) {
  const name = clean(item?.name);
  if (!name) return null;
  const fields = {};
  for (const key of fieldsOf(rulesData)) {
    const value = text(item[key]);
    if (value) fields[key] = value;
  }
  return { name, fields, fit: item.fit === true ? true : item.fit === false ? false : null };
}

function personaLine(prefix, persona) {
  const f = persona.fields;
  const parts = [persona.name, f.age, f.countries,
    f.interests && `le interesa ${f.interests}`, f.problems && `problema: ${f.problems}`, f.desires && `desea: ${f.desires}`, f.spending && `gasto: ${f.spending}`]
    .filter(Boolean);
  const line = `${prefix}: ${parts.join(', ')}`;
  return line.length > PERSONA_LINE_MAX ? `${line.slice(0, PERSONA_LINE_MAX - 1).trimEnd()}…` : line;
}

/** Arma el borrador de la pieza audiencia. No escribe nada. */
function prepare(ctx, choice, edits = {}) {
  if (!isPlain(choice) || choice.type !== 'capsule') return fail('invalidChoice');
  if (isPlain(edits) && Object.keys(edits).length > 0) return fail('invalidEdit');
  const rulesData = ctx?.rulesData ?? {};
  const primaryId = typeof choice.primaryId === 'string' ? choice.primaryId : '';
  if (!primaryId) return fail('noPrimary');
  const secondaryId = choice.secondaryId === undefined || choice.secondaryId === null || choice.secondaryId === '' ? null : choice.secondaryId;
  if (secondaryId !== null && typeof secondaryId !== 'string') return fail('invalidChoice');
  if (secondaryId === primaryId) return fail('invalidChoice');
  if (choice.ownPersonas !== undefined && !isPlain(choice.ownPersonas)) return fail('invalidChoice');
  const proposals = Array.isArray(ctx?.proposals) ? ctx.proposals : [];

  const resolve = (id) => {
    if (OWN_ID.test(id)) {
      const raw = choice.ownPersonas?.[id];
      if (raw === undefined) return fail('unknownProposal');
      const read = readOwnPersona(rulesData, raw);
      return read.ok ? { ok: true, own: true, persona: { ...read.persona, fit: null } } : read;
    }
    const item = proposals.find((p) => p?.id === id);
    const persona = item ? readAiPersona(rulesData, item) : null;
    return persona ? { ok: true, own: false, persona } : fail('unknownProposal');
  };

  const primary = resolve(primaryId);
  if (!primary.ok) return primary;
  const secondary = secondaryId ? resolve(secondaryId) : null;
  if (secondary && !secondary.ok) return secondary;

  const extras = { choiceId: primaryId };
  const pending = [];
  const keys = fieldsOf(rulesData);
  for (const [prefix, entry] of [['primary', primary], ['secondary', secondary]]) {
    if (!entry) continue;
    extras[`${prefix}.name`] = entry.persona.name;
    for (const key of keys) {
      if (entry.persona.fields[key]) extras[`${prefix}.${key}`] = entry.persona.fields[key];
      else pending.push(`${prefix}.${key}`);
    }
  }
  extras.pendingFields = pending.join(',');

  const entries = [primary, secondary].filter(Boolean);
  const content = [
    personaLine(labelOf(rulesData, 'primary', 'Principal'), primary.persona),
    secondary && personaLine(labelOf(rulesData, 'secondary', 'Secundaria'), secondary.persona),
  ].filter(Boolean).join(' · ').slice(0, CONTENT_MAX);
  const allOwn = entries.every((e) => e.own);
  const allAi = entries.every((e) => !e.own);

  const warnings = [];
  if (entries.some((e) => !e.own && e.persona.fit === false)) warnings.push('personaNotLit');
  if (pending.length) warnings.push('pendingFields');

  return {
    ok: true,
    draft: { content, extras, origin: allOwn ? 'player' : allAi ? 'ai' : 'aiEdited', warnings, editable: [] },
  };
}

/** Deja las personas de la IA distintas por nombre, como mucho 6. La forma ya la validó el adaptador. */
function refineProposals(ctx, items) {
  const seen = new Set();
  return items.filter((item) => {
    const name = clean(item?.name).toLowerCase();
    if (!name || seen.has(name)) return false;
    seen.add(name);
    return true;
  }).slice(0, 6);
}

/** Reglas de la zona 3. Sin `fallbackItems`: sin IA, la salida es "Otra persona" (FR-048). */
export const AUDIENCE_RULES = Object.freeze({
  prepare,
  refineProposals,
  readOwn: (ctx, raw) => readOwnPersona(ctx?.rulesData, raw),
});

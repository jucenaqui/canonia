// Lógica pura de la zona 3 (audiencia), 007 T023: personas de la plaza, ficha corta, cápsula y "Otra persona".
// Sin DOM, sin three.js y sin importar la aplicación ni el dominio (A3): solo recibe datos del contenido y devuelve datos.
// Nada de lo que hay aquí aprueba ni suma chispas: hablar, iluminar y llevar a la cápsula solo informan (SC-003).
// La aplicación (audience-rules.js) vuelve a validar todo al armar la pieza; esto es solo lo que se ve.

const CAPSULE_MAX = 2;
const OWN_MAX = 2;
const BODY = 0x7b5cff;
const COLORS = Object.freeze([0x19c6e6, 0xd9b25a, 0xe86fa8, 0x6fd39a, 0x9d7bff, 0xff9b5e, 0x6fa8ff, 0xc4d36f]);
const MODELS = Object.freeze(['visitante-a', 'visitante-b']);

/** Sitios de la plaza, libres del pasillo central de los puentes (x entre 24,4 y 27,6) y de la cápsula y la terminal. */
const PLAZA_SLOTS = Object.freeze([
  { x: 20, z: -5.5 }, { x: 20, z: -2 }, { x: 20, z: 1.5 },
  { x: 31, z: -5.5 }, { x: 31, z: -2.5 }, { x: 31, z: 4.5 },
]);
/** Sitios de las personas propias (la terminal "Otra persona" está en 19,2 · 7,6). */
const OWN_SLOTS = Object.freeze([{ x: 22.5, z: 4.8 }, { x: 31, z: 7.5 }]);

/** Marca de los objetos que añade el juego, para quitarlos sin tocar los del contenido. */
export const AUDIENCE_DECOR = 'audience-decor';
/** ¿Es una persona de la plaza que añadió el juego? */
export const isPersonaSpec = (spec) => spec?.kind === 'persona';

const clean = (value) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '');
const text = (value) => (typeof value === 'number' && Number.isFinite(value) ? String(value) : clean(value));

/**
 * @param {object} data
 * @param {Record<string, object>} [data.ownFields] Campos de "Otra persona" (`rulesData.ownFields`).
 * @param {Record<string, Record<string, string>>} [data.valueLabels] Cómo se escriben los valores de lista (`rulesData.valueLabels`).
 * @param {number} [data.capsuleMax]
 */
export function createAudienceLogic({ ownFields = {}, valueLabels = {}, talkLabel = 'Hablar con', capsuleMax = CAPSULE_MAX } = {}) {
  /** @type {Map<string, object>} */
  const personas = new Map();
  let aiIds = [];
  let ownIds = [];
  let ownCounter = 0;
  /** Ids en la cápsula, en orden: el primero es el principal, el segundo el secundario. */
  let capsule = [];

  const limit = Math.min(capsuleMax, CAPSULE_MAX);
  const slotColor = (i) => COLORS[i % COLORS.length];

  function normalizeAi(item, index) {
    return {
      id: String(item.id), own: false, index, name: clean(item.name) || 'Persona', balloon: clean(item.balloon),
      age: text(item.age), country: text(item.countries), seeks: text(item.seeks) || text(item.desires) || text(item.problems),
      spending: text(item.spending), fit: item.fit === true ? true : item.fit === false ? false : null, fitReason: clean(item.fitReason),
    };
  }

  const api = {
    get capsuleMax() { return limit; },
    personaById: (id) => personas.get(id) ?? null,
    get aiCount() { return aiIds.length; },
    get ownCount() { return ownIds.length; },
    get ids() { return [...aiIds, ...ownIds]; },

    /** Sustituye a las personas de la IA por las nuevas. La cápsula conserva solo las que siguen existiendo. */
    setPersonas(items) {
      const keptNames = new Map(capsule.map((id) => [id, personas.get(id)?.name]));
      for (const id of aiIds) personas.delete(id);
      const usable = (Array.isArray(items) ? items : []).filter((i) => i && typeof i.id === 'string' && clean(i.name)).slice(0, PLAZA_SLOTS.length);
      // La cápsula conserva a quien siga siendo la misma persona: los ids (p1…) se reparten de nuevo con cada pedido.
      const names = new Map(capsule.map((id) => [id, keptNames.get(id)]));
      aiIds = usable.map((item, index) => { const p = normalizeAi(item, index); personas.set(p.id, p); return p.id; });
      capsule = capsule.filter((id) => personas.has(id) && (personas.get(id).own || personas.get(id).name === names.get(id)));
      return [...aiIds];
    },

    // --- Hablar: ficha corta y estado de iluminación ---

    /** ¿Brilla? Solo una persona evaluada por la IA y que encaja. Las propias no se evalúan. */
    isLit: (id) => personas.get(id)?.fit === true,
    /** `'lit'`, `'notLit'` o `'unevaluated'` (persona propia o sin dato de la IA). */
    fitOf(id) {
      const fit = personas.get(id)?.fit;
      return fit === true ? 'lit' : fit === false ? 'notLit' : 'unevaluated';
    },
    litIds: () => [...aiIds, ...ownIds].filter((id) => personas.get(id)?.fit === true),

    /**
     * Ficha corta: cuatro filas en este orden (Edad, País, Qué busca, Cuánto puede gastar). Lo que falta es `null`:
     * la pantalla escribe "Sin dato" (nunca se inventa, FR-027).
     */
    sheet(id) {
      const p = personas.get(id);
      if (!p) return null;
      return {
        id, name: p.name, balloon: p.balloon, own: p.own, fit: this.fitOf(id), fitReason: p.fitReason || null, inCapsule: capsule.includes(id),
        rows: [p.age || null, p.country || null, p.seeks || null, p.spending || null],
      };
    },

    // --- Cápsula: la primera persona es la principal, la segunda la secundaria, nunca más de dos ---

    get capsule() {
      return { primaryId: capsule[0] ?? null, secondaryId: capsule[1] ?? null, ids: [...capsule] };
    },
    inCapsule: (id) => capsule.includes(id),
    get canApprove() { return capsule.length > 0; },

    /** Lleva a una persona a la cápsula. `warn` avisa (no bloquea) si la IA dijo que no encaja. */
    capsuleAdd(id) {
      if (!personas.has(id)) return { ok: false, reason: 'unknownPersona' };
      if (capsule.includes(id)) return { ok: false, reason: 'duplicate' };
      if (capsule.length >= limit) return { ok: false, reason: 'full' };
      capsule.push(id);
      return { ok: true, role: capsule.length === 1 ? 'primary' : 'secondary', warn: personas.get(id).fit === false };
    },
    /** Saca a una persona. Si salía la principal, la secundaria pasa a ser la principal. */
    capsuleRemove(id) {
      const at = capsule.indexOf(id);
      if (at < 0) return { ok: false, reason: 'notInCapsule' };
      capsule.splice(at, 1);
      return { ok: true };
    },
    /** Reordena: la persona pasa a ser la principal y la que lo era pasa a secundaria. */
    capsuleMakePrimary(id) {
      const at = capsule.indexOf(id);
      if (at < 0) return { ok: false, reason: 'notInCapsule' };
      if (at === 0) return { ok: true, changed: false };
      capsule.splice(at, 1);
      capsule.unshift(id);
      return { ok: true, changed: true };
    },
    /** Cambia a una persona de la cápsula por otra de la plaza (sacar y traer en un solo paso). */
    capsuleSwap(outId, inId) {
      const at = capsule.indexOf(outId);
      if (at < 0) return { ok: false, reason: 'notInCapsule' };
      if (!personas.has(inId)) return { ok: false, reason: 'unknownPersona' };
      if (capsule.includes(inId)) return { ok: false, reason: 'duplicate' };
      capsule[at] = inId;
      return { ok: true, warn: personas.get(inId).fit === false };
    },

    /**
     * Elección para pedir la tarjeta de aprobar (contrato): `{ type: 'capsule', primaryId, secondaryId?, ownPersonas }`.
     * Sin principal no hay elección. Solo lleva a las personas propias que están en la cápsula.
     */
    choice() {
      if (!capsule.length) return { ok: false, reason: 'noPrimary' };
      const choice = { type: 'capsule', primaryId: capsule[0] };
      if (capsule[1]) choice.secondaryId = capsule[1];
      const own = {};
      for (const id of capsule) { const p = personas.get(id); if (p?.own) own[id] = { ...p.raw }; }
      choice.ownPersonas = own;
      return { ok: true, choice };
    },

    // --- "Otra persona" ---

    /** ¿Caben más personas propias? */
    get canAddOwn() { return ownIds.length < OWN_MAX; },

    /**
     * Valida los campos del formulario según el contenido. Devuelve la persona lista para la plaza.
     * `fields.age` puede venir como texto; las listas (`sex`, `spending`) con su código.
     * @returns {{ ok: true, persona: object } | { ok: false, field: string, reason: 'tooShort'|'tooLong'|'range'|'needProblemOrDesire'|'invalid'|'limit' }}
     */
    addOwn(fields) {
      if (ownIds.length >= OWN_MAX) return { ok: false, field: 'name', reason: 'limit' };
      const raw = {};
      for (const [key, rule] of Object.entries(ownFields)) {
        const value = text(fields?.[key]);
        if (!value) {
          if (rule.required) return { ok: false, field: key, reason: 'tooShort' };
          continue;
        }
        if (rule.options) {
          if (!rule.options.includes(value)) return { ok: false, field: key, reason: 'invalid' };
        } else if (key === 'age') {
          const n = Number(value);
          if (!Number.isInteger(n) || n < (rule.min ?? 13) || n > (rule.max ?? 99)) return { ok: false, field: key, reason: 'range' };
        } else {
          if (value.length < (rule.min ?? 1)) return { ok: false, field: key, reason: 'tooShort' };
          if (value.length > (rule.max ?? 140)) return { ok: false, field: key, reason: 'tooLong' };
        }
        raw[key] = value;
      }
      if (!raw.problems && !raw.desires) return { ok: false, field: 'problems', reason: 'needProblemOrDesire' };
      ownCounter += 1;
      const id = `own-${ownCounter}`;
      const persona = {
        id, own: true, index: PLAZA_SLOTS.length + ownIds.length, name: raw.name, balloon: raw.problems || raw.desires,
        age: raw.age ?? '', country: raw.countries ?? '', seeks: raw.desires || raw.problems || '',
        spending: raw.spending ? (valueLabels.spending?.[raw.spending] ?? raw.spending) : '',
        fit: null, fitReason: '', raw,
      };
      personas.set(id, persona);
      ownIds.push(id);
      return { ok: true, persona };
    },

    // --- Objetos del mundo ---

    /**
     * Objeto de una persona para la plaza: forma con color propio (o modelo de visitante), globo con lo que dice
     * como cartel y nombre en el botón de acción. Todo texto de la IA o del jugador se usa como texto plano.
     */
    personaSpec(id) {
      const p = personas.get(id);
      if (!p) return null;
      const slot = p.own ? OWN_SLOTS[ownIds.indexOf(id)] : PLAZA_SLOTS[aiIds.indexOf(id)];
      if (!slot) return null;
      const balloon = (p.balloon || p.name).slice(0, 80);
      return {
        id, kind: 'persona', personaId: id, choosable: false, pathRole: AUDIENCE_DECOR,
        model: MODELS[(p.own ? ownIds.indexOf(id) + 1 : aiIds.indexOf(id)) % MODELS.length],
        shape: 'cylinder', color: p.own ? BODY : slotColor(aiIds.indexOf(id)), tint: p.own ? BODY : slotColor(aiIds.indexOf(id)),
        name: balloon, short: `${p.name}: “${balloon}”`, action: `${talkLabel} ${p.name}`,
        x: slot.x, z: slot.z, height: 1.7, solid: 0.45, reach: 1.25,
      };
    },

    /** Objetos de las personas que están en la plaza (no en la cápsula). */
    plazaSpecs() {
      return [...aiIds, ...ownIds].filter((id) => !capsule.includes(id)).map((id) => this.personaSpec(id)).filter(Boolean);
    },
  };
  return api;
}

/** Posiciones de la plaza, para las pruebas de alcance. */
export const AUDIENCE_SLOTS = Object.freeze({ plaza: PLAZA_SLOTS, own: OWN_SLOTS });

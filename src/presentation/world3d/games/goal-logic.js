// Lógica pura de la zona 5 (meta a 90 días), 007 T035: la meta que se lleva al detector, la lectura de lo que dice el
// detector, los objetos que el juego pone en la zona (ejemplos, tres metas propuestas, meta aprobada) y "Mi meta".
// Sin DOM, sin three.js y sin importar la aplicación ni el dominio (A3): el detector vive en la aplicación; aquí solo se
// muestra su resultado. Nada de lo que hay aquí aprueba: elegir una meta solo pide abrir la tarjeta.

const GOLD = 0xd9b25a;
const CYAN = 0x19c6e6;
const VIOLET = 0x7b5cff;
const PINK = 0xe0529c;

/** Sitios libres de la zona 5 (x, z): fuera de los pasillos de los dos puentes y de los objetos fijos del contenido. */
const EXAMPLE_SLOTS = Object.freeze([{ x: -8, z: 24.4 }, { x: -4.8, z: 24.4 }]);
const PROPOSAL_SLOTS = Object.freeze([{ x: 3.8, z: 19.4 }, { x: 6.3, z: 19.4 }, { x: 8.8, z: 19.4 }]);
const APPROVED_SLOT = Object.freeze({ x: -3.9, z: 17.6 });
/** Pedazos de una meta rota, alrededor del detector. */
const SHARDS = Object.freeze([
  { dx: -0.9, dz: 1.5, h: 0.5, color: PINK }, { dx: 0.2, dz: 1.9, h: 0.25, color: CYAN }, { dx: 1.2, dz: 1.4, h: 0.7, color: VIOLET },
  { dx: -0.2, dz: 1.2, h: 0.35, color: PINK }, { dx: 1.6, dz: 0.4, h: 0.3, color: CYAN },
]);

const DECOR_ROLE = 'goal-decor';
const orb = (slot, extra) => ({ shape: 'orb', height: 1.1, solid: 0, reach: 1.15, x: slot.x, z: slot.z, ...extra });
const clean = (value) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '');

/** ¿Es un adorno que puso este juego? */
export const isGoalDecor = (spec) => spec?.pathRole === DECOR_ROLE;

/**
 * @param {object} data `GOAL_ZONE.rulesData`
 * @param {object} screen `GOAL_ZONE.screen`
 */
export function createGoalLogic(data, screen) {
  const find = (list, id) => (list ?? []).find((item) => item.id === id) ?? null;
  let carried = null;
  /** Metas propuestas vigentes: `{ id, itemId, text, detail, recommended, choice }`. */
  let proposals = [];

  return {
    get carried() { return carried; },
    get proposals() { return proposals.map((p) => ({ ...p })); },

    // --- La meta en la mano ---

    /** Toma una meta flotante (trampa o ejemplo). Devuelve la que se soltó, si llevaba otra. */
    take(spec) {
      const goalId = spec?.trapId ?? spec?.exampleId;
      const goal = goalId ? (find(data.traps, goalId) ?? find(data.examples, goalId)) : null;
      if (!goal) return { ok: false };
      if (carried?.spec.id === spec.id) return { ok: true, same: true, previous: null };
      const previous = carried;
      carried = { spec: { ...spec }, ref: { goalId }, text: goal.text, trap: Boolean(goal.trap), example: !goal.trap };
      return { ok: true, same: false, previous };
    },

    /** Suelta la meta en el detector. Devuelve la que llevaba, o null. */
    release() {
      const released = carried;
      carried = null;
      return released;
    },

    // --- Lo que dice el detector ---

    /**
     * Convierte la respuesta del detector en lo que se muestra: filas de criterios, la frase de PIX del primero que
     * falta (o la de "se iluminó") y, en una trampa, su explicación.
     */
    verdict(result, ref = {}) {
      const order = data.criteria ?? [];
      const rows = order.map((id) => ({ id, label: screen.criteriaLabels?.[id] ?? id, ok: result?.criteria?.[id] === true }));
      const passed = result?.passed === true;
      const first = rows.find((row) => !row.ok)?.id ?? null;
      const trap = result?.trap === true;
      return {
        passed,
        trap,
        rows,
        lineKey: passed ? 'goal90Days.passed' : (screen.brokenKeys?.[first] ?? null),
        explanation: trap ? (find(data.traps, ref.goalId)?.explanation ?? '') : '',
        failed: rows.filter((row) => !row.ok).map((row) => row.label),
      };
    },

    /** Aviso de una meta propia rota ("No cumple: … Puedes aprobarla igual…"), o ''. */
    brokenNote(verdict) {
      if (!verdict || verdict.passed) return '';
      return String(screen.own?.brokenNote ?? '').replace('{criterios}', () => verdict.failed.join(', '));
    },

    // --- Objetos del mundo ---

    /** Las dos metas de ejemplo de la fuente aprobada, para practicar (no se aprueban). */
    exampleSpecs(sourceKey) {
      return (data.examples ?? []).filter((e) => e.incomeLink === sourceKey).slice(0, EXAMPLE_SLOTS.length)
        .map((e, i) => orb(EXAMPLE_SLOTS[i], {
          id: e.id, kind: 'goal', exampleId: e.id, color: CYAN,
          name: `${screen.exampleBadge}: ${e.text}`, short: screen.objects.example.short, action: screen.objects.example.action,
        }));
    },

    /**
     * Guarda las tres metas que llegaron y devuelve sus objetos. El id del objeto es el que guarda la pieza como
     * `choiceId` (la plantilla, o p1… si es de la IA), así `setChosen` enciende la aprobada.
     */
    proposalSpecs(items) {
      proposals = (Array.isArray(items) ? items : []).slice(0, PROPOSAL_SLOTS.length).map((item) => {
        const template = typeof item.templateId === 'string' && item.templateId ? item.templateId : null;
        return {
          id: template ?? String(item.id),
          text: clean(item.summary) || clean(item.text),
          detail: template ? '' : [clean(item.text), clean(item.incomeLink)].filter(Boolean).join(' '),
          recommended: item.recommended === true,
          fromCatalog: Boolean(template),
          choice: template ? { type: 'fallback', templateId: template } : { type: 'proposal', proposalId: String(item.id) },
        };
      });
      return proposals.map((p, i) => orb(PROPOSAL_SLOTS[i], {
        id: p.id, kind: 'proposal', choosable: true, recommended: p.recommended, color: p.recommended ? GOLD : VIOLET,
        name: p.recommended ? `${screen.objects.proposal.name} ${i + 1}: ${screen.recommended}` : `${screen.objects.proposal.name} ${i + 1}`,
        short: screen.objects.proposal.short, action: screen.objects.proposal.action,
      }));
    },

    /** La elección de una meta propuesta (lo único que sale hacia la vista), o null. */
    choiceOf(id) {
      const found = proposals.find((p) => p.id === id);
      return found ? { ...found.choice } : null;
    },

    /** La meta aprobada, junto al detector. */
    approvedSpec() {
      return orb(APPROVED_SLOT, {
        id: 'approved-goal', kind: 'approved', color: GOLD,
        name: screen.objects.approved.name, short: screen.objects.approved.short, action: screen.objects.approved.action,
      });
    },

    /** Pedazos de la meta que se rompió ("imagen con errores"): adornos sin choque que el juego quita enseguida. */
    shardSpecs(detector) {
      return SHARDS.map((s, i) => ({
        id: `shard-${i}`, kind: 'readout', decor: true, pathRole: DECOR_ROLE, shape: 'box', color: s.color, name: '',
        x: detector.x + s.dx, z: detector.z + s.dz, width: 0.45, depth: 0.12, height: s.h, solid: 0,
      }));
    },

    // --- "Mi meta" ---

    /**
     * Lee los campos del formulario (todos como texto).
     * @returns {{ ok: true, choice: object } | { ok: false, field: string }}
     */
    ownChoice(fields) {
      const limits = data.ownFields ?? {};
      const bad = (field) => ({ ok: false, field });
      const indicator = String(fields?.indicator ?? '');
      if (!find(data.indicators, indicator)) return bad('indicator');
      const integer = (raw, min, max) => {
        const text = clean(String(raw ?? ''));
        if (!text) return { ok: true, value: null };
        const value = /^\d{1,6}$/.test(text) ? Number(text) : NaN;
        return value >= min && value <= max ? { ok: true, value } : { ok: false };
      };
      const target = integer(fields.target, limits.target.min, limits.target.max);
      if (!target.ok) return bad('target');
      const weeklyPosts = integer(fields.weeklyPosts, limits.weeklyPosts.min, limits.weeklyPosts.max);
      if (!weeklyPosts.ok) return bad('weeklyPosts');
      const text = clean(fields.text);
      if (text.length > limits.text.max) return bad('text');
      return {
        ok: true,
        choice: {
          type: 'own', indicator, target: target.value,
          deadlineDays: String(fields.deadlineDays ?? '') === String(data.deadlineDays) ? data.deadlineDays : null,
          weeklyPosts: weeklyPosts.value, ...(text ? { text } : {}),
        },
      };
    },
  };
}

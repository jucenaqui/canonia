// Lógica pura de la zona 5 (meta a 90 días), 007 T035: la meta que se lleva al detector, la lectura de lo que dice el
// detector, los objetos que el juego pone en la zona (ejemplos, tres metas propuestas, meta aprobada) y "Mi meta".
// Sin DOM, sin three.js y sin importar la aplicación ni el dominio (A3): el detector vive en la aplicación; aquí solo se
// muestra su resultado. Nada de lo que hay aquí aprueba: elegir una meta solo pide abrir la tarjeta.

import { practiceSpec, circleStrips } from '../../../content/world-1/layout.js';
import { ninetyGoal } from './goal-ninety-logic.js';

const GOLD = 0xd9b25a;
const CYAN = 0x19c6e6;
const VIOLET = 0x7b5cff;
const PINK = 0xe0529c;

/**
 * Sitios de la zona 5 (x, z), maqueta zona-meta.html: los ejemplos son los pedestales 6 y 7 de la práctica (las trampas, del 0 al 5, las
 * declara el contenido); las tres metas del jugador, junto a la salida norte, corridas 0,7 m al este para dejar libre el pasillo de 4 m.
 */
const EXAMPLE_FIRST = 6;
const PROPOSAL_SLOTS = Object.freeze([{ x: 3.1, z: 21.4 }, { x: 4.9, z: 19.6 }, { x: 6.7, z: 17.8 }]);
const APPROVED_SLOT = Object.freeze({ x: -3.9, z: 17.6 });
/** Altura del cartel de cada una de las tres metas: las lejanas más altas, para que no se tapen entre sí vistas desde la entrada. */
/** Sitio del tablero "Cómo se juega": junto al puente de entrada pero dentro de la zona (borde este en x 10; el tablero mide 2,5 m de ancho). */
const BOARD_AT = Object.freeze({ x: 8.3, z: 29.8 });
const BOARD_FACE = Object.freeze({ x: 13, z: 25 }); // mira al puente de entrada
/**
 * Choque del tablero (`tablero.glb` a 2,5 m): su base redonda baja y el panel con sus dos postes. El panel queda en diagonal (mira al puente),
 * así que se cubre con cinco cuadrados a lo largo de él.
 */
const BOARD_SOLIDS = (() => {
  const turn = Math.atan2(BOARD_FACE.x - BOARD_AT.x, BOARD_FACE.z - BOARD_AT.z);
  const along = [-0.85, -0.43, 0, 0.43, 0.85].map((o) => ({ dx: o * Math.cos(turn), dz: -o * Math.sin(turn), hx: 0.22, hz: 0.22, h: 2.2 }));
  return Object.freeze([...circleStrips(1.2, 0.5).map((s) => ({ dx: s.x, dz: 0, hx: s.w / 2, hz: s.d / 2, h: 0.3 })), ...along]);
})();
const PROPOSAL_SIGN_Y = Object.freeze([3.1, 2.7, 2.3]);
const SIGN_ROLE = 'goal-sign';
const PROPOSAL_SIGN_ID = 'sign-your-goals';
const VIOLET_SIGN = 0x7b5cff;
/** Pedazos de una meta rota, alrededor del detector. */
const SHARDS = Object.freeze([
  { dx: -0.9, dz: 1.5, h: 0.5, color: PINK }, { dx: 0.2, dz: 1.9, h: 0.25, color: CYAN }, { dx: 1.2, dz: 1.4, h: 0.7, color: VIOLET },
  { dx: -0.2, dz: 1.2, h: 0.35, color: PINK }, { dx: 1.6, dz: 0.4, h: 0.3, color: CYAN },
]);

const DECOR_ROLE = 'goal-decor';
const orb = (slot, extra) => ({ shape: 'orb', height: 1.1, solid: 0, reach: 1.15, x: slot.x, z: slot.z, ...extra });
const fill = (text, values) => Object.entries(values).reduce((out, [k, v]) => out.split(`{${k}}`).join(String(v)), String(text ?? ''));
const clean = (value) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '');

/** ¿Es un adorno que puso este juego? */
export const isGoalDecor = (spec) => spec?.pathRole === DECOR_ROLE;

/** ¿Es el cartel de grupo de las tres metas? */
export const isProposalsSign = (spec) => spec?.id === PROPOSAL_SIGN_ID;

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
      carried = { spec: { ...spec }, ref: { goalId }, text: goal.text, trap: Boolean(goal.trap), example: !goal.trap, guess: null };
      return { ok: true, same: false, previous };
    },

    /** Apuesta de la práctica (D113): `true` = "creo que aguanta", `false` = "creo que es trampa". Solo vale con una meta en la mano. */
    setGuess(holds) {
      if (!carried || typeof holds !== 'boolean') return false;
      carried.guess = holds;
      return true;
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

    /**
     * Compara la apuesta con lo que dijo el detector (D113). Sin apuesta, `guessed` es false y no hay acierto ni fallo.
     * Pasar una meta por el detector nunca aprueba nada ni da chispas: solo dice si acertó.
     * @param {{ passed: boolean, failed: string[] }} verdict
     * @param {boolean | null} guess
     * @param {string} [goalId] id de la meta de la fuente (trampa o ejemplo), para su explicación
     */
    judge(verdict, guess, goalId) {
      if (typeof guess !== 'boolean') return { guessed: false, correct: null, lines: [] };
      const correct = guess === verdict.passed;
      const practice = screen.practice ?? {};
      const lines = [correct ? practice.right : practice.wrong];
      const trap = find(data.traps, goalId);
      if (!verdict.passed) {
        lines.push(fill(practice.trapMissing, { criterios: verdict.failed.map((l) => String(l).toLowerCase()).join(', ') }));
        if (trap?.explanation) lines.push(trap.explanation);
      } else lines.push(practice.exampleExplanation);
      return { guessed: true, correct, lines: lines.filter(Boolean) };
    },

    /** Aviso de una meta propia rota ("No cumple: … Puedes aprobarla igual…"), o ''. */
    brokenNote(verdict) {
      if (!verdict || verdict.passed) return '';
      return String(screen.own?.brokenNote ?? '').replace('{criterios}', () => verdict.failed.join(', '));
    },

    // --- Objetos del mundo ---

    /** Las dos metas de ejemplo de la fuente aprobada: los pedestales 6 y 7 de la práctica, con el mismo cartel que las trampas (no se aprueban). */
    exampleSpecs(sourceKey) {
      return (data.examples ?? []).filter((e) => e.incomeLink === sourceKey).slice(0, 2)
        .map((e, i) => ({
          ...practiceSpec(EXAMPLE_FIRST + i, { id: e.id, exampleId: e.id }, e.short ?? e.text),
          short: screen.objects.example.short, action: screen.objects.example.action,
        }));
    },

    /** Carteles fijos de la zona (D113): el tablero "Cómo se juega" junto al puente de entrada y el de grupo de la práctica. Adornos sin foco. */
    signSpecs() {
      const signs = screen.signs;
      const sign = (id, x, z, lines, color, width, y, extra = {}) => ({
        id, kind: 'readout', decor: true, pathRole: SIGN_ROLE, shape: 'none', name: '', x, z, height: 0.1, solid: 0,
        sign: { lines: [...lines], color, width, y }, ...extra,
      });
      return [
        sign('sign-how-to', BOARD_AT.x, BOARD_AT.z, signs.howTo, GOLD, 2, 1.5, { shape: 'box', model: 'tablero', optional: true, faceTo: BOARD_FACE, color: 0xf7f8fc, width: 0.15, depth: 0.15, height: 2.5, solids: BOARD_SOLIDS, signFront: 0.45 }),
        sign('sign-practice', 1.4, 31, signs.practice, VIOLET_SIGN, 3.4, 5),
      ];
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
          indicator: typeof item.indicator === 'string' ? item.indicator : null,
          target: Number.isInteger(item.target) ? item.target : null,
          text: clean(item.summary) || clean(item.text),
          detail: template ? '' : [clean(item.text), clean(item.incomeLink)].filter(Boolean).join(' '),
          recommended: item.recommended === true,
          fromCatalog: Boolean(template),
          choice: template ? { type: 'fallback', templateId: template } : { type: 'proposal', proposalId: String(item.id) },
        };
      });
      return proposals.map((p, i) => orb(PROPOSAL_SLOTS[i], {
        id: p.id, kind: 'proposal', choosable: true, recommended: p.recommended, color: p.recommended ? GOLD : VIOLET, shape: 'goalPedestalGold', model: 'pedestal-dorado', optional: true, faceTo: { x: 13, z: 25 }, height: 2, solid: 0.65, solidHeight: 1.1, reach: 1.3,
        name: p.recommended ? `${screen.objects.proposal.name} ${i + 1}: ${screen.recommended}` : `${screen.objects.proposal.name} ${i + 1}`,
        short: screen.objects.proposal.short, action: screen.objects.proposal.action,
        sign: { lines: [p.recommended ? screen.signs.recommended : fill(screen.signs.goalN, { n: i + 1 }), 'Elígela y pruébala'], color: GOLD, width: 1.4, y: PROPOSAL_SIGN_Y[i] },
      }));
    },

    /** Cartel de grupo "TUS 3 METAS": sale con las tres metas y se quita con ellas. */
    proposalsSignSpec() {
      return {
        id: PROPOSAL_SIGN_ID, kind: 'readout', decor: true, pathRole: SIGN_ROLE, shape: 'none', name: '', x: 4.9, z: 19.6, height: 0.1, solid: 0,
        sign: { lines: [...screen.signs.yourGoals], color: GOLD, width: 3.4, y: 5.4 },
      };
    },

    /** La meta de una propuesta para los 90 días (`{ target, unit }`), o null si no trae un número. */
    ninetyOf(id) {
      const found = proposals.find((p) => p.id === id);
      return found ? ninetyGoal(data.ninety ?? {}, found) : null;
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

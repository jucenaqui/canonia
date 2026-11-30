// Lógica pura de la zona 2 (nicho), 007 T017: señales que se llevan, radar, yunque, caminos, "Otro" y "Recomiéndame".
// Sin DOM, sin three.js y sin importar la aplicación ni el dominio (A3): solo recibe datos del contenido y devuelve datos.
// Nada de lo que hay aquí aprueba ni suma chispas: recoger y lanzar señales solo informa (D71, SC-003).

const LEVEL_NUMBER = Object.freeze({ low: 1, medium: 2, high: 3 });
/** Alto (en metros) de una torre por nivel de lectura. */
const LEVEL_HEIGHT = Object.freeze({ 1: 0.8, 2: 1.5, 3: 2.2 });

/** Nivel de lectura ('low' | 'medium' | 'high') como número de 1 a 3 (2 si no se conoce). */
export const levelNumber = (level) => LEVEL_NUMBER[level] ?? 2;

const clean = (value) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '');

/**
 * ¿Tiene sentido el tema que escribió el jugador? Barato y amable: no juzga el tema, solo descarta lo que no
 * es una palabra reconocible (teclas al azar, solo símbolos, una letra repetida).
 * @returns {{ ok: true, topic: string } | { ok: false, reason: 'tooShort' | 'tooLong' | 'unclear' }}
 */
export function checkTopic(text) {
  const topic = clean(text);
  if (topic.length < 3) return { ok: false, reason: 'tooShort' };
  if (topic.length > 60) return { ok: false, reason: 'tooLong' };
  const letters = [...topic].filter((c) => /\p{L}/u.test(c)).length;
  if (letters / topic.length < 0.6) return { ok: false, reason: 'unclear' };
  if (!/[aeiouáéíóúüy]/i.test(topic)) return { ok: false, reason: 'unclear' }; // ninguna vocal: teclas al azar
  if (/(\p{L})\1{3,}/iu.test(topic)) return { ok: false, reason: 'unclear' }; // "aaaaa"
  if (/[^aeiouáéíóúüy\s\d\p{P}]{6,}/iu.test(topic)) return { ok: false, reason: 'unclear' }; // "qwrtpsdf"
  return { ok: true, topic };
}

/** Posiciones (en la zona 2) de lo que el juego añade. Libres de los pasillos de los puentes y de los objetos fijos. */
const PATH_SLOTS = Object.freeze([{ x: 19.5, z: -25.8 }, { x: 22.5, z: -25.8 }, { x: 25.5, z: -25.8 }, { x: 28.5, z: -25.8 }]);
const INTEREST_ROW = Object.freeze({ x: 29.9, z: -21.9, step: 1.1 });
const COMPETITION_ROW = Object.freeze({ x: 29.9, z: -20.1, step: 1.1 });
const LADDER_ROW = Object.freeze({ x: 29.6, z: -15.7, step: 1.9 });

const GOLD = 0xd9b25a;
const CYAN = 0x19c6e6;
const VIOLET = 0x7b5cff;
const GREY = 0x9aa3c2;

/** Marca de los objetos que añade el juego, para quitarlos después sin tocar los del contenido. */
export const NICHE_DECOR = 'niche-decor';

/**
 * @param {object} data
 * @param {{ id: string, name: string, interest: string, competition: string }[]} data.signals Las nueve señales con su lectura.
 * @param {Record<string, { main: string, sub: string, micro: string, publicLabel: string }>} data.ladders
 * @param {{ main: number, sub: number, micro: number }} data.ladderHeights
 * @param {{ passion?: string, standOut?: string }} [data.recommend]
 * @param {Record<string, { required?: boolean, min?: number, max?: number }>} [data.ownFields]
 * @param {string[]} [data.initialCollected] Señales ya recogidas en la partida (al recargar).
 */
export function createNicheLogic({ signals, ladders, ladderHeights, ownFields = {}, initialCollected = [] }) {
  const byId = new Map(signals.map((s) => [s.id, s]));
  const collected = initialCollected.filter((id) => byId.has(id));
  const launched = [];
  let carried = null;
  let lastReading = null;

  function readingOf(signal) {
    return {
      signalId: signal.id, name: signal.name, interest: signal.interest, competition: signal.competition,
      interestN: levelNumber(signal.interest), competitionN: levelNumber(signal.competition),
    };
  }

  return {
    signalById: (id) => byId.get(id) ?? null,
    get carried() { return carried; },
    get collected() { return [...collected]; },
    get launched() { return [...launched]; },
    get lastReading() { return lastReading; },

    /**
     * Toma una señal en la mano. Si ya llevaba otra, la anterior se suelta (`previous`) para devolverla al mundo.
     * Recogerla la anota como contexto y nada más: no suma chispas ni aprueba.
     * @returns {{ ok: false, reason: 'unknownSignal' } | { ok: true, signal: object, previous: string | null, firstTime: boolean }}
     */
    pickUp(signalId) {
      const signal = byId.get(signalId);
      if (!signal) return { ok: false, reason: 'unknownSignal' };
      if (carried === signalId) return { ok: true, signal, previous: null, firstTime: false };
      const previous = carried;
      carried = signalId;
      const firstTime = !collected.includes(signalId);
      if (firstTime) collected.push(signalId);
      return { ok: true, signal, previous, firstTime };
    },

    /** Lanza la señal de la mano al radar: devuelve sus lecturas (orientación general, no datos medidos). */
    throwAtRadar() {
      if (!carried) return { ok: false, reason: 'emptyHand' };
      const signal = byId.get(carried);
      carried = null;
      const firstTime = !launched.includes(signal.id);
      if (firstTime) launched.push(signal.id);
      lastReading = readingOf(signal);
      return { ok: true, signal, reading: lastReading, firstTime };
    },

    /** Luces (interés) y torres (competencia) que el radar muestra para una lectura. */
    radarMarks(reading) {
      return { lights: reading.interestN, towers: Array.from({ length: reading.competitionN }, (_, i) => LEVEL_HEIGHT[i + 1]) };
    },

    /**
     * Escalera del yunque: nicho principal, subnicho y micro nicho, con torres que bajan. La altura del principal parte
     * de la competencia de su lectura; los siguientes niveles la reducen (`ladderHeights`).
     */
    ladderFor(signalId, topic) {
      const signal = byId.get(signalId);
      if (!signal) return null;
      const example = ladders[signalId] ?? null;
      const base = LEVEL_HEIGHT[levelNumber(signal.competition)];
      const sub = clean(topic) || example?.sub || '';
      return {
        signalId,
        levels: [
          { key: 'main', text: signal.name, height: round(base * ladderHeights.main) },
          { key: 'sub', text: sub, height: round(base * ladderHeights.sub) },
          { key: 'micro', text: example?.micro ?? '', height: round(base * ladderHeights.micro), example: true },
        ],
      };
    },

    /**
     * "Recomiéndame" sin IA: entre las señales recogidas, por la regla visible (F01).
     * `passion` elige la de más interés; `standOut`, la de menos competencia y, a igual competencia, la de más interés.
     * Con empate gana la primera que se recogió.
     */
    recommend(answerId) {
      const pool = collected.map((id) => byId.get(id)).filter(Boolean);
      if (!pool.length) return { ok: false, reason: 'noSignals' };
      const standOut = answerId === 'standOut';
      let best = pool[0];
      for (const signal of pool.slice(1)) {
        const interest = levelNumber(signal.interest) - levelNumber(best.interest);
        const competition = levelNumber(best.competition) - levelNumber(signal.competition); // más baja es mejor
        if (standOut ? (competition > 0 || (competition === 0 && interest > 0)) : interest > 0) best = signal;
      }
      return { ok: true, signalId: best.id, signal: best, rule: standOut ? 'standOut' : 'passion' };
    },

    /** Valida los campos de "Otro" y arma la elección del contrato (`{ type: 'own', ... }`). */
    ownChoice(fields) {
      const out = { type: 'own' };
      for (const key of ['mainNiche', 'subNiche', 'microNiche', 'publicLabel']) {
        const value = clean(fields?.[key]);
        const rule = ownFields[key] ?? {};
        if (!value) {
          if (rule.required) return { ok: false, field: key, reason: 'tooShort' };
          continue;
        }
        if (value.length < (rule.min ?? 1)) return { ok: false, field: key, reason: 'tooShort' };
        if (value.length > (rule.max ?? 120)) return { ok: false, field: key, reason: 'tooLong' };
        out[key] = value;
      }
      return { ok: true, choice: out };
    },

    /** Elección de un camino propuesto (el id lo pone la aplicación). */
    pathChoice: (proposalId) => ({ type: 'path', proposalId: String(proposalId) }),

    /**
     * Objetos del mundo para los caminos propuestos: una pasarela con cartel por camino (de 2 a 4), la recomendada en dorado.
     * Los textos de la IA solo se usan como texto plano.
     */
    pathSpecs(items) {
      const usable = (Array.isArray(items) ? items : []).filter((item) => item && typeof item.id === 'string').slice(0, PATH_SLOTS.length);
      return usable.map((item, i) => {
        const label = clean(item.publicLabel) || clean(item.subNiche) || clean(item.mainNiche) || 'Camino';
        const pros = [clean(item.advantage) && `Ventaja: ${clean(item.advantage)}`, clean(item.risk) && `Riesgo: ${clean(item.risk)}`].filter(Boolean).join(' ');
        return {
          id: item.id, kind: 'path', choosable: true, pathRole: NICHE_DECOR, recommended: Boolean(item.recommended),
          shape: 'box', width: 2.4, depth: 1.5, color: item.recommended ? GOLD : VIOLET,
          name: label.slice(0, 40),
          short: [clean(item.mainNiche), clean(item.subNiche), clean(item.microNiche)].filter(Boolean).join(' › ') + (pros ? `. ${pros}` : ''),
          action: 'Subir a este camino',
          x: PATH_SLOTS[i].x, z: PATH_SLOTS[i].z, height: 0.3, solid: 0, reach: 1.4,
        };
      });
    },

    /** Objetos decorativos (sin cartel ni aro) del radar: luces de interés y torres de competencia. */
    radarSpecs(reading) {
      const marks = this.radarMarks(reading);
      const lights = Array.from({ length: marks.lights }, (_, i) => ({
        id: `radar-light-${i}`, kind: 'readout', decor: true, pathRole: NICHE_DECOR, shape: 'orb', color: CYAN, name: '',
        x: INTEREST_ROW.x + i * INTEREST_ROW.step, z: INTEREST_ROW.z, height: 0.7, solid: 0,
      }));
      const towers = marks.towers.map((height, i) => ({
        id: `radar-tower-${i}`, kind: 'readout', decor: true, pathRole: NICHE_DECOR, shape: 'box', width: 0.9, depth: 0.9, color: GOLD, name: '',
        x: COMPETITION_ROW.x + i * COMPETITION_ROW.step, z: COMPETITION_ROW.z, height, solid: 0,
      }));
      return [...lights, ...towers];
    },

    /** Torres del yunque, de más alta a más baja. */
    ladderSpecs(ladder) {
      return ladder.levels.map((level, i) => ({
        id: `anvil-tower-${level.key}`, kind: 'readout', decor: true, pathRole: NICHE_DECOR, shape: 'box', width: 1.1, depth: 1.1, color: [VIOLET, GREY, CYAN][i],
        name: '', x: LADDER_ROW.x + i * LADDER_ROW.step, z: LADDER_ROW.z, height: Math.max(level.height, 0.3), solid: 0,
      }));
    },
  };
}

function round(n) { return Math.round(n * 100) / 100; }

/** ¿Es una especificación de objeto que añadió el juego? */
export const isDecorSpec = (spec) => spec?.pathRole === NICHE_DECOR;
/** ¿Es un camino propuesto? */
export const isPathSpec = (spec) => spec?.kind === 'path';

// Lógica pura de la escalada de la zona 2 (007, T061; D77 a D80): pisos y transiciones, caídas, tandas, plataforma propia,
// competidores y la torre aprobada rehecha desde `extras`. Sin DOM, sin three.js y sin importar la aplicación ni el dominio
// (A3): solo recibe datos del contenido y devuelve datos.
//
// Regla de oro: nada de lo que hay aquí aprueba. Subir, saltar, pedir otras opciones, escribir la propia, caer y llegar a la
// cima solo mueven al personaje o piden abrir la tarjeta (`onOpenCard`); "Aprobar" vive en la tarjeta (screens/zone.js).
//
// Pisos: 1 base (el puesto: nicho principal), 2 subnichos (3 plataformas), 3 micro nichos (3 plataformas del subnicho
// pisado) y 4 cima (1 plataforma, la del micro nicho pisado).

import { NICHE_COMPETITORS, NICHE_CLIMB_TEXT, NICHE_COMPETITION_STYLE, NICHE_LEVEL_TEXTS, NICHE_STALLS } from '../../../content/world-1/zone-niche.js';

/**
 * Ajustes de la torre, fáciles de cambiar.
 *
 * `oneTapFullJump`: decidido por el dueño (D81): un toque da el salto completo. El salto del juego se corta al soltar (mínimo 0,4 m, `PHYSICS3D`) y la
 * maqueta aprobada daba el salto completo con un solo toque. Los saltos de la torre (1,5 m de subida y de 2 a 2,3 m de hueco)
 * piden el salto completo. `true` = un toque da el salto completo en la torre (como la maqueta); `false` = como en el resto
 * del mundo (hay que mantener pulsado). Lo lee `climb-game.js` (T062); la física del resto del mundo no cambia.
 *
 * `fallDepth`: metros bajo el piso en los que la torre da por caído al personaje (antes del `FALL_LIMIT` de -10).
 * `freshBatchLimit`: tandas nuevas por mazo antes de empezar a repasar (D80; la aplicación pone el mismo límite).
 */
export const CLIMB_TUNING = Object.freeze({
  oneTapFullJump: true,
  fallDepth: 4,
  freshBatchLimit: 5,
});

/** Pisos de la torre. */
export const FLOOR = Object.freeze({ BASE: 1, SUB: 2, MICRO: 3, SUMMIT: 4 });

const LEVELS = ['high', 'medium', 'low', 'unknown'];
const clean = (value) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '');
const levelOf = (value) => (LEVELS.includes(value) ? value : 'unknown');
const fill = (template, values) => String(template).replace(/\{(\w+)\}/g, (_, key) => String(values[key] ?? ''));

/** Competidores de una plataforma: de la tabla del contenido según el piso y la competencia, nunca de la IA. */
export function competitorsFor(floor, competition, table = NICHE_COMPETITORS) {
  if (floor === FLOOR.BASE) return table.base[competition] ?? 0;
  if (floor === FLOOR.SUB || floor === FLOOR.MICRO) return table.tier[competition] ?? 0;
  return 0;
}

/** ¿Se cayó? A `depth` metros por debajo del piso que pisaba (4 por defecto, antes del límite de caída del mundo). */
export function fallDetected(bodyY, platformTop, depth = CLIMB_TUNING.fallDepth) {
  return bodyY < platformTop - depth;
}

/** Plataformas (0 izquierda, 1 centro, 2 derecha) que ocupa una tanda de `count` opciones: 1 al centro, 2 a los lados, 3 las tres. */
export function slotsFor(count) {
  if (count <= 0) return [];
  if (count === 1) return [1];
  if (count === 2) return [0, 2];
  return [0, 1, 2];
}

/** Las opciones de una tanda puestas en sus tres plataformas (`null` donde no hay). */
export function arrangeOptions(options) {
  const list = Array.isArray(options) ? options.filter(Boolean).slice(0, 3) : [];
  const slots = [null, null, null];
  slotsFor(list.length).forEach((slot, i) => { slots[slot] = list[i]; });
  return slots;
}

/**
 * Recorta un texto a `max` caracteres por palabras (la etiqueta pública por defecto de lo propio o de lo de respaldo).
 * @returns {string}
 */
export function deriveLabel(text, max = 40) {
  const words = clean(text).split(' ').filter(Boolean);
  let out = '';
  for (const word of words) {
    const next = out ? `${out} ${word}` : word;
    if (next.length > max) break;
    out = next;
  }
  return out || clean(text).slice(0, max);
}

/**
 * ¿Sirve el texto que escribió el jugador para una plataforma propia? Mínimo 3 letras; el máximo lo pone el piso
 * (80 el subnicho, 120 el micro nicho).
 * @returns {{ ok: true, text: string } | { ok: false, reason: 'tooShort' | 'tooLong' }}
 */
export function checkOwnText(text, max, min = NICHE_CLIMB_TEXT.own.min) {
  const value = clean(text);
  if ([...value].filter((c) => /\p{L}/u.test(c)).length < min) return { ok: false, reason: 'tooShort' };
  if (value.length > max) return { ok: false, reason: 'tooLong' };
  return { ok: true, text: value };
}

/**
 * Pone la plataforma propia en el centro. Las otras dos quedan intactas; con menos de tres opciones, la que estaba al
 * centro pasa a un lado libre (nadie se pierde). Devuelve siempre tres plataformas (`null` donde no hay nada).
 * D86: con `refined` (la versión que armó la IA a partir del texto) la plataforma muestra ese nombre, su competencia estimada
 * y su ventaja y riesgo; sin ella queda el texto propio, con la competencia sin medir.
 */
export function withOwnOption(options, text, ownTag = NICHE_CLIMB_TEXT.own.tag, refined = null) {
  const slots = (Array.isArray(options) && options.length === 3) ? [...options] : arrangeOptions(options);
  const own = refined && typeof refined.name === 'string' ? {
    id: null, own: true, name: clean(refined.name), competition: refined.competition, tag: ownTag, source: 'ai', recommended: false,
    advantage: refined.advantage, risk: refined.risk, ...(refined.publicLabel ? { publicLabel: refined.publicLabel } : {}),
  } : {
    id: null, own: true, name: clean(text), competition: 'unknown', tag: ownTag, source: 'own', recommended: false,
    advantage: NICHE_LEVEL_TEXTS.unknownOwn.advantage, risk: NICHE_LEVEL_TEXTS.unknownOwn.risk,
  };
  if (slots[1] && slots.some((o) => !o)) {
    const free = slots[0] ? 2 : 0;
    slots[free] = slots[1];
  }
  slots[1] = own;
  return slots;
}

/**
 * La torre aprobada rehecha desde `extras` de la pieza (no desde las opciones guardadas, que pueden haberse sustituido):
 * nombres y competencia de los tres niveles, la etiqueta de la bandera y la ventaja y el riesgo. `null` si no sirve.
 */
export function towerFromExtras(extras, stalls = NICHE_STALLS, competitors = NICHE_COMPETITORS) {
  if (!extras || typeof extras !== 'object') return null;
  const main = clean(extras.mainNiche); const sub = clean(extras.subNiche); const micro = clean(extras.microNiche);
  if (!main || !sub || !micro) return null;
  const stall = stalls.find((s) => s.id === extras.stallId);
  const baseCompetition = stall ? stall.competition : 'unknown';
  const subCompetition = levelOf(extras.subCompetition);
  const microCompetition = levelOf(extras.microCompetition);
  return {
    stallId: typeof extras.stallId === 'string' ? extras.stallId : 'other',
    base: { name: main, competition: baseCompetition, competitors: competitorsFor(FLOOR.BASE, baseCompetition, competitors) },
    sub: { name: sub, competition: subCompetition, competitors: competitorsFor(FLOOR.SUB, subCompetition, competitors) },
    micro: { name: micro, competition: microCompetition, competitors: competitorsFor(FLOOR.MICRO, microCompetition, competitors) },
    flag: clean(extras.publicLabel) || deriveLabel(micro),
    advantage: clean(extras.pathAdvantage),
    risk: clean(extras.pathRisk),
  };
}

/**
 * @param {object} [options]
 * @param {readonly object[]} [options.stalls] Los nueve puestos (contenido).
 * @param {typeof NICHE_COMPETITORS} [options.competitors] Tabla de competidores.
 * @param {typeof NICHE_CLIMB_TEXT} [options.texts] Textos de la escalada.
 * @param {typeof NICHE_COMPETITION_STYLE} [options.styles] Rótulos de competencia.
 * @param {typeof CLIMB_TUNING} [options.tuning]
 * @param {(choice: object) => void} [options.onOpenCard] La cima pide abrir la tarjeta con esta elección (nunca aprueba).
 */
export function createClimbLogic({
  stalls = NICHE_STALLS, competitors = NICHE_COMPETITORS, texts = NICHE_CLIMB_TEXT, styles = NICHE_COMPETITION_STYLE,
  tuning = CLIMB_TUNING, onOpenCard = () => {},
} = {}) {
  let stage = 'plaza'; // plaza | tower | approved
  let stallId = null;
  let ownMain = null;
  let base = null;
  let subs = [null, null, null];
  let micros = [null, null, null];
  let summit = null;
  let current = null;
  let approved = null;
  const visited = new Set();
  /** Mazos vistos por puesto: lo que ya se trajo y dónde está el jugador (la aplicación guarda las tandas). */
  const decksByStall = new Map();

  const stallKey = () => (stallId === 'other' ? `other:${ownMain}` : stallId);
  const decks = () => {
    const key = stallKey();
    if (!decksByStall.has(key)) decksByStall.set(key, new Map());
    return decksByStall.get(key);
  };

  function reset() {
    stage = 'plaza'; stallId = null; ownMain = null; base = null; subs = [null, null, null]; micros = [null, null, null];
    summit = null; current = null; approved = null; visited.clear();
  }

  const makeLevel = (floor, slot, data, parent) => ({ floor, slot, data, parent, competitors: competitorsFor(floor, data.competition, competitors) });

  /** Llega a una plataforma: ajusta lo que ya no corresponde (los micro nichos de otro subnicho, la cima de otro micro nicho). */
  function arrive(level) {
    const first = !visited.has(level);
    visited.add(level);
    current = level;
    if (level.floor === FLOOR.BASE) { micros = [null, null, null]; summit = null; }
    else if (level.floor === FLOOR.SUB) {
      if (micros.some((m) => m && m.parent !== level)) { micros = [null, null, null]; summit = null; }
    } else if (level.floor === FLOOR.MICRO) {
      if (!summit || summit.parent !== level) {
        const label = level.data.publicLabel || deriveLabel(level.data.name);
        summit = makeLevel(FLOOR.SUMMIT, 0, { name: label, label, competition: 'unknown' }, level);
        summit.competitors = 0;
      }
    }
    return first;
  }

  function levelAt(floor, slot) {
    if (floor === FLOOR.BASE) return base;
    if (floor === FLOOR.SUB) return subs[slot] ?? null;
    if (floor === FLOOR.MICRO) return micros[slot] ?? null;
    if (floor === FLOOR.SUMMIT) return summit;
    return null;
  }

  function choiceOf() {
    if (!current || current.floor !== FLOOR.SUMMIT) return null;
    const microLevel = current.parent;
    const subLevel = microLevel.parent;
    // D87: si la IA convirtió lo escrito (source 'ai'), la elección lleva su competencia estimada para guardarla en la pieza.
    const pick = (level) => {
      const d = level.data;
      if (!d.own) return { id: d.id };
      if (d.source !== 'ai') return { own: d.name };
      return { own: d.name, refined: { competition: d.competition, advantage: d.advantage, risk: d.risk } };
    };
    return { type: 'climb', stallId, ...(stallId === 'other' ? { ownMain } : {}), sub: pick(subLevel), micro: pick(microLevel) };
  }

  const deckState = (key) => decks().get(key) ?? { index: 0, total: 0, exhausted: false };

  const api = {
    /** Solo lectura. */
    get state() { return Object.freeze({ stage, stallId, ownMain, floor: current?.floor ?? 0 }); },
    get current() { return current; },
    get tower() { return approved; },
    get tuning() { return tuning; },

    /** El puesto sube a su torre. `null` si el puesto no existe o, en "Otro", falta el nicho principal escrito (2 a 80). */
    enterTower({ stallId: id, ownMain: own } = {}) {
      const stall = stalls.find((s) => s.id === id);
      const main = clean(own);
      if (!stall && !(id === 'other' && main.length >= 2 && main.length <= 80)) return null;
      reset();
      stage = 'tower'; stallId = id; ownMain = id === 'other' ? main : null;
      const name = stall ? stall.name : main;
      const competition = stall ? stall.competition : 'unknown';
      base = makeLevel(FLOOR.BASE, 0, { name, competition, stallId: id }, null);
      arrive(base);
      return base;
    },

    /** Vuelve a los puestos (el portal). Lo aprobado y las tandas vistas no se pierden. */
    leaveTower() { reset(); },

    /** Los datos del piso base (nombre, competencia y competidores). */
    baseOf() { return base ? { name: base.data.name, competition: base.data.competition, competitors: base.competitors, stallId } : null; },

    /**
     * Pone las plataformas de un piso desde una tanda (1 a 3 opciones, o tres plataformas ya acomodadas, p. ej. con la propia).
     * Los subnichos cuelgan del piso base y los micro nichos, del subnicho que se pisa. Devuelve lo colocado.
     */
    setOptions(floor, options) {
      if (stage !== 'tower' || !current) return [];
      if (floor === FLOOR.SUB && current.floor === FLOOR.BASE) {
        const arranged = (Array.isArray(options) && options.length === 3) ? options : arrangeOptions(options);
        subs = arranged.map((option, slot) => (option ? makeLevel(FLOOR.SUB, slot, option, base) : null));
        micros = [null, null, null]; summit = null;
        return subs.filter(Boolean).map((level) => ({ slot: level.slot, option: level.data, competitors: level.competitors, level }));
      }
      if (floor === FLOOR.MICRO && current.floor === FLOOR.SUB) {
        const arranged = (Array.isArray(options) && options.length === 3) ? options : arrangeOptions(options);
        micros = arranged.map((option, slot) => (option ? makeLevel(FLOOR.MICRO, slot, option, current) : null));
        summit = null;
        return micros.filter(Boolean).map((level) => ({ slot: level.slot, option: level.data, competitors: level.competitors, level }));
      }
      return [];
    },

    /** Las plataformas que hay ahora en un piso (solo las que existen). */
    levelsAt(floor) {
      if (floor === FLOOR.BASE) return base ? [base] : [];
      if (floor === FLOOR.SUB) return subs.filter(Boolean);
      if (floor === FLOOR.MICRO) return micros.filter(Boolean);
      return summit ? [summit] : [];
    },

    /** El personaje cayó sobre una plataforma. Se sube de uno en uno: no se salta un piso. */
    land(floor, slot = 0) {
      if (stage === 'plaza' || !current) return { ok: false };
      const level = levelAt(floor, slot);
      if (!level || floor > current.floor + 1) return { ok: false };
      const first = arrive(level);
      return { ok: true, level, first, status: api.status() };
    },

    /**
     * Cayó al vacío (a `fallDepth` m bajo el piso). Dejarse caer baja un piso; un salto fallido repite el piso; desde el
     * piso base, o con la torre aprobada, vuelve al piso base. Sin chispas ni contador de ayuda (D80).
     * @param {{ jumped?: boolean }} [info] `jumped`: dejó el suelo saltando.
     */
    fall({ jumped = false } = {}) {
      if (stage === 'plaza' || !current) return null;
      let target; let kind;
      if (stage === 'approved' || current.floor === FLOOR.BASE) { target = base; kind = current === base ? 'same' : 'base'; }
      else if (jumped) { target = current; kind = 'same'; }
      else { target = current.parent; kind = 'below'; }
      arrive(target);
      return { kind, level: target, loseSparks: false, countsForHelp: false };
    },

    /** "Bajar un piso": al piso de abajo (en el piso base no hace nada). */
    stepDown() {
      if (stage === 'plaza' || !current || current.floor === FLOOR.BASE) return null;
      arrive(current.parent);
      return current;
    },

    /**
     * Botón de acción en la torre. En la cima, junto al mástil, pide abrir la tarjeta (nunca aprueba); en otro sitio, baja un piso.
     * @param {{ nearFlag?: boolean }} [info]
     */
    pressAction({ nearFlag = false } = {}) {
      if (stage === 'plaza' || !current) return { type: 'none' };
      if (current.floor === FLOOR.SUMMIT && nearFlag) {
        if (stage !== 'tower') return { type: 'none' };
        const choice = choiceOf();
        if (!choice) return { type: 'none' };
        try { onOpenCard(choice); } catch { /* quien abre la tarjeta falló: la torre sigue */ }
        return { type: 'openCard', choice };
      }
      if (current.floor > FLOOR.BASE) { const level = api.stepDown(); return { type: 'down', level }; }
      return { type: 'none' };
    },

    /** Lo que se escribe en la barra de estado de la torre: "Piso 1 · Viajes · 6 competidores", "Cima"… */
    status() {
      if (!current) return null;
      const label = (competition) => styles[competition]?.label ?? styles.unknown.label;
      let title;
      if (current.floor === FLOOR.BASE) {
        const count = current.competitors;
        title = fill(count === 1 ? texts.status.baseOne : texts.status.base, { name: current.data.name, count });
      } else if (current.floor === FLOOR.SUB) title = fill(texts.status.sub, { level: label(current.data.competition) });
      else if (current.floor === FLOOR.MICRO) title = fill(texts.status.micro, { level: label(current.data.competition) });
      else title = texts.status.summit;
      return { floor: current.floor, title };
    },

    /** El mazo que hay que pedir desde el piso actual (lo que entiende `requestNicheBatch`): `null` si no se eligen opciones aquí. */
    deckOf(level = current) {
      if (!level || stage === 'plaza') return null;
      const head = { stallId, ...(stallId === 'other' ? { ownMain } : {}) };
      if (level.floor === FLOOR.BASE) return { ...head, level: 'sub' };
      if (level.floor === FLOOR.SUB) {
        return level.data.own ? { ...head, level: 'micro', parentOwn: level.data.name } : { ...head, level: 'micro', parentId: level.data.id };
      }
      return null;
    },

    // --- Tandas: el cursor del jugador sobre los mazos que guarda la aplicación ---

    /** Anota dónde está el jugador en un mazo, con lo que devolvió la aplicación (`batchIndex`, `total`, `exhausted`). */
    setDeck(key, { index = 0, total = 1, exhausted = false } = {}) {
      if (stage === 'plaza') return;
      decks().set(key, { index: Math.max(0, index | 0), total: Math.max(1, total | 0), exhausted: Boolean(exhausted) });
    },
    deck: deckState,

    /** La barra de tandas de un mazo: rótulo, y si "Anteriores" y "Ver otras opciones" se pueden pulsar. */
    bar(key) {
      const d = deckState(key);
      const total = Math.max(1, d.total);
      const hasMore = !d.exhausted && total < tuning.freshBatchLimit;
      const template = String(key).startsWith('sub') ? texts.bar.subs : texts.bar.micros;
      return {
        label: fill(template, { n: d.index + 1, total }) + (hasMore ? texts.bar.moreUnseen : texts.bar.allSeen),
        canPrevious: d.index > 0,
        canMore: hasMore || total > 1,
        hasMore,
      };
    },

    /**
     * "Ver otras opciones": qué hacer. Si está en una tanda ya vista, pasa a la siguiente vista; en la última, pide una nueva
     * mientras haya menos de 5 y la aplicación no diga que se agotaron; después repasa desde la primera y vuelve a empezar.
     */
    planMore(key) {
      const d = deckState(key);
      const total = Math.max(1, d.total);
      if (d.index < total - 1) return { kind: 'review', index: d.index + 1, wrapped: false, notice: texts.notices.review };
      if (!d.exhausted && total < tuning.freshBatchLimit) return { kind: 'fresh', notice: texts.notices.fresh };
      return { kind: 'review', index: 0, wrapped: true, notice: texts.notices.wrapped };
    },

    /** "Anteriores": la tanda de antes, o `null` en la primera. */
    planPrevious(key) {
      const d = deckState(key);
      if (d.index <= 0) return null;
      return { kind: 'review', index: d.index - 1, notice: texts.notices.previous };
    },

    // --- Torre aprobada ---

    /** Rehace la torre aprobada desde `extras` (al entrar en la zona ya aprobada o al aprobar). Devuelve el piso base, o `null`. */
    /** Al aprobar en la misma visita: la torre se queda tal cual (todas sus plataformas); solo cambia la etapa. `true` si se pudo. */
    approveInPlace(extras) {
      if (stage !== 'tower' || !summit || current !== summit) return false;
      const tower = towerFromExtras(extras, stalls, competitors);
      if (!tower) return false;
      stage = 'approved'; approved = tower;
      return true;
    },

    /**
     * Rehace la torre aprobada desde `extras`. `fill` (`{ subs, micros }`: datos de plataformas vistas, hasta tres por piso) pone
     * las demás plataformas del recorrido; donde no hay dato queda una plataforma de relleno sin cartel, para bajar con seguridad.
     */
    restoreApproved(extras, slots = {}, fill = null) {
      const tower = towerFromExtras(extras, stalls, competitors);
      if (!tower) return null;
      reset();
      stage = 'approved'; approved = tower; stallId = tower.stallId; ownMain = tower.stallId === 'other' ? tower.base.name : null;
      base = makeLevel(FLOOR.BASE, 0, { name: tower.base.name, competition: tower.base.competition, stallId: tower.stallId }, null);
      const subSlot = [0, 1, 2].includes(slots?.sub) ? slots.sub : 1;
      const microSlot = [0, 1, 2].includes(slots?.micro) ? slots.micro : 1;
      const subLevel = makeLevel(FLOOR.SUB, subSlot, { id: null, name: tower.sub.name, competition: tower.sub.competition }, base);
      const microLevel = makeLevel(FLOOR.MICRO, microSlot, { id: null, name: tower.micro.name, competition: tower.micro.competition, publicLabel: tower.flag }, subLevel);
      const side = (floor, i, data, parent) => {
        const ok = data && typeof data.name === 'string' && data.name.trim();
        const level = makeLevel(floor, i, ok ? data : { name: '', competition: 'unknown', filler: true }, parent);
        if (!ok) level.competitors = 0;
        return level;
      };
      subs = [0, 1, 2].map((i) => (i === subSlot ? subLevel : fill ? side(FLOOR.SUB, i, fill.subs?.[i], base) : null));
      micros = [0, 1, 2].map((i) => (i === microSlot ? microLevel : fill ? side(FLOOR.MICRO, i, fill.micros?.[i], subLevel) : null));
      summit = makeLevel(FLOOR.SUMMIT, 0, { name: tower.flag, label: tower.flag, competition: 'unknown' }, microLevel);
      summit.competitors = 0;
      visited.add(base); current = base; // sin arrive(): llegar al piso base borraría los micro nichos y la cima que se acaban de rehacer
      return base;
    },
  };
  return api;
}

/**
 * Pedidos adelantados (micro nichos de cada subnicho): una sola petición por firma de mazo, aunque se pida varias veces
 * (p. ej. al volver al mismo subnicho). `take` entrega la promesa pendiente o ya resuelta una vez y la olvida: lo siguiente
 * lo resuelve la aplicación con su propio caché.
 */
export function createPrefetchCache() {
  const pending = new Map();
  return {
    /** Lanza `fetcher` si no hay pedido para `sig`; nunca rechaza (un fallo es `{ ok: false, reason: 'failed' }`). */
    ensure(sig, fetcher) {
      if (!pending.has(sig)) {
        let started;
        try { started = Promise.resolve(fetcher()); } catch { started = Promise.resolve(null); }
        pending.set(sig, started.then((result) => result ?? { ok: false, reason: 'failed' }, () => ({ ok: false, reason: 'failed' })));
      }
      return pending.get(sig);
    },
    has: (sig) => pending.has(sig),
    take(sig) { const promise = pending.get(sig) ?? null; pending.delete(sig); return promise; },
    clear() { pending.clear(); },
  };
}

/** Empujón suave de los competidores (contenido.md: "pasean y empujan suave"). Medidas en metros. */
export const CROWD_PUSH = Object.freeze({
  REACH: 0.75,        // distancia entre centros a la que el competidor empieza a empujar
  RATE: 5,            // qué tan rápido se aparta el personaje (1/s): suave, sin salto
  EDGE: 0.45,         // el empujón nunca lo lleva a menos de esto del borde de la plataforma
  MAX_SPEED: 1.5,     // tope de la suma de todos los empujones (m/s); caminar es bastante más rápido
  HEIGHT: 1.4,       // por encima de esta altura sobre el piso (saltando) no lo toca
});

/**
 * Cuánto se desplaza el personaje en este cuadro por un competidor que lo toca. Solo en horizontal, en dirección contraria
 * al competidor, y recortado para que el resultado quede dentro de la plataforma (`box`, con `EDGE` de margen): nunca lo tira
 * ni le quita chispas. Si ya está pegado al borde, se queda donde está.
 * @returns {{ dx: number, dz: number }}
 */
export function crowdPush(body, person, box, top, dt) {
  const none = { dx: 0, dz: 0 };
  if (!(dt > 0) || body.y < top - 0.5 || body.y > top + CROWD_PUSH.HEIGHT) return none;
  let ax = body.x - person.x; let az = body.z - person.z;
  const dist = Math.hypot(ax, az);
  if (dist >= CROWD_PUSH.REACH) return none;
  if (dist < 1e-3) { ax = 1; az = 0; } else { ax /= dist; az /= dist; }
  const overlap = CROWD_PUSH.REACH - dist;
  const move = overlap * Math.min(1, dt * CROWD_PUSH.RATE);
  const clampAxis = (value, delta, min, max) => {
    const lo = min + CROWD_PUSH.EDGE; const hi = max - CROWD_PUSH.EDGE;
    const next = value + delta;
    if (delta > 0) return value >= hi ? 0 : Math.min(next, hi) - value;
    return value <= lo ? 0 : Math.max(next, lo) - value;
  };
  return { dx: clampAxis(body.x, ax * move, box.minX, box.maxX), dz: clampAxis(body.z, az * move, box.minZ, box.maxZ) };
}

/**
 * Puerta que se cruza caminando (D84). Solo se activa al ENTRAR en el hueco viniendo de fuera: quien reaparece o llega
 * ya dentro no la activa; hay que salir del hueco una vez para que quede lista.
 */
export function createDoorway() {
  let armed = false;
  return {
    /** `inside`: el personaje está dentro del hueco en este cuadro. Devuelve true solo en el cuadro en que cruza. */
    update(inside) {
      if (!inside) { armed = true; return false; }
      if (!armed) return false;
      armed = false;
      return true;
    },
    /** Deja la puerta sin armar (al colocar al personaje, al subir o al bajar). */
    reset() { armed = false; },
    get armed() { return armed; },
  };
}

/** ¿El personaje está en el hueco de la puerta? `radius` es el medio ancho del hueco; `top` la altura del suelo. */
export function insideDoorway(body, door, top, radius = 0.75) {
  return body.y < top + 0.6 && Math.hypot(body.x - door.x, body.z - door.z) <= radius;
}

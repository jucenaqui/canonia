// Reglas de la zona 4, tiempo disponible (007, T027): pisos de la torre, "otra cantidad" y pieza tiempo.
// Código puro: no importa nada, no conoce pantalla ni IA. La zona entera funciona sin IA.
//
// Elección (`choice`), según contracts/zonas-jugables.md:
//   { type: 'floor', floor: 2 | 5 | 10 }     un piso de la torre (los pisos vienen de `rulesData.floors`)
//   { type: 'own', hoursPerWeek }            "Otra cantidad": entero de `ownHours.min` a `ownHours.max`
//   edits: ninguna (la tarjeta de esta zona no ofrece campos editables)
//
// Pieza que arma `prepare`:
//   content  "N horas a la semana" (todo lo que debe dejar "por revisar" a la meta si cambia).
//   extras   hoursPerWeek, floor (el piso de la rutina), weeklyPosts, routine, choiceId ('2' | '5' | '10' | 'own'). Todo texto.
//   origin   'catalog' (piso) o 'player' (otra cantidad).
//
// PRIVACIDAD (SC-006): las reglas NO reciben los bloques de la balanza ni las horas libres; la balanza vive solo en la
// presentación. Aquí solo hay lo que ya es una elección: un piso o una cantidad de horas.

const fail = (reason) => ({ ok: false, reason });
const isPlain = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

const DEFAULT_OWN = Object.freeze({ min: 1, max: 40, nearest: Object.freeze([{ below: 3.5, floor: 2 }, { below: 7.5, floor: 5 }, { floor: 10 }]) });

/** Pisos del contenido, de menor a mayor: `[{ floor, weeklyPosts, routine }]`. */
export function floorList(rulesData) {
  const list = Array.isArray(rulesData?.floors) ? rulesData.floors : [];
  return list
    .filter((f) => isPlain(f) && Number.isInteger(f.floor) && f.floor > 0)
    .sort((a, b) => a.floor - b.floor);
}

const ownRange = (rulesData) => ({ ...DEFAULT_OWN, ...(isPlain(rulesData?.ownHours) ? rulesData.ownHours : {}) });

/** Lo que dice el contenido de un piso, o null si no existe. */
export function floorInfo(rulesData, floor) {
  return floorList(rulesData).find((f) => f.floor === floor) ?? null;
}

/**
 * Piso más cercano a una cantidad de horas, para la rutina y para el detector de la zona 5:
 * menos de 3,5 → 2; de 3,5 a menos de 7,5 → 5; si no → 10 (la regla vive en `ownHours.nearest` del contenido).
 * @returns {number | null} el piso, o null si las horas no son un número finito mayor que 0.
 */
export function nearestFloor(rulesData, hours) {
  if (typeof hours !== 'number' || !Number.isFinite(hours) || hours <= 0) return null;
  const rules = Array.isArray(ownRange(rulesData).nearest) ? ownRange(rulesData).nearest : DEFAULT_OWN.nearest;
  for (const step of rules) {
    if (step.below === undefined || hours < step.below) return step.floor;
  }
  return null;
}

/**
 * Piso que señala la balanza según las horas libres (pista; nunca elige): el más alto que no las supera.
 * Cero o menos: ninguno. Recibe solo el número de horas libres, nunca los bloques.
 * @returns {number | null}
 */
export function floorForFreeHours(rulesData, freeHours) {
  if (typeof freeHours !== 'number' || !Number.isFinite(freeHours) || freeHours <= 0) return null;
  const steps = Array.isArray(rulesData?.balanceFloorFrom) ? rulesData.balanceFloorFrom : [];
  for (const step of steps) {
    if (step.freeHoursAtLeast !== undefined && freeHours >= step.freeHoursAtLeast) return step.floor;
    if (step.freeHoursAbove !== undefined && freeHours > step.freeHoursAbove) return step.floor;
  }
  return null;
}

/** Horas de "otra cantidad": un entero (o su texto de dígitos) dentro del rango del contenido. */
export function readOwnHours(rulesData, raw) {
  const { min, max } = ownRange(rulesData);
  let hours = raw;
  if (typeof raw === 'string' && /^\s*\d{1,3}\s*$/.test(raw)) hours = Number(raw);
  if (typeof hours !== 'number' || !Number.isInteger(hours)) return fail(typeof raw === 'number' || typeof raw === 'string' ? 'hoursOutOfRange' : 'invalidChoice');
  if (hours < min || hours > max) return fail('hoursOutOfRange');
  return { ok: true, hours };
}

function summaryOf(rulesData, hours) {
  const text = hours === 1 ? rulesData?.summary?.one : rulesData?.summary?.many;
  if (typeof text === 'string' && text) return text.replace('{n}', String(hours));
  return hours === 1 ? '1 hora a la semana' : `${hours} horas a la semana`;
}

/**
 * Arma el borrador de la pieza tiempo. No escribe nada.
 * @returns {{ ok: true, draft: object } | { ok: false, reason: string }}
 */
function prepare(ctx, choice, edits) {
  const rulesData = ctx?.rulesData ?? {};
  if (!isPlain(choice)) return fail('invalidChoice');
  if (edits !== undefined && edits !== null && (!isPlain(edits) || Object.keys(edits).length > 0)) return fail('invalidEdit');

  let hours;
  let floor;
  let origin;
  let choiceId;
  if (choice.type === 'floor') {
    const info = Number.isInteger(choice.floor) ? floorInfo(rulesData, choice.floor) : null;
    if (!info) return fail('invalidChoice');
    hours = info.floor;
    floor = info.floor;
    origin = 'catalog';
    choiceId = String(info.floor);
  } else if (choice.type === 'own') {
    const read = readOwnHours(rulesData, choice.hoursPerWeek);
    if (!read.ok) return read;
    hours = read.hours;
    floor = nearestFloor(rulesData, hours);
    origin = 'player';
    choiceId = 'own';
  } else {
    return fail('invalidChoice');
  }

  const info = floorInfo(rulesData, floor);
  if (!info || typeof info.routine !== 'string' || !info.routine) return fail('invalidChoice');
  return {
    ok: true,
    draft: {
      content: summaryOf(rulesData, hours),
      extras: { hoursPerWeek: String(hours), floor: String(floor), weeklyPosts: String(info.weeklyPosts), routine: info.routine, choiceId },
      origin,
      warnings: [],
      editable: [],
    },
  };
}

/** Reglas de la zona 4. Sin IA: no hay `refineProposals` ni `fallbackItems` (la zona no tiene propuestas). */
export const TIME_RULES = Object.freeze({
  prepare,
  /** Piso de la rutina para una cantidad de horas (lectura para la vista). */
  nearestFloor: (ctx, hours) => nearestFloor(ctx?.rulesData, hours),
  /** Piso que señala la balanza para unas horas libres (solo el número, nunca los bloques). */
  floorForFreeHours: (ctx, freeHours) => floorForFreeHours(ctx?.rulesData, freeHours),
});

// Lógica pura de la zona 4 (tiempo), 007 T029: balanza de la semana, torre con tres pisos y "otra cantidad".
// Sin DOM, sin three.js y sin importar la aplicación ni el dominio (A3): recibe los datos del contenido y devuelve datos.
//
// PRIVACIDAD (FR-031, SC-006): los bloques de la balanza solo viven aquí, en memoria. Ninguna función los devuelve
// hacia la aplicación: lo único que sale de este archivo es una elección (`{ type: 'floor' | 'own', ... }`).
// Nada de lo que hay aquí aprueba: ubicarse en un piso solo pide abrir la tarjeta.

const VIOLET = 0x7b5cff;
const FLOOR_COLORS = Object.freeze({ 2: 0x19c6e6, 5: 0x7b5cff, 10: 0xd9b25a });

/** Posiciones de los tres pisos en la zona 4 (escalera hacia la torre). Libres del pasillo central y de los objetos fijos. */
const FLOOR_SLOTS = Object.freeze([{ x: 25.6, z: 27.4, height: 0.8 }, { x: 28.6, z: 27.4, height: 1.4 }, { x: 31.6, z: 27.4, height: 2 }]);
const FLOOR_SOLID = 1.2;

const clean = (value) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '');

/**
 * @param {object} data `TIME_ZONE.rulesData`
 * @param {number} data.awakeHoursPerWeek
 * @param {{ id: string, min: number, max: number, step: number }[]} data.blocks
 * @param {{ floor: number, weeklyPosts: number, routine: string }[]} data.floors
 * @param {{ freeHoursAtLeast?: number, freeHoursAbove?: number, floor: number }[]} data.balanceFloorFrom
 * @param {{ min: number, max: number, nearest: { below?: number, floor: number }[] }} data.ownHours
 * @param {{ floors?: Record<number, { label: string, routine: string }> }} [screen] Rótulos para los carteles de los pisos.
 */
export function createTimeLogic(data, screen = {}) {
  const blockDefs = new Map(data.blocks.map((b) => [b.id, b]));
  const values = new Map(data.blocks.map((b) => [b.id, 0]));
  const floors = [...data.floors].sort((a, b) => a.floor - b.floor);
  const ownHours = data.ownHours;

  const used = () => [...values.values()].reduce((sum, v) => sum + v, 0);

  function floorForFree(free) {
    if (!Number.isFinite(free) || free <= 0) return null;
    for (const step of data.balanceFloorFrom) {
      if (step.freeHoursAtLeast !== undefined && free >= step.freeHoursAtLeast) return step.floor;
      if (step.freeHoursAbove !== undefined && free > step.freeHoursAbove) return step.floor;
    }
    return null;
  }

  function nearestFloor(hours) {
    if (!Number.isFinite(hours) || hours <= 0) return null;
    for (const step of ownHours.nearest) if (step.below === undefined || hours < step.below) return step.floor;
    return null;
  }

  return {
    floors: floors.map((f) => ({ ...f })),
    blockIds: [...blockDefs.keys()],
    blockDef: (id) => blockDefs.get(id) ?? null,
    floorInfo: (floor) => floors.find((f) => f.floor === floor) ?? null,

    // --- Balanza (solo memoria) ---

    /** Horas de un bloque. */
    blockValue: (id) => values.get(id) ?? 0,

    /**
     * Pone las horas de un bloque: entero de `min` a `max` del contenido; un valor que no es número queda en 0.
     * @returns {number} el valor que quedó
     */
    setBlock(id, raw) {
      const def = blockDefs.get(id);
      if (!def) return 0;
      const number = typeof raw === 'number' ? raw : Number(clean(String(raw ?? '')));
      const value = Number.isFinite(number) ? Math.min(def.max, Math.max(def.min, Math.round(number))) : 0;
      values.set(id, value);
      return value;
    },

    /** Suma o resta horas a un bloque (los botones de más y menos). */
    nudgeBlock(id, delta) {
      return this.setBlock(id, (values.get(id) ?? 0) + delta);
    },

    /**
     * Cuentas de la semana: horas despierto, ocupadas y libres (pueden ser negativas) y el piso que señala la balanza
     * (pista; nunca elige): el más alto que no supera las horas libres. Cero o menos: ninguno.
     */
    balance() {
      const total = used();
      const free = data.awakeHoursPerWeek - total;
      return { awake: data.awakeHoursPerWeek, used: total, free, floor: floorForFree(free), over: free <= 0 };
    },

    /** Borra los bloques (al cerrar o destruir el juego). */
    clearBlocks() { for (const id of values.keys()) values.set(id, 0); },

    // --- Otra cantidad ---

    /** Piso más cercano a unas horas (para la rutina). */
    nearestFloor,

    /** "1 hora a la semana" / "8 horas a la semana", con las plantillas del contenido. */
    summaryOf: (hours) => (hours === 1 ? data.summary.one : data.summary.many.replace('{n}', String(hours))),

    /**
     * Lee lo que escribió el jugador: entero de `min` a `max` horas.
     * @returns {{ ok: true, hours: number, floor: number } | { ok: false, reason: 'outOfRange' }}
     */
    readOwnHours(raw) {
      const text = clean(typeof raw === 'number' ? String(raw) : raw);
      if (!/^\d{1,3}$/.test(text)) return { ok: false, reason: 'outOfRange' };
      const hours = Number(text);
      if (hours < ownHours.min || hours > ownHours.max) return { ok: false, reason: 'outOfRange' };
      return { ok: true, hours, floor: nearestFloor(hours) };
    },

    // --- Elecciones (lo único que sale hacia la vista) ---

    /** Elección de un piso: `{ type: 'floor', floor }`, o null si ese piso no existe. */
    floorChoice(floor) {
      return floors.some((f) => f.floor === floor) ? { type: 'floor', floor } : null;
    },

    /** Elección de "otra cantidad": `{ type: 'own', hoursPerWeek }` o el motivo del fallo. */
    ownChoice(raw) {
      const read = this.readOwnHours(raw);
      return read.ok ? { ok: true, choice: { type: 'own', hoursPerWeek: read.hours }, floor: read.floor } : read;
    },

    // --- Objetos del mundo ---

    /**
     * Los tres pisos de la torre, como cajas que se pisan (la física usa las cajas, no una malla). Su id es el del piso
     * ('2', '5', '10'), que es el `choiceId` que guarda la pieza: así `setChosen` enciende el piso aprobado.
     * El cartel muestra la rutina fija del piso en cuanto el personaje se acerca.
     */
    floorSpecs() {
      return floors.slice(0, FLOOR_SLOTS.length).map((f, i) => ({
        id: String(f.floor), kind: 'floor', floor: f.floor, choosable: true,
        shape: 'box', width: FLOOR_SOLID * 2, depth: FLOOR_SOLID * 2, color: FLOOR_COLORS[f.floor] ?? VIOLET,
        name: screen.floors?.[f.floor]?.label ?? `${f.floor} horas a la semana`,
        short: f.routine, action: 'Quedarme en este piso',
        x: FLOOR_SLOTS[i].x, z: FLOOR_SLOTS[i].z, height: FLOOR_SLOTS[i].height, solid: FLOOR_SOLID, reach: 1.5,
      }));
    },
  };
}

/** ¿Es un piso de la torre? */
export const isFloorSpec = (spec) => spec?.kind === 'floor';

// Lógica pura de la zona 4 (tiempo), 007 T029: balanza de la semana, torre con tres pisos y "otra cantidad".
// Sin DOM, sin three.js y sin importar la aplicación ni el dominio (A3): recibe los datos del contenido y devuelve datos.
//
// PRIVACIDAD (FR-031, SC-006): los bloques de la balanza solo viven aquí, en memoria. Ninguna función los devuelve
// hacia la aplicación: lo único que sale de este archivo es una elección (`{ type: 'floor' | 'own', ... }`).
// Nada de lo que hay aquí aprueba: ubicarse en un piso solo pide abrir la tarjeta.

const VIOLET = 0x7b5cff;
const FLOOR_COLORS = Object.freeze({ 2: 0x19c6e6, 5: 0x7b5cff, 10: 0xd9b25a });

// --- La torre y sus tres balcones (D111; maqueta docs/arte/3d/maquetas/zona-tiempo.html: coordenadas de la maqueta + (26, 25)) ---
/** Torre de tiempo (modelo `torre`): centro en el mundo, alto, y mitad del lado de la caja de choque (solo la columna). */
export const TOWER = Object.freeze({ x: 28.5, z: 29.6, height: 8.5, column: 0.8 });
/** Balcón redondo: radio de la torre a su centro, lado de la base redonda (el disco llega a 0,56 del lado), grosor, alcance y fracción de la cruz de choque. */
export const BALCONY = Object.freeze({ radiusFromTower: 3.3, size: 2.4, thickness: 0.5, reach: 1.1, cross: 0.62, disc: 0.56 });
/** Altura sobre la plataforma y ángulo (alrededor de la torre) de cada piso, de menor a mayor. */
const FLOOR_SLOTS = Object.freeze([
  { rise: 0.7, angle: -Math.PI / 2 - 0.15 },
  { rise: 1.4, angle: -Math.PI / 2 + 1.75 },
  { rise: 2.1, angle: -Math.PI / 2 + 3.65 },
]);
/** Escalones bajos hasta el balcón de 2 h: alturas sobre la plataforma, ancho y fondo. Quedan fuera del pasillo del puente (x de 24 a 28). */
const STEPS = Object.freeze([{ rise: 0.23, depth: 0.54 }, { rise: 0.46, depth: 0.54 }]);
const STEP_WIDTH = 1.2;
const FLOOR_SOLID = 0;
const fill = (text, values) => Object.entries(values).reduce((out, [k, v]) => out.replace(`{${k}}`, String(v)), String(text ?? ''));

/** Centro y altura de un piso (sobre la plataforma). */
const slotPosition = (slot) => ({ x: TOWER.x + Math.cos(slot.angle) * BALCONY.radiusFromTower, z: TOWER.z + Math.sin(slot.angle) * BALCONY.radiusFromTower, rise: slot.rise });

/**
 * Cajas de choque (mundo, con `top` la altura de la plataforma) de los balcones (dos cajas en cruz dentro del disco, como
 * round-base.js) y de los escalones. La columna de la torre la pone el objeto `tower` del contenido.
 * @returns {{ id: string, minX: number, maxX: number, minY: number, maxY: number, minZ: number, maxZ: number }[]}
 */
export function towerSolids(top) {
  const out = [];
  const half = BALCONY.size / 2;
  FLOOR_SLOTS.forEach((slot, i) => {
    const p = slotPosition(slot);
    const box = (ax, az) => ({ minX: p.x - ax, maxX: p.x + ax, minZ: p.z - az, maxZ: p.z + az, minY: top + p.rise - BALCONY.thickness, maxY: top + p.rise });
    out.push({ id: `balcony${i}a`, ...box(half, half * BALCONY.cross) }, { id: `balcony${i}b`, ...box(half * BALCONY.cross, half) });
  });
  const first = slotPosition(FLOOR_SLOTS[0]);
  let edge = first.z - half; // borde norte del brazo largo del primer balcón
  const x = first.x + STEP_WIDTH / 2;
  [...STEPS].reverse().forEach((step, i) => { // el más alto, pegado al balcón
    out.push({ id: `step${i}`, minX: x - STEP_WIDTH / 2, maxX: x + STEP_WIDTH / 2, minZ: edge - step.depth, maxZ: edge, minY: top, maxY: top + step.rise });
    edge -= step.depth;
  });
  return out;
}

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
     * Los tres pisos de la torre, como objetos del mundo sin forma propia (el balcón redondo lo dibuja `time-scene.js` y su choque
     * es `towerSolids`). Su id es el del piso ('2', '5', '10'), que es el `choiceId` que guarda la pieza: así `setChosen` enciende
     * el piso aprobado. Llevan su cartel grande ("N h a la semana" y las publicaciones) y su aro sobre el balcón.
     */
    floorSpecs() {
      const signs = screen.signs ?? {};
      return floors.slice(0, FLOOR_SLOTS.length).map((f, i) => {
        const p = slotPosition(FLOOR_SLOTS[i]);
        const label = screen.floors?.[f.floor]?.label ?? `${f.floor} horas a la semana`;
        return {
          id: String(f.floor), kind: 'floor', floor: f.floor, choosable: true,
          shape: 'none', color: FLOOR_COLORS[f.floor] ?? VIOLET,
          name: label, short: f.routine, action: signs.floorAction ?? 'Probar este piso',
          x: p.x, z: p.z, height: p.rise, ringY: p.rise, solid: FLOOR_SOLID, reach: BALCONY.reach,
          sign: { lines: [fill(signs.floorHours ?? '{n} h', { n: f.floor }), fill(signs.floorPosts ?? '{n}', { n: f.weeklyPosts })], color: FLOOR_COLORS[f.floor] ?? VIOLET, width: 2.4, y: p.rise + 2.3 },
        };
      });
    },

    /** Posición y color de cada balcón para dibujarlo (`time-scene.js`). */
    balconies() {
      return floors.slice(0, FLOOR_SLOTS.length).map((f, i) => ({ id: String(f.floor), floor: f.floor, ...slotPosition(FLOOR_SLOTS[i]), angle: FLOOR_SLOTS[i].angle, color: FLOOR_COLORS[f.floor] ?? VIOLET }));
    },
    /** Escalones para dibujarlos: cajas del mundo (mismo cálculo que el choque). */
    steps: (top) => towerSolids(top).filter((b) => b.id.startsWith('step')),
  };
}

/** ¿Es un piso de la torre? */
export const isFloorSpec = (spec) => spec?.kind === 'floor';

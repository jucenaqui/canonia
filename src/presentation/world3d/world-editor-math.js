// Lugares, entradas y cajas del modo editor del mundo (spec 009, A017). Funciones puras, sin three.js.
// Norte = -z, Sur = +z. Lugares: 'hall' (la sala redonda) o el id de una zona del layout.

/** Nombre de una caja sin nombre conocido. */
export const NOMBRE_DESCONOCIDO = 'un objeto';

/** Forma del lugar: centro, tamaño, altura del suelo. `null` si no existe. */
export function placeShape(layout, lugar) {
  if (lugar === 'hall') {
    const p = layout.plaza;
    return { id: 'hall', cx: p.x, cz: p.z, w: p.radius * 2, d: p.radius * 2, radius: p.radius, top: p.top ?? 0 };
  }
  if (lugar === 'nicheTower') { // la torre de la zona 2: el anexo `niche`, con el suelo de su piso base
    const a = layout.zoneAnnexes?.find((annex) => annex.zoneId === 'niche');
    return a ? { id: 'nicheTower', cx: a.x, cz: a.z, w: a.w, d: a.d, top: layout.nicheTower?.base?.top ?? 0 } : null;
  }
  const z = layout.zones.find((zone) => zone.id === lugar);
  return z ? { id: z.id, cx: z.x, cz: z.z, w: z.w, d: z.d, top: z.top ?? 0 } : null;
}

/**
 * Entrada del lugar: el borde donde llega su puente, y hacia dónde se mira desde ahí (hacia el centro).
 * @returns {{ x: number, y: number, z: number, dirX: number, dirZ: number } | null}
 */
export function entryOf(layout, lugar) {
  const place = placeShape(layout, lugar);
  if (!place) return null;
  if (lugar === 'nicheTower') {
    const e = layout.nicheTower?.entry;
    return e ? { x: e.x, y: e.y, z: e.z, dirX: 0, dirZ: -1 } : null;
  }
  const bridge = layout.bridges.find((b) => b.to === (lugar === 'hall' ? layout.plaza.id : lugar));
  let x = place.cx; let z = place.cz + place.d / 2; // sin puente declarado: por el sur
  if (bridge) {
    const alongX = bridge.w > bridge.d;
    const sign = Math.sign(alongX ? place.cx - bridge.x : place.cz - bridge.z) || 1;
    x = alongX ? bridge.x + sign * bridge.w / 2 : bridge.x;
    z = alongX ? bridge.z : bridge.z + sign * bridge.d / 2;
  }
  const len = Math.hypot(place.cx - x, place.cz - z) || 1;
  const dirX = (place.cx - x) / len; const dirZ = (place.cz - z) / len;
  // Un paso hacia dentro, para no quedar justo en el canto.
  return { x: x + dirX * 0.3, y: place.top, z: z + dirZ * 0.3, dirX, dirZ };
}

/** ¿Está el punto (x, z) dentro del lugar (con `margin` de holgura)? La sala, en su círculo; una zona, en su rectángulo. */
export function insidePlace(layout, lugar, x, z, margin = 1) {
  const place = placeShape(layout, lugar);
  if (!place) return false;
  if (place.radius !== undefined) return Math.hypot(x - place.cx, z - place.cz) <= place.radius + margin;
  return Math.abs(x - place.cx) <= place.w / 2 + margin && Math.abs(z - place.cz) <= place.d / 2 + margin;
}

/**
 * Cajas de choque de un lugar: las que el juego usa de verdad, menos las plataformas del suelo (que van en `ground`).
 * Una caja cuenta si su centro cae dentro del lugar. Las barandas de cristal (`baranda`) no cuentan: son el borde, no un objeto que una pantalla pueda tapar.
 * @param {object[]} boxes Todas las cajas del mundo.
 * @param {Set<object>} ground Cajas del suelo (plazaBoxes, zonas, puentes).
 */
export function boxesOfPlace(layout, lugar, boxes, ground) {
  return boxes
    .filter((b) => !ground.has(b) && !b.baranda && insidePlace(layout, lugar, (b.minX + b.maxX) / 2, (b.minZ + b.maxZ) / 2, lugar === 'hall' ? 2.6 : 0.5))
    .map((b) => ({ minX: b.minX, maxX: b.maxX, minY: b.minY, maxY: b.maxY, minZ: b.minZ, maxZ: b.maxZ, nombre: b.nombre ?? NOMBRE_DESCONOCIDO }));
}

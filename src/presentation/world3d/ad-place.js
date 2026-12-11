// Colocación de las pantallas de anuncios por pared y tramo (spec 009). Función pura, sin three.js.
// Norte = -z, Sur = +z, Este = +x, Oeste = -x. La cara frontal de la pantalla es +Z local (como en ad-screen.js),
// así que con rotation.y = yaw mira hacia (sin yaw, cos yaw).

import { WORLD_1_LAYOUT } from '../../content/world-1/layout.js';

/** Límites de las pantallas: los reutilizan el servidor y el panel. */
export const AD_LIMITS = Object.freeze({
  ALTO: Object.freeze({ min: 1.5, max: 12 }),
  ANCHO: Object.freeze({ min: 2, max: 10, porDefecto: 6.4 }),
  SEGUNDOS: Object.freeze({ min: 4, max: 20 }),
  CORRIDO: Object.freeze({ min: -14, max: 14 }),
});

const WALLS = Object.freeze({ N: { dx: 0, dz: -1 }, S: { dx: 0, dz: 1 }, E: { dx: 1, dz: 0 }, O: { dx: -1, dz: 0 } });
const SIDES = Object.freeze({ izq: -1, cen: 0, der: 1 });
const round1 = (n) => Math.round(n * 10) / 10 + 0; // un decimal; el "+ 0" evita -0

/** Lugar → forma y altura del suelo. `hall` es la sala redonda. */
function placeOf(layout, id) {
  if (id === 'hall') return { cx: layout.plaza.x, cz: layout.plaza.z, radius: layout.plaza.radius, top: layout.plaza.top ?? 0 };
  if (id === 'nicheTower') { // la torre de la zona 2: el anexo `niche`, con el suelo de su piso base
    const a = layout.zoneAnnexes?.find((annex) => annex.zoneId === 'niche');
    return a ? { cx: a.x, cz: a.z, w: a.w, d: a.d, top: layout.nicheTower?.base?.top ?? 0 } : null;
  }
  const z = layout.zones.find((zone) => zone.id === id);
  if (!z) return null;
  return { cx: z.x, cz: z.z, w: z.w, d: z.d, top: z.top ?? 0 };
}

/**
 * @returns {{x:number,y:number,z:number,yaw:number}|null} null si el lugar o la pared no existen.
 */
export function adPlace(layout, pantalla) {
  const place = placeOf(layout ?? WORLD_1_LAYOUT, pantalla?.lugar);
  const wall = WALLS[pantalla?.pared];
  if (!place || !wall) return null;
  const k = SIDES[pantalla.tramo] ?? 0;
  const raw = Number(pantalla.corrido);
  const run = Math.max(AD_LIMITS.CORRIDO.min, Math.min(AD_LIMITS.CORRIDO.max, Number.isFinite(raw) ? raw : 0));
  const alto = Number.isFinite(Number(pantalla.alto)) ? Number(pantalla.alto) : AD_LIMITS.ALTO.min;
  const y = round1(place.top + alto);

  if (place.radius !== undefined) {
    const r = place.radius + 0.6;
    const angle = Math.atan2(wall.dx, wall.dz) - k * 0.8 - run / r;
    const x = round1(place.cx + Math.sin(angle) * r);
    const z = round1(place.cz + Math.cos(angle) * r);
    return { x, y, z, yaw: Math.atan2(place.cx - x, place.cz - z) };
  }
  const depth = (wall.dx ? place.w : place.d) / 2 + 1;
  const half = (wall.dx ? place.d : place.w) / 2;
  const offset = k * Math.max(0, half - 1.5) + run;
  const rightX = -wall.dz, rightZ = wall.dx; // derecha de quien mira esa pared desde dentro
  return {
    x: round1(place.cx + wall.dx * depth + rightX * offset),
    y,
    z: round1(place.cz + wall.dz * depth + rightZ * offset),
    yaw: Math.atan2(-wall.dx, -wall.dz),
  };
}

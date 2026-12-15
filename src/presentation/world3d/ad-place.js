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
  DISTANCIA: Object.freeze({ min: 0, max: 8, porDefecto: 0 }),
  GIRO_Y: Object.freeze({ min: -45, max: 45, porDefecto: 0 }),
  GIRO_X: Object.freeze({ min: -30, max: 30, porDefecto: 0 }),
  /** Grosor (alto de la franja) de la cinta, en metros (D124). */
  GROSOR: Object.freeze({ min: 0.5, max: 3, porDefecto: 0.7 }),
  /** Límites de alto y ancho según la forma (D124). `alto` del tótem = altura de su borde de abajo. */
  POR_FORMA: Object.freeze({
    pared: Object.freeze({ alto: Object.freeze({ min: 1.5, max: 12, porDefecto: 5.5 }), ancho: Object.freeze({ min: 2, max: 10, porDefecto: 6.4 }) }),
    portico: Object.freeze({ alto: Object.freeze({ min: 1.5, max: 12, porDefecto: 4.5 }), ancho: Object.freeze({ min: 2, max: 10, porDefecto: 6.4 }) }),
    cinta: Object.freeze({ alto: Object.freeze({ min: 0.5, max: 12, porDefecto: 1.4 }), ancho: Object.freeze({ min: 2, max: 24, porDefecto: 12 }) }),
    totem: Object.freeze({ alto: Object.freeze({ min: 0, max: 3, porDefecto: 0.4 }), ancho: Object.freeze({ min: 1, max: 3, porDefecto: 1.4 }) }),
  }),
});
export const FORMAS = Object.freeze(['pared', 'portico', 'cinta', 'totem']);
export const CINTA_ALTO = AD_LIMITS.GROSOR.porDefecto; // grosor por defecto de la franja (m)
export const ALTO_AVATAR = 2.2; // el pórtico por encima de esto no tapa la entrada

/** Forma válida (la de las pantallas viejas es `pared`). */
export const formaDe = (pantalla) => (FORMAS.includes(pantalla?.forma) ? pantalla.forma : 'pared');
const num = (v, def) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? def : Number(v));
const clampN = (v, min, max) => Math.max(min, Math.min(max, v));
/** Ancho en metros dentro de los límites de la forma. */
export function anchoDe(pantalla) {
  const l = AD_LIMITS.POR_FORMA[formaDe(pantalla)].ancho;
  return clampN(num(pantalla?.ancho, l.porDefecto), l.min, l.max);
}
/** Grosor de la cinta en metros dentro de los límites (0,7 si la pantalla no lo trae). */
export function grosorDe(pantalla) {
  const l = AD_LIMITS.GROSOR;
  return clampN(num(pantalla?.grosor, l.porDefecto), l.min, l.max);
}
/** Alto de la pantalla en metros (la cinta es su grosor; el tótem es vertical 9:16). */
export function altoDePantalla(pantalla) {
  const forma = formaDe(pantalla); const w = anchoDe(pantalla);
  return forma === 'cinta' ? grosorDe(pantalla) : forma === 'totem' ? w * 16 / 9 : w * 9 / 16;
}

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

const RAD = Math.PI / 180;

/** Puente por el que se llega al lugar (para el pórtico): { cx, cz, alongX, dir, edge, top, halfW } o null. */
const POSTE_ATRAS = 0.35; // los postes del pórtico van detrás de la pantalla (vista desde dentro del lugar)

function bridgeEntry(layout, id, place) {
  if (id === 'nicheTower') {
    const e = layout.nicheTower?.entry;
    return e ? { x: e.x, z: e.z, ax: 0, az: 1, top: place.top, halfW: Math.max(0.5, place.w / 2 - 0.3), fixed: true } : null;
  }
  const bridges = layout.bridges ?? [];
  let b;
  // El pórtico va en la SALIDA del lugar: el puente que se abre al terminarlo (la sala sale al puente de la zona 1).
  if (id === 'hall') b = bridges.find((q) => q.opensAfter === null) ?? bridges.find((q) => q.to === 'plaza');
  else b = bridges.find((q) => q.opensAfter === id) ?? bridges.find((q) => q.to === id);
  if (!b) return null;
  const alongZ = b.d >= b.w;
  const sign = Math.sign(alongZ ? b.z - place.cz : b.x - place.cx) || 1;
  const edge = id === 'hall' ? place.radius : (alongZ ? place.d : place.w) / 2;
  const along = (alongZ ? place.cz : place.cx) + sign * edge;
  return {
    x: alongZ ? b.x : along, z: alongZ ? along : b.z, ax: alongZ ? 0 : sign, az: alongZ ? sign : 0,
    top: b.top ?? place.top, halfW: (alongZ ? b.w : b.d) / 2 - 0.15,
  };
}

/**
 * @returns {{x:number,y:number,z:number,yaw:number,pitch:number,giroY:number,forma:string,floorY:number,ancho:number,
 *   postes?:{x:number,z:number}[], arc?:{radius:number}}|null}
 *   `y` es el centro de la pantalla; `yaw` no incluye `giroY` (rotation.y = yaw + giroY, rotation.x = pitch, orden YXZ).
 *   null si el lugar o la pared no existen.
 */
export function adPlace(layout, pantalla) {
  const lay = layout ?? WORLD_1_LAYOUT;
  const place = placeOf(lay, pantalla?.lugar);
  if (!place) return null;
  const forma = formaDe(pantalla);
  const lim = AD_LIMITS.POR_FORMA[forma];
  const ancho = anchoDe(pantalla);
  const distancia = clampN(num(pantalla.distancia, 0), AD_LIMITS.DISTANCIA.min, AD_LIMITS.DISTANCIA.max);
  const giroY = clampN(num(pantalla.giroY, 0), AD_LIMITS.GIRO_Y.min, AD_LIMITS.GIRO_Y.max) * RAD;
  const pitch = clampN(num(pantalla.giroX, 0), AD_LIMITS.GIRO_X.min, AD_LIMITS.GIRO_X.max) * RAD;
  const alto = clampN(num(pantalla.alto, lim.alto.min), lim.alto.min, lim.alto.max);
  const common = { forma, pitch, giroY, ancho };

  if (forma === 'portico') {
    const e = bridgeEntry(lay, pantalla.lugar, place);
    if (!e) return null;
    const x = e.x + e.ax * distancia; const z = e.z + e.az * distancia;
    const rx = -e.az; const rz = e.ax; // eje de los postes, de lado a lado del puente
    const off = Math.min(ancho / 2 + 0.2, e.halfW);
    return {
      ...common, x: round1(x), y: round1(e.top + alto), z: round1(z), yaw: Math.atan2(-e.ax, -e.az), floorY: e.top, // mira hacia dentro: lo ve quien va saliendo
      postes: [-1, 1].map((s) => ({ x: round1(x + rx * off * s + e.ax * POSTE_ATRAS), z: round1(z + rz * off * s + e.az * POSTE_ATRAS) })), // detrás de la cara: no tapan el anuncio
    };
  }

  const wall = WALLS[pantalla?.pared];
  if (!wall) return null;
  const k = SIDES[pantalla.tramo] ?? 0;
  const run = clampN(num(pantalla.corrido, 0), AD_LIMITS.CORRIDO.min, AD_LIMITS.CORRIDO.max);
  const bottom = forma === 'totem';
  const y = round1(place.top + alto + (bottom ? altoDePantalla(pantalla) / 2 : 0));
  // Pared: 1 m fuera del borde; cinta: a ras de la baranda (0,3 m); tótem: hacia dentro (mínimo 1 m).
  const out = forma === 'totem' ? -Math.max(1, distancia) : (forma === 'cinta' ? 0.3 : (place.radius !== undefined ? 0.6 : 1)) + distancia;

  if (place.radius !== undefined) {
    const r = place.radius + out;
    const angle = Math.atan2(wall.dx, wall.dz) - k * 0.8 - run / (place.radius + (forma === 'totem' ? 0 : 0.6));
    const x = round1(place.cx + Math.sin(angle) * r);
    const z = round1(place.cz + Math.cos(angle) * r);
    return { ...common, x, y, z, yaw: Math.atan2(place.cx - x, place.cz - z), floorY: place.top, ...(forma === 'cinta' ? { arc: { radius: r } } : {}) };
  }
  const depth = (wall.dx ? place.w : place.d) / 2 + out;
  const half = (wall.dx ? place.d : place.w) / 2;
  const offset = k * Math.max(0, half - 1.5) + run;
  const rightX = -wall.dz, rightZ = wall.dx; // derecha de quien mira esa pared desde dentro
  const x = round1(place.cx + wall.dx * depth + rightX * offset);
  const z = round1(place.cz + wall.dz * depth + rightZ * offset);
  return { ...common, x, y, z, yaw: forma === 'totem' ? Math.atan2(place.cx - x, place.cz - z) : Math.atan2(-wall.dx, -wall.dz), floorY: place.top };
}

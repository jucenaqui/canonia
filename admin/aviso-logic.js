// Aviso en rojo del editor de pantallas (spec 009, A020, FR-004). Lógica pura: se prueba aparte.
// Usa las cajas de choque reales del lugar (editor.cajas(lugar)) y la misma colocación del juego (adPlace).

import { adPlace, altoDePantalla, ALTO_AVATAR } from '../src/presentation/world3d/ad-place.js';
import { WORLD_1_LAYOUT } from '../src/content/world-1/layout.js';

export const GROSOR = 0.3; // fondo de la pantalla (m)
export const ALTO_LIBRE_ENTRADA = 2.5; // por debajo de esta altura sobre el suelo, la entrada debe quedar libre
export const HOLGURA_ENTRADA = 1.5; // a esta distancia (m) de la pantalla ya se considera "sobre la entrada"
const HOLGURA = 0.1;

export const AVISO_OBJETO = 'Esta pantalla tapa o choca con un objeto del lugar. Súbela o muévela a un lado.';

/** Aviso de choque con nombre: "Choca con una columna. Súbela o muévela a un lado." (con varios, el primero y "y otros"). */
export function avisoChoque(cajas) {
  if (!cajas.length) return AVISO_OBJETO;
  const nombre = String(cajas[0].nombre || 'un objeto');
  return `Choca con ${nombre}${cajas.length > 1 ? ' y otros' : ''}. Súbela o muévela a un lado.`;
}
export const AVISO_ENTRADA = 'Esta pantalla queda sobre la entrada. Súbela por encima de 2,5 m o muévela.';
export const AVISO_ENTRADA_PORTICO = 'Este pórtico es muy bajo y tapa el paso. Súbelo por encima de 2,2 m.';

/** Rectángulo de la pantalla en planta: centro, ejes (frente y derecha) y medias medidas. La cinta curva se aproxima con su tramo recto. */
export function huella(layout, pantalla) {
  const pos = adPlace(layout ?? WORLD_1_LAYOUT, pantalla);
  if (!pos) return null;
  const alto = altoDePantalla(pantalla);
  const yaw = pos.yaw + pos.giroY;
  return {
    x: pos.x, z: pos.z, yMin: pos.y - alto / 2, yMax: pos.y + alto / 2, forma: pos.forma, floorY: pos.floorY,
    fx: Math.sin(yaw), fz: Math.cos(yaw), rx: Math.cos(yaw), rz: -Math.sin(yaw),
    hw: pos.ancho / 2 + HOLGURA, ht: GROSOR / 2 + HOLGURA,
  };
}

const proyectar = (puntos, ax, az) => {
  let min = Infinity; let max = -Infinity;
  for (const [x, z] of puntos) { const d = x * ax + z * az; if (d < min) min = d; if (d > max) max = d; }
  return [min, max];
};

/** ¿Choca el rectángulo de la pantalla con la caja (cruce en planta y en altura)? */
export function chocaConCaja(h, caja) {
  if (h.yMax <= caja.minY || h.yMin >= caja.maxY) return false;
  const corners = [];
  for (const sw of [-1, 1]) for (const st of [-1, 1]) corners.push([h.x + h.rx * h.hw * sw + h.fx * h.ht * st, h.z + h.rz * h.hw * sw + h.fz * h.ht * st]);
  const boxCorners = [[caja.minX, caja.minZ], [caja.maxX, caja.minZ], [caja.minX, caja.maxZ], [caja.maxX, caja.maxZ]];
  for (const [ax, az] of [[1, 0], [0, 1], [h.fx, h.fz], [h.rx, h.rz]]) {
    const [a0, a1] = proyectar(corners, ax, az);
    const [b0, b1] = proyectar(boxCorners, ax, az);
    if (a1 <= b0 || b1 <= a0) return false; // hay un eje que las separa
  }
  return true;
}

/** Distancia en planta del punto (x, z) al rectángulo de la pantalla. */
export function distanciaA(h, x, z) {
  const dx = x - h.x; const dz = z - h.z;
  const u = Math.abs(dx * h.rx + dz * h.rz) - h.hw;
  const v = Math.abs(dx * h.fx + dz * h.fz) - h.ht;
  return Math.hypot(Math.max(0, u), Math.max(0, v));
}

/** Las cajas del lugar con las que choca la pantalla (para decir con cuál y resaltarlas en el 3D). */
export function chocesDe(pantalla, lugarInfo, layout = WORLD_1_LAYOUT) {
  const h = huella(layout, pantalla);
  if (!h) return [];
  return (lugarInfo?.cajas ?? []).filter((c) => chocaConCaja(h, c));
}

/**
 * Avisos de una pantalla. Lista vacía = bien ubicada.
 * @param {{cajas: object[], entrada: {x:number,y:number,z:number}|null}} lugarInfo Lo que devuelve editor.cajas(lugar).
 */
export function avisosDe(pantalla, lugarInfo, layout = WORLD_1_LAYOUT) {
  const h = huella(layout, pantalla);
  if (!h) return [];
  const avisos = [];
  const choques = (lugarInfo?.cajas ?? []).filter((c) => chocaConCaja(h, c));
  if (choques.length) avisos.push(avisoChoque(choques));
  if (h.forma === 'portico') { // está sobre el puente de salida: solo debe dejar pasar al avatar
    if (h.yMin < (h.floorY ?? 0) + ALTO_AVATAR) avisos.push(AVISO_ENTRADA_PORTICO);
    return avisos;
  }
  const e = lugarInfo?.entrada;
  if (e && h.yMin < (e.y ?? 0) + ALTO_LIBRE_ENTRADA && distanciaA(h, e.x, e.z) < HOLGURA_ENTRADA) avisos.push(AVISO_ENTRADA);
  return avisos;
}

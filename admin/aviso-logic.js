// Aviso en rojo del editor de pantallas (spec 009, A020, FR-004). Lógica pura: se prueba aparte.
// Usa las cajas de choque reales del lugar (editor.cajas(lugar)) y la misma colocación del juego (adPlace).

import { adPlace } from '../src/presentation/world3d/ad-place.js';
import { WORLD_1_LAYOUT } from '../src/content/world-1/layout.js';

export const GROSOR = 0.3; // fondo de la pantalla (m)
export const ALTO_LIBRE_ENTRADA = 2.5; // por debajo de esta altura sobre el suelo, la entrada debe quedar libre
export const HOLGURA_ENTRADA = 1.5; // a esta distancia (m) de la pantalla ya se considera "sobre la entrada"
const HOLGURA = 0.1;

export const AVISO_OBJETO = 'Esta pantalla tapa o choca con un objeto del lugar. Súbela o muévela.';
export const AVISO_ENTRADA = 'Esta pantalla queda sobre la entrada. Súbela por encima de 2,5 m o muévela.';

/** Rectángulo de la pantalla en planta: centro, ejes (frente y derecha) y medias medidas. */
export function huella(layout, pantalla) {
  const pos = adPlace(layout ?? WORLD_1_LAYOUT, pantalla);
  if (!pos) return null;
  const alto = pantalla.ancho * 9 / 16;
  return {
    x: pos.x, z: pos.z, yMin: pos.y - alto / 2, yMax: pos.y + alto / 2,
    fx: Math.sin(pos.yaw), fz: Math.cos(pos.yaw), rx: Math.cos(pos.yaw), rz: -Math.sin(pos.yaw),
    hw: pantalla.ancho / 2 + HOLGURA, ht: GROSOR / 2 + HOLGURA,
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

/**
 * Avisos de una pantalla. Lista vacía = bien ubicada.
 * @param {{cajas: object[], entrada: {x:number,y:number,z:number}|null}} lugarInfo Lo que devuelve editor.cajas(lugar).
 */
export function avisosDe(pantalla, lugarInfo, layout = WORLD_1_LAYOUT) {
  const h = huella(layout, pantalla);
  if (!h) return [];
  const avisos = [];
  if ((lugarInfo?.cajas ?? []).some((c) => chocaConCaja(h, c))) avisos.push(AVISO_OBJETO);
  const e = lugarInfo?.entrada;
  if (e && h.yMin < (e.y ?? 0) + ALTO_LIBRE_ENTRADA && distanciaA(h, e.x, e.z) < HOLGURA_ENTRADA) avisos.push(AVISO_ENTRADA);
  return avisos;
}

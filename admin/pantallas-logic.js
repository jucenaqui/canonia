// Lógica pura del editor de pantallas (spec 009, A019). Sin DOM ni three.js: se prueba aparte.
// Una pantalla: { id, lugar, pared: N|S|E|O, tramo: izq|cen|der, corrido, alto, ancho, segundos, anuncios: [id], encendida }.

import { AD_LIMITS } from '../src/presentation/world3d/ad-place.js';

export const PAREDES = Object.freeze(['N', 'S', 'E', 'O']);
export const TRAMOS = Object.freeze(['izq', 'cen', 'der']);
export const NOMBRE_PARED = Object.freeze({ N: 'norte', S: 'sur', E: 'este', O: 'oeste' });
export const NOMBRE_TRAMO = Object.freeze({ izq: 'a la izquierda', cen: 'en el centro', der: 'a la derecha' });
export const SEGUNDOS_POR_DEFECTO = 7;
// Salida de las paredes (normal hacia fuera): norte = -z, sur = +z, este = +x, oeste = -x.
const NORMAL = Object.freeze({ N: [0, -1], S: [0, 1], E: [1, 0], O: [-1, 0] });
const ALTO_CENTRO = 7;
const ALTO_LADO = 5.5;

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const r1 = (n) => Math.round(n * 10) / 10 + 0;

/** Pared de enfrente de la entrada: la que más se alinea con la dirección en que mira quien entra. */
export function paredDeEnfrente(entrada) {
  const dx = Number(entrada?.dirX) || 0; const dz = Number(entrada?.dirZ) || 0;
  if (!dx && !dz) return 'N';
  let best = 'N'; let bestDot = -Infinity;
  for (const p of PAREDES) {
    const dot = NORMAL[p][0] * dx + NORMAL[p][1] * dz;
    if (dot > bestDot) { bestDot = dot; best = p; }
  }
  return best;
}

/** Id provisional de una pantalla que aún no se guardó (el servidor pone el definitivo). */
export function idProvisional(lista) {
  let n = lista.length + 1;
  const usados = new Set(lista.map((p) => p.id));
  while (usados.has(`nueva-${n}`)) n += 1;
  return `nueva-${n}`;
}

/**
 * Agrega una pantalla a la pared de enfrente de la entrada, llenando centro, izquierda y derecha.
 * Si ya están las tres, vuelve al centro un piso más arriba. No hay tope de pantallas.
 */
export function agregarPantalla(lista, lugar, entrada, anunciosIniciales = []) {
  const pared = paredDeEnfrente(entrada);
  const usados = lista.filter((p) => p.pared === pared).map((p) => p.tramo);
  const libre = ['cen', 'izq', 'der'].find((t) => !usados.includes(t));
  const tramo = libre ?? 'cen';
  const vuelta = libre ? 0 : Math.floor((usados.length - 3) / 3) + 1;
  const base = tramo === 'cen' ? ALTO_CENTRO : ALTO_LADO;
  const nueva = {
    id: idProvisional(lista), lugar, pared, tramo, corrido: 0,
    alto: r1(clamp(base + vuelta * 3.5, AD_LIMITS.ALTO.min, AD_LIMITS.ALTO.max)),
    ancho: AD_LIMITS.ANCHO.porDefecto, segundos: SEGUNDOS_POR_DEFECTO, anuncios: [...anunciosIniciales], encendida: true,
  };
  return { lista: [...lista, nueva], indice: lista.length };
}

const cambiarEn = (lista, i, cambios) => lista.map((p, k) => (k === i ? { ...p, ...cambios } : p));

/** Cambia de pared: vuelve el corrimiento a 0, como la maqueta. */
export function ponerPared(lista, i, pared) {
  return PAREDES.includes(pared) ? cambiarEn(lista, i, { pared, corrido: 0 }) : lista;
}
export function ponerTramo(lista, i, tramo) {
  return TRAMOS.includes(tramo) ? cambiarEn(lista, i, { tramo, corrido: 0 }) : lista;
}
/** Corre la pantalla `metros` (negativo = a la izquierda), sin salirse del rango permitido. */
export function correr(lista, i, metros) {
  const p = lista[i]; if (!p) return lista;
  return cambiarEn(lista, i, { corrido: r1(clamp((Number(p.corrido) || 0) + metros, AD_LIMITS.CORRIDO.min, AD_LIMITS.CORRIDO.max)) });
}
export function subir(lista, i, metros = 0.5) {
  const p = lista[i]; if (!p) return lista;
  return cambiarEn(lista, i, { alto: r1(clamp(p.alto + metros, AD_LIMITS.ALTO.min, AD_LIMITS.ALTO.max)) });
}
export function ponerAlto(lista, i, alto) {
  return cambiarEn(lista, i, { alto: r1(clamp(Number(alto) || AD_LIMITS.ALTO.min, AD_LIMITS.ALTO.min, AD_LIMITS.ALTO.max)) });
}
export function ponerAncho(lista, i, ancho) {
  return cambiarEn(lista, i, { ancho: r1(clamp(Number(ancho) || AD_LIMITS.ANCHO.porDefecto, AD_LIMITS.ANCHO.min, AD_LIMITS.ANCHO.max)) });
}
export function ponerSegundos(lista, i, segundos) {
  return cambiarEn(lista, i, { segundos: Math.round(clamp(Number(segundos) || SEGUNDOS_POR_DEFECTO, AD_LIMITS.SEGUNDOS.min, AD_LIMITS.SEGUNDOS.max)) });
}
export function alternarAnuncio(lista, i, anuncioId, puesto) {
  const p = lista[i]; if (!p) return lista;
  const sin = p.anuncios.filter((a) => a !== anuncioId);
  return cambiarEn(lista, i, { anuncios: puesto ? [...sin, anuncioId] : sin });
}
export function alternarEncendida(lista, i) {
  const p = lista[i]; if (!p) return lista;
  return cambiarEn(lista, i, { encendida: !p.encendida });
}
export function quitar(lista, i) { return lista.filter((_, k) => k !== i); }

/** Qué pantalla queda elegida después de quitar la `i`. */
export function indiceTrasQuitar(i, largo) { return Math.max(0, Math.min(i, largo - 1)); }

/** "Pared sur, centro, a 7.0 m de alto, mirando hacia dentro." */
export function describir(p) {
  const tramo = { izq: 'izquierda', cen: 'centro', der: 'derecha' }[p.tramo];
  const corrido = Number(p.corrido) || 0;
  const mov = corrido ? `, corrida ${Math.abs(corrido)} m a la ${corrido < 0 ? 'izquierda' : 'derecha'}` : '';
  return `Pared ${NOMBRE_PARED[p.pared]}, ${tramo}${mov}, a ${p.alto.toFixed(1)} m de alto, mirando hacia dentro.`;
}

/** Quita de las pantallas los anuncios que ya no existen. */
export function limpiarAnuncios(lista, conocidos) {
  const ok = new Set(conocidos);
  return lista.map((p) => ({ ...p, anuncios: (p.anuncios ?? []).filter((a) => ok.has(a)) }));
}

/** Lo que se envía al guardar. */
export function paraGuardar(lista) {
  return lista.map(({ pared, tramo, corrido, alto, ancho, segundos, anuncios, encendida }) => ({ pared, tramo, corrido, alto, ancho, segundos, anuncios, encendida }));
}

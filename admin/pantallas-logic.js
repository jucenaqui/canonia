// Lógica pura del editor de pantallas (spec 009, A019). Sin DOM ni three.js: se prueba aparte.
// Una pantalla: { id, lugar, pared: N|S|E|O, tramo: izq|cen|der, corrido, alto, ancho, segundos, anuncios: [id], encendida }.

import { AD_LIMITS, FORMAS, formaDe, grosorDe } from '../src/presentation/world3d/ad-place.js';

export const PAREDES = Object.freeze(['N', 'S', 'E', 'O']);
export const TRAMOS = Object.freeze(['izq', 'cen', 'der']);
export { FORMAS };
export const NOMBRE_FORMA = Object.freeze({ pared: 'Pared', portico: 'Pórtico', cinta: 'Cinta', totem: 'Tótem' });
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
    id: idProvisional(lista), lugar, forma: 'pared', pared, tramo, corrido: 0, distancia: 0, giroY: 0, giroX: 0,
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
  return cambiarEn(lista, i, { alto: r1(clamp(p.alto + metros, limitesDe(p).alto.min, limitesDe(p).alto.max)) });
}
export function ponerAlto(lista, i, alto) {
  const l = limitesDe(lista[i]).alto; const n = Number(alto);
  return cambiarEn(lista, i, { alto: r1(clamp(Number.isFinite(n) ? n : l.min, l.min, l.max)) });
}
export function ponerAncho(lista, i, ancho) {
  const l = limitesDe(lista[i]).ancho;
  return cambiarEn(lista, i, { ancho: r1(clamp(Number(ancho) || l.porDefecto, l.min, l.max)) });
}
export function ponerSegundos(lista, i, segundos) {
  return cambiarEn(lista, i, { segundos: Math.round(clamp(Number(segundos) || SEGUNDOS_POR_DEFECTO, AD_LIMITS.SEGUNDOS.min, AD_LIMITS.SEGUNDOS.max)) });
}

const limitesDe = (p) => AD_LIMITS.POR_FORMA[formaDe(p)];
const CAMPOS_FORMA = ['alto', 'ancho', 'grosor', 'corrido', 'distancia', 'giroY', 'giroX', 'pared', 'tramo'];
/** Cambia de forma. Cada pantalla recuerda (solo mientras se edita; `paraGuardar` no lo envía) los valores
 *  de las formas que ya tuvo y los recupera al volver; una forma nueva arranca con sus valores normales. */
export function ponerForma(lista, i, forma) {
  const p = lista[i];
  if (!FORMAS.includes(forma) || !p || formaDe(p) === forma) return lista;
  const guardado = Object.fromEntries(CAMPOS_FORMA.map((k) => [k, p[k]]));
  const memoria = { ...(p.memoria ?? {}), [formaDe(p)]: guardado };
  if (memoria[forma]) return cambiarEn(lista, i, { forma, memoria, ...memoria[forma] });
  const l = AD_LIMITS.POR_FORMA[forma];
  return cambiarEn(lista, i, { forma, memoria, alto: l.alto.porDefecto, ancho: l.ancho.porDefecto, grosor: AD_LIMITS.GROSOR.porDefecto, corrido: 0, distancia: 0 });
}
/** Grosor de la cinta (alto de la franja), de 0,5 a 3 m, a décimas. */
export function ponerGrosor(lista, i, metros) {
  return cambiarEn(lista, i, { grosor: r1(clamp(Number(metros) || AD_LIMITS.GROSOR.porDefecto, AD_LIMITS.GROSOR.min, AD_LIMITS.GROSOR.max)) });
}
export function ponerDistancia(lista, i, metros) {
  return cambiarEn(lista, i, { distancia: r1(clamp(Number(metros) || 0, AD_LIMITS.DISTANCIA.min, AD_LIMITS.DISTANCIA.max)) });
}
export function ponerGiroY(lista, i, grados) {
  return cambiarEn(lista, i, { giroY: Math.round(clamp(Number(grados) || 0, AD_LIMITS.GIRO_Y.min, AD_LIMITS.GIRO_Y.max)) });
}
export function ponerGiroX(lista, i, grados) {
  return cambiarEn(lista, i, { giroX: Math.round(clamp(Number(grados) || 0, AD_LIMITS.GIRO_X.min, AD_LIMITS.GIRO_X.max)) });
}
/** Qué controles tiene cada forma: el pórtico no usa pared, tramo ni corrimiento. */
export function controlesDe(forma) {
  const f = FORMAS.includes(forma) ? forma : 'pared';
  return { pared: f !== 'portico', tramo: f !== 'portico', corrido: f !== 'portico', distancia: true, giros: true, alto: true, ancho: true, grosor: f === 'cinta',
    etiquetaAlto: f === 'totem' ? 'Altura del borde de abajo' : 'Altura', etiquetaDistancia: f === 'totem' ? 'Qué tan adentro' : 'Qué tan afuera' };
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

/** Elimina la pantalla `i` y dice cuál queda elegida: la vecina (la misma posición, o la última). */
export function eliminarPantalla(lista, sel, i) {
  if (!Number.isInteger(i) || i < 0 || i >= lista.length) return { lista, indice: sel };
  const nueva = quitar(lista, i);
  const indice = i < sel ? sel - 1 : i === sel ? indiceTrasQuitar(sel, nueva.length) : sel;
  return { lista: nueva, indice: Math.max(0, Math.min(indice, nueva.length - 1)) };
}

/** Línea corta para la tarjeta: "Pared norte · centro", "Pórtico · salida". */
export function ubicacionCorta(p) {
  const forma = NOMBRE_FORMA[p.forma] ?? 'Pared';
  if (p.forma === 'portico') return `${forma} · salida`;
  const tramo = (NOMBRE_TRAMO[p.tramo] ?? '').replace('a la ', '').replace('en el ', '');
  return `${forma} ${NOMBRE_PARED[p.pared] ?? ''} · ${tramo}`.trim();
}

/** "Pared sur, centro, a 7.0 m de alto, mirando hacia dentro." Cada forma se cuenta a su manera. */
export function describir(p) {
  const forma = formaDe(p);
  const tramo = { izq: 'izquierda', cen: 'centro', der: 'derecha' }[p.tramo];
  const corrido = Number(p.corrido) || 0;
  const mov = corrido ? `, corrida ${Math.abs(corrido)} m a la ${corrido < 0 ? 'izquierda' : 'derecha'}` : '';
  const dist = Number(p.distancia) || 0;
  const extra = `${dist ? ` Queda a ${dist.toFixed(1)} m ${forma === 'totem' ? 'más adentro' : 'más afuera'}.` : ''}${p.giroY ? ` Girada ${Math.abs(p.giroY)}° a la ${p.giroY < 0 ? 'izquierda' : 'derecha'}.` : ''}${p.giroX ? ` Inclinada ${Math.abs(p.giroX)}° hacia ${p.giroX > 0 ? 'abajo' : 'arriba'}.` : ''}`;
  const alto = Number(p.alto).toFixed(1);
  if (forma === 'portico') return `Pórtico sobre el puente de salida, a ${alto} m de alto, mirando hacia quien va saliendo.${extra}`;
  if (forma === 'cinta') return `Cinta en la pared ${NOMBRE_PARED[p.pared]}, ${tramo}${mov}, a ${alto} m de alto, ${Number(p.ancho).toFixed(1)} m de largo y ${grosorDe(p).toFixed(1)} m de grosor.${extra}`;
  if (forma === 'totem') return `Tótem en el suelo, cerca de la pared ${NOMBRE_PARED[p.pared]}, ${tramo}${mov}; el borde de abajo a ${alto} m, mirando hacia el centro.${extra}`;
  return `Pared ${NOMBRE_PARED[p.pared]}, ${tramo}${mov}, a ${alto} m de alto, mirando hacia dentro.${extra}`;
}

/** Quita de las pantallas los anuncios que ya no existen. */
export function limpiarAnuncios(lista, conocidos) {
  const ok = new Set(conocidos);
  return lista.map((p) => ({ ...p, anuncios: (p.anuncios ?? []).filter((a) => ok.has(a)) }));
}

/** Lo que se envía al guardar. */
export function paraGuardar(lista) {
  return lista.map(({ forma, pared, tramo, corrido, alto, ancho, grosor, distancia, giroY, giroX, segundos, anuncios, encendida }) => ({
    forma: formaDe({ forma }), pared, tramo, corrido: formaDe({ forma }) === 'portico' ? 0 : corrido, alto, ancho, grosor: grosor ?? AD_LIMITS.GROSOR.porDefecto, distancia: distancia ?? 0, giroY: giroY ?? 0, giroX: giroX ?? 0, segundos, anuncios, encendida,
  }));
}

// Resumen del Mundo 1: parte el contenido de cada pieza en lo que la tarjeta necesita mostrar. Lógica pura, sin DOM.
// Formatos de origen: nicho "Principal › Subnicho › Micro nicho" (niche-rules.js); audiencia "Principal: Nombre, edad, país,
// le interesa …, problema: …, desea: …, gasto: … · Secundaria: …" (audience-rules.js).

import { TRAIT_OF_ZONE, TRAIT_KEYS } from '../world3d/hero-light-math.js';

export { TRAIT_OF_ZONE, TRAIT_KEYS };

const SEPARATOR = '›';

/** Nicho: el último nivel en grande y la ruta que lo lleva hasta ahí, en pequeño. */
export function nicheOf(content) {
  const levels = String(content ?? '').split(SEPARATOR).map((s) => s.trim()).filter(Boolean);
  if (levels.length === 0) return { main: '', path: '' };
  return { main: levels[levels.length - 1], path: levels.slice(0, -1).join(` ${SEPARATOR} `) };
}

const MARKERS = [['interests', 'le interesa'], ['problem', 'problema:'], ['desire', 'desea:'], ['spending', 'gasto:']];

/** Audiencia principal: nombre, edad, país y, si están, intereses, problema, deseo y gasto. */
export function audienceOf(content) {
  let text = String(content ?? '').split(' · ')[0].trim();
  text = text.replace(/^[^:,]{1,24}:\s*/, ''); // quita "Principal: "
  const found = MARKERS.map(([key, marker]) => ({ key, marker, at: text.toLowerCase().indexOf(marker) })).filter((m) => m.at >= 0).sort((a, b) => a.at - b.at);
  const headEnd = found.length > 0 ? found[0].at : text.length;
  const head = text.slice(0, headEnd).split(',').map((s) => s.trim()).filter(Boolean);
  const out = { name: head[0] ?? '', age: head[1] ?? '', country: head.slice(2).join(', '), interests: '', problem: '', desire: '', spending: '' };
  found.forEach((m, i) => {
    const end = i + 1 < found.length ? found[i + 1].at : text.length;
    out[m.key] = text.slice(m.at + m.marker.length, end).replace(/^[\s,]+|[\s,]+$/g, '');
  });
  return out;
}

/** ¿Hace falta el botón "Ver más"? (texto que no cabe en las líneas que se muestran). */
export const needsMore = (text, limit) => String(text ?? '').trim().length > limit;

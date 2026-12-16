// Tarjeta "Tu influencer" (D127): se abre desde la pausa. Muestra el avatar de luz, cuántas luces lleva, lo que decidió en
// cada rasgo y una frase de PIX (solo texto). Solo informa: no aprueba nada. Todo texto entra como texto plano.

import { h, button } from './dom.js';
import { barsOf, cardRowsOf, litCountOf, pixLineOf } from './influencer-card-math.js';

/**
 * @param {object} options
 * @param {HTMLElement} options.container Capa de pantallas.
 * @param {object} options.texts Textos comunes (content/es.js).
 * @param {{ on: Record<string, boolean> }} options.light Estado de la silueta (lightStateOf).
 * @param {(zoneId: string) => ({ content: string | null } | null)} options.pieceOf
 * @param {boolean} [options.closed] Mundo cerrado.
 * @param {number} [options.sparks] Chispas actuales.
 * @param {string | null} [options.name] Nombre elegido en el Mundo 3 (aún no existe: sin nombre).
 * @param {string | null} [options.image] Imagen del avatar (data URL); sin ella la tarjeta funciona igual.
 * @param {() => void} options.onResume "Seguir jugando".
 * @param {() => void} options.onSheet "Ver ficha".
 * @param {() => void} options.onClose Esc: vuelve al menú de pausa.
 * @returns {{ close: () => void, element: HTMLElement }}
 */
export function openInfluencerCard({ container, texts, light, pieceOf, closed = false, sparks = 0, name = null, image = null, onResume, onSheet, onClose }) {
  const t = texts.influencerCard;
  const lit = litCountOf(light);
  const rows = cardRowsOf({ light, pieceOf, texts: t });
  const named = typeof name === 'string' && name.trim() !== '';

  const avatar = image ? h('img', { class: 'icard-avatar', attrs: { alt: t.avatarAlt, src: image, draggable: 'false' } }) : null;
  const card = h('div', { class: 'icard' }, [
    h('div', { class: 'icard-top' }, [
      h('div', { class: 'icard-head' }, [
        h('span', { class: 'icard-eyebrow', text: t.eyebrow }),
        h('h2', { class: 'icard-name', text: named ? name : t.unnamed }),
        named ? null : h('span', { class: 'icard-sub', text: t.unnamedHint }),
      ]),
      h('span', { class: 'icard-sparks', attrs: { 'aria-label': `${sparks} ${t.sparksLabel}` } }, [h('span', { class: 'icard-star', text: '✦', attrs: { 'aria-hidden': 'true' } }), String(sparks)]),
      avatar,
    ]),
    h('div', { class: 'icard-main' }, [
      h('div', { class: 'icard-light' }, [
        h('span', { class: 'icard-light-title', text: t.lightOf.replace('{n}', String(lit)).replace('{total}', String(barsOf(lit).length)) }),
        h('span', { class: 'icard-bars', attrs: { 'aria-hidden': 'true' } }, barsOf(lit).map((kind) => h('span', { class: `icard-bar ${kind}` }))),
      ]),
      h('ul', { class: 'icard-rows' }, rows.map((row) => h('li', { class: `icard-row ${row.on ? 'on' : 'off'} ${row.key}` }, [
        h('span', { class: 'icard-dot', attrs: { 'aria-hidden': 'true' } }),
        h('span', { class: 'icard-row-text' }, [
          h('span', { class: 'icard-row-label', text: row.label }),
          row.on ? h('span', { class: 'icard-row-value', text: row.value }) : null,
        ]),
      ]))),
      h('p', { class: 'icard-pix' }, [h('b', { text: t.pixChip }), pixLineOf({ lit, closed, texts: t })]),
      h('div', { class: 'icard-actions' }, [
        button(t.resume, () => onResume(), 'icard-resume'),
        button(t.sheet, () => onSheet(), 'icard-sheet'),
      ]),
    ]),
  ]);

  const root = h('section', { class: 'screen influencer-screen', attrs: { role: 'dialog', 'aria-modal': 'true', 'aria-label': t.title } }, [card]);
  // stopPropagation: sin ello la tecla llegaría también a la pausa y la cerraría.
  const onKey = (event) => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); onClose(); } };
  document.addEventListener('keydown', onKey);
  function close() { document.removeEventListener('keydown', onKey); root.remove(); }
  container.append(root);
  root.querySelector('.icard-resume')?.focus();
  return { close, element: root };
}

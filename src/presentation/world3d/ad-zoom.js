// Ampliación de un anuncio a pantalla completa (solo con `?anuncio=1`). Muestra el anuncio grande y nítido
// (imagen o video silencioso) con la etiqueta "Publicidad" y un botón claro para cerrar. Se cierra con la X,
// con Esc o tocando fuera. Todo texto entra como texto plano. Sin enlaces que saquen del juego.
import { createAdZoomContent, createAdZoomStill, adInfo } from './ad-screen.js';
import { es } from '../../content/es.js';

// Textos por defecto: si el contenido (es.js) no trae `adZoom` (p. ej. una copia vieja en caché), la ampliación igual funciona.
const DEFAULT_TEXTS = Object.freeze({
  label: 'Anuncio ampliado',
  tag: 'Publicidad',
  close: 'Cerrar anuncio',
  hint: 'Toca fuera del anuncio o pulsa Esc para cerrar.',
});

/**
 * @param {object} options
 * @param {HTMLElement} options.container Capa del juego donde se pone.
 * @param {string} options.adId
 * @param {() => void} [options.onClose]
 * @returns {{ close: () => void, root: HTMLElement } | null}
 */
export function openAdZoom({ container, adId, onClose = () => {} }) {
  const info = adInfo(adId);
  if (!info) return null;
  const t = { ...DEFAULT_TEXTS, ...(es?.adZoom ?? {}) };
  const el = (tag, className, text) => { const n = document.createElement(tag); if (className) n.className = className; if (text !== undefined) n.textContent = text; return n; };

  const root = el('div', 'ad-zoom');
  root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', `${t.label}: ${info.brand}`);
  const closeButton = el('button', 'ad-zoom-close', '\u00d7');
  closeButton.type = 'button'; closeButton.setAttribute('aria-label', t.close);
  const head = el('div', 'ad-zoom-head');
  head.append(el('span', 'ad-zoom-tag', t.tag), el('span', 'ad-zoom-brand', info.brand), closeButton);
  const frame = el('div', 'ad-zoom-frame');
  root.append(head, frame, el('p', 'ad-zoom-hint', t.hint));

  let media = null;
  let closed = false;
  function close() {
    if (closed) return;
    closed = true;
    document.removeEventListener('keydown', onKey, true);
    try { media.pause?.(); } catch { /* nada */ }
    root.remove();
    onClose();
  }
  function onKey(event) {
    if (event.key !== 'Escape' && event.code !== 'Escape') return;
    event.preventDefault(); event.stopImmediatePropagation();
    close();
  }
  closeButton.addEventListener('click', (event) => { event.stopPropagation(); close(); });
  // Tocar fuera del anuncio (el fondo o el borde) cierra; tocar el anuncio no. Solo cuenta un toque que empezó y
  // terminó en el fondo ya abierto: el `click` sintético del mismo toque que abrió la ventana (celulares) no la cierra.
  const openedAt = performance.now();
  let pressedOutside = false;
  const isOutside = (target) => !frame.contains(target) || target === frame;
  root.addEventListener('pointerdown', (event) => { pressedOutside = isOutside(event.target); });
  root.addEventListener('click', (event) => {
    const ok = pressedOutside && performance.now() - openedAt > 400 && isOutside(event.target);
    pressedOutside = false;
    if (ok) close();
  });
  document.addEventListener('keydown', onKey, true);
  // Primero se pone la ventana (con su X y Esc); el contenido entra después y, si falla, queda el anuncio fijo.
  container.append(root);
  try { closeButton.focus({ preventScroll: true }); } catch { /* sin foco */ }
  for (const make of [createAdZoomContent, createAdZoomStill]) {
    try { media = make(adId); } catch (e) { console.warn('Anuncio ampliado:', e); media = null; }
    if (media) { frame.append(media); break; }
  }
  return { close, root };
}

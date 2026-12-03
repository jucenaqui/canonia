// Ampliación de un anuncio a pantalla completa (solo con `?anuncio=1`). Muestra el anuncio grande y nítido
// (imagen o video silencioso) con la etiqueta "Publicidad" y un botón claro para cerrar. Se cierra con la X,
// con Esc o tocando fuera. Todo texto entra como texto plano. Sin enlaces que saquen del juego.
import { createAdZoomContent, createAdZoomStill, adInfo, adCtaRect } from './ad-screen.js';
import { es } from '../../content/es.js';
import { adHost } from './ad-math.js';

// Textos por defecto: si el contenido (es.js) no trae `adZoom` (p. ej. una copia vieja en caché), la ampliación igual funciona.
const DEFAULT_TEXTS = Object.freeze({
  label: 'Anuncio ampliado',
  tag: 'Publicidad',
  close: 'Cerrar anuncio',
  hint: 'Toca fuera del anuncio o pulsa Esc para cerrar.',
  hintLink: 'Toca el botón del anuncio para ir al sitio de la marca · X o Esc para cerrar.',
  ctaLabel: '{cta} — ir al sitio de {brand}',
  leaveTitle: 'Vas a salir de Canonia',
  leaveText: 'Se abrirá la página de {brand} en otra pestaña.',
  go: 'Ir al sitio',
  stay: 'Quedarme',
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
  const host = adHost(info.url);
  root.append(head, frame, el('p', 'ad-zoom-hint', host ? t.hintLink : t.hint));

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
    if (confirmEl) { hideConfirm(); return; } // primero se cierra el aviso y se vuelve al anuncio
    close();
  }

  // Tocar el anuncio ampliado lleva al sitio de la marca, tras avisar que se sale de Canonia. Sin rastreo (D65).
  let confirmEl = null;
  function hideConfirm() { confirmEl?.remove(); confirmEl = null; try { closeButton.focus({ preventScroll: true }); } catch { /* sin foco */ } }
  function showConfirm() {
    if (confirmEl || closed || !host) return;
    const url = info.url;
    const panel = el('div', 'ad-zoom-confirm');
    panel.setAttribute('role', 'alertdialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-label', t.leaveTitle);
    const actions = el('div', 'ad-zoom-confirm-actions');
    // Un enlace real: el navegador abre la pestaña desde el toque del jugador (window.open falla en silencio dentro de un iframe).
    const go = el('a', 'ad-zoom-go', t.go);
    go.href = url; go.target = '_blank'; go.rel = 'noopener noreferrer';
    go.addEventListener('click', (event) => { event.stopPropagation(); });
    const stay = el('button', 'ad-zoom-stay', t.stay); stay.type = 'button';
    actions.append(go, stay);
    panel.append(el('p', 'ad-zoom-confirm-title', t.leaveTitle), el('p', 'ad-zoom-confirm-text', t.leaveText.replace('{brand}', info.brand)), actions);
    stay.addEventListener('click', (event) => { event.stopPropagation(); hideConfirm(); });
    confirmEl = panel;
    frame.append(panel);
    try { go.focus({ preventScroll: true }); } catch { /* sin foco */ }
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
  if (host) {
    // Un botón real encima del botón del anuncio (el pastillero dorado): solo él lleva al sitio de la marca.
    const cta = el('button', 'ad-zoom-cta');
    cta.type = 'button';
    cta.setAttribute('aria-label', t.ctaLabel.replace('{cta}', info.cta ?? '').replace('{brand}', info.brand));
    cta.title = cta.getAttribute('aria-label');
    const place = () => {
      let r = null;
      try { r = adCtaRect(adId); } catch { r = null; }
      if (!r) { cta.hidden = true; return; }
      cta.hidden = false;
      Object.assign(cta.style, { left: `${r.x * 100}%`, top: `${r.y * 100}%`, width: `${r.w * 100}%`, height: `${r.h * 100}%` });
    };
    place();
    try { document.fonts?.ready?.then(place); } catch { /* sin fuentes */ } // el texto cambia de medida cuando llega la fuente
    cta.addEventListener('click', (event) => {
      event.stopPropagation();
      // El `click` del mismo toque que abrió la ventana no cuenta (celulares).
      if (performance.now() - openedAt > 400 && !confirmEl) showConfirm();
    });
    frame.append(cta);
  }
  document.addEventListener('keydown', onKey, true);
  // Primero se pone la ventana (con su X y Esc); el contenido entra después y, si falla, queda el anuncio fijo.
  container.append(root);
  try { closeButton.focus({ preventScroll: true }); } catch { /* sin foco */ }
  for (const make of [createAdZoomContent, createAdZoomStill]) {
    try { media = make(adId); } catch (e) { console.warn('Anuncio ampliado:', e); media = null; }
    if (media) { frame.prepend(media); break; }
  }
  return { close, root };
}

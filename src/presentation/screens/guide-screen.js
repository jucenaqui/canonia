// Pantalla del modo guía de las propuestas (zonas 3 y 5): copiar la pregunta y pegar la respuesta de otra IA
// (la misma pantalla que "Otra" de la zona 1). Todo texto entra como texto plano (textContent).

import { h, button, screen } from './dom.js';
import { createGuidePanel } from './guide.js';

/** Cuerpo común: un contenedor, una pantalla y su cierre. */
function frame(container, title, onClose) {
  const body = h('div', { class: 'zone-body' });
  const root = screen(title, [
    h('header', { class: 'gate-header' }, [h('h2', { text: title })]),
    body,
  ], 'gate-screen zone-screen niche-screen');
  container.append(root);
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    root.remove();
    onClose?.();
  };
  return { root, body, close, get closed() { return closed; } };
}

/**
 * Modo guía de las propuestas.
 * @param {object} o
 * @param {object} o.texts Textos comunes (content/es.js).
 * @param {{ getGuidePrompt: Function, submitGuideAnswer: Function }} o.bridge Pregunta y lectura de la respuesta.
 * @param {() => void} o.onDone Se leyeron bien las propuestas (la aplicación ya las mostró en el mundo).
 */
export function openGuideScreen({ container, texts, title, bridge, onDone, onClose }) {
  const f = frame(container, title, onClose);
  const panel = createGuidePanel({
    guideFlow: bridge, gateId: 'proposals', texts, showWhy: true,
    onOptions: () => { f.close(); onDone?.(); },
    onNotice: () => {},
  });
  f.body.replaceChildren(panel, h('div', { class: 'row actions' }, [button(texts.buttons.cancel, f.close)]));
  return { close: f.close, element: f.root };
}

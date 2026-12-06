// Aviso de IA (008, D103): antes del primer uso de la IA del servidor. Dice qué se envía, a quién y que el
// juego no lo guarda. Todo texto entra como texto plano.

import { h, button, screen } from './dom.js';

/**
 * @param {object} options
 * @param {HTMLElement} options.container
 * @param {object} options.texts Textos comunes (content/es.js).
 * @param {() => void} options.onAccept "Usar la IA".
 * @param {() => void} options.onDecline "Prefiero el modo guía".
 * @returns {{ close: () => void, element: HTMLElement }}
 */
export function openAiNoticeScreen({ container, texts, onAccept, onDecline }) {
  const t = texts.aiNotice;
  const body = h('div', { class: 'ai-notice-body' }, [
    h('h2', { text: t.title }),
    h('p', { class: 'lead', text: t.lead }),
    h('ul', { class: 'ai-notice-list' }, [t.what, t.who, t.kept].map((line) => h('li', { text: line }))),
    h('div', { class: 'actions' }, [
      button(t.accept, () => onAccept(), 'primary'),
      button(t.decline, () => onDecline()),
    ]),
    h('p', { class: 'hint', text: t.change }),
  ]);
  const root = screen(t.title, [body], 'ai-notice');
  container.append(root);
  root.querySelector('button')?.focus();
  return { close: () => root.remove(), element: root };
}

// Menú de pausa del mundo 3D (T041): a mano o al dejar de verse la página (001/FR-031, FR-032).

import { h, button, screen, replace } from './dom.js';

/**
 * Menú de pausa del mundo 3D (T041): Seguir, Ficha, el interruptor de la ayuda (T040) y Empezar de nuevo
 * (con confirmación). Todo texto entra como texto plano.
 * @param {object} options
 * @param {HTMLElement} options.container
 * @param {object} options.texts Textos comunes (content/es.js).
 * @param {() => void} options.onResume
 * @param {() => void} [options.onSheet] Si existe, se ofrece "Ficha".
 * @param {number} [options.reviewCount] Piezas "por revisar": se anota junto a "Ficha" (D128).
 * @param {() => void} [options.onInfluencer] Si existe, se ofrece "Tu influencer" (D127).
 * @param {boolean} [options.showNew] Muestra la etiqueta "NUEVO" en ese botón.
 * @param {{ enabled: boolean, onToggle: (enabled: boolean) => void }} [options.assist]
 * @param {{ enabled: boolean, onToggle: (enabled: boolean) => void }} [options.aiChoice] Solo si hay servidor de IA: IA del servidor o modo guía (008).
 * @param {() => void} [options.onRestart] Si existe, se ofrece "Empezar de nuevo".
 * @returns {{ close: () => void, element: HTMLElement }}
 */
export function openWorldPauseScreen({ container, texts, onResume, onSheet = null, reviewCount = 0, onInfluencer = null, showNew = false, assist = null, aiChoice = null, onRestart = null }) {
  const t = texts.pauseMenu;
  const body = h('div', { class: 'pause-body' });
  let asking = false;
  let assistOn = assist ? Boolean(assist.enabled) : false;
  let aiOn = aiChoice ? Boolean(aiChoice.enabled) : false;

  function render() {
    const switchRow = !assist ? null : h('button', {
      type: 'button', class: 'switch-row', attrs: { role: 'switch', 'aria-checked': assistOn ? 'true' : 'false' },
      on: { click: () => { assistOn = !assistOn; assist.onToggle(assistOn); render(); body.querySelector('.switch-row')?.focus(); } },
    }, [
      h('span', { class: 'switch-label' }, [t.assistLabel, h('small', { text: t.assistHelp })]),
      h('span', { class: 'switch-state', text: assistOn ? t.assistOn : t.assistOff }),
      h('span', { class: 'switch-track', attrs: { 'aria-hidden': 'true' } }),
    ]);
    const aiRow = !aiChoice ? null : h('button', {
      type: 'button', class: 'switch-row', attrs: { role: 'switch', 'aria-checked': aiOn ? 'true' : 'false', 'data-ai-switch': '1' },
      on: { click: () => { aiOn = aiChoice.onToggle(!aiOn) ?? !aiOn; render(); body.querySelector('[data-ai-switch]')?.focus(); } },
    }, [
      h('span', { class: 'switch-label' }, [t.aiLabel, h('small', { text: t.aiHelp })]),
      h('span', { class: 'switch-state', text: aiOn ? t.aiOn : t.aiOff }),
      h('span', { class: 'switch-track', attrs: { 'aria-hidden': 'true' } }),
    ]);
    const restart = !onRestart ? null : asking
      ? h('div', { class: 'sheet-restart' }, [
        h('p', { class: 'hint', text: t.restartAsk }),
        h('div', { class: 'actions' }, [button(t.restartYes, () => onRestart(), 'danger'), button(t.restartNo, () => { asking = false; render(); })]),
      ])
      : button(t.restart, () => { asking = true; render(); }, 'link');
    replace(body,
      h('h2', { text: t.title }),
      h('p', { class: 'lead', text: t.hint }),
      h('div', { class: 'actions' }, [
        button(t.resume, () => onResume(), 'primary'),
      ]),
      // Ficha (D129): tarjeta con borde celeste, a juego con la dorada de "Tu influencer".
      !onSheet ? null : h('button', { type: 'button', class: 'pause-influencer pause-sheet', on: { click: () => onSheet() } }, [
        h('span', { class: 'pause-sheet-icon', attrs: { 'aria-hidden': 'true' } }, [h('span'), h('span'), h('span')]),
        h('span', { class: 'pause-influencer-text' }, [h('b', { text: t.sheet }), h('small', { class: reviewCount > 0 ? 'is-review' : null, text: reviewCount > 0 ? `${reviewCount} ${t.sheetReview}` : t.sheetHelp })]),
      ]),
      !onInfluencer ? null : h('button', { type: 'button', class: 'pause-influencer', on: { click: () => onInfluencer() } }, [
        h('span', { class: 'pause-influencer-orb', attrs: { 'aria-hidden': 'true' } }),
        h('span', { class: 'pause-influencer-text' }, [h('b', { text: t.influencer }), h('small', { text: t.influencerHelp })]),
        showNew ? h('span', { class: 'pause-influencer-new', text: t.influencerNew }) : null,
      ]),
      switchRow,
      aiRow,
      restart);
  }
  render();
  const root = screen(t.title, [body], 'pause-menu');
  container.append(root);
  root.querySelector('button')?.focus();
  return { close: () => root.remove(), element: root };
}

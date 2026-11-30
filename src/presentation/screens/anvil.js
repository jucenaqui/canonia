// Pantallas de la zona 2 que piden texto (007, T018): el yunque (elegir o escribir el tema), "Otro, dime cuál"
// (nicho propio) y la pregunta jugada de "Recomiéndame". Todo texto entra como texto plano (textContent).
// No aprueban nada: devuelven lo que armó el jugador al juego, que decide qué hacer (la tarjeta de aprobación la abre la vista).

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
 * El yunque: elige la señal y el tema; al forjar muestra la escalera con torres que bajan.
 * @param {object} o
 * @param {HTMLElement} o.container
 * @param {object} o.text Textos de la pantalla (`NICHE_ZONE.screen.anvil`).
 * @param {{ id: string, name: string }[]} o.signals Señales recogidas.
 * @param {string | null} [o.selectedId] Señal que llevaba en la mano.
 * @param {Record<string, string[]>} o.topics Temas sugeridos por señal.
 * @param {string} o.unclearText Frase amable cuando el tema no se entiende.
 * @param {(text: string) => { ok: true, topic: string } | { ok: false, reason: string }} o.checkTopic
 * @param {(signalId: string, topic: string) => (object | null) | Promise<object | null>} o.getLadder Escalera `{ levels: [{ key, text, height, example? }] }`.
 * @param {(info: { signalId: string, topic: string, ladder: object }) => void} o.onGo Pidió los caminos.
 * @param {() => void} [o.onUnclear] El tema no se entendió (PIX lo dice).
 * @param {() => void} [o.onClose]
 */
export function openAnvilScreen({ container, text, signals, selectedId = null, topics, unclearText, checkTopic, getLadder, onGo, onUnclear, onClose, cancelLabel = 'Cancelar' }) {
  const f = frame(container, text.title, onClose);
  const state = { signalId: signals.some((s) => s.id === selectedId) ? selectedId : signals[0]?.id ?? null, topic: '', message: '', step: 'form', ladder: null, busy: false };

  async function forge() {
    if (state.busy || !state.signalId) return;
    const checked = checkTopic(state.topic);
    if (!checked.ok) {
      state.message = checked.reason === 'unclear' ? unclearText : (text.topicErrors?.[checked.reason] ?? unclearText);
      if (checked.reason === 'unclear') onUnclear?.();
      render();
      return;
    }
    state.busy = true; state.message = ''; render();
    let ladder = null;
    try { ladder = await getLadder(state.signalId, checked.topic); } catch { ladder = null; }
    state.busy = false;
    if (f.closed) return;
    if (!ladder) { state.message = text.topicErrors.tooShort; render(); return; }
    state.topic = checked.topic;
    state.ladder = ladder;
    state.step = 'ladder';
    render();
  }

  function formView() {
    const suggestions = (topics?.[state.signalId] ?? []).map((t) => button(t, () => { state.topic = t; render(); }, 'chip'));
    return [
      h('p', { class: 'lead', text: text.lead }),
      h('div', { class: 'field' }, [
        h('span', { class: 'label', text: text.signalLabel }),
        h('div', { class: 'row niche-signals' }, signals.map((s) => button(s.name, () => { state.signalId = s.id; render(); }, s.id === state.signalId ? 'primary' : ''))),
      ]),
      suggestions.length ? h('div', { class: 'field' }, [h('span', { class: 'hint', text: text.suggestions }), h('div', { class: 'row niche-chips' }, suggestions)]) : null,
      h('label', { class: 'field' }, [
        h('span', { class: 'label', text: text.topicLabel }),
        h('input', { type: 'text', value: state.topic, maxLength: 60, placeholder: text.topicPlaceholder, on: { input: (e) => { state.topic = e.target.value; } } }),
      ]),
      state.message ? h('p', { class: 'warning', attrs: { role: 'alert' }, text: state.message }) : null,
      h('div', { class: 'row actions' }, [
        button(text.forge, forge, 'primary'),
        button(cancelLabel, f.close),
      ]),
    ];
  }

  function ladderView() {
    const levels = state.ladder.levels;
    const max = Math.max(...levels.map((l) => l.height), 0.1);
    return [
      h('h3', { class: 'sheet-title', text: text.ladderTitle }),
      h('div', { class: 'niche-ladder niche-bars', attrs: { 'aria-hidden': 'true' } }, levels.map((level) => h('div', { class: 'niche-bar' }, [
        h('span', { style: `height:${Math.max(12, Math.round((level.height / max) * 100))}%` }),
      ]))),
      h('div', { class: 'niche-ladder' }, levels.map((level) => h('div', { class: 'niche-rung' }, [
        h('strong', { class: 'label', text: text.ladderLevels[level.key] ?? level.key }),
        h('span', { class: 'niche-rung-text', text: level.text }),
        level.example ? h('span', { class: 'hint', text: `(${text.ladderExample})` }) : null,
      ]))),
      h('p', { class: 'hint', text: text.ladderNote }),
      h('div', { class: 'row actions' }, [
        button(text.go, () => { const info = { signalId: state.signalId, topic: state.topic, ladder: state.ladder }; f.close(); onGo(info); }, 'primary'),
        button(cancelLabel, f.close),
      ]),
    ];
  }

  function render() {
    f.body.replaceChildren(...(state.step === 'ladder' ? ladderView() : formView()).filter(Boolean));
    if (state.busy) for (const b of f.body.querySelectorAll('button')) b.disabled = true;
  }
  render();
  return { close: f.close, element: f.root };
}

/**
 * "Otro, dime cuál": los campos del nicho propio. Devuelve la elección ya armada por el juego (`onSubmit`).
 * @param {object} o
 * @param {HTMLElement} o.container
 * @param {object} o.text `NICHE_ZONE.screen.own`
 * @param {(fields: Record<string, string>) => { ok: true, choice: object } | { ok: false, field: string, reason: string }} o.validate
 * @param {(choice: object) => void} o.onSubmit
 */
export function openOwnNicheScreen({ container, text, validate, onSubmit, onClose, cancelLabel = 'Cancelar' }) {
  const f = frame(container, text.title, onClose);
  const keys = ['mainNiche', 'subNiche', 'microNiche', 'publicLabel'];
  const values = Object.fromEntries(keys.map((k) => [k, '']));
  let message = '';
  function submit() {
    const result = validate({ ...values });
    if (!result.ok) { message = `${text.labels[result.field]}: ${text.errors[result.reason] ?? text.errors.tooShort}`; render(); return; }
    f.close();
    onSubmit(result.choice);
  }
  function render() {
    f.body.replaceChildren(
      h('p', { class: 'lead', text: text.help }),
      ...keys.map((key) => h('label', { class: 'field' }, [
        h('span', { class: 'label', text: text.labels[key] }),
        h('input', { type: 'text', value: values[key], maxLength: key === 'microNiche' ? 120 : 80, on: { input: (e) => { values[key] = e.target.value; } } }),
      ])),
      message ? h('p', { class: 'warning', attrs: { role: 'alert' }, text: message }) : null,
      h('div', { class: 'row actions' }, [button(text.submit, submit, 'primary'), button(cancelLabel, f.close)]),
    );
  }
  render();
  return { close: f.close, element: f.root };
}

/**
 * La única pregunta jugada de "Recomiéndame".
 * @param {object} o
 * @param {object} o.text `NICHE_ZONE.screen.recommend` (question, answers, footer)
 * @param {(answerId: string) => void} o.onAnswer
 */
export function openRecommendScreen({ container, text, title, onAnswer, onClose, cancelLabel = 'Cancelar' }) {
  const f = frame(container, title, onClose);
  f.body.replaceChildren(
    h('p', { class: 'lead', text: text.question }),
    h('div', { class: 'stack' }, text.answers.map((a) => button(a.label, () => { f.close(); onAnswer(a.id); }, 'primary'))),
    h('p', { class: 'hint', text: text.footer }),
    h('div', { class: 'row actions' }, [button(cancelLabel, f.close)]),
  );
  return { close: f.close, element: f.root };
}

/**
 * Modo guía de los caminos: copiar la pregunta y pegar la respuesta de otra IA (la misma pantalla que "Otra" de la zona 1).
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

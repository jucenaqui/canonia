// Pantalla "Tus 90 días en directo" (zona 5, D113): los 90 días pasan en seis paradas y en cada una se elige qué hacer, con dos barras
// (avance hacia la meta y constancia). Todo texto entra como texto plano. Nada se aprueba aquí: "Aprobar esta meta" devuelve la
// petición al juego, que abre la tarjeta de siempre. "Salir" (y Escape) siempre cierra sin aprobar. La lógica vive en
// world3d/games/goal-ninety-logic.js (pura); esta pantalla solo la dibuja. Reutiliza el aspecto de "Tu semana en directo".

import { h, button, screen } from './dom.js';

const fill = (text, values) => Object.entries(values).reduce((out, [k, v]) => out.split(`{${k}}`).join(String(v)), String(text ?? ''));

/**
 * @param {object} o
 * @param {HTMLElement} o.container
 * @param {object} o.text `GOAL_ZONE.screen.ninety`
 * @param {string} [o.note] Nota fija: la meta no es un resultado garantizado.
 * @param {ReturnType<import('../world3d/games/goal-ninety-logic.js').createNinety>} o.ninety Ya preparado con `start`.
 * @param {() => void} o.onApprove "Aprobar esta meta" (la pantalla se cierra antes).
 * @param {() => void} [o.onClose]
 */
export function openNinetyScreen({ container, text, note, ninety, onApprove, onClose }) {
  const stopsBox = h('div', { class: 'week-days is-six', attrs: { 'aria-label': text.stopsLabel } });
  const progressNum = h('span');
  const progressFill = h('i', { class: 'week-fill is-progress' });
  const constancyNum = h('span');
  const constancyFill = h('i', { class: 'week-fill is-constancy' });
  const bars = h('div', { class: 'week-bars' }, [
    h('div', {}, [h('small', { class: 'week-bar-label' }, [h('span', { text: text.progressLabel }), progressNum]), h('div', { class: 'week-track' }, [progressFill])]),
    h('div', {}, [h('small', { class: 'week-bar-label' }, [h('span', { text: text.constancyLabel }), constancyNum]), h('div', { class: 'week-track' }, [constancyFill])]),
  ]);
  const scene = h('div', { class: 'week-scene', attrs: { 'aria-live': 'polite' } });
  const exitButton = h('button', { type: 'button', class: 'week-exit', text: text.buttons.exit, on: { click: () => close() } });
  const body = h('div', { class: 'zone-body week-body' }, [stopsBox, bars, scene]);
  const root = screen(text.title, [h('header', { class: 'gate-header week-head' }, [h('h2', { text: text.title }), exitButton]), body], 'gate-screen zone-screen time-screen week-screen ninety-screen');
  container.append(root);
  let closed = false;
  const onKey = (event) => { if (event.key === 'Escape') { event.preventDefault(); close(); } };
  document.addEventListener('keydown', onKey);
  function close() { if (closed) return; closed = true; document.removeEventListener('keydown', onKey); root.remove(); onClose?.(); }

  const pixLine = (content) => h('div', { class: 'week-pix' }, [h('b', { text: text.pix }), h('span', { text: content })]);

  function renderBars(view) {
    progressFill.style.width = `${view.progress}%`;
    constancyFill.style.width = `${view.constancy}%`;
    progressNum.textContent = fill(text.progressValue, { n: view.count, meta: view.goal.target, unit: view.goal.unit });
    constancyNum.textContent = String(view.constancy);
    stopsBox.replaceChildren(...view.stops.map((s) => h('div', {
      class: `week-day${s.current ? ' is-today' : ''}${s.state === 'ok' ? ' is-ok' : ''}${s.state === 'bad' ? ' is-bad' : ''}`,
      text: s.label,
    })));
  }

  function render() {
    const view = ninety.view();
    renderBars(view);
    if (view.phase === 'intro') return renderIntro(view);
    if (view.phase === 'stop') return renderStop(view);
    if (view.phase === 'answer') return renderAnswer(view);
    return renderEnd(view);
  }

  function renderIntro(view) {
    const start = button(text.buttons.begin, () => { ninety.begin(); render(); }, 'primary');
    scene.replaceChildren(
      h('div', { class: 'week-kicker', text: text.intro.kicker }),
      h('h3', { class: 'week-title', text: fill(text.intro.title, { meta: view.goal.target, unit: view.goal.unit }) }),
      h('p', { class: 'week-text', text: text.intro.text }),
      note ? h('p', { class: 'goal-note', attrs: { role: 'note' }, text: note }) : null,
      h('div', { class: 'row actions week-actions' }, [start]),
    );
    start.focus?.({ preventScroll: true });
  }

  function renderStop(view) {
    const step = view.step;
    scene.replaceChildren(
      h('div', { class: 'week-kicker', text: step.week }),
      h('h3', { class: 'week-title', text: step.title }),
      h('p', { class: 'week-text', text: step.text }),
      h('div', { class: 'week-options' }, step.options.map((option, i) => h('button', {
        type: 'button', class: 'week-option',
        on: { click: () => { if (ninety.choose(i).ok) render(); } },
      }, [h('span', { text: option.label }), option.sub ? h('small', { text: option.sub }) : null]))),
    );
  }

  function renderAnswer(view) {
    const next = button(view.isLastStop ? text.buttons.last : text.buttons.next, () => { ninety.next(); render(); }, 'primary');
    scene.replaceChildren(
      h('div', { class: 'week-kicker', text: view.step.week }),
      h('h3', { class: 'week-title', text: view.chosen.label }),
      pixLine(view.chosen.pix),
      h('div', { class: 'row actions week-actions' }, [next]),
    );
    next.focus?.({ preventScroll: true });
  }

  function renderEnd(view) {
    const { kind, count } = view.ending;
    const copy = text.endings[kind];
    const values = { n: count, meta: view.goal.target, unit: view.goal.unit };
    const approve = button(text.buttons.approve, () => { close(); onApprove?.(); }, 'primary');
    scene.replaceChildren(
      h('div', { class: 'week-kicker', text: text.endKicker }),
      h('h3', { class: 'week-title', text: fill(copy.title, values) }),
      pixLine(fill(copy.text, values)),
      note ? h('p', { class: 'goal-note', attrs: { role: 'note' }, text: note }) : null,
      h('div', { class: 'row actions week-actions' }, [approve, button(text.buttons.again, () => { ninety.restart(); render(); })]),
    );
  }

  render();
  return { close, element: root };
}

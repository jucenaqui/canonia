// Pantalla "Tu semana en directo" (zona 4, D112): la semana pasa día a día y en cada día se elige qué hacer, con dos barras
// (constancia y energía). Todo texto entra como texto plano. Nada se aprueba aquí: "Elegir este piso" devuelve el piso al juego,
// que abre la tarjeta de siempre. "Salir" (y Escape) siempre cierra sin elegir nada. La lógica vive en
// world3d/games/time-week-logic.js (pura); esta pantalla solo la dibuja.

import { h, button, screen } from './dom.js';

const fill = (text, values) => Object.entries(values).reduce((out, [k, v]) => out.split(`{${k}}`).join(String(v)), String(text ?? ''));

/**
 * @param {object} o
 * @param {HTMLElement} o.container
 * @param {object} o.text `TIME_ZONE.screen.week`
 * @param {ReturnType<import('../world3d/games/time-week-logic.js').createWeek>} o.week Semana ya preparada (`start`).
 * @param {(floor: number) => void} o.onChoose "Elegir este piso" (pide la tarjeta de aprobar).
 * @param {() => void} [o.onClose]
 */
export function openWeekScreen({ container, text, week, onChoose, onClose }) {
  const daysBox = h('div', { class: 'week-days', attrs: { 'aria-label': text.daysLabel } });
  const constancyNum = h('span');
  const constancyFill = h('i', { class: 'week-fill is-constancy' });
  const energyNum = h('span');
  const energyFill = h('i', { class: 'week-fill is-energy' });
  const bars = h('div', { class: 'week-bars' }, [
    h('div', {}, [h('small', { class: 'week-bar-label' }, [h('span', { text: text.constancyLabel }), constancyNum]), h('div', { class: 'week-track' }, [constancyFill])]),
    h('div', {}, [h('small', { class: 'week-bar-label' }, [h('span', { text: text.energyLabel }), energyNum]), h('div', { class: 'week-track' }, [energyFill])]),
  ]);
  const scene = h('div', { class: 'week-scene', attrs: { 'aria-live': 'polite' } });
  const exitButton = h('button', { type: 'button', class: 'week-exit', text: text.buttons.exit, on: { click: () => close() } });
  const body = h('div', { class: 'zone-body week-body' }, [daysBox, bars, scene]);
  const root = screen(text.title, [h('header', { class: 'gate-header week-head' }, [h('h2', { text: text.title }), exitButton]), body], 'gate-screen zone-screen time-screen week-screen');
  container.append(root);
  let closed = false;
  const onKey = (event) => { if (event.key === 'Escape') { event.preventDefault(); close(); } };
  document.addEventListener('keydown', onKey);
  function close() { if (closed) return; closed = true; document.removeEventListener('keydown', onKey); root.remove(); onClose?.(); }

  /** Texto flotante de constancia: sube y se desvanece; no hace falta para entender nada (también queda en la barra). */
  function floatText(delta) {
    const sign = delta >= 0 ? '+' : '−';
    const el = h('div', { class: `week-float ${delta < 0 ? 'is-bad' : 'is-good'}`, text: fill(text.floating.constancy, { n: `${sign}${Math.abs(delta)}` }), attrs: { 'aria-hidden': 'true' } });
    root.append(el);
    const timer = setTimeout(() => el.remove(), 1200);
    timer?.unref?.();
  }

  const pixLine = (content) => h('div', { class: 'week-pix' }, [h('b', { text: text.pix }), h('span', { text: content })]);

  function renderBars(view) {
    constancyFill.style.width = `${view.constancy}%`;
    energyFill.style.width = `${view.energy}%`;
    constancyNum.textContent = String(view.constancy);
    energyNum.textContent = String(view.energy);
    daysBox.replaceChildren(...view.days.map((d) => h('div', {
      class: `week-day${d.current ? ' is-today' : ''}${d.state === 'ok' ? ' is-ok' : ''}${d.state === 'bad' ? ' is-bad' : ''}`,
      text: text.daysShort[d.day],
    })));
  }

  function render() {
    const view = week.view();
    renderBars(view);
    if (view.phase === 'intro') return renderIntro(view);
    if (view.phase === 'day') return renderDay(view);
    if (view.phase === 'answer') return renderAnswer(view);
    return renderEnd(view);
  }

  function renderIntro(view) {
    const start = button(text.buttons.begin, () => { week.begin(); render(); }, 'primary');
    scene.replaceChildren(
      h('div', { class: 'week-kicker', text: fill(text.intro.kicker, { n: view.floor }) }),
      h('h3', { class: 'week-title', text: text.intro.title }),
      h('p', { class: 'week-text', text: fill(text.intro.text, { posts: view.routine.posts }) }),
      h('div', { class: 'row actions week-actions' }, [start]),
    );
    start.focus?.({ preventScroll: true });
  }

  function renderDay(view) {
    const step = view.step;
    const values = { create: view.routine.create, edit: view.routine.edit, reply: view.routine.reply };
    const sentence = [step.text, step.debtNote].filter(Boolean).join(' ');
    scene.replaceChildren(
      h('div', { class: 'week-kicker', text: step.kicker }),
      h('h3', { class: 'week-title', text: fill(step.title, values) }),
      h('p', { class: 'week-text', text: sentence }),
      h('div', { class: 'week-options' }, step.options.map((option, i) => h('button', {
        type: 'button', class: 'week-option',
        on: { click: () => { const result = week.choose(i); if (!result.ok) return; floatText(result.constancy); render(); } },
      }, [h('span', { text: option.label }), option.sub ? h('small', { text: option.sub }) : null]))),
    );
  }

  function renderAnswer(view) {
    const next = button(view.isLastDay ? text.buttons.last : text.buttons.next, () => { week.next(); render(); }, 'primary');
    scene.replaceChildren(
      h('div', { class: 'week-kicker', text: view.step.kicker }),
      h('h3', { class: 'week-title', text: view.chosen.label }),
      pixLine([view.chosen.pix, view.answerNote].filter(Boolean).join(' ')),
      h('div', { class: 'row actions week-actions' }, [next]),
    );
    next.focus?.({ preventScroll: true });
  }

  function renderEnd(view) {
    const { kind, day } = view.ending;
    const copy = text.endings[kind];
    const values = { n: view.floor, day: text.daysLong[day], energy: view.energy, constancy: view.constancy };
    const choose = button(view.chooseAnyway ? text.buttons.chooseAnyway : text.buttons.choose, () => { const floor = week.floor; close(); onChoose?.(floor); }, 'primary');
    scene.replaceChildren(
      h('div', { class: 'week-kicker', text: fill(text.endKicker, values) }),
      h('h3', { class: 'week-title', text: fill(copy.title, values) }),
      pixLine(fill(copy.text, values)),
      h('div', { class: 'row actions week-actions' }, [choose, button(text.buttons.again, () => { week.restart(); render(); })]),
    );
  }

  render();
  return { close, element: root };
}

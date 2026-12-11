// Pantallas de la zona 5 (007, T036): las tres metas, la meta aprobada y "Mi meta" (indicador, número, plazo y
// publicaciones por semana, con el valor del piso aprobado ya puesto). Todo texto de la IA o del jugador entra como
// texto plano (textContent). No aprueban nada: devuelven lo que el jugador pidió al juego (la tarjeta la abre la vista).

import { h, button, screen, replace } from './dom.js';

/** Cuerpo común: una pantalla con su cierre. */
function frame(container, title, onClose) {
  const body = h('div', { class: 'zone-body' });
  const root = screen(title, [
    h('header', { class: 'gate-header' }, [h('h2', { text: title })]),
    body,
  ], 'gate-screen zone-screen goal-screen');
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

/** Filas de los cuatro criterios del detector: cumple o falta, con palabras (no solo color). */
export function criteriaList(rows, text) {
  return h('ul', { class: 'goal-criteria' }, rows.map((row) => h('li', { class: row.ok ? 'is-ok' : 'is-missing' }, [
    h('strong', { text: `${row.ok ? text.met : text.unmet}: ` }),
    row.label,
  ])));
}

/**
 * Las tres metas, la recomendada marcada, con la nota fija de que una meta no es un resultado asegurado.
 * @param {object} o
 * @param {HTMLElement} o.container
 * @param {object} o.text `GOAL_ZONE.screen`
 * @param {{ id: string, text: string, detail?: string, recommended: boolean }[]} o.goals
 * @param {boolean} [o.fromCatalog] Son metas del catálogo (sin IA).
 * @param {{ label: string, run: () => void }[]} [o.actions] Reintentar o modo guía.
 * @param {(id: string) => void} o.onChoose
 */
export function openGoalList({ container, text, goals, fromCatalog = false, actions = [], onChoose, onClose }) {
  const list = text.list;
  const f = frame(container, list.title, onClose);
  replace(f.body,
    h('p', { class: 'lead', text: list.lead }),
    ...goals.map((goal) => h('div', { class: goal.recommended ? 'goal-card is-recommended' : 'goal-card' }, [
      goal.recommended ? h('p', { class: 'goal-badge', text: `★ ${text.recommended}` }) : null,
      h('p', { class: 'goal-text', text: goal.text }),
      goal.detail ? h('p', { class: 'hint', text: goal.detail }) : null,
      button(list.choose, () => { f.close(); onChoose(goal.id); }, goal.recommended ? 'primary' : ''),
    ])),
    h('p', { class: 'goal-note', attrs: { role: 'note' }, text: text.note }),
    fromCatalog ? h('p', { class: 'hint', text: list.fallbackNote }) : null,
    h('div', { class: 'row actions' }, [
      ...actions.map((action) => button(action.label, () => { f.close(); action.run(); })),
      button(list.close, f.close),
    ]),
  );
  return { close: f.close, element: f.root };
}

/** La meta aprobada, al acercarse a ella. */
export function openApprovedGoal({ container, text, content, onOthers = null, onClose }) {
  const t = text.approved;
  const f = frame(container, t.title, onClose);
  replace(f.body,
    h('div', { class: 'goal-card is-recommended' }, [h('p', { class: 'goal-text', text: content })]),
    h('p', { class: 'lead', text: t.lead }),
    h('p', { class: 'goal-note', attrs: { role: 'note' }, text: text.note }),
    h('div', { class: 'row actions' }, [
      onOthers ? button(t.others, () => { f.close(); onOthers(); }, 'primary') : null,
      button(t.close, f.close),
    ]),
  );
  return { close: f.close, element: f.root };
}

/**
 * "Mi meta": el formulario y, al pasarla por el detector, su resultado. Una meta rota se puede aprobar igual (D72).
 * @param {object} o
 * @param {HTMLElement} o.container
 * @param {object} o.text `GOAL_ZONE.screen`
 * @param {{ id: string, label: string, shortLabel?: string }[]} o.indicators
 * @param {number | null} o.weeklyPosts Publicaciones del piso aprobado, ya puestas.
 * @param {(fields: Record<string,string>) => ({ ok: true, choice: object } | { ok: false, field: string })} o.validate
 * @param {(choice: object) => Promise<object | null>} o.check Pasa la meta por el detector; devuelve la lectura o null.
 * @param {(verdict: object) => string} o.brokenNote
 * @param {(choice: object) => void} o.onApprove Pide la tarjeta de aprobación.
 */
export function openGoalForm({ container, text, indicators, weeklyPosts, validate, check, brokenNote, onApprove, onClose }) {
  const own = text.own;
  const f = frame(container, own.title, onClose);
  const values = { indicator: '', target: '', deadlineDays: '90', weeklyPosts: weeklyPosts === null || weeklyPosts === undefined ? '' : String(weeklyPosts), text: '' };
  let message = '';
  let busy = false;
  let checked = null;

  async function submit() {
    if (busy) return;
    const result = validate({ ...values });
    if (!result.ok) { message = `${own.labels[result.field]}: ${own.errors[result.field]}`; render(); return; }
    busy = true; message = ''; render();
    let verdict = null;
    try { verdict = await check(result.choice); } catch { verdict = null; }
    busy = false;
    if (f.closed) return;
    if (!verdict) message = own.errors.failed;
    else checked = { choice: result.choice, verdict };
    render();
    f.root.scrollTop = 0;
  }

  const select = (key, options) => {
    const element = h('select', { on: { change: (e) => { values[key] = e.target.value; } } }, options.map(([value, label]) => h('option', { value, text: label })));
    element.value = values[key];
    return element;
  };
  const input = (key, maxLength, numeric) => h('input', {
    type: 'text', value: values[key], maxLength, attrs: numeric ? { inputmode: 'numeric' } : {},
    on: { input: (e) => { values[key] = e.target.value; } },
  });
  const field = (key, control) => h('label', { class: 'field' }, [h('span', { class: 'label', text: own.labels[key] }), control]);

  function formView() {
    return [
      h('p', { class: 'lead', text: own.lead }),
      field('indicator', select('indicator', [['', own.choosePlaceholder], ...indicators.map((i) => [i.id, i.shortLabel ?? i.label])])),
      field('target', input('target', 6, true)),
      field('deadlineDays', select('deadlineDays', [['90', own.deadlineOption], ['', own.noDeadline]])),
      field('weeklyPosts', input('weeklyPosts', 2, true)),
      field('text', input('text', 140, false)),
      message ? h('p', { class: 'warning', attrs: { role: 'alert' }, text: message }) : null,
      busy ? h('p', { class: 'thinking', attrs: { role: 'status' }, text: own.checking }) : null,
      h('div', { class: 'row actions' }, [button(own.check, submit, 'primary'), button(own.cancel, f.close)]),
    ];
  }

  function resultView() {
    const { verdict, choice } = checked;
    return [
      h('h3', { class: verdict.passed ? 'sheet-title goal-lit' : 'sheet-title goal-broken', text: verdict.passed ? text.detector.lit : text.detector.broken }),
      criteriaList(verdict.rows, text.detector),
      verdict.passed ? null : h('p', { class: 'warning', attrs: { role: 'alert' }, text: brokenNote(verdict) }),
      h('p', { class: 'goal-note', attrs: { role: 'note' }, text: text.note }),
      h('div', { class: 'row actions' }, [
        button(own.approve, () => { f.close(); onApprove(choice); }, 'primary'),
        button(own.change, () => { checked = null; render(); }),
        button(own.cancel, f.close),
      ]),
    ];
  }

  function render() {
    replace(f.body, ...(checked ? resultView() : formView()));
    if (busy) for (const control of f.body.querySelectorAll('button, input, select')) control.disabled = true;
  }
  render();
  return { close: f.close, element: f.root };
}

/**
 * Pregunta de la práctica (D113): "¿Aguanta o es trampa?" antes de cruzar el arco, con dos botones grandes y "Salir".
 * No aprueba nada: devuelve la apuesta (`true` = cree que aguanta) y el juego la compara con lo que diga el detector.
 * @param {object} o
 * @param {HTMLElement} o.container
 * @param {object} o.text `GOAL_ZONE.screen.guess`
 * @param {string} o.goalText La meta que lleva el jugador (texto plano).
 * @param {(holds: boolean) => void} o.onGuess
 * @param {() => void} [o.onClose]
 */
export function openGuessScreen({ container, text, goalText, onGuess, onClose }) {
  const f = frame(container, text.title, onClose);
  const onKey = (event) => { if (event.key === 'Escape') { event.preventDefault(); f.close(); } };
  document.addEventListener('keydown', onKey);
  const close = () => { document.removeEventListener('keydown', onKey); f.close(); };
  const answer = (holds) => { close(); onGuess(holds); };
  replace(f.body,
    h('p', { class: 'lead', text: text.lead }),
    h('div', { class: 'goal-card' }, [h('p', { class: 'goal-text', text: goalText })]),
    h('div', { class: 'goal-guess-buttons' }, [
      button(text.holds, () => answer(true), 'primary'),
      button(text.trap, () => answer(false), 'primary'),
    ]),
    h('div', { class: 'row actions' }, [button(text.exit, close)]),
  );
  return { close, element: f.root };
}

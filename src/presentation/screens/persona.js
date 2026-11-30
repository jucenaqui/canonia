// Pantallas de la zona 3 (007, T024): ficha corta de una persona, la cápsula y el formulario de "Otra persona".
// Todo texto de la IA o del jugador entra como texto plano (textContent). No aprueban nada: devuelven lo que el
// jugador pidió al juego, que decide qué hacer (la tarjeta de aprobación la abre la vista).

import { h, button, screen, replace } from './dom.js';

/** Cuerpo común: una pantalla con su cierre. */
function frame(container, title, onClose) {
  const body = h('div', { class: 'zone-body' });
  const root = screen(title, [
    h('header', { class: 'gate-header' }, [h('h2', { text: title })]),
    body,
  ], 'gate-screen zone-screen audience-screen');
  container.append(root);
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    root.remove();
    onClose?.();
  };
  return { root, body, close };
}

/**
 * Ficha corta al hablar con una persona: lo que dice, si brilla y por qué, y sus cuatro datos.
 * @param {object} o
 * @param {HTMLElement} o.container
 * @param {object} o.text Textos de la zona (`AUDIENCE_ZONE.screen`).
 * @param {object} o.sheet Ficha de la lógica: `{ name, balloon, fit, fitReason, inCapsule, rows }`.
 * @param {() => ({ ok: boolean, message?: string })} o.onTake Llevar a la cápsula; si no se puede, devuelve el motivo.
 */
export function openPersonaSheet({ container, text, sheet, onTake, onClose }) {
  const f = frame(container, sheet.name, onClose);
  const p = text.persona;
  const status = sheet.fit === 'lit' ? p.lit : sheet.fit === 'notLit' ? p.notLit : text.own.unevaluated;
  let message = '';
  function take() {
    const result = onTake();
    if (result?.ok) { f.close(); return; }
    message = result?.message ?? '';
    render();
  }
  function render() {
    replace(f.body,
      h('p', { class: 'aud-balloon', text: `“${sheet.balloon}”` }),
      h('p', { class: `aud-status is-${sheet.fit}`, text: status }),
      sheet.fitReason ? h('p', { class: 'aud-reason' }, [h('strong', { text: `${p.reasonLabel}: ` }), sheet.fitReason]) : null,
      h('dl', { class: 'sheet' }, text.sheetLabels.map((label, i) => h('div', { class: 'sheet-row' }, [
        h('dt', { text: label }),
        h('dd', { text: sheet.rows[i] ?? text.noData }),
      ]))),
      sheet.inCapsule ? h('p', { class: 'hint', text: p.inCapsule }) : null,
      message ? h('p', { class: 'warning', attrs: { role: 'alert' }, text: message }) : null,
      h('div', { class: 'row actions' }, [
        sheet.inCapsule ? null : button(p.take, take, 'primary'),
        button(p.close, f.close),
      ]),
    );
  }
  render();
  return { close: f.close, element: f.root };
}

/**
 * La cápsula: principal y secundaria, con "Sacar" y "Hacer principal". "Aprobar" solo aparece con principal.
 * @param {object} o
 * @param {HTMLElement} o.container
 * @param {object} o.text `AUDIENCE_ZONE.screen`
 * @param {() => { primary: object | null, secondary: object | null }} o.getSlots Fichas de quienes están dentro.
 * @param {string | null} [o.approvedText] La audiencia aprobada ahora, si la hay.
 * @param {{ label: string, run: () => void } | null} [o.extra] Pedir (o volver a pedir) personas.
 * @param {(id: string) => void} o.onRemove
 * @param {(id: string) => void} o.onMakePrimary
 * @param {() => void} o.onApprove
 */
export function openCapsuleScreen({ container, text, getSlots, approvedText = null, extra = null, onRemove, onMakePrimary, onApprove, onClose }) {
  const c = text.capsule;
  const f = frame(container, c.title, onClose);

  function slotView(role, person) {
    return h('div', { class: 'aud-slot' }, [
      h('p', { class: 'label', text: text.capsuleLabels[role] }),
      person ? h('strong', { class: 'aud-name', text: person.name }) : h('p', { class: 'hint', text: c.slotEmpty }),
      person ? h('p', { class: 'aud-balloon', text: `“${person.balloon}”` }) : null,
      person?.fit === 'notLit' ? h('p', { class: 'warning', text: c.notLit }) : null,
      person?.fit === 'unevaluated' ? h('p', { class: 'hint', text: text.own.unevaluated }) : null,
      person ? h('div', { class: 'row' }, [
        button(text.capsuleButtons.remove, () => { onRemove(person.id); render(); }),
        role === 'secondary' ? button(text.capsuleButtons.makePrimary, () => { onMakePrimary(person.id); render(); }) : null,
      ]) : null,
    ]);
  }

  function render() {
    const { primary, secondary } = getSlots();
    replace(f.body,
      h('p', { class: 'lead', text: primary ? c.lead : c.empty }),
      approvedText ? h('p', { class: 'hint' }, [h('strong', { text: `${c.approved}: ` }), approvedText]) : null,
      slotView('primary', primary),
      slotView('secondary', secondary),
      primary ? null : h('p', { class: 'warning', attrs: { role: 'note' }, text: c.needPrimary }),
      h('div', { class: 'row actions' }, [
        primary ? button(c.approve, () => { f.close(); onApprove(); }, 'primary') : null,
        extra ? button(extra.label, () => { f.close(); extra.run(); }) : null,
        button(c.close, f.close),
      ]),
    );
  }
  render();
  return { close: f.close, element: f.root };
}

/**
 * "Otra persona": los campos de contenido.md. Devuelve los valores escritos (las listas, con su código).
 * @param {object} o
 * @param {HTMLElement} o.container
 * @param {object} o.text `AUDIENCE_ZONE.screen`
 * @param {(fields: Record<string, string>) => ({ ok: boolean, field?: string, message?: string })} o.onSubmit
 */
export function openOwnPersonaScreen({ container, text, onSubmit, onClose, cancelLabel = 'Cancelar' }) {
  const form = text.ownForm;
  const own = text.own;
  const f = frame(container, form.title, onClose);
  const keys = ['name', 'age', 'sex', 'countries', 'interests', 'problems', 'desires', 'spending'];
  const maxLength = { name: 30, age: 2, countries: 80, interests: 120, problems: 140, desires: 140 };
  const options = { sex: own.sexOptions, spending: own.spendingOptions };
  const values = Object.fromEntries(keys.map((k) => [k, '']));
  let message = '';

  function submit() {
    const result = onSubmit({ ...values });
    if (result?.ok) { f.close(); return; }
    message = result?.field ? `${own.labels[result.field]}: ${result.message}` : (result?.message ?? '');
    render();
  }

  function control(key) {
    if (options[key]) {
      const select = h('select', { on: { change: (e) => { values[key] = e.target.value; } } }, [
        h('option', { value: '', text: form.noneOption }),
        ...Object.entries(options[key]).map(([value, label]) => h('option', { value, text: label })),
      ]);
      select.value = values[key];
      return select;
    }
    return h('input', {
      type: 'text', value: values[key], maxLength: maxLength[key], attrs: key === 'age' ? { inputmode: 'numeric' } : {},
      on: { input: (e) => { values[key] = e.target.value; } },
    });
  }

  function render() {
    replace(f.body,
      h('p', { class: 'lead', text: form.lead }),
      ...keys.map((key) => h('label', { class: 'field' }, [
        h('span', { class: 'label', text: own.labels[key] }),
        key === 'name' ? h('span', { class: 'hint', text: own.nameHelp }) : null,
        control(key),
      ])),
      message ? h('p', { class: 'warning', attrs: { role: 'alert' }, text: message }) : null,
      h('div', { class: 'row actions' }, [button(form.submit, submit, 'primary'), button(cancelLabel, f.close)]),
    );
    if (message) f.body.querySelector('[role="alert"]')?.scrollIntoView({ block: 'nearest' });
  }
  render();
  return { close: f.close, element: f.root };
}

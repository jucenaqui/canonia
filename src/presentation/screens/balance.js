// Pantallas de la zona 4, tiempo (007, T030): la balanza de la semana, la torre (pisos con su rutina) y "otra cantidad".
// Todo texto entra como texto plano (textContent). Ninguna pantalla aprueba: devuelven lo que armó el jugador al juego,
// que pide abrir la tarjeta. Los bloques de la balanza solo viven aquí y en time-logic.js: no se guardan ni se envían.

import { h, button, screen } from './dom.js';

function frame(container, title, onClose) {
  const body = h('div', { class: 'zone-body' });
  const root = screen(title, [
    h('header', { class: 'gate-header' }, [h('h2', { text: title })]),
    body,
  ], 'gate-screen zone-screen time-screen');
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
 * La balanza: horas por bloque, horas libres y el piso que señala (una pista, nunca elige).
 * @param {object} o
 * @param {HTMLElement} o.container
 * @param {object} o.text `TIME_ZONE.screen.balance`
 * @param {Record<string, { label: string, help: string }>} o.blockTexts `TIME_ZONE.screen.blocks`
 * @param {string} o.awakeNote "Una semana tiene unas 112 horas despierto."
 * @param {Record<number, { label: string, routine: string }>} o.floorTexts
 * @param {ReturnType<import('../world3d/games/time-logic.js').createTimeLogic>} o.logic
 * @param {(result: { floor: number | null, free: number }) => void} [o.onResult] Se mostró el resultado (PIX lo comenta).
 * @param {(floor: number) => void} [o.onShowFloor] "Ver ese piso en la torre": solo lo señala, no elige.
 */
export function openBalanceScreen({ container, text, blockTexts, awakeNote, floorTexts, logic, onResult, onShowFloor, onClose }) {
  const f = frame(container, text.title, onClose);
  let showResult = false;

  const summary = h('div', { class: 'balance-summary', attrs: { 'aria-live': 'polite' } });
  const result = h('div', { class: 'balance-result' });

  function renderSummary() {
    const b = logic.balance();
    summary.replaceChildren(
      h('span', {}, [h('small', { text: text.awakeLabel }), h('strong', { text: String(b.awake) })]),
      h('span', {}, [h('small', { text: text.usedLabel }), h('strong', { text: String(b.used) })]),
      h('span', { class: b.over ? 'is-over' : 'is-free' }, [h('small', { text: text.freeLabel }), h('strong', { text: String(b.free) })]),
    );
    if (showResult) renderResult(b);
  }

  function renderResult(b) {
    if (b.floor === null) {
      result.replaceChildren(h('p', { class: 'warning', text: text.none }));
      return;
    }
    const info = floorTexts[b.floor];
    result.replaceChildren(
      h('p', { class: 'label', text: text.pointed }),
      h('p', { class: 'balance-floor', text: info?.label ?? String(b.floor) }),
      h('p', { class: 'hint', text: text.pointedNote }),
      button(text.showFloor, () => { const floor = b.floor; f.close(); onShowFloor?.(floor); }, 'primary'),
    );
  }

  function row(id) {
    const def = logic.blockDef(id);
    const info = blockTexts[id] ?? { label: id, help: '' };
    const input = h('input', {
      type: 'number', inputMode: 'numeric', min: String(def.min), max: String(def.max), step: String(def.step ?? 1), value: String(logic.blockValue(id)),
      attrs: { 'aria-label': `${info.label} (${text.unit})` },
      on: {
        input: (e) => { logic.setBlock(id, e.target.value); renderSummary(); },
        change: (e) => { e.target.value = String(logic.blockValue(id)); },
      },
    });
    const sync = () => { input.value = String(logic.blockValue(id)); renderSummary(); };
    return h('div', { class: 'balance-row' }, [
      h('div', { class: 'balance-name' }, [h('strong', { text: info.label }), h('span', { class: 'hint', text: info.help })]),
      h('div', { class: 'balance-stepper' }, [
        h('button', { type: 'button', text: '−', attrs: { 'aria-label': `${text.less}: ${info.label}` }, on: { click: () => { logic.nudgeBlock(id, -1); sync(); } } }),
        input,
        h('button', { type: 'button', text: '+', attrs: { 'aria-label': `${text.more}: ${info.label}` }, on: { click: () => { logic.nudgeBlock(id, 1); sync(); } } }),
      ]),
    ]);
  }

  f.body.replaceChildren(
    h('p', { class: 'lead', text: text.lead }),
    h('p', { class: 'hint', text: awakeNote }),
    ...logic.blockIds.map(row),
    summary,
    h('p', { class: 'hint', text: text.privacy }),
    result,
    h('div', { class: 'row actions' }, [
      button(text.result, () => { showResult = true; renderSummary(); const b = logic.balance(); onResult?.({ floor: b.floor, free: b.free }); }, 'primary'),
      button(text.close, f.close),
    ]),
  );
  renderSummary();
  return { close: f.close, element: f.root };
}

/** Texto plano de un piso: rótulo y rutina. */
function floorCard(info, extra) {
  return h('div', { class: 'time-floor' }, [
    h('strong', { class: 'label', text: info.label }),
    h('span', { class: 'time-routine', text: info.routine }),
    extra,
  ]);
}

/**
 * La torre: los tres pisos con su rutina fija, para elegir sin tener que subir saltando.
 * @param {(floor: number) => void} o.onChoose El jugador se queda en un piso (pide la tarjeta de aprobar).
 */
export function openTowerScreen({ container, text, floors, floorTexts, createNote, onChoose, onClose }) {
  const f = frame(container, text.title, onClose);
  f.body.replaceChildren(
    h('p', { class: 'lead', text: text.lead }),
    ...floors.map((fl) => floorCard(floorTexts[fl.floor] ?? { label: String(fl.floor), routine: fl.routine }, button(text.choose, () => { f.close(); onChoose(fl.floor); }, 'primary'))),
    h('p', { class: 'hint', text: createNote }),
    h('div', { class: 'row actions' }, [button(text.close, f.close)]),
  );
  return { close: f.close, element: f.root };
}

/**
 * "Otra cantidad": escribe las horas y mira la rutina del piso más cercano antes de usarla.
 * @param {(raw: string) => { ok: true, choice: object, floor: number } | { ok: false, reason: string }} o.validate
 * @param {(hours: number) => string} o.summaryOf "8 horas a la semana" (con el singular del contenido).
 * @param {(choice: object) => void} o.onSubmit
 */
export function openOwnHoursScreen({ container, text, errors, nearestNote, floorTexts, createNote, validate, summaryOf, onSubmit, onClose }) {
  const f = frame(container, text.title, onClose);
  let value = '';
  let message = '';
  let read = null;

  function submit() {
    const result = validate(value);
    if (!result.ok) { read = null; message = errors.outOfRange; render(); return; }
    message = '';
    read = result;
    render();
  }

  function render() {
    const parts = [h('p', { class: 'lead', text: text.help })];
    if (!read) {
      parts.push(
        h('label', { class: 'field' }, [
          h('span', { class: 'label', text: text.label }),
          h('input', {
            type: 'number', inputMode: 'numeric', min: '1', max: '40', step: '1', value,
            attrs: { 'aria-invalid': message ? 'true' : null },
            on: { input: (e) => { value = e.target.value; }, keydown: (e) => { if (e.key === 'Enter') submit(); } },
          }),
        ]),
        message ? h('p', { class: 'warning', attrs: { role: 'alert' }, text: message }) : null,
        h('div', { class: 'row actions' }, [button(text.show, submit, 'primary'), button(text.cancel, f.close)]),
      );
    } else {
      const info = floorTexts[read.floor];
      parts.push(
        h('p', { class: 'balance-floor', text: summaryOf(read.choice.hoursPerWeek) }),
        h('p', { class: 'label', text: text.nearestFloor }),
        floorCard(info ?? { label: String(read.floor), routine: '' }),
        h('p', { class: 'hint', text: nearestNote }),
        h('p', { class: 'hint', text: createNote }),
        h('div', { class: 'row actions' }, [
          button(text.confirm, () => { const choice = read.choice; f.close(); onSubmit(choice); }, 'primary'),
          button(text.back, () => { read = null; render(); }),
        ]),
      );
    }
    f.body.replaceChildren(...parts.filter(Boolean));
  }
  render();
  return { close: f.close, element: f.root };
}

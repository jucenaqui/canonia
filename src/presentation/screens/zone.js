// Pantalla de una zona de decisión del mundo 3D (T024, spec 006/US2; D47, D51, D52, D60).
// Parte de screens/gate.js, pero no llama a la aplicación: recibe callbacks. Muestra la ficha de
// una opción (primera vista liviana con lo esencial, "Probar" y "Ver más"; los ejemplos y lo que se
// aprende se ven al entrar al minijuego), la ficha de "Otra" y de "No sé, recomiéndame",
// y la tarjeta de aprobación con la tabla de criterios.
// Solo el botón "Aprobar" de la tarjeta llama a onApprove; nada más fija una pieza (006/FR-015).
// Todo texto de la IA o del jugador entra como texto plano (h() usa textContent).
// Las zonas con juego propio (007) usan openStructuredApproval, al final: la misma regla, con varios campos.

import { h, button, screen, replace } from './dom.js';
import { createGuidePanel } from './guide.js';
import { NICHE_CLIMB_TEXT, NICHE_COMPETITION_STYLE, NICHE_STALLS } from '../../content/world-1/zone-niche.js';

/**
 * @typedef {object} ZoneCallbacks
 * @property {(optionId: string) => void} [onInspect] Se abrió la ficha de una opción.
 * @property {(optionId: string) => void} [onTry] El jugador quiere probar la opción (minijuego).
 * @property {(optionId: string) => void} [onChoose] "Elegir esta": se abre la tarjeta de aprobación.
 * @property {(optionId: string) => void} [onChange] "Cambiar a esta": igual que elegir, cuando ya hay una elegida.
 * @property {(ownText: string) => (void | { ok: boolean, reason?: string, guide?: object } | Promise<void | { ok: boolean, reason?: string, guide?: object }>)} [onOther] El jugador escribió "Otra". Con `guide` (modo guía) se abre el panel de copiar y pegar en lugar de aprobar.
 * @property {(answerId: string) => (void | { ok: boolean, reason?: string } | Promise<void | { ok: boolean, reason?: string }>)} [onRecommend] Respuesta a la pregunta jugada.
 * @property {(choice: { optionId?: string, ownText?: string }) => (void | { ok: boolean, reason?: string } | Promise<void | { ok: boolean, reason?: string }>)} [onApprove] Pulsó "Aprobar".
 * @property {() => void} [onClose] Se cerró la pantalla (aprobada o no).
 */

const LEVEL_CLASS = { 1: 'lvl-1', 2: 'lvl-2', 3: 'lvl-3' };

/** Valor de un criterio con su etiqueta. */
export function levelLabel(zone, key, value) {
  return zone.levelsByKey?.[key]?.[value] ?? zone.levels[value] ?? String(value);
}

/** Si un valor de un criterio es favorable (para colorear la tabla). */
export function isFavorable(better, value) {
  return better === 'high' ? value === 3 : value === 1;
}

/**
 * @param {object} options
 * @param {HTMLElement} options.container Capa de pantallas.
 * @param {typeof import('../../content/world-1/zone-income.js').INCOME_ZONE} options.zone Contenido de la zona.
 * @param {object} options.texts Textos comunes (content/es.js).
 * @param {{ type: 'sheet', optionId: string } | { type: 'other' } | { type: 'recommend' }} options.view Qué abrir.
 * @param {string | null} [options.chosenId] Opción aprobada ahora (la elección actual).
 * @param {string[]} [options.playedIds] Opciones ya probadas.
 * @param {string | null} [options.recommendedId] Opción recomendada por PIX.
 * @param {string} [options.recommendedReason]
 * @param {string[]} [options.dependents] Nombres de lo que quedaría "por revisar" si se cambia la elección.
 * @param {ZoneCallbacks} options.callbacks
 */
export function openZoneScreen({ container, zone, texts, view, chosenId = null, playedIds = [], recommendedId = null, recommendedReason = '', dependents = [], callbacks }) {
  const t = texts.zone;
  const state = {
    view: view ?? { type: 'recommend' },
    chosenId,
    played: new Set(playedIds),
    recommendedId,
    recommendedReason,
    dependents,
    // Lo que se está por aprobar: { optionId } o { ownText }.
    pending: null,
    ownText: '',
    answerId: null,
    moreOpen: false, // "Ver más" de la ficha (D60)
    message: '',
    busy: false,
  };

  const body = h('div', { class: 'zone-body' });
  const root = screen(zone.title, [
    h('header', { class: 'gate-header' }, [
      h('p', { class: 'eyebrow', text: t.eyebrow }),
      h('h2', { text: zone.title }),
    ]),
    body,
  ], 'gate-screen zone-screen');
  container.append(root);

  const optionOf = (id) => zone.options.find((o) => o.id === id) ?? null;

  function close() {
    if (!root.isConnected) return;
    root.remove();
    callbacks.onClose?.();
  }

  /** Espera a un callback que puede ser asíncrono; devuelve su resultado o un fallo explicado por PIX. */
  async function run(fn) {
    state.busy = true; state.message = ''; render();
    let result;
    try { result = await fn(); } catch { result = { ok: false, reason: 'failed' }; }
    state.busy = false;
    if (!root.isConnected) return { ok: false, reason: 'closed' };
    if (result && result.ok === false) {
      state.message = texts.validation[result.reason] ?? texts.aiErrors[result.reason] ?? texts.aiErrors.failed;
      render();
      return result;
    }
    render(); // quita "Un momento…" y vuelve a habilitar los botones
    return { ok: true, guide: result?.guide ?? null };
  }

  // --- Acciones ---

  function showSheet(optionId) {
    if (!optionOf(optionId)) return;
    state.view = { type: 'sheet', optionId };
    state.moreOpen = false;
    state.message = '';
    callbacks.onInspect?.(optionId);
    render();
  }

  function startApproval(pending, changing) {
    state.pending = pending;
    state.view = { type: 'approve' };
    state.message = '';
    if (pending.optionId) (changing ? callbacks.onChange : callbacks.onChoose)?.(pending.optionId);
    render();
  }

  async function submitOther() {
    const text = state.ownText.trim();
    if (text.length < 2) { state.message = t.otherBlank; render(); return; }
    const done = await run(async () => callbacks.onOther?.(text));
    if (!done.ok) return;
    if (done.guide) { state.view = { type: 'guide', guide: done.guide, ownText: text }; state.message = ''; render(); return; }
    startApproval({ ownText: text }, false);
  }

  async function submitRecommend() {
    if (!state.answerId) { state.message = t.recommendPick; render(); return; }
    await run(async () => callbacks.onRecommend?.(state.answerId));
  }

  async function approve() {
    const choice = state.pending.optionId ? { optionId: state.pending.optionId } : { ownText: state.pending.ownText };
    const done = await run(async () => callbacks.onApprove?.(choice));
    if (done.ok) close();
  }

  // --- Piezas ---

  function badges(optionId) {
    const items = [];
    if (state.chosenId === optionId) items.push(h('span', { class: 'badge badge-ok', text: t.currentChoice }));
    if (state.recommendedId === optionId) items.push(h('span', { class: 'badge', text: t.recommended }));
    if (state.played.has(optionId)) items.push(h('span', { class: 'badge badge-soft', text: t.played }));
    return items.length ? h('div', { class: 'badges' }, items) : null;
  }

  /** Campos de la ficha: la primera vista solo trae lo esencial; "Ver más" despliega el resto (D60). */
  function sheetList(option) {
    const essential = zone.sheetEssential ?? zone.sheetFields.map((f) => f.key);
    const fields = zone.sheetFields.filter((f) => state.moreOpen || essential.includes(f.key));
    const rows = fields.map((field) => h('div', { class: `sheet-row${essential.includes(field.key) ? '' : ' sheet-extra'}` }, [
      h('dt', { text: field.label }),
      h('dd', { text: option.sheet[field.key] }),
    ]));
    return h('dl', { class: 'sheet' }, rows);
  }

  function sheetView() {
    const option = optionOf(state.view.optionId);
    const isCurrent = state.chosenId === option.id;
    const hasOther = Boolean(state.chosenId) && !isCurrent;
    const actions = [];
    actions.push(button(t.tryIt, () => callbacks.onTry?.(option.id)));
    const hasMore = zone.sheetFields.some((f) => !(zone.sheetEssential ?? []).includes(f.key)) && Boolean(zone.sheetEssential);
    if (hasMore) {
      const more = button(state.moreOpen ? t.seeLess : t.seeMore, () => { state.moreOpen = !state.moreOpen; render(); }, 'more-toggle');
      more.setAttribute('aria-expanded', state.moreOpen ? 'true' : 'false');
      actions.push(more);
    }
    if (isCurrent) {
      const current = button(t.currentChoice, () => {}, 'is-current');
      current.disabled = true;
      current.setAttribute('aria-disabled', 'true');
      actions.push(current);
    } else {
      actions.push(button(hasOther ? t.changeToThis : t.chooseThis, () => startApproval({ optionId: option.id }, hasOther), 'primary'));
    }
    return [
      badges(option.id),
      h('h3', { class: 'sheet-title', text: option.name }),
      h('p', { class: 'lead', text: option.short }),
      sheetList(option),
      h('div', { class: 'row actions' }, actions),
      button(t.back, close, 'link'),
    ];
  }

  function otherView() {
    const textarea = h('textarea', {
      value: state.ownText,
      maxLength: 500,
      attrs: { 'aria-label': zone.other.label },
      on: { input: (e) => { state.ownText = e.target.value; } },
    });
    return [
      h('h3', { class: 'sheet-title', text: t.otherTitle }),
      h('p', { class: 'lead', text: zone.other.short }),
      h('span', { class: 'label', text: zone.other.label }),
      textarea,
      h('span', { class: 'hint', text: zone.other.hint }),
      h('div', { class: 'row actions' }, [
        button(t.otherSubmit, submitOther, 'primary'),
        button(t.back, close),
      ]),
    ];
  }

  // Modo guía (005/FR-006): copiar la pregunta, pegar la respuesta de la IA y leerla con zone-flow.
  function guideView() {
    const { guide, ownText } = state.view;
    const panel = createGuidePanel({
      guideFlow: guide,
      gateId: 'other',
      texts,
      showWhy: true,
      onOptions: () => startApproval({ ownText }, false),
      onNotice: (notice) => { state.message = notice; },
    });
    return [
      h('h3', { class: 'sheet-title', text: t.otherTitle }),
      panel,
      button(t.back, close, 'link'),
    ];
  }

  function recommendView() {
    const r = zone.recommend;
    const answers = r.answers.map((answer) => h('button', {
      type: 'button',
      class: `card${state.answerId === answer.id ? ' selected' : ''}`,
      attrs: { 'aria-pressed': state.answerId === answer.id ? 'true' : 'false' },
      on: { click: () => { state.answerId = answer.id; render(); } },
    }, [h('strong', { class: 'card-title', text: answer.label })]));
    const recommended = state.recommendedId ? optionOf(state.recommendedId) : null;
    return [
      h('h3', { class: 'sheet-title', text: t.recommendTitle }),
      h('p', { class: 'lead', text: r.question }),
      h('div', { class: 'cards', attrs: { role: 'group', 'aria-label': r.question } }, answers),
      recommended ? h('p', { class: 'recommendation' }, [
        h('strong', { text: `${t.recommended}: ` }),
        `${recommended.name}. `,
        state.recommendedReason ? `${t.recommendWhy} ${state.recommendedReason}` : '',
      ]) : null,
      h('p', { class: 'hint', text: r.footer }),
      h('div', { class: 'row actions' }, [
        button(t.recommendSubmit, submitRecommend, 'primary'),
        recommended ? button(t.seeRecommended, () => showSheet(recommended.id)) : null,
        button(t.back, close),
      ]),
    ];
  }

  function criteriaTable(selectedId) {
    const head = h('tr', {}, [
      h('th', { attrs: { scope: 'col' }, text: '' }),
      ...zone.criteriaKeys.map((c) => h('th', { attrs: { scope: 'col' }, text: c.label })),
    ]);
    const rows = zone.options.map((option) => h('tr', { class: option.id === selectedId ? 'is-selected' : '' }, [
      h('th', { attrs: { scope: 'row' }, text: option.name }),
      ...zone.criteriaKeys.map((c) => {
        const value = option.criteria[c.key];
        return h('td', { class: `${LEVEL_CLASS[value] ?? ''}${isFavorable(c.better, value) ? ' favorable' : ''}`, text: levelLabel(zone, c.key, value) });
      }),
    ]));
    return h('div', { class: 'table-wrap' }, [
      h('table', { class: 'criteria', attrs: { 'aria-label': t.compareTitle } }, [h('thead', {}, [head]), h('tbody', {}, rows)]),
    ]);
  }

  function approveView() {
    const pending = state.pending;
    const option = pending.optionId ? optionOf(pending.optionId) : null;
    const changing = Boolean(state.chosenId) && state.chosenId !== pending.optionId;
    const summary = option
      ? h('div', { class: 'approve-card' }, [
        h('strong', { class: 'card-title', text: option.name }),
        h('span', { class: 'card-line', text: option.short }),
        h('span', { class: 'card-line pros', text: `${zone.sheetFields.find((f) => f.key === 'pros').label}: ${option.sheet.pros}` }),
        h('span', { class: 'card-line risks', text: `${zone.sheetFields.find((f) => f.key === 'risks').label}: ${option.sheet.risks}` }),
      ])
      : h('div', { class: 'approve-card' }, [
        h('strong', { class: 'card-title', text: t.ownChoiceLabel }),
        h('span', { class: 'card-line', text: pending.ownText }), // texto del jugador: siempre texto plano
      ]);
    return [
      h('h3', { class: 'sheet-title', text: t.approveTitle }),
      h('p', { class: 'lead', text: t.approveLead }),
      summary,
      changing ? h('p', { class: 'warning', text: t.changeWarning }) : null,
      changing && state.dependents.length ? h('p', { class: 'hint' }, [h('strong', { text: `${t.changeDependents} ` }), state.dependents.join(', ')]) : null,
      h('p', { class: 'label', text: t.compareTitle }),
      criteriaTable(pending.optionId ?? null),
      h('p', { class: 'hint', text: t.compareHint }),
      h('div', { class: 'row actions' }, [
        button(texts.buttons.approve, approve, 'primary'),
        button(t.keepExploring, close),
      ]),
    ];
  }

  function render() {
    const views = { sheet: sheetView, other: otherView, guide: guideView, recommend: recommendView, approve: approveView };
    const parts = views[state.view.type]();
    if (state.busy) parts.push(h('p', { class: 'thinking', attrs: { role: 'status' }, text: t.working }));
    if (state.message) parts.push(h('p', { class: 'error', attrs: { role: 'alert' }, text: state.message }));
    replace(body, ...parts);
    for (const control of body.querySelectorAll('button')) {
      if (state.busy) control.disabled = true;
    }
  }

  if (state.view.type === 'sheet') callbacks.onInspect?.(state.view.optionId);
  // Abre directo la tarjeta de aprobar (desde el final de un minijuego): la misma que "Elegir esta" de la ficha.
  if (state.view.type === 'approve' && optionOf(state.view.optionId)) {
    startApproval({ optionId: state.view.optionId }, Boolean(state.chosenId) && state.chosenId !== state.view.optionId);
  } else {
    if (state.view.type === 'approve') state.view = { type: 'recommend' };
    render();
  }

  return {
    root,
    showSheet,
    showOther() { state.view = { type: 'other' }; state.message = ''; render(); },
    showRecommend() { state.view = { type: 'recommend' }; state.message = ''; render(); },
    /** La aplicación calculó la recomendación: se muestra con su motivo. */
    setRecommended(optionId, reason = '') { state.recommendedId = optionId; state.recommendedReason = reason; render(); },
    setChosen(optionId) { state.chosenId = optionId; render(); },
    setPlayed(ids) { state.played = new Set(ids); render(); },
    close,
  };
}

/**
 * Tarjeta de aprobación de una pieza con estructura (007, T011). Muestra el borrador que armó la aplicación
 * (`prepareApproval`): el resumen, sus datos, los avisos y los campos que se pueden editar. No llama a la
 * aplicación: al pulsar "Aprobar" entrega `{ choice, edits }` a `onApprove`, y la aplicación vuelve a armar la
 * pieza con esa elección (ajuste A4): lo que se ve aquí no se guarda tal cual. Con `confirm` (pieza "por
 * revisar", elección `{ type: 'current' }`) el botón dice "Confirmar" y no hay campos que editar (A7).
 * Todo lo que viene de la IA o del jugador entra con textContent.
 * @param {object} options
 * @param {HTMLElement} options.container Capa de pantallas.
 * @param {string} options.title Nombre de la zona.
 * @param {object} options.texts Textos comunes (content/es.js).
 * @param {{ content: string, extras?: Record<string, string>, origin?: string, warnings?: (string | { id?: string, text?: string })[], editable?: (string | { key: string, label?: string, value?: string, maxLength?: number })[] }} options.draft
 * @param {object} options.choice La elección que se aprobará (ZoneChoice).
 * @param {boolean} [options.confirm] Confirmar una pieza "por revisar" tal como está.
 * @param {boolean} [options.changing] Ya hay una aprobada y esta la cambia.
 * @param {string[]} [options.dependents] Nombres de lo que quedaría "por revisar".
 * @param {{ onApprove?: (result: { choice: object, edits?: Record<string, string> }) => (void | { ok: boolean, reason?: string } | Promise<void | { ok: boolean, reason?: string }>), onClose?: () => void }} options.callbacks
 */
export function openStructuredApproval({ container, title, texts, draft, choice, note = '', confirm = false, changing = false, dependents = [], callbacks }) {
  const t = texts.zone;
  const st = t.structured;
  const state = { busy: false, message: '', edits: {} };

  const fields = confirm ? [] : (draft.editable ?? []).map((field) => {
    const key = typeof field === 'string' ? field : field.key;
    const spec = typeof field === 'object' && field ? field : {};
    return {
      key,
      label: spec.label || st.fields[key] || st.extras[key] || key,
      value: String(spec.value ?? draft.extras?.[key] ?? ''),
      maxLength: spec.maxLength || 80,
    };
  }).filter((f) => typeof f.key === 'string' && f.key);
  for (const field of fields) state.edits[field.key] = field.value;

  const body = h('div', { class: 'zone-body' });
  const root = screen(title, [
    h('header', { class: 'gate-header' }, [
      h('p', { class: 'eyebrow', text: t.eyebrow }),
      h('h2', { text: title }),
    ]),
    body,
  ], 'gate-screen zone-screen');
  container.append(root);

  function close() {
    if (!root.isConnected) return;
    root.remove();
    callbacks.onClose?.();
  }

  const warningText = (w) => {
    const id = typeof w === 'string' ? w : (w?.id ?? w?.text ?? '');
    return st.warnings[id] ?? (typeof w === 'string' ? w : (w?.text ?? ''));
  };

  async function approve() {
    state.busy = true; state.message = ''; render();
    let result;
    try {
      const edits = {};
      for (const field of fields) {
        const value = (state.edits[field.key] ?? '').trim();
        if (value && value !== field.value) edits[field.key] = value; // solo lo que el jugador cambió
      }
      result = await callbacks.onApprove?.(fields.length ? { choice, edits } : { choice });
    } catch { result = { ok: false, reason: 'failed' }; }
    state.busy = false;
    if (!root.isConnected) return;
    if (result && result.ok === false) {
      state.message = texts.validation[result.reason] ?? texts.aiErrors[result.reason] ?? texts.aiErrors.failed;
      render();
      return;
    }
    close();
  }

  function render() {
    const rows = Object.entries(draft.extras ?? {})
      .filter(([key, value]) => st.extras[key] && String(value).trim() !== '')
      .map(([key, value]) => h('div', { class: 'sheet-row' }, [h('dt', { text: st.extras[key] }), h('dd', { text: value })]));
    const warnings = (draft.warnings ?? []).map(warningText).filter(Boolean);
    const inputs = fields.map((field) => h('label', { class: 'field' }, [
      h('span', { class: 'label', text: field.label }),
      h('input', {
        type: 'text', value: state.edits[field.key] ?? '', maxLength: field.maxLength,
        on: { input: (e) => { state.edits[field.key] = e.target.value; } },
      }),
    ]));
    const parts = [
      h('h3', { class: 'sheet-title', text: confirm ? st.confirmTitle : t.approveTitle }),
      h('p', { class: 'lead', text: confirm ? st.confirmLead : t.approveLead }),
      h('div', { class: 'approve-card' }, [
        h('strong', { class: 'card-title', text: st.summaryLabel }),
        h('span', { class: 'card-line', text: draft.content }), // puede venir de la IA o del jugador: texto plano
      ]),
      rows.length ? h('dl', { class: 'sheet' }, rows) : null,
      note ? h('p', { class: 'goal-note', attrs: { role: 'note' }, text: note }) : null,
      inputs.length ? h('p', { class: 'hint', text: st.editLead }) : null,
      ...inputs,
      warnings.length ? h('div', { class: 'warnings', attrs: { role: 'note' } }, [
        h('p', { class: 'label', text: st.warningsTitle }),
        h('ul', {}, warnings.map((text) => h('li', { class: 'warning', text }))),
      ]) : null,
      changing && !confirm ? h('p', { class: 'warning', text: t.changeWarning }) : null,
      changing && !confirm && dependents.length ? h('p', { class: 'hint' }, [h('strong', { text: `${t.changeDependents} ` }), dependents.join(', ')]) : null,
      h('div', { class: 'row actions' }, [
        button(confirm ? st.confirm : texts.buttons.approve, approve, 'primary'),
        button(t.keepExploring, close),
      ]),
    ];
    if (state.busy) parts.push(h('p', { class: 'thinking', attrs: { role: 'status' }, text: t.working }));
    if (state.message) parts.push(h('p', { class: 'error', attrs: { role: 'alert' }, text: state.message }));
    replace(body, ...parts);
    if (state.busy) for (const control of body.querySelectorAll('button, input')) control.disabled = true;
  }

  render();
  return { root, close };
}

// ---------------------------------------------------------------------------------------------------------------
// Tarjeta "Iza tu bandera" de la escalada (007, T063; D77 a D80). Misma regla que la tarjeta estructurada:
// no llama a la aplicación; "Aprobar" entrega `{ choice, edits }` y la aplicación vuelve a armar la pieza (A4).
// ---------------------------------------------------------------------------------------------------------------

/** Segmentos llenos de la barra de competencia (de 3). `unknown` no llena ninguno: se lee "sin medir". */
export const COMPETITION_SEGMENTS = Object.freeze({ low: 1, medium: 2, high: 3, unknown: 0 });

/**
 * Modelo de la tarjeta: tres niveles con su competencia, ventaja, riesgo, etiqueta y aviso de "sin medir".
 * Pura: usa el borrador (`extras`, lo que la aplicación guardaría), no las opciones guardadas (FR-020d).
 * @param {{ content?: string, extras?: Record<string, string>, warnings?: (string | { id?: string })[] }} draft
 */
export function flagCardModel(draft, text = NICHE_CLIMB_TEXT, stalls = NICHE_STALLS) {
  const x = draft.extras ?? {};
  const known = (level) => (level in COMPETITION_SEGMENTS ? level : 'unknown');
  const stall = stalls.find((s) => s.id === x.stallId) ?? null;
  const mainLevel = known(x.mainCompetition ?? stall?.competition ?? 'unknown');
  const level = (key, name, competition) => ({
    key,
    label: text.card.labels[key],
    name: String(name ?? ''),
    competition: known(competition),
    competitionLabel: NICHE_COMPETITION_STYLE[known(competition)].label,
    segments: COMPETITION_SEGMENTS[known(competition)],
  });
  const levels = [
    level('mainNiche', x.mainNiche, mainLevel),
    level('subNiche', x.subNiche, x.subCompetition),
    level('microNiche', x.microNiche, x.microCompetition),
  ].filter((l) => l.name.trim() !== '');
  const unmeasured = (draft.warnings ?? []).some((w) => (typeof w === 'string' ? w : w?.id) === 'unmeasured');
  return {
    levels,
    advantage: String(x.pathAdvantage ?? ''),
    risk: String(x.pathRisk ?? ''),
    publicLabel: String(x.publicLabel ?? ''),
    unmeasured,
  };
}

/** Revisa la etiqueta pública editada (2 a 40). Vacía devuelve ok con valor vacío: no se envía cambio. */
export function checkPublicLabel(raw, text = NICHE_CLIMB_TEXT) {
  const value = String(raw ?? '').replace(/\s+/g, ' ').trim();
  if (value === '') return { ok: true, value: '' };
  if (value.length < text.other.labelMin) return { ok: false, reason: 'labelTooShort', value };
  return { ok: true, value: value.slice(0, text.other.labelMax) };
}

/** Barra de competencia: tres segmentos y su rótulo escrito (no depende solo del color). */
function competitionBar(level) {
  const segs = [0, 1, 2].map((i) => h('span', { class: `comp-seg${i < level.segments ? ' on' : ''}` }));
  return h('div', { class: `comp-bar comp-${level.competition}`, attrs: { role: 'img', 'aria-label': level.competitionLabel } }, [
    h('span', { class: 'comp-segs' }, segs),
    h('span', { class: 'comp-text', text: level.competitionLabel }),
  ]);
}

/**
 * @param {object} options
 * @param {HTMLElement} options.container Capa de pantallas.
 * @param {object} options.texts Textos comunes (content/es.js).
 * @param {{ content?: string, extras?: Record<string, string>, origin?: string, warnings?: (string | { id?: string })[], editable?: string[] }} options.draft Borrador de `prepareApproval`.
 * @param {object} options.choice La elección que se aprobará (ZoneChoice).
 * @param {boolean} [options.changing]
 * @param {string[]} [options.dependents]
 * @param {{ onApprove?: (result: { choice: object, edits?: Record<string, string> }) => (void | { ok: boolean, reason?: string } | Promise<void | { ok: boolean, reason?: string }>), onRetry?: () => void, onClose?: () => void }} options.callbacks
 *   `onRetry`: "Probar otro camino" (cierra sin aprobar y devuelve al jugador a la cima).
 * @param {object} [options.climbText] Por defecto NICHE_CLIMB_TEXT.
 */
export function openFlagCard({ container, texts, draft, choice, changing = false, dependents = [], callbacks, climbText = NICHE_CLIMB_TEXT }) {
  const c = climbText.card;
  const t = texts.zone;
  const model = flagCardModel(draft, climbText);
  const editable = (draft.editable ?? ['publicLabel']).includes('publicLabel');
  const state = { busy: false, message: '', label: model.publicLabel };

  const body = h('div', { class: 'zone-body flag-card' });
  const root = screen(c.title, [
    h('header', { class: 'gate-header' }, [
      h('p', { class: 'eyebrow', text: t.eyebrow }),
      h('h2', { text: c.title }),
    ]),
    body,
  ], 'gate-screen zone-screen flag-screen');
  container.append(root);

  function close() {
    if (!root.isConnected) return;
    root.remove();
    callbacks.onClose?.();
  }

  function retry() {
    if (!root.isConnected) return;
    root.remove();
    callbacks.onRetry?.();
    callbacks.onClose?.();
  }

  async function approve() {
    const checked = checkPublicLabel(state.label, climbText);
    if (editable && !checked.ok) { state.message = c.labelTooShort; render(); return; }
    state.busy = true; state.message = ''; render();
    let result;
    try {
      const edits = {};
      if (editable && checked.value && checked.value !== model.publicLabel) edits.publicLabel = checked.value; // solo lo que cambió
      result = await callbacks.onApprove?.(Object.keys(edits).length ? { choice, edits } : { choice });
    } catch { result = { ok: false, reason: 'failed' }; }
    state.busy = false;
    if (!root.isConnected) return;
    if (result && result.ok === false) {
      state.message = texts.validation[result.reason] ?? texts.aiErrors[result.reason] ?? texts.aiErrors.failed;
      render();
      return;
    }
    close();
  }

  function levelRow(level) {
    return h('div', { class: 'flag-level' }, [
      h('span', { class: 'label', text: level.label }),
      h('strong', { class: 'card-title', text: level.name }), // texto de la IA o del jugador: plano
      competitionBar(level),
    ]);
  }

  function render() {
    const parts = [
      h('div', { class: 'approve-card flag-levels' }, model.levels.map(levelRow)),
      model.advantage ? h('div', { class: 'sheet-row' }, [h('dt', { text: c.labels.advantage }), h('dd', { class: 'pros', text: model.advantage })]) : null,
      model.risk ? h('div', { class: 'sheet-row' }, [h('dt', { text: c.labels.risk }), h('dd', { class: 'risks', text: model.risk })]) : null,
      editable ? h('label', { class: 'field' }, [
        h('span', { class: 'label', text: c.labels.publicLabel }),
        h('input', {
          type: 'text', value: state.label, maxLength: climbText.other.labelMax,
          on: { input: (e) => { state.label = e.target.value; } },
        }),
        h('span', { class: 'hint', text: c.publicLabelHelp }),
      ]) : null,
      model.unmeasured ? h('p', { class: 'warning', attrs: { role: 'note' }, text: c.unmeasured }) : null,
      changing ? h('p', { class: 'warning', text: t.changeWarning }) : null,
      changing && dependents.length ? h('p', { class: 'hint' }, [h('strong', { text: `${t.changeDependents} ` }), dependents.join(', ')]) : null,
      h('p', { class: 'hint', text: c.footer }),
      h('div', { class: 'row actions' }, [
        button(c.approve, approve, 'primary'),
        button(c.retry, retry),
      ]),
    ];
    if (state.busy) parts.push(h('p', { class: 'thinking', attrs: { role: 'status' }, text: t.working }));
    if (state.message) parts.push(h('p', { class: 'error', attrs: { role: 'alert' }, text: state.message }));
    replace(body, ...parts);
    if (state.busy) for (const control of body.querySelectorAll('button, input')) control.disabled = true;
  }

  render();
  return { root, close };
}

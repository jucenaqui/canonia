// Paneles HTML de la escalada de la especialidad (007, T063; D77 a D80). Van encima del lienzo de la torre.
// No llaman a la aplicación: reciben datos y devuelven lo que hace el jugador por callbacks (A3/A4).
// Nada de aquí aprueba: pedir tandas, repasar, escribir la propia o recomendar solo avisan al juego.
// Todo texto de la IA o del jugador entra con textContent (h() lo hace así).

import { h, button, replace } from './dom.js';
import { createGuidePanel } from './guide.js';
import { NICHE_CLIMB_TEXT } from '../../content/world-1/zone-niche.js';

/** Máximo de tandas nuevas por mazo (FR-020b, D80). */
export const MAX_BATCHES = 5;

// --- Funciones puras (se prueban sin pantalla) ---

/** Rellena las llaves {n}, {total}… de un texto. */
export function fill(template, values = {}) {
  return String(template).replace(/\{(\w+)\}/g, (_, key) => (key in values ? String(values[key]) : `{${key}}`));
}

/**
 * Rótulo de la barra: "Subnichos: tanda 2 de 3 · hay más sin ver". `batchIndex` empieza en 0.
 * Con las cinco tandas traídas dice "ya viste todas"; con menos, "hay más sin ver".
 */
export function barLabel(text, { level, batchIndex, total, maxBatches = MAX_BATCHES }) {
  const base = fill(level === 'micro' ? text.bar.micros : text.bar.subs, { n: batchIndex + 1, total });
  return base + (total >= maxBatches ? text.bar.allSeen : text.bar.moreUnseen);
}

/** "Anteriores" se apaga en la primera tanda. */
export function canGoPrevious({ batchIndex }) {
  return batchIndex > 0;
}

/** Revisa un texto escrito por el jugador. Devuelve `{ ok, value }` o `{ ok: false, reason }`. */
export function checkText(raw, { min, max }) {
  const value = String(raw ?? '').replace(/\s+/g, ' ').trim();
  if (value.length < min) return { ok: false, reason: 'tooShort', value };
  if (value.length > max) return { ok: false, reason: 'tooLong', value: value.slice(0, max) };
  return { ok: true, value };
}

/**
 * Lee el formulario de "Otro". `climb` (Subir a su torre) pide solo el principal; `approve` (Aprobar así)
 * pide los tres niveles (FR-019). La etiqueta pública es opcional, pero si se escribe debe tener 2 a 40.
 */
export function checkOther(values, text, mode) {
  const o = text.other;
  const main = checkText(values.mainNiche, { min: 2, max: o.mainMax });
  if (!main.ok) return { ok: false, reason: 'needMain', field: 'mainNiche' };
  const label = String(values.publicLabel ?? '').trim();
  if (label && !checkText(label, { min: o.labelMin, max: o.labelMax }).ok) return { ok: false, reason: 'badLabel', field: 'publicLabel' };
  const sub = checkText(values.subNiche, { min: 3, max: o.subMax });
  const micro = checkText(values.microNiche, { min: 3, max: o.microMax });
  const draft = { mainNiche: main.value };
  if (sub.ok) draft.subNiche = sub.value;
  if (micro.ok) draft.microNiche = micro.value;
  if (label) draft.publicLabel = label.replace(/\s+/g, ' ');
  if (mode === 'approve' && !(sub.ok && micro.ok)) return { ok: false, reason: 'needAll', field: sub.ok ? 'microNiche' : 'subNiche' };
  return { ok: true, value: draft };
}

// --- Panel ---

/**
 * @typedef {object} ClimbData
 * @property {'sub' | 'micro'} [level] Qué piso se elige ahora.
 * @property {number} [batchIndex] Tanda que se ve (desde 0).
 * @property {number} [total] Tandas ya traídas.
 * @property {boolean} [approved] Torre aprobada: la barra solo ofrece "Probar otro camino".
 * @property {boolean} [busy] La IA trabaja: muestra "Preparando opciones…" y apaga los botones.
 * @property {string} [notice] Aviso breve ("Tres opciones nuevas").
 * @property {object | null} [guide] Con modo guía: `{ guideFlow: { getGuidePrompt, submitGuideAnswer }, label? }` para ofrecer "Preguntar a mi IA".
 *
 * @typedef {object} ClimbCallbacks
 * @property {() => void} [onChangePath] En la torre aprobada: "Probar otro camino" (vuelve a escalar para cambiar).
 * @property {() => void} [onMore] "Ver otras opciones".
 * @property {() => void} [onPrevious] "Anteriores".
 * @property {(level: 'sub' | 'micro', text: string) => (void | { ok: boolean, reason?: string })} [onOwn] "Crear plataforma" con su texto ya revisado.
 * @property {(draft: { mainNiche: string, subNiche?: string, microNiche?: string, publicLabel?: string }) => void} [onClimbOther] "Subir a su torre".
 * @property {(draft: { mainNiche: string, subNiche: string, microNiche: string, publicLabel?: string }) => void} [onApproveOther] "Aprobar así": el juego pide la tarjeta.
 * @property {(answerId: string) => (void | { ok: boolean, name?: string, reason?: string, stallId?: string } | Promise<void | { ok: boolean, name?: string, reason?: string, stallId?: string }>)} [onRecommend] Respuesta de "Recomiéndame".
 * @property {(options: object[]) => void} [onGuideOptions] Opciones válidas leídas del modo guía.
 * @property {() => void} [onClose] Se cerró el panel que estaba abierto (formulario, pregunta o guía).
 */

/**
 * Abre la barra de la escalada y sus formularios.
 * @param {HTMLElement} root Capa de pantallas (la barra va pegada abajo, sin tapar la torre).
 * @param {ClimbData} data
 * @param {ClimbCallbacks} callbacks
 * @param {{ texts?: object, climbText?: object }} [options] `texts`: textos comunes (es.js); `climbText`: por defecto NICHE_CLIMB_TEXT.
 * @returns {{ root: HTMLElement, update: (patch: ClimbData) => void, showBar: () => void, showOwn: (level: 'sub' | 'micro') => void, showOther: () => void, showRecommend: () => void, showGuide: () => void, setRecommendation: (rec: { name: string, reason?: string } | null) => void, close: () => void }}
 */
export function openClimbPanel(root, data, callbacks = {}, options = {}) {
  const text = options.climbText ?? NICHE_CLIMB_TEXT;
  const texts = options.texts ?? null;
  const state = {
    data: { level: 'sub', batchIndex: 0, total: 1, busy: false, notice: '', guide: null, ...data },
    view: 'bar', // bar | own | other | recommend | guide
    ownLevel: 'sub',
    ownText: '',
    other: { mainNiche: '', subNiche: '', microNiche: '', publicLabel: '' },
    answerId: null,
    recommendation: null,
    message: '',
    busy: false,
  };

  const panel = h('div', { class: 'climb-panel', attrs: { 'data-view': 'bar' } });
  root.append(panel);

  function setView(view) {
    state.view = view;
    state.message = '';
    render();
  }

  function leave() {
    setView('bar');
    callbacks.onClose?.();
  }

  // --- Barra ---

  function barView() {
    const d = state.data;
    if (d.approved) { // torre aprobada: solo se ofrece cambiar de camino (FR-011, FR-020d)
      return [
        h('p', { class: 'climb-label', text: text.bar.approvedLabel }),
        h('div', { class: 'row climb-buttons' }, [button(text.bar.change, () => callbacks.onChangePath?.(), 'climb-change')]),
      ];
    }
    const previous = button(text.bar.previous, () => callbacks.onPrevious?.(), 'climb-previous');
    previous.disabled = d.busy || !canGoPrevious(d);
    const more = button(text.bar.more, () => callbacks.onMore?.(), 'climb-more');
    more.disabled = d.busy;
    const own = button(text.bar.own, () => { state.ownLevel = d.level; state.ownText = ''; setView('own'); }, 'climb-own');
    own.disabled = d.busy;
    const parts = [
      h('p', { class: 'climb-label', attrs: { 'aria-live': 'polite' }, text: barLabel(text, d) }),
      d.busy ? h('p', { class: 'thinking climb-wait', attrs: { role: 'status' }, text: text.waiting }) : null,
      d.notice ? h('p', { class: 'note climb-notice', attrs: { role: 'status' }, text: d.notice }) : null,
      h('div', { class: 'row climb-buttons' }, [previous, more, own]),
    ];
    if (d.guide?.guideFlow) {
      const ask = button(d.guide.label ?? text.guide.ask, () => setView('guide'), 'climb-ask');
      ask.disabled = d.busy;
      parts.push(ask);
    }
    return parts;
  }

  // --- "Escribir la mía" ---

  function ownView() {
    const level = state.ownLevel;
    const max = level === 'micro' ? text.own.microMax : text.own.subMax;
    const input = h('input', {
      type: 'text', value: state.ownText, maxLength: max,
      attrs: { 'aria-label': level === 'micro' ? text.own.microTitle : text.own.subTitle, autocomplete: 'off' },
      on: { input: (e) => { state.ownText = e.target.value; } },
    });
    return [
      h('h3', { class: 'sheet-title', text: level === 'micro' ? text.own.microTitle : text.own.subTitle }),
      h('p', { class: 'hint', text: text.own.help }),
      input,
      h('div', { class: 'row actions' }, [
        button(text.own.create, submitOwn, 'primary'),
        button(text.own.cancel, leave),
      ]),
    ];
  }

  function submitOwn() {
    const level = state.ownLevel;
    const checked = checkText(state.ownText, { min: text.own.min, max: level === 'micro' ? text.own.microMax : text.own.subMax });
    if (!checked.ok) { state.message = text.own.tooShort; render(); return; }
    const result = callbacks.onOwn?.(level, checked.value);
    if (result && result.ok === false) { state.message = failText(result.reason); render(); return; }
    setView('bar');
  }

  // --- "Otro, dime cuál" ---

  function otherView() {
    const o = text.other;
    const field = (key, max) => h('label', { class: 'field' }, [
      h('span', { class: 'label', text: o.labels[key] }),
      h('input', {
        type: 'text', value: state.other[key], maxLength: max, attrs: { autocomplete: 'off' },
        on: { input: (e) => { state.other[key] = e.target.value; } },
      }),
    ]);
    return [
      h('h3', { class: 'sheet-title', text: o.title }),
      h('p', { class: 'hint', text: o.help }),
      field('mainNiche', o.mainMax),
      field('subNiche', o.subMax),
      field('microNiche', o.microMax),
      field('publicLabel', o.labelMax),
      h('div', { class: 'row actions' }, [
        button(o.climb, () => submitOther('climb'), 'primary'),
        button(o.approve, () => submitOther('approve')),
        button(o.cancel, leave),
      ]),
    ];
  }

  function submitOther(mode) {
    const checked = checkOther(state.other, text, mode);
    if (!checked.ok) { state.message = text.other[checked.reason]; render(); return; }
    if (mode === 'approve') callbacks.onApproveOther?.(checked.value);
    else callbacks.onClimbOther?.(checked.value);
  }

  // --- "No sé, recomiéndame" ---

  function recommendView() {
    const r = text.recommend;
    const answers = r.answers.map((answer) => h('button', {
      type: 'button',
      class: `card${state.answerId === answer.id ? ' selected' : ''}`,
      attrs: { 'aria-pressed': state.answerId === answer.id ? 'true' : 'false' },
      on: { click: () => { state.answerId = answer.id; render(); } },
    }, [h('strong', { class: 'card-title', text: answer.label })]));
    const rec = state.recommendation;
    return [
      h('h3', { class: 'sheet-title', text: r.title }),
      h('p', { class: 'lead', text: r.question }),
      h('div', { class: 'cards', attrs: { role: 'group', 'aria-label': r.question } }, answers),
      rec ? h('p', { class: 'recommendation' }, [
        h('strong', { text: `${r.result} ` }),
        `${rec.name}. `,
        rec.reason ? `${r.why} ${rec.reason}` : '',
      ]) : null,
      h('p', { class: 'hint', text: text.recommendFooter }),
      h('div', { class: 'row actions' }, [
        button(r.submit, submitRecommend, 'primary'),
        button(r.close, leave),
      ]),
    ];
  }

  async function submitRecommend() {
    if (!state.answerId) { state.message = text.recommend.pick; render(); return; }
    state.busy = true; state.message = ''; render();
    let result;
    try { result = await callbacks.onRecommend?.(state.answerId); } catch { result = { ok: false, reason: 'failed' }; }
    state.busy = false;
    if (!panel.isConnected) return;
    if (result && result.ok === false) state.message = failText(result.reason);
    else if (result?.name) state.recommendation = { name: result.name, reason: result.reason };
    render();
  }

  // --- Modo guía ---

  function guideView() {
    const flow = state.data.guide?.guideFlow;
    if (!flow || !texts) return [button(text.guide.back, leave, 'link')];
    return [
      h('h3', { class: 'sheet-title', text: text.guide.title }),
      h('p', { class: 'hint', text: text.guide.lead }),
      createGuidePanel({
        guideFlow: flow,
        gateId: 'climb',
        texts,
        showWhy: false,
        onOptions: (list) => { callbacks.onGuideOptions?.(list); setView('bar'); },
        onNotice: (notice) => { state.message = notice; render(); },
      }),
      button(text.guide.back, leave, 'link'),
    ];
  }

  /** Un fallo siempre lo explica un personaje, nunca un mensaje técnico. */
  function failText(reason) {
    return texts?.validation?.[reason] ?? texts?.aiErrors?.[reason] ?? texts?.aiErrors?.failed ?? text.own.tooShort;
  }

  function render() {
    const views = { bar: barView, own: ownView, other: otherView, recommend: recommendView, guide: guideView };
    const parts = views[state.view]();
    if (state.view === 'recommend' && state.busy) parts.push(h('p', { class: 'thinking', attrs: { role: 'status' }, text: text.waiting }));
    if (state.message) parts.push(h('p', { class: 'error', attrs: { role: 'alert' }, text: state.message }));
    panel.dataset.view = state.view;
    panel.classList.toggle('climb-form', state.view !== 'bar');
    replace(panel, ...parts);
    if (state.busy) for (const control of panel.querySelectorAll('button')) control.disabled = true;
  }

  render();

  return {
    root: panel,
    /** El juego trae otra tanda o cambia de piso: se redibuja la barra. */
    update(patch) { Object.assign(state.data, patch); if (state.view === 'bar') render(); },
    showBar() { setView('bar'); },
    showOwn(level) { state.ownLevel = level === 'micro' ? 'micro' : 'sub'; state.ownText = ''; setView('own'); },
    showOther() { setView('other'); },
    showRecommend() { state.recommendation = null; setView('recommend'); },
    showGuide() { setView('guide'); },
    setRecommendation(rec) { state.recommendation = rec; if (state.view === 'recommend') render(); },
    close() { panel.remove(); },
  };
}

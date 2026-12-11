// Juego de la zona 3, audiencia (007, T023): la plaza con las personas que propone la IA, la ficha al hablarles,
// las que brillan, la cápsula (principal y secundaria) y "Otra persona".
// Vista del juego: usa solo los callbacks que le da zone-games.js (informan o piden abrir la tarjeta); no importa la
// aplicación ni el dominio (A3). Hablar, iluminar y llevar a la cápsula NO aprueban ni suman chispas: aprobar es
// solo el botón de la tarjeta.

import { h } from '../../screens/dom.js';
import { openPersonaSheet, openCapsuleScreen, openOwnPersonaScreen } from '../../screens/persona.js';
import { openGuideScreen } from '../../screens/guide-screen.js';
import { createAudienceLogic, AUDIENCE_DECOR } from './audience-logic.js';

const LIT_COLOR = 0xd9b25a;
const QUIET_POLL_MS = 400;
/** Tras estos milisegundos esperando a la IA, PIX avisa de que tarda (el mundo sigue libre). */
const SLOW_AFTER_MS = 6000;
/** Personas de espera: siluetas grises en los primeros sitios de la plaza mientras llegan las propuestas. */
const WAIT_SPOTS = Object.freeze([{ x: 20, z: -5.5 }, { x: 20, z: -2 }, { x: 31, z: -5.5 }, { x: 31, z: -2.5 }]);
const WAIT_COLOR = 0x9aa3b8;

/**
 * @param {import('../zone-games.js').ZoneGameContext & {
 *   isBusy?: () => boolean,
 *   approvedExtras?: () => Record<string, string> | null,
 * }} ctx
 * @returns {import('../zone-games.js').ZoneGame}
 */
export function createAudienceGame(ctx) {
  const { zoneId, container, runtime, say, requestApproval, requestProposals, setScreenOpen } = ctx;
  const data = ctx.content?.rulesData ?? {};
  const text = ctx.content?.screen ?? {};
  const messages = text.messages ?? {};
  const title = ctx.content?.title ?? 'Audiencia';
  const cancelLabel = ctx.texts?.buttons?.cancel ?? 'Cancelar';
  const logic = createAudienceLogic({
    ownFields: data.ownFields ?? {}, valueLabels: data.valueLabels ?? {}, talkLabel: text.persona?.talk, capsuleMax: data.capsuleMax,
  });
  /** Objetos que el juego tiene puestos en la plaza, por id. */
  const shown = new Set();
  let panel = null;
  let inFlight = false;
  /** El pedido en curso es silencioso (se adelantó antes de que llegara el personaje): sin aviso ni voz de PIX. */
  let quietAsk = false;
  /** El fallo guardado vino de un pedido silencioso: al entrar el jugador se reintenta una vez, normal. */
  let silentFailure = false;
  /** Ya pasó el tiempo de "tarda más" en el pedido en curso. */
  let slow = false;
  /** Último pedido sin personas (para ofrecer reintentar o el modo guía desde la cápsula). */
  let failure = null;
  let peopleKey = '';
  let litSaid = false;
  /** La audiencia ya aprobada se vuelve a poner en la cápsula una sola vez; deja de intentarlo si el jugador la toca. */
  let restored = false;
  let destroyed = false;
  const timers = new Set();

  // --- Aviso mientras la IA trabaja (no bloquea el mundo) ---
  const toast = h('div', { class: 'zg-toast', hidden: true, attrs: { role: 'status' }, text: text.waiting });
  // Aviso de fallo: si las personas no llegaron, la plaza no se queda vacía sin explicación; el botón reintenta ahí mismo.
  const failBox = h('div', { class: 'zg-toast', hidden: true, attrs: { role: 'status' } }, [
    h('span', { text: text.failed ?? 'No pude traer a las personas a la plaza.' }),
    h('button', { type: 'button', text: text.capsule?.retry ?? 'Intentar de nuevo', on: { click: () => { askPeople({ fresh: true }); } } }),
  ]);
  const stack = h('div', { class: 'zg-stack', hidden: true }, [toast, failBox]);
  container.append(stack);
  const refreshStack = () => { stack.hidden = toast.hidden && failBox.hidden; };
  const setWaiting = (waiting) => { toast.hidden = !waiting; if (waiting) toast.textContent = text.waiting; refreshStack(); };
  const setFailed = (failed) => { failBox.hidden = !failed; refreshStack(); };

  /** Siluetas de espera: la plaza no se ve vacía mientras la IA piensa. `sync` o `clearPlaza` las quitan. */
  function showWaitingPeople() {
    if (shown.size) return;
    runtime.addObjects(zoneId, WAIT_SPOTS.map((spot, i) => ({
      id: `wait-${i}`, kind: 'readout', decor: true, pathRole: AUDIENCE_DECOR, model: i % 2 ? 'visitante-b' : 'visitante-a',
      shape: 'cylinder', color: WAIT_COLOR, tint: WAIT_COLOR, name: '', x: spot.x, z: spot.z, height: 1.7, solid: 0,
    })));
  }
  const clearWaitingPeople = () => runtime.removeObjects(zoneId, (spec) => spec.pathRole === AUDIENCE_DECOR && String(spec.id).startsWith('wait-'));

  const pixText = (line) => { if (line) say(line, { text: line }); };

  /** PIX espera a que terminen la presentación de la zona, una tarjeta o un panel antes de hablar. */
  function whenQuiet(fn, wait = 0) {
    if (destroyed) return;
    const timer = setTimeout(() => {
      timers.delete(timer);
      if (ctx.isBusy?.() || panel) whenQuiet(fn, QUIET_POLL_MS); else fn();
    }, wait);
    timers.add(timer);
  }

  // --- La plaza ---

  /** Deja en el mundo exactamente a quienes están en la plaza (fuera de la cápsula) y enciende a quienes brillan. */
  function sync() {
    const people = logic.plazaSpecs();
    const marks = people.filter((spec) => logic.isLit(spec.id)).map((spec) => ({
      id: `lit-${spec.id}`, kind: 'readout', decor: true, pathRole: AUDIENCE_DECOR, shape: 'cylinder', color: LIT_COLOR, name: '',
      x: spec.x, z: spec.z, height: 0.08, solid: 0,
    }));
    const wanted = [...people, ...marks];
    const wantedIds = new Set(wanted.map((spec) => spec.id));
    runtime.removeObjects(zoneId, (spec) => spec.pathRole === AUDIENCE_DECOR && !wantedIds.has(spec.id));
    for (const id of [...shown]) if (!wantedIds.has(id)) shown.delete(id);
    const fresh = wanted.filter((spec) => !shown.has(spec.id));
    if (fresh.length) runtime.addObjects(zoneId, fresh);
    for (const spec of fresh) shown.add(spec.id);
    for (const id of logic.litIds()) runtime.setPlayed?.(zoneId, id);
  }

  function clearPlaza() {
    runtime.removeObjects(zoneId, (spec) => spec.pathRole === AUDIENCE_DECOR);
    shown.clear();
  }

  /**
   * Vuelve a poner en la cápsula a la audiencia aprobada que siga entre las personas propuestas (por nombre). Las
   * propias no se guardan fuera de la pieza: la cápsula muestra el texto aprobado. La secundaria nunca pasa a principal.
   */
  function restoreApproved() {
    if (restored || logic.capsule.ids.length || !logic.aiCount) return;
    const extras = ctx.approvedExtras?.();
    if (!extras) return;
    restored = true;
    for (const prefix of ['primary', 'secondary']) {
      const name = extras[`${prefix}.name`];
      const id = name ? logic.ids.find((i) => logic.personaById(i).name === name) : null;
      if (!id) break;
      logic.capsuleAdd(id);
    }
  }

  function showPeople(items) {
    const key = JSON.stringify(items ?? []);
    if (key === peopleKey) return;
    peopleKey = key;
    failure = null;
    if (Array.isArray(items) && items.length) setFailed(false);
    clearPlaza();
    logic.setPersonas(items);
    restoreApproved();
    sync();
    runtime.markRecommended(zoneId, null);
    if (!litSaid && logic.litIds().length) {
      litSaid = true;
      whenQuiet(() => say('audience.litNote'));
    }
  }

  /** Muestra el aviso de espera (y la voz de PIX) de un pedido en curso; si ya tardó, con el texto de "tarda más". */
  function revealWaiting() {
    setWaiting(true);
    if (slow && text.waitingSlow) toast.textContent = text.waitingSlow;
    whenQuiet(() => {
      if (!inFlight) return;
      if (slow) say('audience.waitingSlow'); else say('audience.waiting');
    });
  }

  /** Pide las personas. La aplicación las muestra con `showProposals`; aquí solo se acompaña la espera y el fallo. */
  async function askPeople({ fresh = false, quiet = false } = {}) {
    if (inFlight) return;
    inFlight = true;
    quietAsk = quiet;
    slow = false;
    failure = null;
    silentFailure = false;
    setFailed(false);
    showWaitingPeople();
    if (!quiet) revealWaiting();
    const slowTimer = setTimeout(() => {
      timers.delete(slowTimer);
      if (!inFlight || destroyed) return;
      slow = true;
      if (quietAsk) return; // sigue en silencio hasta que el jugador entre
      if (text.waitingSlow) toast.textContent = text.waitingSlow;
      whenQuiet(() => { if (inFlight) say('audience.waitingSlow'); });
    }, SLOW_AFTER_MS);
    timers.add(slowTimer);
    let result;
    try { result = await requestProposals({}, fresh ? { fresh: true } : undefined); } catch { result = { ok: false, reason: 'failed' }; }
    inFlight = false;
    const wasQuiet = quietAsk;
    quietAsk = false;
    clearTimeout(slowTimer);
    timers.delete(slowTimer);
    if (destroyed) return;
    setWaiting(false);
    clearWaitingPeople();
    if (result?.ok !== false) return;
    failure = result;
    runtime.markRecommended(zoneId, 'other');
    if (wasQuiet) { silentFailure = true; return; } // el jugador aún no llegó: se avisa al entrar
    if (result.canRetry) setFailed(true); // la plaza queda sin personas: el aviso con su botón lo dice y reintenta
    if (result.guide && result.reason === 'guideMode') {
      whenQuiet(() => { pixText(ctx.texts?.aiErrors?.unavailable); openGuide(); });
    }
  }

  // --- Pantallas ---

  function openPanel(opener) {
    if (panel) return;
    setScreenOpen(true);
    stack.style.display = 'none';
    const close = () => { panel = null; stack.style.display = ''; setScreenOpen(false); };
    panel = opener(close);
  }

  function openGuide() {
    if (!failure?.guide || !ctx.guideBridge) return;
    openPanel((close) => openGuideScreen({
      container, texts: ctx.texts, title, bridge: ctx.guideBridge({ guide: failure.guide, input: {} }), onClose: close,
    }));
  }

  function take(id) {
    const result = logic.capsuleAdd(id);
    if (!result.ok) {
      const message = result.reason === 'full' ? messages.full : '';
      if (message) say('audience.full');
      return { ok: false, message };
    }
    restored = true;
    sync();
    if (result.warn) say('audience.mismatch');
    else say(result.role === 'primary' ? 'audience.takenPrimary' : 'audience.takenSecondary');
    return { ok: true };
  }

  function openPersona(id) {
    const sheet = logic.sheet(id);
    if (!sheet) return;
    openPanel((close) => openPersonaSheet({ container, text, sheet, onTake: () => take(id), onClose: close }));
    if (sheet.fitReason) pixText(sheet.fitReason);
  }

  function capsuleExtra() {
    if (!failure || inFlight) return null;
    if (failure.guide && ctx.guideBridge) return { label: text.capsule.askOther, run: openGuide };
    return failure.canRetry ? { label: text.capsule.retry, run: () => askPeople({ fresh: true }) } : null;
  }

  function openCapsule() {
    const extras = ctx.approvedExtras?.();
    const approvedText = extras ? [extras['primary.name'], extras['secondary.name']].filter(Boolean).join(' · ') : null;
    openPanel((close) => openCapsuleScreen({
      container, text, approvedText, extra: capsuleExtra(),
      getSlots() {
        const { primaryId, secondaryId } = logic.capsule;
        return { primary: primaryId ? logic.sheet(primaryId) : null, secondary: secondaryId ? logic.sheet(secondaryId) : null };
      },
      onRemove(id) { if (logic.capsuleRemove(id).ok) { restored = true; sync(); say('audience.released'); } },
      onMakePrimary(id) { if (logic.capsuleMakePrimary(id).ok) { restored = true; say('audience.swapped'); } },
      onApprove() {
        const result = logic.choice();
        if (!result.ok) { say('audience.noPrimary'); return; }
        requestApproval(result.choice);
      },
      onClose: close,
    }));
    if (!logic.canApprove) say('audience.noPrimary');
  }

  function openOwn() {
    if (!logic.canAddOwn) { say('audience.ownLimit'); return; }
    openPanel((close) => openOwnPersonaScreen({
      container, text, cancelLabel,
      onSubmit(fields) {
        const result = logic.addOwn(fields);
        if (!result.ok) return { ok: false, field: result.field, message: text.ownForm.errors[result.reason] ?? text.ownForm.errors.invalid };
        sync();
        runtime.markRecommended(zoneId, null);
        say('audience.ownCreated');
        return { ok: true };
      },
      onClose: close,
    }));
  }

  return {
    /** La zona ya es alcanzable: se adelanta el pedido, en silencio, para que la plaza esté lista al llegar. */
    onPrepare() {
      if (failure || inFlight || destroyed) return;
      if (shown.size > 0 || logic.aiCount) return;
      askPeople({ quiet: true });
    },
    onEnter() {
      // Cada visita pide las personas: si nada cambió, la aplicación devuelve las guardadas sin llamar a la IA; si cambió
      // el nicho, pide otras. Tras un fallo no se insiste solo: reintentar lo decide el jugador desde la cápsula.
      if (inFlight) { quietAsk = false; revealWaiting(); return; } // el pedido adelantado sigue: ahora sí se avisa
      if (failure && silentFailure) {
        silentFailure = false;
        if (failure.guide && failure.reason === 'guideMode') {
          whenQuiet(() => { pixText(ctx.texts?.aiErrors?.unavailable); openGuide(); });
        } else {
          failure = null;
          askPeople();
        }
        return;
      }
      if (!failure) askPeople();
    },
    onAction(info) {
      if (panel) return;
      switch (info.kind) {
        case 'persona': openPersona(info.id); break;
        case 'capsule': openCapsule(); break;
        case 'other': openOwn(); break;
        default: break;
      }
    },
    onCommand(name, payload) {
      if (name === 'showProposals' && payload?.zoneId === zoneId) showPeople(payload.items);
      else if (name === 'proposalsFailed') runtime.markRecommended(zoneId, 'other');
    },
    destroy() {
      destroyed = true;
      for (const timer of timers) clearTimeout(timer);
      stack.remove();
      panel?.close?.();
    },
  };
}

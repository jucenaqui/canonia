// Juego de la zona 5, meta a 90 días (007, T035; reorganizada en D113): ocho metas de práctica en pedestales (se toma una, se apuesta
// "aguanta o trampa" y se cruza el arco detector: se rompe o se ilumina), tres metas del jugador con una recomendada (al tocar una
// se juega "Tus 90 días en directo"), la terminal "Mi meta" y el anuncio del jefe al aprobar.
// Vista del juego: usa solo los callbacks que le da zone-games.js (informan o piden abrir la tarjeta); no importa la
// aplicación ni el dominio (A3). Pasar una meta por el detector NO aprueba ni suma chispas: aprobar es solo el botón
// de la tarjeta.

import { h } from '../../screens/dom.js';
import { openGoalList, openApprovedGoal, openGoalForm, openGuessScreen, criteriaList } from '../../screens/goal-form.js';
import { openNinetyScreen } from '../../screens/goal-ninety.js';
import { openGuideScreen } from '../../screens/guide-screen.js';
import { PIX_LINES } from '../../../content/world-1/pix-lines.js';
import { createGoalLogic, isGoalDecor, isProposalsSign } from './goal-logic.js';
import { createNinety } from './goal-ninety-logic.js';

const QUIET_POLL_MS = 400;
const SHARDS_MS = 1800;
const TOAST_MS = 14000;
const BROKEN_COLOR = 0x9aa3c2;
const LIT_COLOR = 0xd9b25a;

/**
 * @param {import('../zone-games.js').ZoneGameContext & {
 *   isBusy?: () => boolean,
 *   approvedExtras?: () => Record<string, string> | null,
 *   approvedText?: () => string | null,
 *   goalContext?: () => ({ ok: boolean, sourceKey: string | null, weeklyPosts: number | null } | null),
 *   guideBridge?: Function,
 * }} ctx
 * @returns {import('../zone-games.js').ZoneGame}
 */
export function createGoalGame(ctx) {
  const { zoneId, container, runtime, say, requestApproval, requestProposals, checkGoal, setScreenOpen } = ctx;
  const data = ctx.content?.rulesData ?? {};
  const text = ctx.content?.screen ?? {};
  const messages = text.messages ?? {};
  const title = ctx.content?.title ?? 'Meta a 90 días';
  const logic = createGoalLogic(data, text);
  const ninety = createNinety(data.ninety);
  // Carteles fijos: el tablero "Cómo se juega" y el de la práctica (el del arco y el de "Mi meta" van en sus objetos).
  runtime.addObjects(zoneId, logic.signSpecs());
  /** Especificaciones de las metas flotantes tal como están en el mundo, para devolverlas tras el detector. */
  const exampleIds = new Set();
  let exampleKey = null;
  let panel = null;
  let inFlight = false;
  /** Último resultado del pedido de metas: `{ ok, fromFallback, fallbackReason, guide, canRetry }`. */
  let outcome = null;
  let checking = false;
  let approvedNow = false;
  let destroyed = false;
  let toastTimer = null;
  const timers = new Set();

  // --- Capa pequeña sobre el mundo: meta en la mano y resultado del detector ---
  const hand = h('div', { class: 'zg-hand', hidden: true, attrs: { 'aria-live': 'polite' } });
  const toast = h('div', { class: 'zg-toast', hidden: true, attrs: { role: 'status' } });
  const stack = h('div', { class: 'zg-stack', hidden: true }, [hand, toast]);
  container.append(stack);
  const showStack = () => { stack.hidden = hand.hidden && toast.hidden; };
  function renderHand() {
    hand.hidden = !logic.carried;
    hand.textContent = logic.carried ? `${text.hand.label}: ${logic.carried.text}` : '';
    showStack();
  }
  function showToast(parts, className) {
    clearTimeout(toastTimer);
    toast.className = `zg-toast ${className}`;
    toast.replaceChildren(...parts.filter(Boolean));
    toast.hidden = false;
    showStack();
    toastTimer = setTimeout(hideToast, TOAST_MS);
  }
  function hideToast() { toast.hidden = true; showStack(); }
  toast.addEventListener('click', hideToast);

  const later = (fn, ms) => {
    const timer = setTimeout(() => { timers.delete(timer); if (!destroyed) fn(); }, ms);
    timers.add(timer);
  };
  const pause = (ms) => new Promise((resolve) => later(resolve, ms));
  /** Clave de una frase fija por su texto (las de la práctica tienen audio grabado); null si es texto libre. */
  const keyOf = (line) => Object.keys(PIX_LINES).find((k) => PIX_LINES[k] === line) ?? null;
  const pixText = (line) => { if (!line) return; const key = keyOf(line); if (key) say(key); else say(line, { text: line }); };

  // --- PIX habla en orden: cada frase espera a que no haya pantallas y a que termine la anterior ---
  const queue = [];
  let talking = false;
  async function drain() {
    if (talking) return;
    talking = true;
    while (queue.length && !destroyed) {
      if (ctx.isBusy?.() || panel) { await pause(QUIET_POLL_MS); continue; }
      const step = queue.shift();
      if (typeof step === 'function') { step(); continue; }
      const key = Object.hasOwn(PIX_LINES, step) ? step : keyOf(step);
      const line = key ? PIX_LINES[key] : step;
      // Con voz se espera a que acabe; sin ella, el tiempo de leerla. Con clave suena el audio grabado de PIX.
      await Promise.all([Promise.resolve(key ? say(key) : say(step, { text: line })).catch(() => {}), pause(Math.min(9000, 1500 + line.length * 45))]);
    }
    talking = false;
  }
  function speak(...steps) { queue.push(...steps); drain(); }

  // --- Metas flotantes ---

  const objectsOf = () => runtime.objects ?? [];
  const removeById = (id) => runtime.removeObjects(zoneId, (spec) => spec.id === id);

  /** Pone las dos metas de ejemplo de la fuente aprobada (cambian si cambia la fuente). */
  function placeExamples() {
    const sourceKey = ctx.goalContext?.()?.sourceKey ?? null;
    if (sourceKey === exampleKey) return;
    exampleKey = sourceKey;
    for (const id of exampleIds) removeById(id);
    exampleIds.clear();
    const specs = logic.exampleSpecs(sourceKey);
    runtime.addObjects(zoneId, specs);
    for (const spec of specs) exampleIds.add(spec.id);
  }

  /** Se toma una meta de práctica (el pedestal se queda con su cartel): primero se apuesta, luego se cruza el arco. */
  function onGoal(info) {
    const result = logic.take(info.spec);
    if (!result.ok) return;
    if (!result.same) {
      runtime.setDetectorLights?.(zoneId, null);
      hideToast();
      renderHand();
    }
    if (logic.carried.guess === null) askGuess(); else pixText(messages.picked);
  }

  function askGuess() {
    openPanel((close) => openGuessScreen({
      container, text: text.guess, goalText: logic.carried?.text ?? '',
      onGuess: (holds) => { if (logic.setGuess(holds)) pixText(messages.guessed); },
      onClose: close,
    }));
  }

  // --- Detector ---

  function breakEffect(detector) {
    runtime.removeObjects(zoneId, isGoalDecor);
    runtime.addObjects(zoneId, logic.shardSpecs(detector));
    later(() => runtime.removeObjects(zoneId, isGoalDecor), SHARDS_MS);
  }

  async function passCarried(detector) {
    if (checking) return;
    const goal = logic.release();
    if (!goal) return;
    checking = true;
    renderHand();
    let result = null;
    try { result = await checkGoal(goal.ref); } catch { result = null; }
    checking = false;
    if (destroyed) return;
    if (!result?.ok) {
      runtime.addObjects(zoneId, [goal.spec]);
      pixText(text.own.errors.failed);
      return;
    }
    const verdict = logic.verdict(result, goal.ref);
    // La meta se ve en su pedestal con su estado: gris y rota si no aguantó, dorada y brillante si aguanta. Las cuatro luces del arco dicen por qué.
    removeById(goal.spec.id);
    runtime.addObjects(zoneId, [{ ...goal.spec, color: verdict.passed ? LIT_COLOR : BROKEN_COLOR, broken: !verdict.passed }]);
    runtime.setDetectorLights?.(zoneId, verdict.rows);
    if (verdict.passed) runtime.setPlayed?.(zoneId, goal.spec.id); else breakEffect(detector);
    // Práctica: se compara la apuesta con el detector. No da chispas ni aprueba nada (no hay forma de dar chispas desde un minijuego de zona).
    const judged = logic.judge(verdict, goal.guess, goal.ref.goalId);
    showToast([
      judged.guessed ? h('strong', { class: 'goal-guess', text: judged.lines[0] }) : null,
      h('strong', { class: 'goal-verdict', text: verdict.passed ? text.detector.lit : text.detector.broken }),
      h('span', { text: goal.text }),
      criteriaList(verdict.rows, text.detector),
      verdict.explanation ? h('span', { class: 'zg-note', text: verdict.explanation }) : null,
      h('span', { class: 'zg-note', text: verdict.trap ? text.detector.trapNote : text.detector.exampleNote }),
    ], verdict.passed ? 'is-lit' : 'is-broken');
    queue.length = 0;
    if (judged.guessed) speak(judged.lines[0], ...(judged.lines.length > 1 ? [judged.lines.at(-1)] : []));
    if (verdict.lineKey) speak(verdict.lineKey);
    ensureGoals();
  }

  // --- Las tres metas ---

  /** Tras la primera meta pasada por el detector se piden las tres (US4). */
  function ensureGoals() {
    if (!outcome && !logic.proposals.length) askGoals();
  }

  async function askGoals({ fresh = false } = {}) {
    if (inFlight) return;
    inFlight = true;
    approvedNow = false;
    speak(() => { if (inFlight) speak('goal90Days.waiting'); });
    let result;
    try { result = await requestProposals({}, fresh ? { fresh: true } : undefined); } catch { result = { ok: false, reason: 'failed' }; }
    inFlight = false;
    if (destroyed) return;
    outcome = result ?? { ok: false, reason: 'failed' };
    if (approvedNow) return;
    if (!outcome.ok) {
      runtime.markRecommended(zoneId, 'own'); // PIX ya lo explica la vista con `proposalsFailed`
    } else if (!outcome.fromFallback) {
      speak('goal90Days.ready');
    } else if (outcome.guide && ['guideMode', 'unavailable'].includes(outcome.fallbackReason)) {
      // Sin IA directa: se abre el modo guía; las metas del catálogo ya están puestas por si se prefieren.
      speak(() => { if (!approvedNow) { pixText(ctx.texts?.aiErrors?.unavailable); openGuide(); } });
    } else {
      speak('world.proposalsFailed');
    }
  }

  function showGoals(items) {
    runtime.removeObjects(zoneId, (spec) => spec.kind === 'proposal' || isProposalsSign(spec));
    const specs = logic.proposalSpecs(items);
    if (!specs.length) return;
    runtime.addObjects(zoneId, [...specs, logic.proposalsSignSpec()]);
    runtime.markRecommended(zoneId, specs.find((s) => s.recommended)?.id ?? null);
    const chosen = ctx.approvedExtras?.()?.choiceId;
    if (chosen) runtime.setChosen(zoneId, chosen);
  }

  // --- Pantallas ---

  function openPanel(opener) {
    if (panel) return false;
    setScreenOpen(true);
    stack.style.display = 'none';
    const close = () => { panel = null; stack.style.display = ''; setScreenOpen(false); };
    panel = opener(close);
    return true;
  }

  function openGuide() {
    if (!outcome?.guide || !ctx.guideBridge) return;
    openPanel((close) => openGuideScreen({
      container, texts: ctx.texts, title, bridge: ctx.guideBridge({ guide: outcome.guide, input: {} }),
      onDone: () => { outcome = { ok: true, fromFallback: false }; },
      onClose: () => { close(); speak('goal90Days.ready'); },
    }));
  }

  function openList() {
    const goals = logic.proposals;
    const actions = [];
    if (outcome?.fromFallback || outcome?.ok === false) {
      if (outcome.guide && ctx.guideBridge) actions.push({ label: text.list.guide, run: openGuide });
      if (!['guideMode', 'unavailable'].includes(outcome.fallbackReason)) actions.push({ label: text.list.retry, run: () => askGoals({ fresh: true }) });
    }
    openPanel((close) => openGoalList({
      container, text, goals, actions,
      fromCatalog: goals.every((g) => g.fromCatalog),
      onChoose: (id) => { const choice = logic.choiceOf(id); if (choice) requestApproval(choice); },
      onClose: close,
    }));
  }

  /** Una de las tres metas: "Tus 90 días en directo". "Aprobar esta meta" pide la tarjeta de siempre; salir no aprueba nada. */
  function openNinety(id) {
    const goal = logic.ninetyOf(id);
    if (!goal || !ninety.start(goal)) { pixText(messages.noNumber); openList(); return; }
    openPanel((close) => openNinetyScreen({
      container, text: text.ninety, note: text.note, ninety,
      onApprove: () => { const choice = logic.choiceOf(id); if (choice) requestApproval(choice); },
      onClose: close,
    }));
  }

  function openApproved() {
    const content = ctx.approvedText?.();
    if (!content) return;
    openPanel((close) => openApprovedGoal({
      container, text, content, onOthers: logic.proposals.length ? openList : null, onClose: close,
    }));
  }

  function openOwn() {
    const weeklyPosts = ctx.goalContext?.()?.weeklyPosts ?? null;
    openPanel((close) => openGoalForm({
      container, text, indicators: data.indicators ?? [], weeklyPosts,
      validate: (fields) => logic.ownChoice(fields),
      async check(choice) {
        const result = await checkGoal({ own: choice });
        if (!result?.ok) return null;
        const verdict = logic.verdict(result);
        runtime.setDetectorLights?.(zoneId, verdict.rows);
        // PIX dice qué criterio falta (FR-039) y, si está rota, que igual se puede aprobar (D72).
        queue.length = 0;
        const form = panel;
        const first = Promise.resolve(verdict.lineKey ? say(verdict.lineKey) : false);
        // El segundo aviso solo suena si el formulario sigue abierto: no pisa la pantalla que venga después.
        if (!verdict.passed) first.then((heard) => later(() => { if (panel === form) say('goal90Days.ownBroken'); }, heard ? 300 : 3500));
        ensureGoals();
        return verdict;
      },
      brokenNote: (verdict) => logic.brokenNote(verdict),
      onApprove: (choice) => requestApproval(choice),
      onClose: close,
    }));
  }

  function showApproved() {
    removeById('approved-goal');
    if (ctx.approvedText?.()) runtime.addObjects(zoneId, [logic.approvedSpec()]);
  }

  return {
    onEnter() {
      placeExamples();
      // Las tres metas se piden apenas se entra (D123), sin esperar a la práctica del arco.
      ensureGoals();
      // Si las metas vienen de la IA, se comprueba que sigan valiendo (si nada cambió, no se llama a la IA).
      if (logic.proposals.length && outcome?.ok && !outcome.fromFallback && !inFlight) {
        requestProposals({}).then((result) => { if (result?.ok) outcome = result; }).catch(() => {});
      }
    },
    onAction(info) {
      if (panel) return;
      switch (info.kind) {
        case 'goal': onGoal(info); break;
        case 'detector':
          if (logic.carried) passCarried(info.spec ?? objectsOf().find((s) => s.id === 'detector'));
          else if (logic.proposals.length) openList();
          else pixText(messages.emptyHand);
          break;
        case 'proposal': openNinety(info.spec?.id ?? info.id); break;
        case 'approved': openApproved(); break;
        case 'other': openOwn(); break;
        default: break;
      }
    },
    onCommand(name, payload) {
      if (name === 'showProposals' && payload?.zoneId === zoneId) showGoals(payload.items);
      else if (name === 'setChosen' && payload?.zoneId === zoneId) {
        runtime.markRecommended(zoneId, null);
        hideToast();
        showApproved();
      } else if (name === 'announceBoss') {
        // Se dice cuando se cierra la tarjeta: nada más lo tapa.
        approvedNow = true;
        queue.length = 0;
        speak(() => later(() => speak('world.bossAnnounce'), QUIET_POLL_MS));
      } else if (name === 'proposalsFailed') runtime.markRecommended(zoneId, 'own');
    },
    destroy() {
      destroyed = true;
      queue.length = 0;
      clearTimeout(toastTimer);
      for (const timer of timers) clearTimeout(timer);
      stack.remove();
      panel?.close?.();
    },
  };
}

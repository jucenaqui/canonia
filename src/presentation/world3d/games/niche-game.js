// Juego de la zona 2, nicho (007, T017): llevar y lanzar señales, radar, yunque, caminos, "Otro" y "Recomiéndame".
// Vista del juego: usa solo los callbacks que le da zone-games.js (informan o piden abrir la tarjeta); no importa la
// aplicación ni el dominio (A3). Recoger y lanzar señales NO suma chispas ni aprueba: aprobar es solo el botón de la tarjeta.

import { h } from '../../screens/dom.js';
import { openAnvilScreen, openOwnNicheScreen, openRecommendScreen, openGuideScreen } from '../../screens/anvil.js';
import { PIX_LINES } from '../../../content/world-1/pix-lines.js';
import { createNicheLogic, checkTopic, isDecorSpec, isPathSpec, levelNumber } from './niche-logic.js';

const SIGNAL_PREFIX = 'signal-';
const TOAST_MS = 9000;

/**
 * @param {import('../zone-games.js').ZoneGameContext & {
 *   initialSignals?: string[],
 *   recommendSignal?: (answer: string) => object | null,
 *   ladderOf?: (signalId: string, topic?: string) => object | null,
 *   radarOf?: (signalId: string) => object | null,
 * }} ctx
 * @returns {import('../zone-games.js').ZoneGame}
 */
export function createNicheGame(ctx) {
  const { zoneId, container, runtime, say, requestApproval, reportSignal, requestProposals, setScreenOpen } = ctx;
  const data = ctx.content?.rulesData ?? {};
  const screenText = ctx.content?.screen ?? {};
  const messages = screenText.messages ?? {};
  const logic = createNicheLogic({
    signals: data.signals ?? [], ladders: data.ladders ?? {}, ladderHeights: data.ladderHeights ?? { main: 1, sub: 0.6, micro: 0.3 },
    ownFields: data.ownFields ?? {}, initialCollected: ctx.initialSignals ?? [],
  });
  const cancelLabel = ctx.texts?.buttons?.cancel ?? 'Cancelar';
  /** Especificaciones de las señales tal como las declara el contenido, para devolverlas al mundo si se sueltan. */
  const signalSpecs = new Map();
  let panel = null;
  let toastTimer = null;
  let destroyed = false;

  // --- Pequeña capa encima del mundo (no bloquea): señal en la mano y lecturas del radar ---
  const hand = h('div', { class: 'zg-hand', attrs: { 'aria-live': 'polite' } });
  const toast = h('div', { class: 'zg-toast', hidden: true, attrs: { role: 'status' } });
  const stack = h('div', { class: 'zg-stack', hidden: true }, [hand, toast]);
  container.append(stack);

  const showStack = () => { stack.hidden = hand.hidden && toast.hidden; };
  function renderHand() {
    const signal = logic.carried ? logic.signalById(logic.carried) : null;
    hand.hidden = !signal;
    hand.textContent = signal ? `${screenText.hand?.label ?? 'En la mano'}: ${signal.name}` : '';
    showStack();
  }
  function showToast(parts) {
    clearTimeout(toastTimer);
    toast.replaceChildren(...parts);
    toast.hidden = false;
    showStack();
    toastTimer = setTimeout(hideToast, TOAST_MS);
  }
  function hideToast() { toast.hidden = true; showStack(); }
  toast.addEventListener('click', hideToast);
  renderHand();

  const pixText = (text) => { if (text) say(text, { text }); };

  // --- Señales ---
  function onSignal(info) {
    const signalId = info.spec.signalId;
    const before = logic.carried;
    const result = logic.pickUp(signalId);
    if (!result.ok || result.signal.id === before) return;
    signalSpecs.set(signalId, info.spec);
    runtime.removeObjects(zoneId, (spec) => spec.id === info.spec.id);
    if (result.previous) {
      const previousSpec = signalSpecs.get(result.previous);
      if (previousSpec) runtime.addObjects(zoneId, [previousSpec]);
    }
    runtime.markRecommended(zoneId, null);
    if (result.firstTime) { try { reportSignal(signalId); } catch { /* solo informa */ } }
    renderHand();
    pixText(result.previous ? messages.swapped : messages.picked);
  }

  // --- Radar ---
  function showReading(reading) {
    const level = screenText.levelLabels ?? {};
    runtime.removeObjects(zoneId, isDecorRadar);
    runtime.addObjects(zoneId, logic.radarSpecs(reading));
    showToast([
      h('strong', { text: `${screenText.radarTitle ?? 'Radar'}: ${reading.name}` }),
      h('span', { text: `${screenText.interestLabel ?? 'Interés'}: ${level[levelKey(reading.interestN)] ?? ''} · ${screenText.competitionLabel ?? 'Competencia'}: ${level[levelKey(reading.competitionN)] ?? ''}` }),
      screenText.radarNotes?.[reading.signalId] ? h('span', { class: 'zg-note', text: screenText.radarNotes[reading.signalId] }) : null,
      h('span', { class: 'zg-note', text: screenText.radarLegend ?? '' }),
    ]);
  }
  function onRadar() {
    const result = logic.throwAtRadar();
    if (!result.ok) {
      if (logic.lastReading) showReading(logic.lastReading);
      else pixText(messages.emptyHand);
      return;
    }
    let reading = result.reading;
    const remote = ctx.radarOf?.(result.signal.id);
    if (remote && remote.ok !== false && remote.interest && remote.competition) {
      reading = { ...reading, interest: remote.interest, competition: remote.competition, interestN: levelNumber(remote.interest), competitionN: levelNumber(remote.competition) };
    }
    renderHand();
    showReading(reading);
  }

  // --- Yunque ---
  function ladderFor(signalId, topic) {
    const remote = ctx.ladderOf?.(signalId, topic);
    if (remote && remote.ok !== false && Array.isArray(remote.levels)) {
      const top = 2.2;
      return {
        signalId,
        levels: remote.levels.map((l) => ({ key: l.level, text: l.text, height: Math.round(l.height * top * 100) / 100, example: l.level === 'micro' || (l.level === 'sub' && remote.example) })),
      };
    }
    return logic.ladderFor(signalId, topic);
  }
  function openPanel(opener) {
    if (panel) return;
    setScreenOpen(true);
    stack.style.display = 'none'; // la capa pequeña no tapa la pantalla abierta
    const close = () => { panel = null; stack.style.display = ''; setScreenOpen(false); };
    panel = opener(close);
  }
  function onAnvil() {
    const collected = logic.collected.map((id) => logic.signalById(id)).filter(Boolean);
    if (!collected.length) { pixText(messages.needSignal); return; }
    openPanel((close) => openAnvilScreen({
      container, text: screenText.anvil, signals: collected, selectedId: logic.carried, topics: screenText.topics, cancelLabel,
      unclearText: PIX_LINES['niche.topicUnclear'] ?? screenText.anvil.topicErrors.tooShort,
      checkTopic, getLadder: ladderFor,
      onUnclear: () => say('niche.topicUnclear'),
      onGo: ({ signalId, topic, ladder }) => buildPaths(signalId, topic, ladder),
      onClose: close,
    }));
  }
  async function buildPaths(signalId, topic, ladder) {
    runtime.removeObjects(zoneId, isDecorLadder);
    runtime.addObjects(zoneId, logic.ladderSpecs(ladder));
    say('niche.anvilDone');
    const name = logic.signalById(signalId)?.name ?? '';
    await askProposals({ signal: name, theme: topic }, { openGuide: true });
  }
  /** Pide los caminos. Si la IA no responde, destaca "Otro" y, en modo guía, abre copiar y pegar. */
  async function askProposals(input, { openGuide }) {
    const result = await requestProposals(input);
    if (destroyed || result?.ok !== false) return;
    runtime.markRecommended(zoneId, 'other');
    if (!openGuide || !result.guide || !ctx.guideBridge) return;
    if (result.reason === 'guideMode') pixText(ctx.texts?.aiErrors?.unavailable);
    openPanel((close) => openGuideScreen({
      container, texts: ctx.texts, title: ctx.content?.title ?? 'Nicho', bridge: ctx.guideBridge({ guide: result.guide, input }), onClose: close,
    }));
  }

  // --- Otro y Recomiéndame ---
  function onOther() {
    openPanel((close) => openOwnNicheScreen({
      container, text: screenText.own, cancelLabel, validate: (fields) => logic.ownChoice(fields),
      onSubmit: (choice) => { say('niche.publicLabel'); requestApproval(choice); }, onClose: close,
    }));
  }
  function onRecommend() {
    if (!logic.collected.length) { pixText(messages.noSignalsToRecommend); return; }
    openPanel((close) => openRecommendScreen({
      container, text: screenText.recommend, title: ctx.content?.title ?? 'Nicho', cancelLabel,
      onAnswer: (answerId) => {
        const remote = ctx.recommendSignal?.(answerId);
        const result = remote && remote.ok !== undefined ? remote : logic.recommend(answerId);
        if (!result?.ok) { pixText(messages.noSignalsToRecommend); return; }
        runtime.markRecommended(zoneId, `${SIGNAL_PREFIX}${result.signalId}`);
        const name = result.name ?? logic.signalById(result.signalId)?.name;
        pixText(`${messages.recommended} (${name})`);
        askProposals({ recommendAnswer: answerId, signal: name ?? '' }, { openGuide: false }); // con IA, también propone caminos
      },
      onClose: close,
    }));
  }

  // --- Caminos ---
  function onPath(info) {
    say('niche.publicLabel');
    requestApproval(logic.pathChoice(info.id));
  }
  function showPaths(items) {
    runtime.removeObjects(zoneId, isPathSpec);
    const specs = logic.pathSpecs(items);
    if (!specs.length) return;
    runtime.addObjects(zoneId, specs);
    const recommended = specs.find((s) => s.recommended);
    runtime.markRecommended(zoneId, recommended?.id ?? null);
    say('niche.pathsReady');
  }

  return {
    onAction(info) {
      if (panel) return;
      switch (info.kind) {
        case 'signal': onSignal(info); break;
        case 'radar': onRadar(); break;
        case 'anvil': onAnvil(); break;
        case 'other': onOther(); break;
        case 'recommend': onRecommend(); break;
        case 'path': onPath(info); break;
        default: break;
      }
    },
    onCommand(name, payload) {
      if (name === 'showProposals' && payload?.zoneId === zoneId) showPaths(payload.items);
      else if (name === 'proposalsFailed') runtime.markRecommended(zoneId, 'other');
    },
    destroy() {
      destroyed = true;
      clearTimeout(toastTimer);
      stack.remove();
      panel?.close?.();
    },
  };
}

const levelKey = (n) => (n <= 1 ? 'low' : n >= 3 ? 'high' : 'medium');
const isDecorRadar = (spec) => isDecorSpec(spec) && spec.id.startsWith('radar-');
const isDecorLadder = (spec) => isDecorSpec(spec) && spec.id.startsWith('anvil-tower-');

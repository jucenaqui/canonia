// Punto de composición (T024): elige los adaptadores y conecta las capas.
// Es el único archivo que importa de todas las capas (plan.md, "Reglas de dependencia").
//
// Arranca el mundo 3D: PIX Central y el Mundo 1.

import { createEventBus } from './application/events.js';
import { AI_MODES, SAVED_GAME_VERSION, STORE_ERRORS } from './application/ports.js';
import { GameSession } from './application/game-session.js';
import { createZoneFlow } from './application/zone-flow.js';
import { createZoneProposals } from './application/zone-proposals.js';
import { ZONE_RULES } from './application/zones/index.js';
import { createDemoAiAdapter } from './adapters/ai/demo-ai-adapter.js';
import { createClaudeSampleAdapter } from './adapters/ai/claude-sample-adapter.js';
import { createServerAiAdapter, newPlayerId } from './adapters/ai/server-ai-adapter.js';
import { createServerAdsAdapter } from './adapters/ads/server-ads-adapter.js';
import { BrowserProgressStore } from './adapters/storage/browser-progress-store.js';
import { MemoryProgressStore } from './adapters/storage/memory-progress-store.js';
import { es } from './content/es.js';
import { WORLD_1_LAYOUT } from './content/world-1/layout.js';
import {
  WORLD_1_ID, WORLD_1_PIECES, WORLD_1_CRITERIA, WORLD_1_PIECE_NAMES, WORLD_1_ZONE_SCREENS, WORLD_1_ZONE_CONTENT, WORLD_1_INTERESTS, zoneText,
} from './content/world-1/zones.js';
import { createMinigameRegistry, adaptMinigame } from './presentation/world3d/minigame-registry.js';
import { MINIGAMES } from './presentation/world3d/minigames/index.js';

export const AI_STATUS_ENDPOINT = '/api/ia/estado';
const NOTICE_KEY = 'canonia.avisoIa';
const PLAYER_KEY = 'canonia.jugadorIa';
const STATUS_TIMEOUT_MS = 5000;

/**
 * Lo que el navegador recuerda de la IA del servidor (008): si el jugador aceptó el aviso y un número al azar
 * que lo identifica ante el servidor (no es un dato personal). Sin almacenamiento, no recuerda nada.
 */
export function createAiPrefs(getStorage = () => globalThis.localStorage) {
  const store = () => { try { return getStorage() ?? null; } catch { return null; } };
  return {
    /** 'yes' | 'no' | null (sin responder). */
    notice() { try { const v = store()?.getItem(NOTICE_KEY); return v === 'yes' || v === 'no' ? v : null; } catch { return null; } },
    setNotice(accepted) { try { store()?.setItem(NOTICE_KEY, accepted ? 'yes' : 'no'); } catch { /* sin almacenamiento: vale para esta visita */ } },
    playerId() {
      try {
        const saved = store()?.getItem(PLAYER_KEY);
        if (saved && /^[0-9a-f]{32}$/.test(saved)) return saved;
        const fresh = newPlayerId();
        store()?.setItem(PLAYER_KEY, fresh);
        return fresh;
      } catch { return newPlayerId(); }
    },
  };
}

/** Pregunta al servidor de Canonia si hay IA. Solo a la propia dirección de la página, nunca a terceros (D65). */
export async function fetchServerStatus(env = globalThis, timeoutMs = STATUS_TIMEOUT_MS) {
  const protocol = env.location?.protocol;
  if ((protocol !== 'http:' && protocol !== 'https:') || typeof env.fetch !== 'function') return false;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await env.fetch(AI_STATUS_ENDPOINT, { method: 'GET', signal: controller.signal });
    if (!response?.ok) return false;
    const body = await response.json();
    return body?.disponible === true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Decide el modo de IA (005/FR-006, 008): dentro de Claude, directa si la página recibe la IA y, si no, guía.
 * Fuera de Claude, si el servidor tiene IA: modo servidor con el aviso aceptado, guía si no. Sin servidor, demostración.
 * @returns {Promise<{ mode: 'direct'|'guide'|'demo'|'server', sample: unknown, server: boolean, notice: 'yes'|'no'|null, playerId: string|null }>}
 */
export async function detectAiMode(env = globalThis, { prefs = null } = {}) {
  const claude = env.claude;
  const base = { sample: null, server: false, notice: null, playerId: null };
  if (typeof claude?.use !== 'function') {
    if (!(await fetchServerStatus(env))) return { ...base, mode: AI_MODES.DEMO };
    const saved = prefs ?? createAiPrefs();
    const notice = saved.notice();
    return { ...base, mode: notice === 'yes' ? AI_MODES.SERVER : AI_MODES.GUIDE, server: true, notice, playerId: saved.playerId() };
  }
  try {
    const sample = await claude.use('sample');
    return sample ? { ...base, mode: AI_MODES.DIRECT, sample } : { ...base, mode: AI_MODES.GUIDE };
  } catch {
    return { ...base, mode: AI_MODES.GUIDE };
  }
}

/** Elige el adaptador de IA para el modo detectado. */
export function chooseAiAdapter({ mode, sample, playerId = null }, { fetchFn } = {}) {
  if (mode === AI_MODES.DIRECT) return createClaudeSampleAdapter({ sample });
  if (mode === AI_MODES.SERVER) return createServerAiAdapter({ ...(playerId ? { playerId } : {}), ...(fetchFn ? { fetchFn } : {}) });
  // En modo guía no se llama a ninguna IA: solo se usan la pregunta y la lectura de lo pegado,
  // que son iguales en todos los adaptadores (adapters/ai/guide.js).
  if (mode === AI_MODES.GUIDE) return createDemoAiAdapter({ mode: AI_MODES.GUIDE });
  return createDemoAiAdapter();
}

/**
 * Cambio entre IA del servidor y modo guía durante la partida (008, pausa). Lo aprobado no se toca: solo
 * cambian el adaptador y el modo de la sesión.
 */
export function createAiSwitch({ session, detected, prefs, fetchFn }) {
  const serverAi = detected.server ? chooseAiAdapter({ mode: AI_MODES.SERVER, playerId: detected.playerId }, { fetchFn }) : null;
  const guideAi = detected.server ? chooseAiAdapter({ mode: AI_MODES.GUIDE }) : null;
  return {
    available: detected.server,
    isServer: () => session.aiMode === AI_MODES.SERVER,
    noticeAnswered: () => prefs.notice() !== null,
    noticeAccepted: () => prefs.notice() === 'yes',
    /** Guarda la respuesta del aviso y deja la sesión en el modo que corresponde. */
    answer(accepted) { prefs.setNotice(accepted); this.select(accepted); },
    select(useServer) {
      if (!serverAi) return false;
      const on = Boolean(useServer) && prefs.notice() === 'yes';
      session.ai = on ? serverAi : guideAi;
      session.aiMode = on ? AI_MODES.SERVER : AI_MODES.GUIDE;
      if (!on && !useServer && prefs.notice() === 'yes') prefs.setNotice(false);
      return on;
    },
  };
}

/**
 * Elige dónde guardar: el navegador si deja; si no, memoria, y se avisa (005/FR-018).
 * @returns {Promise<{ store: object, storageAvailable: boolean }>}
 */
export async function chooseStore({ getStorage, key } = {}) {
  const browser = new BrowserProgressStore({ version: SAVED_GAME_VERSION, ...(getStorage ? { getStorage } : {}), ...(key ? { key } : {}) });
  const probe = await browser.load();
  if (probe?.error === STORE_ERRORS.UNAVAILABLE) return { store: new MemoryProgressStore(), storageAvailable: false };
  return { store: browser, storageAvailable: true };
}

/**
 * Compone la aplicación. Sin contenido no crea sesión.
 * @param {{ env?: object, content?: object, getStorage?: () => Storage | null, storeKey?: string }} [options]
 */
export async function composeApp({ env = globalThis, content = null, getStorage, storeKey, prefs = null } = {}) {
  const events = createEventBus({ onListenerError: (error, name) => console.error(`Error en un oyente de ${name}`, error) });
  const aiPrefs = prefs ?? createAiPrefs(getStorage ?? (() => env.localStorage));
  const detected = await detectAiMode(env, { prefs: aiPrefs });
  const ai = chooseAiAdapter(detected, { fetchFn: env.fetch?.bind(env) });
  const { store, storageAvailable } = await chooseStore({ getStorage, key: storeKey });
  const session = content ? new GameSession({ content, store, ai }) : null;
  const aiSwitch = session ? createAiSwitch({ session, detected, prefs: aiPrefs, fetchFn: env.fetch?.bind(env) }) : null;
  // Anuncios (009): dentro de Claude no hay servidor de Canonia, así que no se pide nada.
  const ads = createServerAdsAdapter({ insideClaude: typeof env.claude?.use === 'function', ...(env.fetch ? { fetchFn: env.fetch.bind(env) } : {}) });
  return { events, ai, ads, aiMode: detected.mode, store, storageAvailable, session, aiSwitch };
}

// --- Mundo 3D: es el juego (006, T042) ---

/** Contenido de la sesión del Mundo 1 (data-model.md de 005, "Contenido del Mundo 1"). */
export const WORLD_1_SESSION_CONTENT = Object.freeze({
  worlds: [{ id: WORLD_1_ID, criteria: [...WORLD_1_CRITERIA] }],
  pieces: WORLD_1_PIECES.map((p) => ({ ...p, dependsOn: [...p.dependsOn] })),
  gates: WORLD_1_PIECES.map((p) => ({ id: p.id, worldId: p.worldId, pieceId: p.id })),
  interests: [...WORLD_1_INTERESTS],
});

/**
 * Compone el mundo 3D con zonas: sesión, flujo de zonas (escucha los eventos del mundo) y el
 * registro de minijuegos, que se rellena con `minigames.register(lessonId, start)`.
 */
export async function composeWorld3d({ env = globalThis, getStorage, key } = {}) {
  // Sin `key`, la partida va a la clave oficial del juego (canonia.partida). Una partida vieja del tramo 2D no
  // encaja con el contenido del Mundo 1: la sesión la declara ilegible y empieza de cero (se sobrescribe al guardar).
  const app = await composeApp({ env, content: WORLD_1_SESSION_CONTENT, getStorage, storeKey: key });
  const { session } = app;
  const found = await session.loadSavedGame();
  if (found.status === 'found') session.continueSavedGame();
  const zoneFlow = createZoneFlow({ session, zoneContent: WORLD_1_ZONE_CONTENT, events: app.events, autoBind: true, rules: ZONE_RULES });
  const zoneProposals = createZoneProposals({ session, zoneContent: WORLD_1_ZONE_CONTENT, events: app.events, rules: ZONE_RULES });
  const minigames = createMinigameRegistry();
  for (const [lessonId, start] of Object.entries(MINIGAMES)) minigames.register(lessonId, adaptMinigame(start));
  return { ...app, zoneFlow, zoneProposals, minigames, loaded: found.status };
}

async function boot() {
  // Import dinámico: three.js solo existe en el navegador, y las pruebas de Node importan este archivo.
  const { startZoneView } = await import('./presentation/world3d/zone-view.js');
  const byId = (id) => document.getElementById(id);
  const app = await composeWorld3d();
  document.documentElement.dataset.aiMode = app.aiMode;
  const { createLoadGate, requiredModels } = await import('./presentation/world3d/loading.js');
  const splash = byId('loading3d');
  const bar = byId('loadingBar3d');
  const percentText = byId('loadingText3d');
  const gate = createLoadGate({
    required: requiredModels(WORLD_1_LAYOUT),
    onProgress: ({ percent }) => {
      if (bar) bar.style.transform = `scaleX(${percent / 100})`;
      if (percentText) percentText.textContent = `${es.loading.text} ${percent} %`;
    },
  });
  // Al 100 % (o al agotarse el tiempo) la barra se cambia por el botón "Entrar" (D63). Su toque es el gesto
  // que desbloquea el audio: voice.unlock() va primero y sin await; luego se funde y PIX habla.
  const frames = (n) => new Promise((resolve) => { const step = () => (n-- > 0 ? requestAnimationFrame(step) : resolve()); step(); });
  const enterButton = byId('enterButton3d');
  let view = null;
  gate.released.then(() => frames(2)).then(() => {
    if (!splash) { gate.enter(); return; }
    splash.dataset.ready = '1'; // la red de seguridad de index.html ya no la quita: espera al jugador
    if (!enterButton) { gate.enter(); splash.classList.add('is-done'); return; }
    byId('loadingTrack3d')?.setAttribute('hidden', '');
    if (percentText) percentText.hidden = true;
    enterButton.textContent = es.loading.enter;
    enterButton.hidden = false;
    enterButton.focus({ preventScroll: true });
    enterButton.addEventListener('click', () => {
      if (!gate.enter()) return;
      try { view?.voice?.unlock(); } catch { /* sin audio: se entra igual y "Escuchar a PIX" queda de respaldo */ }
      splash.classList.add('is-done');
      setTimeout(() => { splash.hidden = true; }, 600);
      // 008: el aviso de IA ya no sale aquí: lo muestra la vista al entrar a la primera zona (tras su presentación).
    }, { once: true });
  });
  const { createZoneGames } = await import('./presentation/world3d/zone-games.js');
  const zoneGames = createZoneGames();
  const { createClimbGame } = await import('./presentation/world3d/games/climb-game.js');
  zoneGames.register('niche', createClimbGame); // zona 2 (007): escalada de la especialidad
  const { createAudienceGame } = await import('./presentation/world3d/games/audience-game.js');
  zoneGames.register('audience', createAudienceGame); // zona 3 (007): audiencia (plaza y cápsula)
  const { createTimeGame } = await import('./presentation/world3d/games/time-game.js');
  zoneGames.register('timeAvailable', createTimeGame); // zona 4 (007): tiempo (balanza y torre, sin IA)
  const { createGoalGame } = await import('./presentation/world3d/games/goal-game.js');
  zoneGames.register('goal90Days', createGoalGame); // zona 5 (007): meta a 90 días (detector)
  view = startZoneView({
    dom: { canvas: byId('stage3d'), overlay: byId('overlay3d'), screens: byId('screens3d') },
    layout: WORLD_1_LAYOUT,
    zoneScreens: WORLD_1_ZONE_SCREENS,
    zoneContent: WORLD_1_ZONE_CONTENT,
    texts: es,
    session: app.session,
    zoneFlow: app.zoneFlow,
    events: app.events,
    sayText: zoneText,
    pieceNames: WORLD_1_PIECE_NAMES,
    worldId: WORLD_1_ID, // para recordar dónde reaparecer al recargar (T041)
    minigames: app.minigames,
    zoneGames, // registro de juegos de las zonas 2 a 5 (007): cada zona registra el suyo con zoneGames.register(zoneId, factory)
    ads: app.ads ?? null, // anuncios del servidor (009)
    zoneProposals: app.zoneProposals ?? null, // casos de uso de propuestas (007); null hasta que la aplicación los ofrezca
    // "Empezar de nuevo" vive en la pausa, con confirmación: borra lo guardado y recarga.
    aiChoice: app.aiSwitch?.available ? {
      available: true,
      isServer: () => app.aiSwitch.isServer(),
      noticeAnswered: () => app.aiSwitch.noticeAnswered(),
      noticeAccepted: () => app.aiSwitch.noticeAccepted(),
      answer: (accepted) => app.aiSwitch.answer(accepted),
      select: (useServer) => app.aiSwitch.select(useServer),
    } : null,
    onRestart: async () => { try { await app.store.clear(); } catch { /* sin almacenamiento: se recarga igual */ } location.reload(); },
    onModelSettled: gate.settle,
    loadingGate: gate.entered,
  });
  view.start();
}

if (typeof document !== 'undefined' && document.getElementById('stage3d')) boot();

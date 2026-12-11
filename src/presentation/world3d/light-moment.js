// "Momento de luz nueva" (D88 a D92, petición del dueño): al encenderse un rasgo en la silueta, el jugador queda quieto, el avatar
// viaja en un "salto de luz" al punto de celebración de la zona (light-jump-math.js), la cámara lo ve de cerca mientras él la mira,
// hay un barrido de luz, un letrero "¡Nueva luz!", un pulso en el círculo de la zona, una campanita y vibración. Los textos
// flotantes del mundo y las chispas se ocultan mientras dura. Tocar la pantalla o pulsar una tecla lo salta.
// Las curvas y los tiempos están en light-moment-math.js y light-jump-math.js. Este módulo solo orquesta: no conoce el dominio.

import {
  MOMENT, bannerContent, bannerStyle, cameraFront, canSkipMoment, isMomentDone, zoneOfTrait,
} from './light-moment-math.js';
import { jumpState, jumpTiming } from './light-jump-math.js';
import { hideFloatingText } from './floating-text.js';
import { playLightChime, vibrateLight } from './light-moment-sound.js';

function prefersReducedMotion() {
  try { return Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches); } catch { return false; }
}

/**
 * @param {object} deps
 * @param {HTMLElement} deps.container Capa del HUD donde va el letrero.
 * @param {Record<string, any>} deps.texts Textos del jugador (content/es.js, `lightMoment`).
 * @param {{ setCloseUp: (on: boolean) => void }} deps.view
 * @param {() => ({ setMomentMode: (on: boolean) => void } | null)} deps.getHero El avatar mira a la cámara y PIX se queda a su lado mientras dura.
 * @param {(open: boolean) => void} deps.setScreenOpen
 * @param {() => ({ skipMoment: () => void, setJump: (j: object | null) => void } | null)} deps.getLight
 * @param {() => import('three').Object3D} deps.getScene Para ocultar los textos flotantes.
 * @param {() => ({ x: number, y: number, z: number, face: number })} deps.getBody
 * @param {(point: { x: number, y: number, z: number }, options: { yaw: number }) => void} deps.placeAt Coloca el cuerpo de verdad (sitio seguro incluido) y gira la cámara.
 * @param {(yaw: number) => void} deps.setCameraYaw
 * @param {{ pulseZone?: (zoneId: string) => void }} deps.hud
 * @param {(hidden: boolean) => void} [deps.setSparksHidden]
 * @param {{ isMuted?: () => boolean }} [deps.voice]
 * @param {() => boolean} [deps.isBlocked] true si hay otra pantalla abierta que no se debe cerrar al terminar.
 */
export function createLightMoment({ container, texts, view, setScreenOpen, getHero, getLight, getScene, getBody, placeAt, setCameraYaw, hud, setSparksHidden, voice, isBlocked = () => false }) {
  let run = null;

  function makeBanner(content) {
    const root = document.createElement('div');
    root.className = 'light-banner';
    root.setAttribute('role', 'status');
    const title = document.createElement('div');
    title.className = 'light-banner-title';
    title.textContent = content.title; // texto plano
    const trait = document.createElement('div');
    trait.className = 'light-banner-trait';
    trait.textContent = content.trait;
    root.append(title, trait);
    root.style.opacity = '0';
    container.append(root);
    return root;
  }

  /**
   * Empieza el momento de un rasgo. Devuelve false si ya hay uno en curso.
   * @param {string} key Rasgo ('core', 'flow', 'audience', 'bands', 'star').
   * @param {object} [options]
   * @param {{ x: number, y: number, z: number, face: number, cameraYaw: number } | null} [options.spot] Punto de celebración; sin él, el avatar no viaja.
   * @param {() => void} [options.onMomentStart] Cuando acaba el salto y empieza el momento: aquí se enciende el rasgo.
   * @param {() => void} [options.onSpeak] A los 0,9 s del momento, para que PIX diga su frase.
   * @param {(skipped: boolean) => void} [options.onEnd]
   */
  function start(key, { spot = null, onMomentStart, onSpeak, onEnd } = {}) {
    if (run) return false;
    const reduced = prefersReducedMotion();
    const content = bannerContent(texts, key);
    const banner = content ? makeBanner(content) : null;
    const t0 = performance.now();
    const jumpTotal = spot ? jumpTiming({ reduced }).total : 0;
    const from = spot ? { ...getBody() } : null;
    const state = {
      key, reduced, banner, spot, onEnd, onSpeak, onMomentStart, jumpTotal, fired: new Set(), raf: 0, safety: 0, frontOn: false,
      landed: !spot, momentStarted: false, texts: hideFloatingText(getScene()),
    };
    run = state;
    setScreenOpen(true);
    try { setSparksHidden?.(true); } catch { /* adorno */ }
    document.body.classList.add('is-light-moment'); // oculta el consejo y el globo de PIX
    try { getHero?.()?.setMomentMode(true); } catch { /* adorno */ }

    const fireOnce = (name, at, fn, elapsed) => { if (elapsed >= at && !state.fired.has(name)) { state.fired.add(name); try { fn(); } catch { /* adorno */ } } };
    function land() {
      if (state.landed) return;
      state.landed = true;
      try {
        placeAt({ x: spot.x, y: spot.y, z: spot.z }, { yaw: spot.cameraYaw });
        const body = getBody();
        if (body) body.face = spot.face; // al terminar queda mirando hacia la salida
      } catch { /* adorno */ }
    }
    function beginMoment() {
      if (state.momentStarted) return;
      state.momentStarted = true;
      try { state.onMomentStart?.(); } catch { /* adorno */ }
      if (!reduced) { view.setCloseUp(true); state.frontOn = true; }
    }
    function tick() {
      if (run !== state) return;
      const elapsed = (performance.now() - t0) / 1000;
      state.texts.enforce();
      if (spot) {
        const js = jumpState(elapsed, { reduced });
        if (js.landed) land();
        const light = getLight();
        if (!js.done) {
          const trail = js.trail === null ? null : { from: { x: from.x, y: from.y + 1, z: from.z }, to: { x: spot.x, y: spot.y + 1, z: spot.z }, head: js.trail };
          light?.setJump({ alpha: js.alpha, flash: js.flash, trail });
        } else light?.setJump(null);
      }
      const m = elapsed - state.jumpTotal; // reloj del momento (negativo mientras viaja)
      if (m >= 0) beginMoment();
      if (m >= 0) {
        if (banner) {
          const style = bannerStyle(m, { reduced });
          banner.style.opacity = String(style.opacity);
          banner.style.transform = `translateX(-50%) scale(${style.scale.toFixed(3)})`;
        }
        fireOnce('pulse', MOMENT.bannerAt, () => { const zone = zoneOfTrait(key); if (zone) hud?.pulseZone?.(zone); }, m);
        fireOnce('chime', MOMENT.chimeAt, () => playLightChime({ isMuted: () => Boolean(voice?.isMuted?.()) }), m);
        fireOnce('buzz', MOMENT.flashAt, () => vibrateLight(MOMENT.vibration), m);
        fireOnce('speak', MOMENT.speakAt, () => onSpeak?.(), m);
        if (state.frontOn && !cameraFront(m, { reduced: false })) { view.setCloseUp(false); state.frontOn = false; }
        if (isMomentDone(m)) { finish(false); return; }
      }
      state.raf = requestAnimationFrame(tick);
    }
    state.raf = requestAnimationFrame(tick);
    state.safety = setTimeout(() => finish(false), (jumpTotal + MOMENT.total + 0.5) * 1000); // por si la pestaña no dibuja
    // Solo se salta con el botón "Saltar animación": deslizar por la escena (girar la cámara), la palanca y las teclas no lo saltan.
    const skip = () => { if (canSkipMoment((performance.now() - t0) / 1000)) finish(true); };
    state.skip = skip;
    const label = texts?.lightMoment?.skip;
    if (typeof label === 'string' && label) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'light-skip';
      button.textContent = label; // texto plano
      button.addEventListener('click', skip);
      container.append(button);
      state.skipButton = button;
    }
    return true;
  }

  function finish(skipped) {
    const state = run;
    if (!state) return;
    run = null;
    cancelAnimationFrame(state.raf); clearTimeout(state.safety);
    state.skipButton?.remove();
    const spot = state.spot;
    // Si se saltó durante el viaje: el cuerpo llega y el rasgo se enciende, sin animación.
    if (spot && !state.landed) {
      state.landed = true;
      try { placeAt({ x: spot.x, y: spot.y, z: spot.z }, { yaw: spot.cameraYaw }); const body = getBody(); if (body) body.face = spot.face; } catch { /* adorno */ }
    }
    try { getLight()?.setJump(null); } catch { /* adorno */ }
    if (!state.momentStarted) { state.momentStarted = true; try { state.onMomentStart?.(); } catch { /* adorno */ } }
    if (skipped) { try { getLight()?.skipMoment(); } catch { /* adorno */ } }
    // Si se saltó, la frase del rasgo no suena (entra la de aprobación de la zona).
    if (!skipped && !state.fired.has('speak')) { state.fired.add('speak'); try { state.onSpeak?.(); } catch { /* adorno */ } }
    if (state.frontOn) view.setCloseUp(false);
    // La cámara vuelve detrás del avatar, que se queda en el punto mirando a la salida.
    if (spot) { try { setCameraYaw(spot.cameraYaw); } catch { /* adorno */ } }
    state.texts.restore();
    document.body.classList.remove('is-light-moment');
    try { setSparksHidden?.(false); } catch { /* adorno */ }
    try { getHero?.()?.setMomentMode(false); } catch { /* adorno */ }
    if (state.banner) {
      const banner = state.banner;
      banner.style.transition = 'opacity 0.25s';
      banner.style.opacity = '0';
      setTimeout(() => banner.remove(), 320);
    }
    if (!isBlocked()) setScreenOpen(false);
    try { state.onEnd?.(skipped); } catch { /* adorno */ }
  }

  return { start, skip: () => finish(true), get active() { return run !== null; } };
}

// Sonido del momento de luz nueva: una campanita corta y brillante hecha con Web Audio, sin archivos.
// Respeta el silencio de PIX (`isMuted`). Nunca lanza: sin audio, el momento sigue sin sonido.

import { CHIME_NOTES } from './light-moment-math.js';

let ctx = null;
let failed = false;

function context(Ctor = globalThis.AudioContext ?? globalThis.webkitAudioContext) {
  if (ctx || failed || typeof Ctor !== 'function') return ctx;
  try { ctx = new Ctor(); } catch { failed = true; }
  return ctx;
}

/**
 * @param {{ isMuted?: () => boolean }} [options]
 * @returns {boolean} true si se programó el sonido
 */
export function playLightChime({ isMuted = () => false } = {}) {
  try {
    if (isMuted()) return false;
    const audio = context();
    if (!audio) return false;
    if (audio.state === 'suspended') audio.resume?.().catch?.(() => {});
    const start = audio.currentTime + 0.02;
    const master = audio.createGain();
    master.gain.value = 0.22;
    master.connect(audio.destination);
    for (const note of CHIME_NOTES) {
      const at = start + note.at;
      for (const [type, mult, level] of [['sine', 1, 1], ['triangle', 2, 0.25]]) {
        const osc = audio.createOscillator();
        const gain = audio.createGain();
        osc.type = type;
        osc.frequency.value = note.freq * mult;
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.exponentialRampToValueAtTime(level, at + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.9);
        osc.connect(gain); gain.connect(master);
        osc.start(at); osc.stop(at + 0.95);
      }
    }
    return true;
  } catch { return false; }
}

/** Vibración corta en el teléfono, si existe. */
export function vibrateLight(pattern) {
  try { globalThis.navigator?.vibrate?.(pattern); } catch { /* sin vibración */ }
}

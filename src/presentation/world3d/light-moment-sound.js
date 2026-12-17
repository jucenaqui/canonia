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

/** Sonido corto del Impulso (maqueta del jefe): un barrido que sube, hecho con Web Audio. Nunca lanza. */
export function playDashSound({ isMuted = () => false } = {}) {
  try {
    if (isMuted()) return false;
    const audio = context();
    if (!audio) return false;
    if (audio.state === 'suspended') audio.resume?.().catch?.(() => {});
    const at = audio.currentTime + 0.01;
    const master = audio.createGain();
    master.gain.setValueAtTime(0.0001, at);
    master.gain.exponentialRampToValueAtTime(0.2, at + 0.04);
    master.gain.exponentialRampToValueAtTime(0.0001, at + 0.38);
    master.connect(audio.destination);
    for (const [type, from, to] of [['triangle', 320, 1100], ['sine', 640, 1760]]) {
      const osc = audio.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(from, at);
      osc.frequency.exponentialRampToValueAtTime(to, at + 0.3);
      osc.connect(master);
      osc.start(at); osc.stop(at + 0.4);
    }
    return true;
  } catch { return false; }
}

/**
 * Sonido de golpe al pisar al jefe (maqueta): un golpe grave que cae, un chasquido de ruido y un destello agudo. `strength` > 1 lo hace más
 * grande; el último golpe añade un acorde que sube. Hecho con Web Audio, sin archivos. Nunca lanza.
 */
export function playHitSound({ isMuted = () => false, strength = 1, final = false } = {}) {
  try {
    if (isMuted()) return false;
    const audio = context();
    if (!audio) return false;
    if (audio.state === 'suspended') audio.resume?.().catch?.(() => {});
    const at = audio.currentTime + 0.005;
    const master = audio.createGain();
    master.gain.setValueAtTime(0.0001, at);
    master.gain.exponentialRampToValueAtTime(Math.min(0.5, 0.3 * strength), at + 0.01);
    master.gain.exponentialRampToValueAtTime(0.0001, at + (final ? 1.1 : 0.55));
    master.connect(audio.destination);
    const thump = audio.createOscillator();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(220 * (final ? 1.2 : 1), at);
    thump.frequency.exponentialRampToValueAtTime(42, at + 0.32);
    thump.connect(master); thump.start(at); thump.stop(at + 0.4);
    const ping = audio.createOscillator();
    ping.type = 'triangle';
    ping.frequency.setValueAtTime(880 + 140 * strength, at);
    ping.frequency.exponentialRampToValueAtTime(1500, at + 0.18);
    const pingGain = audio.createGain();
    pingGain.gain.setValueAtTime(0.0001, at);
    pingGain.gain.exponentialRampToValueAtTime(0.5, at + 0.01);
    pingGain.gain.exponentialRampToValueAtTime(0.0001, at + 0.3);
    ping.connect(pingGain); pingGain.connect(master); ping.start(at); ping.stop(at + 0.32);
    // Chasquido: ruido blanco muy corto.
    const length = Math.floor(audio.sampleRate * 0.08);
    const buffer = audio.createBuffer(1, length, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const noise = audio.createBufferSource();
    noise.buffer = buffer;
    noise.connect(master); noise.start(at);
    if (final) {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const osc = audio.createOscillator();
        const gain = audio.createGain();
        const start = at + 0.12 + i * 0.07;
        osc.type = 'sine'; osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.35, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.8);
        osc.connect(gain); gain.connect(master); osc.start(start); osc.stop(start + 0.85);
      });
    }
    return true;
  } catch { return false; }
}

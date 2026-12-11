// "Momento de luz nueva": lo que pasa al aprobar una pieza y encenderse un rasgo en la silueta del protagonista.
// Lógica pura (tiempos, fases, curvas, textos), sin three.js ni DOM, con pruebas en tests/engine/light-moment-math.test.js.
// Línea de tiempo (segundos desde que empieza): la cámara gira de frente (0 a 0,7), un barrido de luz sube de los pies a la
// cabeza (0,45 a 1,25), destello del cuerpo y el rasgo aparece grande y baja con rebote (1,25), chispas en espiral (1,0 a 3,0),
// letrero "¡Nueva luz!" (0,35 a 3,0) y la cámara vuelve (2,7).

import { TRAIT_OF_ZONE } from './hero-light-math.js';

export const MOMENT = Object.freeze({
  total: 3.2,
  cameraOutAt: 2.7,
  sweepAt: 0.45, sweepSeconds: 0.8,
  flashAt: 1.25, flashSeconds: 1.1,
  popAt: 1.25, popSeconds: 0.95, popFrom: 1.8,
  sparkAt: 1.0, sparkSeconds: 2.0,
  bannerAt: 0.35, bannerIn: 0.3, bannerOutAt: 2.7, bannerOutSeconds: 0.45,
  chimeAt: 1.1, // la campanita llega justo antes del destello
  speakAt: 0.9,
  skipGrace: 0.3, // el toque que cerró la tarjeta no debe saltar el momento
  pipPulseSeconds: 1.8,
  vibration: Object.freeze([30, 40, 60]),
});

const clamp01 = (x) => Math.min(1, Math.max(0, x));

/** Zona a la que pertenece un rasgo ('core' → 'incomeSource'). */
export function zoneOfTrait(key) {
  return Object.entries(TRAIT_OF_ZONE).find(([, trait]) => trait === key)?.[0] ?? null;
}

/** Texto del rasgo para el letrero, o '' si no hay (los textos viven en content/es.js, `lightMoment.traits`). */
export function traitLabel(texts, key) {
  const label = texts?.lightMoment?.traits?.[key];
  return typeof label === 'string' ? label : '';
}

/** Lo que hay que mostrar en el letrero. Sin nombre de rasgo, no hay letrero. */
export function bannerContent(texts, key) {
  const title = texts?.lightMoment?.title;
  const trait = traitLabel(texts, key);
  return trait && typeof title === 'string' ? { title, trait } : null;
}

/** Qué fase del momento corresponde a un instante. */
export function momentPhase(elapsed) {
  if (!(elapsed >= 0)) return 'idle';
  if (elapsed < MOMENT.sweepAt) return 'turn';
  if (elapsed < MOMENT.sweepAt + MOMENT.sweepSeconds) return 'sweep';
  if (elapsed < MOMENT.total) return 'bloom';
  return 'done';
}

export const isMomentDone = (elapsed) => elapsed >= MOMENT.total;

/** Un toque solo salta el momento pasado un instante (sin él, el toque que cerró la tarjeta lo saltaría). */
export const canSkipMoment = (elapsed) => elapsed >= MOMENT.skipGrace;

/** Ya hay que volver la cámara detrás (o se saltó). Con movimiento reducido, la cámara no gira nunca. */
export function cameraFront(elapsed, { reduced = false } = {}) {
  if (reduced) return false;
  return elapsed >= 0 && elapsed < MOMENT.cameraOutAt;
}

/** Barrido de luz: null si no ha empezado o ya terminó; si no, de 0 (pies) a 1 (cabeza). Sin movimiento no hay barrido. */
export function sweepProgress(elapsed, { reduced = false } = {}) {
  if (reduced) return null;
  const x = (elapsed - MOMENT.sweepAt) / MOMENT.sweepSeconds;
  if (!(x >= 0) || x > 1) return null;
  const eased = 1 - (1 - x) ** 2;
  return eased;
}

/** Destello blanco-dorado del cuerpo: sube de golpe en el instante del destello y baja suave. Con movimiento reducido, más suave. */
export function momentFlash(elapsed, { reduced = false } = {}) {
  const x = (elapsed - MOMENT.flashAt) / MOMENT.flashSeconds;
  if (!(x >= 0) || x >= 1) return 0;
  const peak = reduced ? 0.45 : 1;
  const rise = Math.min(1, x / 0.08);
  return peak * rise * (1 - x) ** 2;
}

/** Escala del rasgo nuevo: oculto hasta el destello, entra a 1,8 y baja a 1 con rebote. Sin movimiento, sube suave a 1. */
export function momentPopScale(elapsed, { reduced = false } = {}) {
  const x = (elapsed - MOMENT.popAt) / MOMENT.popSeconds;
  if (!(x > 0)) return 0;
  if (reduced) return 1 - (1 - Math.min(1, x)) ** 2;
  if (x >= 1) return 1;
  const quick = Math.min(1, x / 0.1); // salta rápido a lo grande
  if (quick < 1) return MOMENT.popFrom * quick;
  const u = (x - 0.1) / 0.9;
  return 1 + (MOMENT.popFrom - 1) * Math.exp(-4 * u) * Math.cos(u * 7);
}

/**
 * Una chispa de la ráfaga en espiral, en el sistema del avatar (metros desde sus pies). `seed` va de 0 a 1.
 * Sube girando alrededor del cuerpo y se abre; `fade` baja a 0 al terminar. Antes de empezar, `fade` es 0.
 */
export function spiralSpark(seed, elapsed) {
  const t = (elapsed - MOMENT.sparkAt) / MOMENT.sparkSeconds;
  if (!(t >= 0) || t > 1) return { x: 0, y: 0, z: 0, fade: 0 };
  const lane = (seed * 7.31) % 1;
  const angle = seed * Math.PI * 2 * 3 + t * 5.5 + lane * 2;
  const radius = 0.3 + 0.35 * lane + 0.4 * t;
  return {
    x: Math.cos(angle) * radius,
    y: 0.05 + t * (1.4 + 1.1 * lane) + 0.2 * ((seed * 13.7) % 1),
    z: Math.sin(angle) * radius,
    fade: t < 0.12 ? t / 0.12 : clamp01(1 - ((t - 0.12) / 0.88) ** 2),
  };
}

/**
 * Letrero: escala y opacidad. Entra con rebote (o solo aparece, con movimiento reducido) y se va con fundido.
 * @returns {{ scale: number, opacity: number }}
 */
export function bannerStyle(elapsed, { reduced = false } = {}) {
  if (!(elapsed >= MOMENT.bannerAt)) return { scale: reduced ? 1 : 0.6, opacity: 0 };
  const inX = clamp01((elapsed - MOMENT.bannerAt) / MOMENT.bannerIn);
  const out = clamp01((elapsed - MOMENT.bannerOutAt) / MOMENT.bannerOutSeconds);
  const opacity = inX * (1 - out);
  if (reduced) return { scale: 1, opacity };
  const c1 = 1.7; const c3 = c1 + 1;
  const overshoot = 1 + c3 * (inX - 1) ** 3 + c1 * (inX - 1) ** 2; // 0 → pasa de 1 → 1
  return { scale: 0.6 + 0.4 * overshoot, opacity };
}

/** Notas del acorde de campanita (Hz) y cuándo suena cada una (segundos): un arpegio corto y brillante. */
export const CHIME_NOTES = Object.freeze([
  Object.freeze({ freq: 1046.5, at: 0 }), Object.freeze({ freq: 1318.5, at: 0.09 }),
  Object.freeze({ freq: 1568, at: 0.18 }), Object.freeze({ freq: 2093, at: 0.3 }),
]);

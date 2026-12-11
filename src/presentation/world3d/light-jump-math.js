// "Salto de luz" del momento de luz nueva: el avatar se vuelve luz, una estela hace un arco hasta el punto de celebración de
// la zona y reaparece allí. Lógica pura (tiempos, arco, elección del punto y de los ángulos), sin three.js ni DOM.
// Pruebas: tests/engine/light-jump-math.test.js. Los puntos viven en content/world-1/layout.js (`celebrationSpots`).

export const JUMP = Object.freeze({
  vanish: 0.25, arc: 0.5, appear: 0.25, // normal: 1,0 s en total
  reducedFade: 0.2, reducedAppear: 0.25, // movimiento reducido: fundido a blanco y reaparece
  bodyLift: 1.0, // altura del centro del cuerpo sobre los pies, para la estela
  peak: 2.4, // cuánto sube el arco sobre la línea recta, en metros
  trailLength: 0.35, // cola de la estela, en fracción del arco
});

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const TAU = Math.PI * 2;

/** Ángulo en (-π, π]. */
export function normalizeAngle(angle) {
  const a = ((angle + Math.PI) % TAU + TAU) % TAU - Math.PI;
  return a === -Math.PI ? Math.PI : a;
}

/** Giro de cámara (yaw) que deja la cámara detrás de un avatar que mira hacia `face`. */
export const behindYaw = (face) => normalizeAngle(face + Math.PI);

/** Cuándo pasa cada cosa, en segundos desde que empieza el salto: `landAt` es cuando el cuerpo ya está en el punto; `total`, cuando empieza el momento. */
export function jumpTiming({ reduced = false } = {}) {
  if (reduced) return { vanishEnd: JUMP.reducedFade, landAt: JUMP.reducedFade, total: JUMP.reducedFade + JUMP.reducedAppear };
  return { vanishEnd: JUMP.vanish, landAt: JUMP.vanish + JUMP.arc, total: JUMP.vanish + JUMP.arc + JUMP.appear };
}

/**
 * Estado del salto en un instante.
 * `alpha`: 1 = avatar a la vista, 0 = hecho luz. `flash`: destello blanco-dorado del cuerpo (0 a 1).
 * `trail`: avance de la cabeza de la estela por el arco (0 a 1) o null si no hay estela (nunca la hay con movimiento reducido).
 * `landed`: el cuerpo ya debe estar en el punto de llegada. `done`: terminó.
 */
export function jumpState(elapsed, { reduced = false } = {}) {
  const t = jumpTiming({ reduced });
  if (!(elapsed >= 0)) return { phase: 'idle', alpha: 1, flash: 0, trail: null, landed: false, done: false };
  if (elapsed < t.vanishEnd) {
    const x = elapsed / t.vanishEnd;
    return { phase: 'vanish', alpha: 1 - x, flash: reduced ? 0.6 * x : Math.sin(Math.min(1, x * 1.4) * Math.PI / 2), trail: null, landed: false, done: false };
  }
  if (elapsed < t.landAt) {
    const x = (elapsed - t.vanishEnd) / (t.landAt - t.vanishEnd);
    return { phase: 'arc', alpha: 0, flash: 0, trail: x, landed: false, done: false };
  }
  if (elapsed < t.total) {
    const x = (elapsed - t.landAt) / (t.total - t.landAt);
    return { phase: 'appear', alpha: x, flash: reduced ? 0.6 * (1 - x) : (1 - x) ** 1.5, trail: null, landed: true, done: false };
  }
  return { phase: 'done', alpha: 1, flash: 0, trail: null, landed: true, done: true };
}

/** Punto del arco de `from` a `to` (k de 0 a 1): línea recta con una subida en parábola. */
export function arcPoint(from, to, k, peak = JUMP.peak) {
  const x = clamp01(k);
  const rise = peak * 4 * x * (1 - x);
  return { x: from.x + (to.x - from.x) * x, y: from.y + (to.y - from.y) * x + rise, z: from.z + (to.z - from.z) * x };
}

/** Puntos de la estela: la cabeza en `head` (0 a 1) y una cola que se apaga hacia atrás. `fade` va de 1 (cabeza) a 0 (cola). */
export function trailPoints(from, to, head, count = 28) {
  const points = [];
  for (let i = 0; i < count; i++) {
    const back = (i / Math.max(1, count - 1)) * JUMP.trailLength;
    const k = head - back;
    const visible = k >= 0;
    const p = arcPoint(from, to, Math.max(0, k));
    points.push({ ...p, fade: visible ? (1 - i / count) ** 1.5 : 0 });
  }
  return points;
}

/**
 * Punto de celebración de una zona. `spots` es `layout.celebrationSpots`; sin dato, el centro de la plataforma de la zona.
 * Con `inAnnex` (la torre de la zona 2) se usa el punto del anexo si lo hay. `face`: hacia dónde queda mirando al terminar
 * (la salida o el puente siguiente); `cameraYaw`: la cámara queda detrás del avatar según ese `face`, así que durante el momento
 * el avatar la mira de frente y al terminar no hace falta girarla.
 * @returns {{ x: number, y: number, z: number, face: number, cameraYaw: number } | null}
 */
export function celebrationPointOf(layout, zoneId, { inAnnex = false } = {}) {
  const spots = layout?.celebrationSpots ?? {};
  const zone = (layout?.zones ?? []).find((z) => z.id === zoneId);
  const spot = spots[zoneId];
  const picked = inAnnex && spot?.annex ? spot.annex : spot;
  const source = picked ?? (zone ? { x: zone.x, z: zone.z, y: zone.top, face: 0 } : null);
  if (!source || !Number.isFinite(source.x) || !Number.isFinite(source.z)) return null;
  const y = Number.isFinite(source.y) ? source.y : (zone?.top ?? 0);
  const face = Number.isFinite(source.face) ? source.face : 0;
  return { x: source.x, y, z: source.z, face, cameraYaw: Number.isFinite(source.cameraYaw) ? source.cameraYaw : behindYaw(face) };
}

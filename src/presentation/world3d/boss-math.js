// Pelea del Generalista, jefe del Mundo 1 (maqueta, spec 010/D134): lógica pura, sin three.js ni DOM.
// Se le gana cayéndole encima tres veces cuando su centro brilla, esquivando lo que suelta. Un golpe recibido
// no deshace el daño hecho. Tres fallos seguidos ofrecen ayuda. Aquí solo hay estado y geometría: lo dibuja boss-mockup.js.
// Es estado del motor: no genera eventos hacia la aplicación.

export const BOSS = Object.freeze({
  HITS_TO_WIN: 3,
  HIGH_Y: 4.5,          // altura del centro del jefe sobre el reactor
  LOW_Y: 1.25,          // altura de su centro cuando baja a que lo pisen
  HOVER_R: 1.2,         // distancia al centro de la sala mientras flota arriba
  LOW_R: 4.2,           // distancia al centro cuando baja (lejos del reactor y de las jardineras)
  BODY_HALF: 1.0,       // mitad de su altura de cuerpo: el techo del centro es LOW_Y + BODY_HALF
  STOMP_RADIUS: 1.15,   // alcance horizontal para pisarlo
  SIDE_RADIUS: 0.95,    // alcance horizontal del golpe de lado
  HOVER_SECONDS: 4,
  DESCEND_SECONDS: 1.2,
  OPEN_SECONDS: 5.5,    // lo que dura el centro brillando
  RISE_SECONDS: 1,
  FIRST_HOVER_SECONDS: 3,
  GRACE_SECONDS: 2,     // tras reaparecer no suelta nada
  FIRE_EVERY: 1.7,
  ORB_SECONDS: 1.7,     // lo que tarda un fragmento en caer
  ORB_BURST_SECONDS: 0.6,
  ORB_BURST_RADIUS: 1.05,
  ORB_BURST_HEIGHT: 0.9,
  RING_EVERY: 5.5,
  RING_SPEED: 2.9,
  RING_WIDTH: 0.7,
  RING_HEIGHT: 0.55,
  RING_MAX: 9,
  INVULNERABLE_SECONDS: 1.6,
  RESPAWN_SECONDS: 1.2, // reaparece en menos de 2 s (006/FR-024)
  IMPULSE_SPEED: 15,    // m/s horizontales durante el impulso (D135: un avance claro, no un empujoncito)
  IMPULSE_TIME: 0.35,   // segundos que dura
  IMPULSE_LIFT: 5,      // empuje hacia arriba al activarlo (m/s)
  IMPULSE_AIR_DELAY: 0.15, // el segundo toque cuenta pasado un instante en el aire (no el del propio despegue)
});

/**
 * Isla de la primera vez con Impulso (rincón, D91: nunca obligatorio), al oeste de la sala, más allá del cristal del borde.
 * Caja alineada a los ejes (x, z = centro). Desde el borde de la sala el salto normal llega a x ≈ -13; la isla empieza en -14,6,
 * así que solo se alcanza con Impulso. `takeoff` = x desde donde se invita a saltar.
 */
export const LEDGE = Object.freeze({ x: -17.6, z: 3, w: 6, d: 4, top: 0, takeoff: { x: -7.9, z: 3 }, sparks: [[-16.4, 2.2], [-17.6, 3.8], [-18.9, 2.4]] });

/** Pausa de impacto (s) y rebote (m/s) del avatar tras pisarlo. */
export const IMPACT = Object.freeze({ HIT_STOP: 0.12, FINAL_HIT_STOP: 0.2, BOUNCE: 14, FINAL_BOUNCE: 17 });

const NORMAL = Object.freeze({ open: BOSS.OPEN_SECONDS, orbSeconds: BOSS.ORB_SECONDS, fireEvery: BOSS.FIRE_EVERY, rings: true, stompRadius: BOSS.STOMP_RADIUS, drift: 0.3 });

const PHASES = Object.freeze({ HOVER: 'hover', DESCEND: 'descend', OPEN: 'open', RISE: 'rise', DEFEATED: 'defeated' });
export const BOSS_PHASES = PHASES;

/** Pelea nueva. */
export function createFight() {
  return {
    phase: PHASES.HOVER, t: 0, hits: 0, fails: 0, angle: 0,
    fireClock: 0, ringClock: 0, grace: 0, firstHover: true, won: false,
  };
}

export const tuningOf = () => NORMAL;
export const isGlowing = (fight) => fight.phase === PHASES.OPEN;
export const isDefeated = (fight) => fight.phase === PHASES.DEFEATED;

function enter(fight, phase) { fight.phase = phase; fight.t = 0; }

const ease = (x) => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c); };
const lerp = (a, b, k) => a + (b - a) * k;

/**
 * Avanza el reloj de la pelea. `aim` = { x, z } donde está el jugador: al empezar a bajar, el jefe baja del lado del jugador.
 * @returns {string[]} Cambios de fase ocurridos ('descend', 'open', 'rise', 'hover').
 */
export function tickFight(fight, dt, aim = { x: 0, z: 1 }) {
  const changes = [];
  if (fight.phase === PHASES.DEFEATED) return changes;
  const tune = tuningOf(fight);
  fight.t += dt;
  fight.grace = Math.max(0, fight.grace - dt);
  if (fight.phase === PHASES.HOVER) {
    const wait = fight.firstHover ? BOSS.FIRST_HOVER_SECONDS : BOSS.HOVER_SECONDS;
    if (fight.t >= wait) {
      fight.firstHover = false;
      fight.angle = Math.atan2(aim.x, aim.z);
      enter(fight, PHASES.DESCEND); changes.push(PHASES.DESCEND);
    }
  } else if (fight.phase === PHASES.DESCEND) {
    if (fight.t >= BOSS.DESCEND_SECONDS) { enter(fight, PHASES.OPEN); changes.push(PHASES.OPEN); }
  } else if (fight.phase === PHASES.OPEN) {
    fight.angle += dt * tune.drift;
    if (fight.t >= tune.open) { enter(fight, PHASES.RISE); changes.push(PHASES.RISE); }
  } else if (fight.phase === PHASES.RISE) {
    if (fight.t >= BOSS.RISE_SECONDS) { enter(fight, PHASES.HOVER); changes.push(PHASES.HOVER); }
  }
  return changes;
}

/** Posición del centro del jefe. */
export function bossPosition(fight) {
  let r = BOSS.HOVER_R; let y = BOSS.HIGH_Y;
  let k = 0;
  if (fight.phase === PHASES.DESCEND) k = ease(fight.t / BOSS.DESCEND_SECONDS);
  else if (fight.phase === PHASES.OPEN) k = 1;
  else if (fight.phase === PHASES.RISE) k = 1 - ease(fight.t / BOSS.RISE_SECONDS);
  else if (fight.phase === PHASES.DEFEATED) k = 0.6;
  r = lerp(BOSS.HOVER_R, BOSS.LOW_R, k);
  y = lerp(BOSS.HIGH_Y, BOSS.LOW_Y, k);
  // Arriba flota en un círculo pequeño; abajo se queda donde bajó.
  const a = fight.phase === PHASES.HOVER ? fight.angle + fight.t * 0.5 : fight.angle;
  return { x: Math.sin(a) * r, y, z: Math.cos(a) * r };
}

/** Altura del techo de su centro (donde se le cae encima). */
export const coreTop = (pos) => pos.y + BOSS.BODY_HALF;

/**
 * ¿Qué pasó entre el personaje y el jefe en este cuadro?
 * `stomp`: le cayó encima con el centro brillando (daño). `bounce`: le cayó encima sin brillar (rebota, sin daño).
 * `side`: lo tocó de lado (fallo). `null`: nada.
 * @param {{ fight: object, body: { x: number, y: number, z: number, vy: number }, prevY: number, pos?: object, invulnerable?: boolean }} input
 */
export function resolveContact({ fight, body, prevY, pos = bossPosition(fight), invulnerable = false }) {
  if (fight.phase === PHASES.DEFEATED || fight.phase === PHASES.HOVER) return null;
  const dist = Math.hypot(body.x - pos.x, body.z - pos.z);
  const top = coreTop(pos);
  const tune = tuningOf(fight);
  const reach = isGlowing(fight) ? tune.stompRadius : BOSS.STOMP_RADIUS;
  const landed = body.vy <= 0 && prevY >= top - 0.2 && body.y <= top + 0.25;
  if (landed && dist <= reach) return isGlowing(fight) ? 'stomp' : 'bounce';
  const overlapsBody = body.y < top - 0.2 && body.y + 1.5 > pos.y - BOSS.BODY_HALF;
  if (!invulnerable && overlapsBody && dist <= BOSS.SIDE_RADIUS) return 'side';
  return null;
}

/**
 * Cómo se siente un golpe al pisarlo (puro, sin DOM): pausa de impacto, rebote del avatar, fuerza de los efectos y marcador "n/total".
 * El último golpe (el que lo vence) es más fuerte que los demás.
 * @param {number} hits Golpes acumulados tras este (1, 2, 3).
 */
export function impactOf(hits) {
  const total = BOSS.HITS_TO_WIN;
  const n = Math.min(total, Math.max(1, Math.round(hits)));
  const final = n >= total;
  return {
    hits: n, total, final,
    label: `${n}/${total}`,
    hitStop: final ? IMPACT.FINAL_HIT_STOP : IMPACT.HIT_STOP,
    bounce: final ? IMPACT.FINAL_BOUNCE : IMPACT.BOUNCE,
    strength: final ? 1.7 : 1 + (n - 1) * 0.2,
    lifeLeft: (total - n) / total, // lo que queda en la barra de vida (0 a 1)
    vibrate: final ? [70, 30, 70, 30, 170] : [40, 20, 70],
  };
}

/** Un golpe bueno: el jefe pierde un trozo y sube enseguida. */
export function registerStomp(fight) {
  fight.hits += 1;
  if (fight.hits >= BOSS.HITS_TO_WIN) { fight.won = true; enter(fight, PHASES.DEFEATED); return { hits: fight.hits, won: true }; }
  enter(fight, PHASES.RISE);
  return { hits: fight.hits, won: false };
}

/**
 * El personaje falló. El jefe conserva el daño; la pelea vuelve a su ritmo de arriba con unos segundos de calma.
 * No hay ayuda ni salto de pelea: el jugador reaparece y sigue (decisión del dueño).
 */
export function registerFail(fight) {
  fight.fails += 1;
  fight.fireClock = 0; fight.ringClock = 0;
  fight.grace = BOSS.GRACE_SECONDS;
  enter(fight, PHASES.HOVER);
  return { fails: fight.fails };
}

// --- Lo que suelta ---

/**
 * Qué suelta el jefe en este cuadro (solo mientras flota arriba y ya pasó la calma). Fragmentos que caen a donde estaba el
 * jugador (con marca en el suelo, para que se vea) y, desde el primer golpe, ondas por el suelo que se saltan.
 * @returns {object[]} Proyectiles nuevos.
 */
export function tickFire(fight, dt, target, pos = bossPosition(fight)) {
  const out = [];
  if (fight.phase !== PHASES.HOVER || fight.grace > 0 || (fight.firstHover && fight.t < 1)) return out;
  const tune = tuningOf(fight);
  fight.fireClock += dt;
  fight.ringClock += dt;
  if (fight.fireClock >= tune.fireEvery) {
    fight.fireClock = 0;
    out.push(createOrb(pos, target, tune.orbSeconds));
  }
  if (tune.rings && fight.hits >= 1 && fight.ringClock >= BOSS.RING_EVERY) {
    fight.ringClock = 0;
    out.push(createRing());
  }
  return out;
}

export function createOrb(from, target, seconds = BOSS.ORB_SECONDS) {
  return { kind: 'orb', sx: from.x, sy: from.y, sz: from.z, tx: target.x, tz: target.z, t: 0, fall: seconds, burst: BOSS.ORB_BURST_SECONDS, done: false };
}
export function createRing() { return { kind: 'ring', r: 0.8, t: 0, done: false, telegraph: 0.8 }; }

/** Avanza un proyectil. */
export function stepProjectile(p, dt) {
  p.t += dt;
  if (p.kind === 'orb') {
    if (p.t >= p.fall + p.burst) p.done = true;
  } else {
    // La onda avisa un instante en su sitio y después se abre.
    if (p.t > p.telegraph) p.r += BOSS.RING_SPEED * dt;
    if (p.r >= BOSS.RING_MAX) p.done = true;
  }
  return p;
}

/** Posición actual de un fragmento (cae en arco hacia su marca). */
export function orbPosition(p) {
  const k = Math.min(1, p.t / p.fall);
  const x = lerp(p.sx, p.tx, k); const z = lerp(p.sz, p.tz, k);
  const y = lerp(p.sy, 0.35, k * k) + Math.sin(k * Math.PI) * 0.8;
  return { x, y, z };
}

/** ¿Está el fragmento ya estallando en el suelo? */
export const orbBursting = (p) => p.kind === 'orb' && p.t >= p.fall && p.t < p.fall + p.burst;

/** ¿Un proyectil alcanza al personaje? Los fragmentos solo hacen daño al estallar en el suelo; las ondas, si se pisan. */
export function projectileHits(p, body) {
  if (p.kind === 'orb') {
    if (!orbBursting(p)) return false;
    return Math.hypot(body.x - p.tx, body.z - p.tz) <= BOSS.ORB_BURST_RADIUS && body.y < BOSS.ORB_BURST_HEIGHT;
  }
  if (p.t <= p.telegraph) return false;
  const d = Math.hypot(body.x, body.z);
  return Math.abs(d - p.r) <= BOSS.RING_WIDTH / 2 + 0.25 && body.y < BOSS.RING_HEIGHT;
}

// --- Impulso (D135, maqueta): un toque más de "Saltar" en el aire, tras ganar ---

export function createImpulse() { return { used: false, air: 0, count: 0 }; }

/**
 * Se llama cada cuadro. Devuelve el impulso { vx, vz, t, lift } (se pasa a `body.dash`) o null.
 * @param {{ onGround: boolean, face: number }} body
 */
export function tickImpulse(imp, body, { dt, jumpPressed, unlocked }) {
  if (body.onGround) { imp.used = false; imp.air = 0; return null; }
  imp.air += dt;
  if (!unlocked || !jumpPressed || imp.used || imp.air < BOSS.IMPULSE_AIR_DELAY) return null;
  imp.used = true;
  imp.count += 1;
  return { vx: Math.sin(body.face) * BOSS.IMPULSE_SPEED, vz: Math.cos(body.face) * BOSS.IMPULSE_SPEED, t: BOSS.IMPULSE_TIME, lift: BOSS.IMPULSE_LIFT };
}

// --- Revisión de ejemplo (maqueta): sin IA ---

export const REVIEW_PIECES = Object.freeze(['incomeSource', 'niche', 'audience', 'timeAvailable', 'goal90Days']);

/**
 * Revisión fija de la maqueta: una marca por pieza. `texts` trae la frase de cada una (content/es.js, boss.review).
 * @returns {{ pieceId: string, status: 'solid' | 'warn', text: string }[]}
 */
export function exampleReview(texts) {
  return REVIEW_PIECES.map((pieceId) => {
    const item = texts.items[pieceId];
    return { pieceId, status: item.status === 'warn' ? 'warn' : 'solid', text: String(item.text) };
  });
}

/** Avisos aún sin decidir. `decided` = ids de piezas ya aceptadas o corregidas. */
export const pendingWarnings = (review, decided) => review.filter((r) => r.status === 'warn' && !decided.has(r.pieceId));

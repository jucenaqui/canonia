// Lógica pura del dron de spam (T036, spec 006/FR-029; D49): recorrido de ida y vuelta, contacto de lado
// o desde arriba, invulnerabilidad del jugador y reaparición. Sin three.js: se prueba en Node.

import { PHYSICS3D } from './physics3d.js';

export const ENEMY = Object.freeze({
  RADIUS: 0.45,          // radio de contacto del dron
  HEIGHT: 1.1,           // alto del dron
  STOMP_TOLERANCE: 0.35, // cuánto por debajo de su techo puede estar el pie y aun así contar como "desde arriba"
  INVULNERABLE: 3,       // segundos sin poder ser empujado otra vez
  RESPAWN: 60,           // el dron vencido reaparece al minuto (D49)
  BOUNCE: 9.5,           // velocidad vertical del rebote al vencerlo
  KNOCK: 9,              // velocidad horizontal del empujón
  KNOCK_UP: 5,           // y un pequeño salto hacia arriba
});

/**
 * Posición del dron sobre un recorrido de ida y vuelta, a velocidad constante, con una pausa en cada extremo.
 * @param {{ x: number, z: number }[]} path al menos dos puntos
 * @param {number} speed metros por segundo
 * @param {number} time segundos de juego
 * @param {number} [pause] segundos de pausa en cada extremo
 * @returns {{ x: number, z: number, dirX: number, dirZ: number }}
 */
export function patrolPosition(path, speed, time, pause = 0.6) {
  const lengths = [];
  let total = 0;
  for (let i = 1; i < path.length; i++) { lengths.push(Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z)); total += lengths[i - 1]; }
  if (total <= 0 || speed <= 0) return { x: path[0].x, z: path[0].z, dirX: 0, dirZ: 1 };
  const leg = total / speed;
  const period = 2 * (leg + pause);
  const phase = ((time % period) + period) % period;
  let forward = true;
  let along;
  if (phase < leg) along = phase * speed;
  else if (phase < leg + pause) along = total;
  else if (phase < 2 * leg + pause) { forward = false; along = total - (phase - leg - pause) * speed; }
  else { forward = false; along = 0; }
  let rest = along;
  for (let i = 0; i < lengths.length; i++) {
    if (rest <= lengths[i] || i === lengths.length - 1) {
      const k = lengths[i] > 0 ? Math.min(1, rest / lengths[i]) : 0;
      const a = path[i]; const b = path[i + 1];
      const sign = forward ? 1 : -1;
      const len = lengths[i] || 1;
      return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, dirX: sign * (b.x - a.x) / len, dirZ: sign * (b.z - a.z) / len };
    }
    rest -= lengths[i];
  }
  return { x: path[0].x, z: path[0].z, dirX: 0, dirZ: 1 };
}

/**
 * Qué pasa cuando el personaje y el dron se tocan.
 * @param {{ x: number, y: number, z: number, vy: number }} body
 * @param {{ x: number, y: number, z: number }} enemy `y` es la base del dron
 * @param {number} [prevY] Altura de los pies en el cuadro anterior: con pocos cuadros por segundo el personaje puede
 *   atravesar el techo del dron entre dos cuadros, y aun así cuenta como caerle encima.
 * @returns {'stomp' | 'side' | null} 'stomp' = le cae encima; 'side' = lo toca de lado.
 */
export function classifyContact(body, enemy, prevY = body.y) {
  const reach = PHYSICS3D.RADIUS + ENEMY.RADIUS;
  if (Math.hypot(body.x - enemy.x, body.z - enemy.z) > reach) return null;
  const top = enemy.y + ENEMY.HEIGHT;
  const head = body.y + PHYSICS3D.HEIGHT;
  if (body.y > top + 0.2 || head < enemy.y) return null; // bien por encima o por debajo: sin contacto
  if (body.vy < 0 && Math.max(body.y, prevY) >= top - ENEMY.STOMP_TOLERANCE) return 'stomp';
  return 'side';
}

/** Empujón horizontal lejos del dron; si están en el mismo punto, hacia atrás de su marcha. */
export function knockbackFrom(body, enemy, dir = { dirX: 0, dirZ: 1 }) {
  let dx = body.x - enemy.x; let dz = body.z - enemy.z;
  const length = Math.hypot(dx, dz);
  if (length < 1e-3) { dx = dir.dirZ; dz = -dir.dirX; } else { dx /= length; dz /= length; }
  const norm = Math.hypot(dx, dz) || 1;
  return { vx: (dx / norm) * ENEMY.KNOCK, vz: (dz / norm) * ENEMY.KNOCK, vy: ENEMY.KNOCK_UP };
}

/** Estado de un dron: vivo, o vencido con su cuenta atrás para reaparecer. */
export function createEnemyState(respawnSeconds = ENEMY.RESPAWN) {
  return { alive: true, respawnIn: 0, respawnSeconds };
}
export function defeatEnemy(state) { state.alive = false; state.respawnIn = state.respawnSeconds; }
/** Avanza el tiempo; devuelve true en el cuadro en que el dron reaparece. */
export function tickEnemy(state, dt) {
  if (state.alive) return false;
  state.respawnIn = Math.max(0, state.respawnIn - dt);
  if (state.respawnIn > 0) return false;
  state.alive = true;
  return true;
}

/** Invulnerabilidad del jugador tras un empujón. */
export function createInvulnerability() { return { left: 0 }; }
export function startInvulnerability(inv, seconds = ENEMY.INVULNERABLE) { inv.left = seconds; }
export function tickInvulnerability(inv, dt) { inv.left = Math.max(0, inv.left - dt); }
export const isInvulnerable = (inv) => inv.left > 0;

/**
 * Resuelve un cuadro: qué ocurre entre el jugador y un dron.
 * Vencerlo se puede siempre; el empujón no cuenta mientras el jugador es invulnerable.
 * @returns {'stomp' | 'side' | null}
 */
export function resolveEnemyContact({ body, enemy, state, invulnerability, prevY = body.y }) {
  if (!state.alive) return null;
  const contact = classifyContact(body, enemy, prevY);
  if (contact === 'side' && isInvulnerable(invulnerability)) return null;
  return contact;
}

// --- Paseo al azar (D83): el dron recorre su plataforma entera, de punto en punto, sin salirse del borde ---

/** Generador pseudoaleatorio con semilla (mulberry32): el mismo dron pasea igual en cada prueba. */
export function seededRandom(seed) {
  let a = (Number(seed) || 1) >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Semilla estable a partir de un texto (el id del dron). */
export function seedFrom(text) {
  let h = 2166136261;
  for (const ch of String(text)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export const WANDER = Object.freeze({
  TURN_RATE: 2.6,   // rad/s: los giros son suaves, no en seco
  ARRIVE: 0.35,     // a esta distancia del punto, ha llegado
  MIN_LEG: 2.5,     // un punto nuevo nunca queda pegado al anterior
});

/**
 * Estado de un paseo al azar dentro de `area` = { x0, x1, z0, z1 }. Con `round: true` el área es la elipse inscrita
 * (plataformas redondas: la plaza, los pisos de la torre). Empieza en `start` (recortado al área).
 * @param {{ area: { x0: number, x1: number, z0: number, z1: number, round?: boolean }, start?: { x: number, z: number }, seed?: number, pause?: number }} options
 */
export function createWander({ area, start, seed = 1, pause = 0.8 }) {
  const rand = seededRandom(seed);
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const x = clamp(start?.x ?? (area.x0 + area.x1) / 2, area.x0, area.x1);
  const z = clamp(start?.z ?? (area.z0 + area.z1) / 2, area.z0, area.z1);
  const w = { area, rand, pause, x, z, heading: 0, target: null, wait: 0 };
  keepInside(w);
  return w;
}

/** Recorta la posición al área (rectángulo o, si es redonda, la elipse inscrita). */
function keepInside(w) {
  const { area } = w;
  w.x = Math.min(area.x1, Math.max(area.x0, w.x));
  w.z = Math.min(area.z1, Math.max(area.z0, w.z));
  if (!area.round) return;
  const cx = (area.x0 + area.x1) / 2; const cz = (area.z0 + area.z1) / 2;
  const rx = (area.x1 - area.x0) / 2; const rz = (area.z1 - area.z0) / 2;
  const ox = rx > 0 ? (w.x - cx) / rx : 0; const oz = rz > 0 ? (w.z - cz) / rz : 0;
  const r = Math.hypot(ox, oz);
  if (r > 1) { w.x = cx + (ox / r) * rx; w.z = cz + (oz / r) * rz; }
}

function pickTarget(w) {
  const { area, rand } = w;
  let point = { x: area.x0, z: area.z0 };
  for (let i = 0; i < 6; i++) {
    point = { x: area.x0 + rand() * (area.x1 - area.x0), z: area.z0 + rand() * (area.z1 - area.z0) };
    if (area.round) {
      const probe = { area, x: point.x, z: point.z };
      keepInside(probe);
      point = { x: probe.x, z: probe.z };
    }
    if (Math.hypot(point.x - w.x, point.z - w.z) >= WANDER.MIN_LEG) break;
  }
  return point;
}

/**
 * Si `from` (el avatar) está a menos de `radius` del paseo, cambia el punto de destino a uno que se aleja de él
 * (dentro del área) y cancela la pausa: el que pasea se aparta sin chocar ni empujar. Devuelve true si se desvió.
 */
export function steerAway(w, from, radius) {
  const dx = w.x - from.x; const dz = w.z - from.z;
  const dist = Math.hypot(dx, dz);
  if (!(dist < radius)) return false;
  const ux = dist > 1e-3 ? dx / dist : Math.sin(w.heading); const uz = dist > 1e-3 ? dz / dist : Math.cos(w.heading);
  const probe = { area: w.area, x: w.x + ux * (radius + 2), z: w.z + uz * (radius + 2) };
  keepInside(probe);
  // Contra el borde no hay a dónde alejarse: rodea de lado.
  if (Math.hypot(probe.x - w.x, probe.z - w.z) < 1) { probe.x = w.x - uz * 3; probe.z = w.z + ux * 3; keepInside(probe); }
  w.target = { x: probe.x, z: probe.z };
  w.wait = 0;
  return true;
}

/**
 * Avanza el paseo `dt` segundos a `speed` m/s. Gira poco a poco hacia el punto, camina cuando ya lo mira casi de frente,
 * y al llegar descansa un momento antes de elegir otro. Nunca sale del área.
 * @returns {{ x: number, z: number, dirX: number, dirZ: number }}
 */
export function stepWander(w, dt, speed) {
  if (dt > 0) {
    if (w.wait > 0) w.wait = Math.max(0, w.wait - dt);
    else {
      if (!w.target) w.target = pickTarget(w);
      const dx = w.target.x - w.x; const dz = w.target.z - w.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= WANDER.ARRIVE) { w.target = null; w.wait = w.rand() * w.pause; }
      else {
        const want = Math.atan2(dx, dz);
        let diff = want - w.heading;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        const turn = WANDER.TURN_RATE * dt;
        w.heading += Math.abs(diff) <= turn ? diff : Math.sign(diff) * turn;
        const aligned = Math.abs(diff) < 1.0;
        if (aligned) {
          const step = Math.min(dist, speed * dt);
          w.x += Math.sin(w.heading) * step;
          w.z += Math.cos(w.heading) * step;
          keepInside(w);
        }
      }
    }
  }
  return { x: w.x, z: w.z, dirX: Math.sin(w.heading), dirZ: Math.cos(w.heading) };
}

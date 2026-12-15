// Cálculos puros de las zonas con acción (T023): qué zona pisa el personaje y qué objeto tiene a su alcance.
// Sin three.js, para poder probarlos en Node.

/** Zona (del layout) que pisa el personaje, con un margen dentro de su borde, o null. */
export function zoneAt(zones, x, z, margin = 0.5) {
  return zones.find((zone) => (
    Math.abs(x - zone.x) <= zone.w / 2 - margin && Math.abs(z - zone.z) <= zone.d / 2 - margin
  )) ?? null;
}

// --- Anexos de zona (007, T073; contrato E9): huellas fuera de la plataforma de una zona que cuentan como esa zona ---

/** Anexo (`{ zoneId, x, z, w, d }` del layout) que pisa el punto, o null. Sin anexos, siempre null. */
export function annexAt(annexes, x, z, margin = 0) {
  if (!Array.isArray(annexes)) return null;
  return annexes.find((a) => Math.abs(x - a.x) <= a.w / 2 - margin && Math.abs(z - a.z) <= a.d / 2 - margin) ?? null;
}

/** Id de la zona que cuenta en un punto: la zona que pisa, o la del anexo que pisa, o null. Volver de un anexo a su zona no cambia de zona. */
export function zoneIdAt(zones, annexes, x, z) {
  return zoneAt(zones, x, z)?.id ?? annexAt(annexes, x, z)?.zoneId ?? null;
}

/** Copia de solo lectura del cuerpo para un juego de zona: lo único que necesita para decidir (posición, velocidad vertical y suelo). */
export function bodySnapshot(body) {
  return Object.freeze({ x: body.x, y: body.y, z: body.z, vy: body.vy, onGround: Boolean(body.onGround) });
}

/** ¿Resuelve el juego de la zona la caída? Sí cuando el último sitio seguro está dentro de un anexo (la torre). */
export function fallResolvedByGame(annexes, safe) {
  return Boolean(safe) && annexAt(annexes, safe.x, safe.z) !== null;
}

/**
 * Qué cuenta un fallo. Siempre quita chispas (D48, D49), y cuenta para la ayuda (`recordFailure`) salvo un golpe del dron
 * con el sitio seguro dentro de un anexo (D80). Las caídas dentro de la torre las resuelve el juego antes y no llegan aquí;
 * una que se escape (red de seguridad) se trata como siempre.
 */
export function failurePolicy(annexes, safe, reason) {
  const inAnnex = fallResolvedByGame(annexes, safe);
  return { losesSparks: true, countsForAssist: !(inAnnex && reason === 'enemy') };
}

/** Punto de colocación válido (`x`, `y`, `z` finitos, `yaw` opcional), o null. */
export function validPlacement(point) {
  if (!point || typeof point !== 'object') return null;
  const { x, y, z, yaw } = point;
  if (![x, y, z].every((v) => Number.isFinite(v))) return null;
  return Number.isFinite(yaw) ? { x, y, z, yaw } : { x, y, z };
}

/** Añade una caja de choque a las del mundo (una sola vez). Devuelve la caja, o null si no es una caja. */
export function addSolid(boxes, box) {
  const ok = box && ['minX', 'maxX', 'minY', 'maxY', 'minZ', 'maxZ'].every((k) => Number.isFinite(box[k]));
  if (!ok) return null;
  if (!boxes.includes(box)) boxes.push(box);
  return box;
}

/** Quita una caja de choque de las del mundo. Devuelve si estaba. */
export function removeSolid(boxes, box) {
  const i = boxes.indexOf(box);
  if (i < 0) return false;
  boxes.splice(i, 1);
  return true;
}

/** Radio del aro de luz que rodea a un objeto: lo dibuja zone-runtime y de él sale el alcance. */
export function ringRadius(object) {
  if (typeof object.reach === 'number' && object.reach > 0) return object.reach; // radio de alcance declarado por el contenido (007)
  return Math.max(object.solid ?? 0, 0.5) + 0.55;
}

/** Margen sobre el aro dentro del cual el objeto ya se enfoca (el avatar está en la máquina, no cerca). */
export const RING_REACH_MARGIN = 0.25;

/** Distancia horizontal máxima del avatar al centro del objeto para enfocarlo. */
export function reachOf(object) {
  return ringRadius(object) + RING_REACH_MARGIN;
}

/** Objeto a su alcance más cercano (o null): el avatar debe estar dentro o sobre su aro de luz. */
export function nearestObject(objects, x, z) {
  let best = null; let bestDistance = Infinity;
  for (const object of objects) {
    const distance = Math.hypot(object.x - x, object.z - z);
    if (distance <= reachOf(object) && distance < bestDistance) { best = object; bestDistance = distance; }
  }
  return best;
}

/** Texto del botón de acción de un objeto, con el nombre de lo que hace (006/FR-014). */
export function actionLabel(object, content, texts) {
  const t = texts.zone;
  if (typeof object.action === 'string') return object.action; // objeto que se describe a sí mismo (zonas con juego propio, 007)
  if (object.kind === 'other') return t.actionOther;
  if (object.kind === 'recommend') return t.actionRecommend;
  const option = content?.options?.find((o) => o.id === object.id);
  return option ? `${t.actionSheet} ${option.name}` : null;
}

/** Lo que dice PIX al acercarse: la frase de la opción, o la de "Otra" / "Recomiéndame". */
export function focusLine(object, content) {
  if (typeof object.short === 'string') return object.short;
  if (!content) return '';
  if (object.kind === 'other') return content.other.short;
  if (object.kind === 'recommend') return content.recommend.short;
  return content.options.find((o) => o.id === object.id)?.short ?? '';
}

/**
 * Cajas de choque de un objeto (zona 5, D113): `solids` declara varias, en ejes del mundo y relativas al objeto
 * (`dx`, `dz`, medias medidas `hx`, `hz` y alto `h` sobre el suelo de la zona); si no, la caja única de `solid`.
 * `solidHeight` (si existe) manda sobre `height` para el alto del choque.
 */
export function solidBoxes(object, top) {
  const nombre = nombreDeObjeto(object);
  if (Array.isArray(object.solids)) {
    return object.solids.map((s) => ({ nombre,
      minX: object.x + s.dx - s.hx, maxX: object.x + s.dx + s.hx, minZ: object.z + s.dz - s.hz, maxZ: object.z + s.dz + s.hz,
      minY: top - 1, maxY: top + s.h,
    }));
  }
  const box = solidBox(object, top);
  return box ? [{ ...box, nombre }] : [];
}

/** Nombre legible del objeto, solo para decir con qué choca una pantalla en el panel. Sin dato: "un objeto". */
export function nombreDeObjeto(object) {
  if (object.shape === 'goalPedestal') return 'un pedestal';
  const porTipo = {
    option: 'una máquina', other: 'una terminal', recommend: 'la máquina de recomendar', capsule: 'una cápsula', balance: 'la balanza',
    tower: 'la torre', detector: 'el detector', stall: 'un puesto', goal: 'un pedestal',
    good: 'un pedestal', bad: 'un pedestal', skip: 'un pedestal', wrong: 'un pedestal', right: 'un pedestal', half: 'un pedestal', meh: 'un pedestal', poor: 'un pedestal', harm: 'un pedestal',
  };
  return porTipo[object.kind] ?? 'un objeto';
}

/** Caja de choque de un objeto sólido, o null si no choca. */
export function solidBox(object, top) {
  if (!object.solid) return null;
  return { minX: object.x - object.solid, maxX: object.x + object.solid, minZ: object.z - object.solid, maxZ: object.z + object.solid, minY: top - 1, maxY: top + (object.solidHeight ?? object.height) };
}

/** Memoria de frases "ya dichas": cada clave se dice una sola vez por partida (no se guarda en disco). */
export function createSpokenSet() {
  const spoken = new Set();
  return { has: (key) => spoken.has(key), add: (key) => { spoken.add(key); } };
}

/**
 * Memoria del último objeto enfocado (D62): PIX explica un objeto al acercarse, salvo que sea el mismo
 * del último foco (cerrar su pantalla o quedarse junto a él no repite). Al enfocar otro, el anterior
 * vuelve a poder sonar.
 */
export function createFocusMemory() {
  let last = null;
  return {
    /** true si hay que decir la frase de este objeto; lo anota como último foco. */
    shouldSay(key) { if (key === last) return false; last = key; return true; },
    get last() { return last; },
  };
}

/** Clave de la frase de presentación de una zona: la primera que exista entre `<zona>.intro` y `<zona>.climb.intro` (la escalada). Null si no hay. */
export function introKeyOf(zoneId, lines) {
  return [`${zoneId}.intro`, `${zoneId}.climb.intro`].find((key) => Object.hasOwn(lines ?? {}, key)) ?? null;
}

/** Presentación de una zona (D62): solo la primera vez, si tiene frase y no está ya aprobada. */
export function shouldPresentZone({ seen, approved, hasIntro }) {
  return Boolean(hasIntro) && !approved && !seen;
}

/**
 * Cómo arranca la presentación según el audio: 'voice' (suena ya), 'ask' (falta el primer toque: se ofrece
 * "Escuchar a PIX" o "Leer") o 'card' (silenciado o sin soporte: solo texto).
 */
export function introMode({ muted, unlocked, supported }) {
  if (muted || !supported) return 'card';
  return unlocked ? 'voice' : 'ask';
}

/** PIX dice "ya la probaste" una sola vez por opción, si quedó jugada y no elegida, y el cierre del minijuego no habló. */
export function shouldSayPlayed({ played, chosen, closeSpoke, alreadySaid }) {
  return Boolean(played) && !chosen && !closeSpoke && !alreadySaid;
}

/**
 * 008: qué hacer con el aviso de IA al entrar en una zona. 'none' si no hay servidor o ya se respondió;
 * 'pending' si el mundo está ocupado (carga, presentación, otra pantalla): sale en cuanto quede libre; 'ask' si puede salir ya.
 */
export function aiNoticeAction({ available, answered, worldFree }) {
  if (!available || answered) return 'none';
  return worldFree ? 'ask' : 'pending';
}

/** El juego de una zona (que puede pedir a la IA al entrar) solo arranca con el aviso resuelto o sin servidor de IA. */
export function aiReadyForGames({ available, answered }) {
  return !available || Boolean(answered);
}

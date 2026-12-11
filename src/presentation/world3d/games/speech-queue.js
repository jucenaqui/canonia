// Voz de PIX en la torre de la zona 2: "una frase a la vez, la más reciente gana". Lógica pura (sin DOM ni timers: se avanza con `tick`).
//  - Frases de piso (base, sub, micro, cima, bajar): se dicen solo cuando el jugador ATERRIZA y se queda en ese piso un rato
//    (`settle`). Si salta a otro antes, no se dicen. Al decirse cortan lo que suene y vacían las pistas pendientes.
//  - Pistas secundarias: nunca se encolan detrás de otra frase. Suenan solo si PIX lleva `silent` segundos callado y `when()` se
//    cumple; si en `ttl` segundos no, se descartan. Cada clave, una sola vez (por zona).
// Pruebas: tests/engine/speech-queue.test.js.

/**
 * Silencio de aprobación: desde que se aprueba (bandera izada, tarjeta confirmada) hasta `tail` ms después de que termine la frase de
 * aprobación, ninguna frase de piso, foco, puesto o pista del movimiento puede sonar. `cap` es un tope de seguridad por si nunca se libera.
 */
export function createSpeechHold({ now = Date.now, cap = 15000, tail = 2000 } = {}) {
  let until = 0;
  return {
    hold() { until = now() + cap; },
    release(afterMs = tail) { until = now() + afterMs; },
    get active() { return now() < until; },
  };
}

export const SPEECH = Object.freeze({ settle: 0.8, silent: 3, ttl: 10 });

/**
 * Frases protegidas: el movimiento del jugador nunca las corta (selección y aprobación, momento de luz, presentaciones de zona).
 * Mientras suena una, las frases de piso, foco y pistas que dispare el movimiento se descartan. Solo las cortan el botón de saltar o
 * silenciar, abrir la pausa u otra frase protegida nueva.
 */
const PROTECTED = [/\.chosen$/, /\.recommended$/, /\.intro$/, /^niche\.climb\.(summit|approved|flagDone|flagMoment)$/, /^avatar\.trait\./];
/** Frases de aprobación que, dichas tras el momento de luz, no aportan nada nuevo (solo repiten lo que ya se vio): no se dicen entonces. */
const ADDS_NOTHING_AFTER_MOMENT = new Set(['incomeSource.chosen']);
export const approvalAddsNothing = (key) => ADDS_NOTHING_AFTER_MOMENT.has(key);
/**
 * Aprobaciones que en el momento de luz se dicen en una sola frase junto con la del rasgo (en orden natural: primero lo que pasó y
 * luego el rasgo). Así no hay dos audios seguidos que se pisen ni se corten (nicho: "¡Bandera arriba!" + "ya tienes color").
 */
const MERGED_MOMENT_LINE = Object.freeze({ 'niche.climb.approved': 'niche.climb.flagMoment' });
export const mergedMomentLine = (key) => (typeof key === 'string' && Object.hasOwn(MERGED_MOMENT_LINE, key) ? MERGED_MOMENT_LINE[key] : null);

export const isProtectedLine = (key) => typeof key === 'string' && PROTECTED.some((re) => re.test(key));

/**
 * @param {object} deps
 * @param {(key: string) => unknown} deps.say Dice la frase (devuelve lo que sea; no se espera).
 * @param {() => void} [deps.stop] Corta lo que suene.
 * @param {() => boolean} [deps.isSpeaking]
 * @param {() => boolean} [deps.isMuted] Silencio de aprobación (ver `createSpeechHold`): se descarta todo lo pendiente.
 * @param {() => boolean} [deps.isProtectedSpeaking] Suena una frase protegida (ver `isProtectedLine`).
 */
export function createSpeechDirector({ say, stop = () => {}, isSpeaking = () => false, isProtectedSpeaking = () => false, isMuted = () => false, settle = SPEECH.settle, silent = SPEECH.silent, ttl = SPEECH.ttl }) {
  const said = new Set();
  let pending = null; // frase de piso esperando a que el jugador se quede
  let hints = []; // pistas en espera: { key, when, age }
  let quiet = 0; // segundos que lleva PIX callado

  return {
    /** Frase de un piso. `floorId` identifica el piso (cualquier valor comparable con ===). `then`: pistas que se piden al decirla. */
    floor(key, floorId, { then = [] } = {}) {
      if (said.has(key)) return false;
      pending = { key, floorId, stable: 0, then };
      hints = []; // nada pendiente de pisos anteriores puede sonar después
      return true;
    },
    /** Pista secundaria: una sola vez por clave; suena si hay silencio y `when()` se cumple; si no, se descarta pasado el tiempo. */
    hint(key, { when = () => true } = {}) {
      if (said.has(key) || hints.some((h) => h.key === key) || pending?.key === key) return false;
      hints.push({ key, when, age: 0 });
      return true;
    },
    /** Avanza el reloj. `state`: `floorId` (el piso donde está, o null) y `grounded` (pisa el suelo). */
    tick(dt, { floorId = null, grounded = true } = {}) {
      if (isMuted()) { pending = null; hints = []; quiet = 0; return; }
      quiet = isSpeaking() ? 0 : quiet + dt;
      if (isProtectedSpeaking()) {
        // Suena una frase protegida: lo que el movimiento dispare se descarta (no se encola). Otra protegida nueva sí puede cortarla.
        hints = [];
        if (pending && !isProtectedLine(pending.key)) pending = null;
      }
      if (pending) {
        if (floorId !== pending.floorId) pending = null; // se fue a otro piso (o está en el aire sin piso): no se dice
        else {
          pending.stable = grounded ? pending.stable + dt : 0;
          if (pending.stable >= settle) {
            const { key, then } = pending;
            pending = null;
            stop();
            hints = [];
            said.add(key);
            say(key);
            quiet = 0;
            for (const hint of then) this.hint(hint.key, hint);
            return;
          }
        }
      }
      if (isProtectedSpeaking()) return;
      hints = hints.map((h) => ({ ...h, age: h.age + dt })).filter((h) => h.age <= ttl);
      if (pending || quiet < silent) return;
      const i = hints.findIndex((h) => { try { return h.when() !== false; } catch { return false; } });
      if (i < 0) return;
      const [h] = hints.splice(i, 1);
      said.add(h.key);
      say(h.key);
      quiet = 0;
    },
    /** Descarta todo lo pendiente (al salir o destruir). */
    clear() { pending = null; hints = []; },
    has: (key) => said.has(key),
    get state() { return { pending: pending?.key ?? null, hints: hints.map((h) => h.key) }; },
  };
}

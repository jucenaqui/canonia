// Registro de juegos de zona (007, T010). Las zonas "played" (2 a 5) tienen un juego propio en
// `presentation/world3d/games/`; este registro los guarda por id de zona y los arranca con lo único que
// pueden usar: callbacks que SOLO informan o piden abrir la tarjeta. Nunca reciben `zoneFlow` ni una
// función que apruebe (ajuste A3): fijar una pieza es exclusivo del botón "Aprobar" de screens/zone.js.
// Este archivo no importa la aplicación ni el dominio.

import { validPlacement } from './zone-math.js';

/**
 * @typedef {object} ZoneGameContext Lo que recibe un juego al arrancar.
 * @property {string} zoneId
 * @property {HTMLElement} container Capa de pantallas, para sus paneles.
 * @property {object} texts Textos comunes (content/es.js).
 * @property {object | null} content Contenido de la zona (ZoneContent), solo lectura.
 * @property {{ addObjects: Function, removeObjects: Function, setChosen: Function, markRecommended: Function }} runtime Objetos de la zona.
 * @property {(idOrText: string, options?: object) => void} say PIX dice una frase fija (por clave) o un texto.
 * @property {(choice: object, options?: { onRetry?: () => void }) => void} requestApproval El jugador quiere aprobar: la vista pide el borrador y abre la tarjeta (`onRetry`: "Probar otro camino" de la bandera).
 * @property {(input: object, options?: { fresh?: boolean }) => Promise<object>} requestProposals Pide propuestas y devuelve el resultado (las pantallas lo usan; el mundo lo actualiza la aplicación con showProposals).
 * @property {(goalRef: object) => Promise<object>} checkGoal Pasa una meta por el detector (puro, no guarda).
 * @property {(open: boolean) => void} setScreenOpen Congela el mundo mientras un panel del juego está abierto.
 * Solo para la torre de la zona 2 (007, T073, contrato E8):
 * @property {{ scene: object, loader: object, addFadeable: Function, addSolid: (box: object) => object | null, removeSolid: (box: object) => boolean }} [stage] Escenario: mallas en la escena y cajas de choque en el mundo (las plataformas de la torre no son oclusores ni se desvanecen).
 * @property {(point: { x: number, y: number, z: number }, options?: { yaw?: number }) => void} [placePlayer] Pone al personaje en un punto (sitio seguro) y mueve la cámara de golpe.
 * @property {(label: string | null) => void} [setAction] Rótulo del botón de acción mientras el personaje está en el anexo.
 * @property {(value: boolean) => void} [setFullJump] Salto completo con un toque, solo en la torre (D81); la vista lo apaga fuera del anexo.
 * @property {{ zone: object | null, nicheTower: object | null, nicheStalls: object[] }} [layout] Lo fijo de la zona 2 (layout.js): zona, torre y puestos.
 * @property {(data: object, callbacks: object) => ({ root: HTMLElement, update: Function, showBar: Function, showOwn: Function, showOther: Function, showRecommend: Function, showGuide: Function, setRecommendation: Function, close: Function })} [openClimbPanel] Barra de tandas y formularios (screens/climb.js).
 * @property {(deck: object, options?: { fresh?: boolean }) => Promise<object>} [requestNicheBatch] Escalada: pide una tanda (nunca lanza).
 * @property {(stallId: string, deckKey: string, index: number) => object} [nicheBatchAt] Escalada: una tanda ya traída.
 * @property {(deck: object, text: string) => Promise<object>} [refineOwnOption] Escalada (D86): la IA convierte el texto del jugador en una opción bien formada; sin ella, `item` es null.
 * @property {(deck: object, raw: string) => Promise<object>} [readNicheBatchGuideAnswer] Escalada: lo pegado del modo guía.
 * @property {(input: { answer: string, visitedStallIds: string[] }) => Promise<object>} [recommendStall] Escalada: recomienda un puesto.
 *
 * @typedef {object} ZoneGame Lo que devuelve un juego.
 * @property {(info: { zoneId: string, id: string, kind: string, spec: object }) => void} [onAction] El jugador pulsó acción junto a un objeto.
 * @property {(zoneId: string) => void} [onEnter] El personaje entró en la zona.
 * @property {(zoneId: string) => void} [onPrepare] La zona ya es alcanzable: el juego puede adelantar trabajo, p. ej. pedir propuestas, antes de que llegue el personaje.
 * @property {(name: string, data: object) => void} [onCommand] Orden de la aplicación al mundo (showProposals, proposalsFailed, announceBoss, setChosen…).
 * @property {(info: { dt: number, time: number, body: { x: number, y: number, z: number, vy: number, onGround: boolean }, actionPressed: boolean }) => void} [onFrame] Cada cuadro mientras el cuerpo está en el anexo de la zona (la torre).
 * @property {(body: { x: number, y: number, z: number, vy: number, onGround: boolean }) => ({ x: number, y: number, z: number, yaw?: number } | null)} [onFall] Caída al vacío con el sitio seguro en el anexo: el punto donde ponerlo, o null si no la resuelve (entonces vale la regla de siempre).
 * @property {() => void} [destroy]
 */

/**
 * @returns {{
 *   register: (zoneId: string, factory: (context: ZoneGameContext) => ZoneGame) => void,
 *   has: (zoneId: string) => boolean,
 *   start: (zoneId: string, context: ZoneGameContext) => ZoneGame | null,
 *   get: (zoneId: string) => ZoneGame | null,
 *   action: (info: object) => boolean,
 *   frame: (zoneId: string, info: object) => boolean,
 *   fall: (zoneId: string, body: object) => { x: number, y: number, z: number, yaw?: number } | null,
 *   enter: (zoneId: string) => void,
 *   prepare: (zoneId: string) => void,
 *   command: (name: string, data?: object) => void,
 *   destroy: () => void,
 * }}
 */
export function createZoneGames() {
  const factories = new Map();
  const running = new Map();

  return {
    /** Registra el juego de una zona. Un juego por zona: registrar otra vez lo reemplaza. */
    register(zoneId, factory) {
      if (typeof zoneId !== 'string' || typeof factory !== 'function') throw new Error('Juego de zona inválido');
      factories.set(zoneId, factory);
    },
    has: (zoneId) => factories.has(zoneId),
    /** Arranca el juego de la zona (una sola vez). Un fallo del juego no rompe el mundo: devuelve null. */
    start(zoneId, context) {
      if (running.has(zoneId)) return running.get(zoneId);
      const factory = factories.get(zoneId);
      if (!factory) return null;
      let game = null;
      try { game = factory(context) ?? null; } catch { game = null; }
      if (game) running.set(zoneId, game);
      return game;
    },
    get: (zoneId) => running.get(zoneId) ?? null,
    /** Reparte la acción al juego de su zona. Devuelve si algún juego la atendió. */
    action(info) {
      const game = running.get(info?.zoneId);
      if (!game?.onAction) return false;
      try { game.onAction(info); } catch { /* un juego que falla no tumba el mundo */ }
      return true;
    },
    /** Reparte el cuadro al juego de su zona (solo cuando el cuerpo está en el anexo). Devuelve si lo atendió. */
    frame(zoneId, info) {
      const game = running.get(zoneId);
      if (!game?.onFrame) return false;
      try { game.onFrame(info); return true; } catch { return false; /* un juego que falla no tumba el mundo */ }
    },
    /** Pregunta al juego de la zona dónde poner al personaje tras una caída. Un punto raro o un fallo cuentan como "no resuelta" (null). */
    fall(zoneId, body) {
      const game = running.get(zoneId);
      if (!game?.onFall) return null;
      try { return validPlacement(game.onFall(body)); } catch { return null; }
    },
    enter(zoneId) {
      try { running.get(zoneId)?.onEnter?.(zoneId); } catch { /* idem */ }
    },
    /** Avisa al juego de que su zona ya es alcanzable, para que adelante trabajo. Un fallo no tumba el mundo. */
    prepare(zoneId) {
      try { running.get(zoneId)?.onPrepare?.(zoneId); } catch { /* idem */ }
    },
    /** Reparte una orden de la aplicación a los juegos: a la zona que nombra, o a todos si no nombra ninguna. */
    command(name, data = {}) {
      const targets = data.zoneId ? [running.get(data.zoneId)] : [...running.values()];
      for (const game of targets) {
        try { game?.onCommand?.(name, data); } catch { /* idem */ }
      }
    },
    destroy() {
      for (const game of running.values()) {
        try { game.destroy?.(); } catch { /* idem */ }
      }
      running.clear();
    },
  };
}

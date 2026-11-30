// Registro de juegos de zona (007, T010). Las zonas "played" (2 a 5) tienen un juego propio en
// `presentation/world3d/games/`; este registro los guarda por id de zona y los arranca con lo único que
// pueden usar: callbacks que SOLO informan o piden abrir la tarjeta. Nunca reciben `zoneFlow` ni una
// función que apruebe (ajuste A3): fijar una pieza es exclusivo del botón "Aprobar" de screens/zone.js.
// Este archivo no importa la aplicación ni el dominio.

/**
 * @typedef {object} ZoneGameContext Lo que recibe un juego al arrancar.
 * @property {string} zoneId
 * @property {HTMLElement} container Capa de pantallas, para sus paneles.
 * @property {object} texts Textos comunes (content/es.js).
 * @property {object | null} content Contenido de la zona (ZoneContent), solo lectura.
 * @property {{ addObjects: Function, removeObjects: Function, setChosen: Function, markRecommended: Function }} runtime Objetos de la zona.
 * @property {(idOrText: string, options?: object) => void} say PIX dice una frase fija (por clave) o un texto.
 * @property {(choice: object) => void} requestApproval El jugador quiere aprobar: la vista pide el borrador y abre la tarjeta.
 * @property {(signalId: string) => void} reportSignal Se recogió una señal (informa; no aprueba).
 * @property {(input: object, options?: { fresh?: boolean }) => Promise<object>} requestProposals Pide propuestas y devuelve el resultado (las pantallas lo usan; el mundo lo actualiza la aplicación con showProposals).
 * @property {(goalRef: object) => Promise<object>} checkGoal Pasa una meta por el detector (puro, no guarda).
 * @property {(open: boolean) => void} setScreenOpen Congela el mundo mientras un panel del juego está abierto.
 *
 * @typedef {object} ZoneGame Lo que devuelve un juego.
 * @property {(info: { zoneId: string, id: string, kind: string, spec: object }) => void} [onAction] El jugador pulsó acción junto a un objeto.
 * @property {(zoneId: string) => void} [onEnter] El personaje entró en la zona.
 * @property {(name: string, data: object) => void} [onCommand] Orden de la aplicación al mundo (showProposals, proposalsFailed, announceBoss, setChosen…).
 * @property {() => void} [destroy]
 */

/**
 * @returns {{
 *   register: (zoneId: string, factory: (context: ZoneGameContext) => ZoneGame) => void,
 *   has: (zoneId: string) => boolean,
 *   start: (zoneId: string, context: ZoneGameContext) => ZoneGame | null,
 *   get: (zoneId: string) => ZoneGame | null,
 *   action: (info: object) => boolean,
 *   enter: (zoneId: string) => void,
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
    enter(zoneId) {
      try { running.get(zoneId)?.onEnter?.(zoneId); } catch { /* idem */ }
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

// Juego de la zona 4, tiempo (007, T029): balanza de la semana, torre con tres pisos y "otra cantidad". Sin IA.
// Vista del juego: usa solo los callbacks que le da zone-games.js (informan o piden abrir la tarjeta); no importa la
// aplicación ni el dominio (A3). Subir a un piso o escribir horas NO aprueba: aprobar es solo el botón de la tarjeta.
// Los bloques de la balanza viven solo en `time-logic.js` y en la pantalla: nunca llegan a un callback.

import { openBalanceScreen, openTowerScreen, openOwnHoursScreen } from '../../screens/balance.js';
import { createTimeLogic } from './time-logic.js';

/**
 * @param {import('../zone-games.js').ZoneGameContext} ctx
 * @returns {import('../zone-games.js').ZoneGame}
 */
export function createTimeGame(ctx) {
  const { zoneId, container, runtime, say, requestApproval, setScreenOpen } = ctx;
  const data = ctx.content?.rulesData ?? {};
  const screenText = ctx.content?.screen ?? {};
  const logic = createTimeLogic(data, screenText);
  let panel = null;

  // Los tres pisos se pisan: cajas del contenido. Su cartel muestra la rutina al acercarse.
  runtime.addObjects(zoneId, logic.floorSpecs());

  function openPanel(opener) {
    if (panel) return;
    setScreenOpen(true);
    const close = () => { panel = null; setScreenOpen(false); };
    panel = opener(close);
  }

  function onBalance() {
    openPanel((close) => openBalanceScreen({
      container, text: screenText.balance, blockTexts: screenText.blocks, awakeNote: screenText.awakeNote, floorTexts: screenText.floors, logic,
      onResult: ({ floor }) => say(floor === null ? 'timeAvailable.balanceZero' : 'timeAvailable.balanceResult'),
      onShowFloor: (floor) => runtime.markRecommended(zoneId, String(floor)), // pista: solo pone la estrella, no elige
      onClose: close,
    }));
  }

  function chooseFloor(floor) {
    const choice = logic.floorChoice(floor);
    if (!choice) return;
    say(`timeAvailable.floor.${floor}`);
    requestApproval(choice);
  }

  function onTower() {
    openPanel((close) => openTowerScreen({
      container, text: screenText.tower, floors: logic.floors, floorTexts: screenText.floors, createNote: screenText.createNote,
      onChoose: chooseFloor, onClose: close,
    }));
  }

  function onOther() {
    openPanel((close) => openOwnHoursScreen({
      container, text: screenText.ownScreen, errors: screenText.own, nearestNote: screenText.own?.nearestNote, floorTexts: screenText.floors, createNote: screenText.createNote,
      validate: (raw) => logic.ownChoice(raw),
      summaryOf: logic.summaryOf,
      onSubmit: (choice) => requestApproval(choice),
      onClose: close,
    }));
  }

  return {
    onAction(info) {
      if (panel) return;
      switch (info.kind) {
        case 'balance': onBalance(); break;
        case 'tower': onTower(); break;
        case 'floor': chooseFloor(info.spec?.floor); break;
        case 'other': onOther(); break;
        default: break;
      }
    },
    onCommand(name, payload) {
      if (name === 'setChosen' && payload?.zoneId === zoneId) runtime.markRecommended(zoneId, null);
    },
    destroy() {
      logic.clearBlocks();
      panel?.close?.();
    },
  };
}

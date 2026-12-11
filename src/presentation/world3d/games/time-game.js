// Juego de la zona 4, tiempo (007, T029): balanza de la semana, torre con tres pisos y "otra cantidad". Sin IA.
// Vista del juego: usa solo los callbacks que le da zone-games.js (informan o piden abrir la tarjeta); no importa la
// aplicación ni el dominio (A3). Subir a un piso o escribir horas NO aprueba: aprobar es solo el botón de la tarjeta.
// Los bloques de la balanza viven solo en `time-logic.js` y en la pantalla: nunca llegan a un callback.

import { openBalanceScreen, openTowerScreen, openOwnHoursScreen } from '../../screens/balance.js';
import { openWeekScreen } from '../../screens/time-week.js';
import { createTimeLogic, towerSolids, BALCONY } from './time-logic.js';
import { createWeek } from './time-week-logic.js';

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

  // Los tres pisos son balcones redondos que se pisan (D111): objetos del mundo para la acción, el cartel y el aro; el balcón
  // lo dibuja `time-scene.js` (se carga aparte: usa three.js) y su choque son las cajas de `towerSolids`.
  runtime.addObjects(zoneId, logic.floorSpecs());
  const week = createWeek(data.week);
  let scene = null;
  let solids = [];
  let destroyed = false;
  let chosen = null; // piso aprobado (halo), por si la orden llega antes de que el escenario esté listo
  const stage = ctx.stage;
  const top = ctx.layout?.zone?.top;
  if (stage?.scene && typeof top === 'number') {
    solids = towerSolids(top).map((box) => stage.addSolid(box)).filter(Boolean);
    import('../time-scene.js')
      .then(({ buildTimeScene }) => {
        if (destroyed) return;
        scene = buildTimeScene({ scene: stage.scene, top, balconies: logic.balconies(), steps: logic.steps(top), size: BALCONY.size, thickness: BALCONY.thickness });
        scene.setSelected(chosen);
      })
      .catch(() => { /* sin balcones dibujados siguen el choque y los carteles */ });
  }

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

  /** Subido a un balcón: "Probar este piso" abre "Tu semana en directo". Elegir el piso desde ahí pide la tarjeta; nada se aprueba aquí. */
  function onFloor(floor) {
    if (!logic.floorChoice(floor)) return;
    week.start(floor);
    openPanel((close) => openWeekScreen({ container, text: screenText.week, week, onChoose: chooseFloor, onClose: close }));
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
        case 'floor': onFloor(info.spec?.floor); break;
        case 'other': onOther(); break;
        default: break;
      }
    },
    onCommand(name, payload) {
      if (name === 'setChosen' && payload?.zoneId === zoneId) { runtime.markRecommended(zoneId, null); chosen = payload.optionId ?? null; scene?.setSelected(chosen); }
    },
    destroy() {
      destroyed = true;
      scene?.dispose(); scene = null;
      for (const box of solids) stage?.removeSolid(box);
      solids = [];
      logic.clearBlocks();
      panel?.close?.();
    },
  };
}

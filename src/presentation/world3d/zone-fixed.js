// Parte fija de las zonas con juego propio (spec 009, A016). Las zonas 2, 4 y 5 dejan en el mundo, además de lo que declara
// `layout.zoneObjects`, objetos que hoy pone su juego al empezar: los puestos (zona 2), los tres balcones y el cartel de la
// torre (zona 4) y los tableros (zona 5). Aquí se arman SIN empezar a jugar, con las mismas piezas puras que usa el juego
// (`layout.nicheStalls`, `createTimeLogic().floorSpecs()`, `towerSolids`, `createGoalLogic().signSpecs()`), para el modo
// editor del mundo (world-editor.js). El juego sigue montando lo suyo como siempre: este archivo no lo sustituye.

import { createTimeLogic, towerSolids, BALCONY } from './games/time-logic.js';
import { createGoalLogic } from './games/goal-logic.js';
import { addSolid } from './zone-math.js';

/**
 * @param {object} deps
 * @param {{ addObjects: Function, removeObjects: Function }} deps.runtime zone-runtime.js
 * @param {THREE.Scene} deps.scene
 * @param {object[]} deps.boxes Cajas de choque del mundo.
 * @param {typeof import('../../content/world-1/layout.js').WORLD_1_LAYOUT} deps.layout
 * @param {Record<string, object>} deps.playedContent Contenido de las zonas con juego (toPlayedContent) por id.
 * @returns {{ dispose: () => void }}
 */
export function mountFixedZones({ runtime, scene, boxes, layout, playedContent }) {
  let disposed = false;
  let timeScene = null;

  // Zona 2: los nueve puestos, "Otro" y "No sé, recomiéndame". El juego quita antes lo que haya en la zona.
  if (layout.nicheStalls?.length) {
    runtime.removeObjects('niche');
    runtime.addObjects('niche', layout.nicheStalls);
  }

  // Zona 4: tres balcones (objetos con cartel y aro), sus cajas de choque y el dibujo de balcones y escalones.
  const time = playedContent?.timeAvailable;
  const timeZone = layout.zones.find((z) => z.id === 'timeAvailable');
  if (time?.rulesData && timeZone) {
    const logic = createTimeLogic(time.rulesData, time.screen ?? {});
    runtime.addObjects('timeAvailable', logic.floorSpecs());
    for (const box of towerSolids(timeZone.top)) addSolid(boxes, box);
    import('./time-scene.js')
      .then(({ buildTimeScene }) => {
        if (disposed) return;
        timeScene = buildTimeScene({ scene, top: timeZone.top, balconies: logic.balconies(), steps: logic.steps(timeZone.top), size: BALCONY.size, thickness: BALCONY.thickness });
      })
      .catch(() => { /* sin balcones dibujados siguen sus cajas y carteles */ });
  }

  // Zona 5: el tablero "Cómo se juega" y el cartel de la práctica.
  const goal = playedContent?.goal90Days;
  if (goal?.rulesData && goal.screen) runtime.addObjects('goal90Days', createGoalLogic(goal.rulesData, goal.screen).signSpecs());

  return { dispose() { disposed = true; timeScene?.dispose?.(); timeScene = null; } };
}

// Registro de las reglas de las zonas con juego propio (007, ajuste A2).
//
// `ZoneContent.rules` (texto: 'niche', 'audience', 'time', 'goal') se resuelve aquí; el contenido solo
// da el texto y los datos (`rulesData`), nunca importa código de la aplicación. Cada tarea de reglas
// (T015 niche, T021 audience, T027 time, T033 goal) añade su módulo a este registro.
//
// INTERFAZ DE UN MÓDULO DE REGLAS (puro: importa solo `domain/` y esta carpeta; nada de pantalla,
// lienzo, three.js ni IA). `ctx` lo arma `zone-proposals.js` (`zoneContext`):
//
//   ctx = {
//     zone,                 // ZoneContent de la zona
//     rulesData,            // datos fijos del contenido (zone.rulesData o {})
//     pieces,               // { [pieceId]: { content, extras, status } } de las OTRAS piezas aprobadas del mundo
//     proposals,            // elementos vigentes de la zona, con su id p1…, o [] (basedOn al día)
//     input,                // lo del juego con lo que se pidieron las propuestas vigentes, o {}
//     signals,              // ids de los nichos oficiales recogidos
//   }
//
//   prepare(ctx, choice, edits?) → { ok: true, draft: { content, extras, origin, warnings, editable } }
//                                | { ok: false, reason }
//       Arma la pieza a partir de la elección estructurada y valida `edits`. No escribe nada.
//       `extras` solo texto plano; `origin` uno de PIECE_ORIGIN. Si `extras.choiceId` falta, la
//       aplicación lo completa a partir de la elección (A8). Una meta trampa da `trapGoal`.
//   detect?(ctx, goalRef) → { passed, trap, criteria, missing } | null   (solo la zona de la meta)
//   refineProposals?(ctx, items, input) → items   (filtra o completa lo que llegó de la IA; A10)
//   fallbackItems?(ctx, input) → items            (respaldo del contenido cuando no hay IA)

import { NICHE_RULES, nicheList } from './niche-rules.js';
import { AUDIENCE_RULES } from './audience-rules.js';
import { TIME_RULES } from './time-rules.js';
import { GOAL_RULES } from './goal-rules.js';

export { nicheList };

/** Reglas por id de las cuatro zonas con juego propio. */
export const ZONE_RULES = Object.freeze({ niche: NICHE_RULES, audience: AUDIENCE_RULES, time: TIME_RULES, goal: GOAL_RULES });

/** Reglas de una zona, o null si no están registradas. */
export function rulesOf(zone, registry = ZONE_RULES) {
  const rules = registry?.[zone?.rules];
  return rules && typeof rules === 'object' ? rules : null;
}

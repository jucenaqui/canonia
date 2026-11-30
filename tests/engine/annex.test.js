// Ganchos del mundo para la torre de la zona 2 (007, T073; contrato E8 a E10). Lo puro: anexos de zona, qué fallos cuentan,
// copia del cuerpo para el juego, cajas de choque añadidas y quitadas, y el reparto de `onFrame` y `onFall` del registro.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  zoneAt, annexAt, zoneIdAt, bodySnapshot, failurePolicy, fallResolvedByGame, validPlacement, addSolid, removeSolid,
} from '../../src/presentation/world3d/zone-math.js';
import { createZoneGames } from '../../src/presentation/world3d/zone-games.js';
import { WORLD_1_LAYOUT } from '../../src/content/world-1/layout.js';

const ANNEXES = WORLD_1_LAYOUT.zoneAnnexes;
const TOWER = WORLD_1_LAYOUT.nicheTower;

test('un punto sobre la torre cae en el anexo "niche"; en la zona, las salas y el vacío, no', () => {
  assert.equal(annexAt(ANNEXES, TOWER.base.x, TOWER.base.z)?.zoneId, 'niche');
  assert.equal(annexAt(ANNEXES, TOWER.base.x, TOWER.base.z + TOWER.subs.z)?.zoneId, 'niche');
  assert.equal(annexAt(ANNEXES, 26, -23), null, 'el centro de la zona no es el anexo');
  assert.equal(annexAt(ANNEXES, 0, 0), null);
  assert.equal(annexAt(ANNEXES, 26, -36), null, 'el hueco entre la zona y la torre no es de nadie');
  assert.equal(annexAt(undefined, 26, -50), null, 'un layout sin anexos no falla');
  assert.equal(annexAt([], 26, -50), null);
});

test('el id de zona de un punto: la zona si la pisa, el anexo si está en la torre; el hueco, ninguno', () => {
  const zones = WORLD_1_LAYOUT.zones;
  assert.equal(zoneIdAt(zones, ANNEXES, 26, -23), 'niche');
  assert.equal(zoneIdAt(zones, ANNEXES, TOWER.base.x, TOWER.base.z), 'niche');
  assert.equal(zoneIdAt(zones, ANNEXES, 0, -23), 'incomeSource');
  assert.equal(zoneIdAt(zones, ANNEXES, 26, -36), null);
  assert.equal(zoneIdAt(zones, [], TOWER.base.x, TOWER.base.z), null, 'sin anexo, la torre no cuenta');
  // La zona original no cambia: zoneAt sigue sin ver el anexo (las zonas 1, 3, 4 y 5 no cambian).
  assert.equal(zoneAt(zones, TOWER.base.x, TOWER.base.z), null);
  assert.equal(zoneAt(zones, 26, 1)?.id, 'audience');
});

test('pasar de la zona a la torre (y volver) no cambia de zona: no vuelve a saludar', () => {
  const zones = WORLD_1_LAYOUT.zones;
  const trail = [[26, -23], [TOWER.entry.x, TOWER.entry.z], [TOWER.portal.x, TOWER.portal.z], [26, -23]];
  const ids = trail.map(([x, z]) => zoneIdAt(zones, ANNEXES, x, z));
  assert.deepEqual(ids, ['niche', 'niche', 'niche', 'niche']);
});

test('la copia del cuerpo es de solo lectura y solo lleva lo que el juego necesita', () => {
  const body = { x: 1, y: 2, z: 3, vx: 9, vy: -4, vz: 8, onGround: true, safe: { x: 0, y: 0, z: 0 }, tune: { jump: 12 } };
  const copy = bodySnapshot(body);
  assert.deepEqual(copy, { x: 1, y: 2, z: 3, vy: -4, onGround: true });
  assert.equal(Object.isFrozen(copy), true);
  body.x = 50;
  assert.equal(copy.x, 1);
  assert.throws(() => { 'use strict'; copy.x = 7; });
});

test('caída sin recordar en la ayuda ni quitar chispas dentro de la torre; el dron sí quita chispas pero no cuenta para la ayuda (D80)', () => {
  const inTower = { x: TOWER.base.x, y: TOWER.base.top, z: TOWER.base.z };
  const inZone = { x: 26, y: 1, z: -23 };
  const plaza = { x: 0, y: 0, z: 0 };
  assert.equal(fallResolvedByGame(ANNEXES, inTower), true);
  assert.equal(fallResolvedByGame(ANNEXES, inZone), false);
  assert.equal(fallResolvedByGame(ANNEXES, plaza), false);
  // Fuera de la torre todo es como siempre.
  assert.deepEqual(failurePolicy(ANNEXES, plaza, 'fall'), { losesSparks: true, countsForAssist: true });
  assert.deepEqual(failurePolicy(ANNEXES, inZone, 'enemy'), { losesSparks: true, countsForAssist: true });
  assert.deepEqual(failurePolicy(ANNEXES, inZone, 'fall'), { losesSparks: true, countsForAssist: true });
  // En la torre: el dron quita chispas (D49) y la ayuda no lo cuenta.
  assert.deepEqual(failurePolicy(ANNEXES, inTower, 'enemy'), { losesSparks: true, countsForAssist: false });
  // Una caída que el juego no resolvió (la red de seguridad) se trata como siempre, con su coste.
  assert.deepEqual(failurePolicy(ANNEXES, inTower, 'fall'), { losesSparks: true, countsForAssist: true });
});

test('un punto de colocación válido tiene x, y, z finitos; el giro es opcional', () => {
  assert.deepEqual(validPlacement({ x: 1, y: 2, z: 3 }), { x: 1, y: 2, z: 3 });
  assert.deepEqual(validPlacement({ x: 1, y: 2, z: 3, yaw: 0 }), { x: 1, y: 2, z: 3, yaw: 0 });
  assert.deepEqual(validPlacement({ x: 1, y: 2, z: 3, yaw: 'x' }), { x: 1, y: 2, z: 3 }, 'un giro raro se ignora');
  assert.equal(validPlacement(null), null);
  assert.equal(validPlacement({ x: 1, y: NaN, z: 3 }), null);
  assert.equal(validPlacement({ x: 1, y: 2 }), null);
  assert.equal(validPlacement('hola'), null);
});

test('addSolid y removeSolid manejan las cajas de choque del mundo: una sola vez y sin tocar las demás', () => {
  const world = [{ minX: 0, maxX: 1, minY: 0, maxY: 1, minZ: 0, maxZ: 1 }];
  const box = { minX: 5, maxX: 6, minY: 0, maxY: 1, minZ: 5, maxZ: 6 };
  assert.equal(addSolid(world, box), box);
  assert.equal(addSolid(world, box), box, 'no se repite');
  assert.equal(world.length, 2);
  assert.equal(removeSolid(world, box), true);
  assert.equal(removeSolid(world, box), false);
  assert.equal(world.length, 1);
  assert.equal(addSolid(world, { minX: 'x' }), null, 'una caja rota no entra');
  assert.equal(addSolid(world, null), null);
  assert.equal(world.length, 1);
});

test('el registro reparte onFrame al juego de su zona y no deja que un fallo tumbe el mundo', () => {
  const games = createZoneGames();
  const seen = [];
  games.register('niche', () => ({ onFrame: (info) => seen.push(info) }));
  games.register('time', () => ({ onFrame() { throw new Error('x'); } }));
  games.start('niche', {});
  games.start('time', {});
  const info = { dt: 0.016, time: 3, body: { x: 1, y: 2, z: 3, vy: 0, onGround: true }, actionPressed: false };
  assert.equal(games.frame('niche', info), true);
  assert.deepEqual(seen, [info]);
  assert.equal(games.frame('audience', info), false, 'una zona sin juego no hace nada');
  assert.equal(games.frame('time', info), false, 'un juego que falla no cuenta como atendido');
  assert.doesNotThrow(() => games.frame('time', info));
});

test('el registro consulta onFall: devuelve el punto del juego o null, y un punto raro cuenta como "no resuelto"', () => {
  const games = createZoneGames();
  games.register('niche', () => ({ onFall: (body) => (body.y < 0 ? { x: 26, y: 1, z: -40, yaw: 0 } : null) }));
  games.register('time', () => ({ onFall: () => ({ x: NaN, y: 1, z: 2 }) }));
  games.register('goal90Days', () => ({ onFall() { throw new Error('x'); } }));
  games.register('audience', () => ({}));
  for (const id of ['niche', 'time', 'goal90Days', 'audience']) games.start(id, {});
  assert.deepEqual(games.fall('niche', { x: 1, y: -3, z: 2, vy: -5, onGround: false }), { x: 26, y: 1, z: -40, yaw: 0 });
  assert.equal(games.fall('niche', { x: 1, y: 3, z: 2, vy: 0, onGround: true }), null);
  assert.equal(games.fall('time', { y: -3 }), null);
  assert.equal(games.fall('goal90Days', { y: -3 }), null);
  assert.equal(games.fall('audience', { y: -3 }), null, 'un juego sin onFall no resuelve nada');
  assert.equal(games.fall('plaza', { y: -3 }), null);
});

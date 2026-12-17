// T036: dron de spam (spec 006/FR-029; D49): contacto, invulnerabilidad, reaparición y recorrido.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WORLD_1_LAYOUT as L } from '../../src/content/world-1/layout.js';
import {
  ENEMY, patrolPosition, classifyContact, knockbackFrom, createEnemyState, defeatEnemy, tickEnemy,
  createInvulnerability, startInvulnerability, tickInvulnerability, isInvulnerable, resolveEnemyContact,
} from '../../src/presentation/world3d/enemy-math.js';

const enemy = { x: 0, y: 0.4, z: 0 };
const top = enemy.y + ENEMY.HEIGHT;

test('contacto de lado: de pie junto al dron cuenta como empujón', () => {
  assert.equal(classifyContact({ x: 0.5, y: 0.4, z: 0, vy: 0 }, enemy), 'side');
  assert.equal(classifyContact({ x: 0.5, y: 0.6, z: 0, vy: 3 }, enemy), 'side');
});

test('desde arriba: cayéndole encima con los pies a la altura de su techo lo vence', () => {
  assert.equal(classifyContact({ x: 0.1, y: top + 0.05, z: 0, vy: -6 }, enemy), 'stomp');
  assert.equal(classifyContact({ x: 0.3, y: top - 0.2, z: 0, vy: -10 }, enemy), 'stomp');
});

test('con pocos cuadros por segundo, atravesar su techo entre dos cuadros sigue siendo caerle encima', () => {
  assert.equal(classifyContact({ x: 0.1, y: top - 0.6, z: 0, vy: -8 }, enemy), 'side', 'sin cuadro anterior parece de lado');
  assert.equal(classifyContact({ x: 0.1, y: top - 0.6, z: 0, vy: -8 }, enemy, top + 0.3), 'stomp');
});

test('subiendo por encima o lejos no hay contacto', () => {
  assert.equal(classifyContact({ x: 0, y: top + 0.6, z: 0, vy: 4 }, enemy), null);
  assert.equal(classifyContact({ x: 2, y: 0.4, z: 0, vy: 0 }, enemy), null);
  assert.equal(classifyContact({ x: 0, y: -3, z: 0, vy: 0 }, enemy), null);
});

test('si lo toca por el costado cayendo pero bien por debajo del techo, es empujón y no victoria', () => {
  assert.equal(classifyContact({ x: 0.6, y: 0.5, z: 0, vy: -4 }, enemy), 'side');
});

test('el empujón va en sentido contrario al dron y con un saltito', () => {
  const k = knockbackFrom({ x: 1, y: 0.4, z: 0 }, enemy);
  assert.ok(k.vx > 8 && Math.abs(k.vz) < 1e-6 && k.vy === ENEMY.KNOCK_UP);
  const same = knockbackFrom({ x: 0, y: 0.4, z: 0 }, enemy, { dirX: 1, dirZ: 0 });
  assert.ok(Math.hypot(same.vx, same.vz) > 8);
});

test('invulnerabilidad: tras un empujón no hay otro hasta que pasan unos segundos, pero sí se puede vencer', () => {
  const state = createEnemyState();
  const inv = createInvulnerability();
  const side = { x: 0.5, y: 0.4, z: 0, vy: 0 };
  const stomp = { x: 0, y: top, z: 0, vy: -5 };
  assert.equal(resolveEnemyContact({ body: side, enemy, state, invulnerability: inv }), 'side');
  startInvulnerability(inv);
  assert.equal(isInvulnerable(inv), true);
  assert.equal(resolveEnemyContact({ body: side, enemy, state, invulnerability: inv }), null);
  assert.equal(resolveEnemyContact({ body: stomp, enemy, state, invulnerability: inv }), 'stomp');
  tickInvulnerability(inv, ENEMY.INVULNERABLE - 0.1);
  assert.equal(isInvulnerable(inv), true);
  tickInvulnerability(inv, 0.2);
  assert.equal(isInvulnerable(inv), false);
  assert.equal(resolveEnemyContact({ body: side, enemy, state, invulnerability: inv }), 'side');
});

test('vencido, el dron no hace contacto y reaparece al minuto', () => {
  const state = createEnemyState();
  const inv = createInvulnerability();
  defeatEnemy(state);
  assert.equal(state.alive, false);
  assert.equal(resolveEnemyContact({ body: { x: 0.5, y: 0.4, z: 0, vy: 0 }, enemy, state, invulnerability: inv }), null);
  assert.equal(ENEMY.RESPAWN, 60);
  let came = false;
  for (let i = 0; i < 590; i++) came = tickEnemy(state, 0.1) || came;
  assert.equal(state.alive, false, 'todavía no pasó el minuto');
  assert.equal(came, false);
  assert.equal(tickEnemy(state, 1), true);
  assert.equal(state.alive, true);
  assert.equal(tickEnemy(state, 1), false, 'solo avisa en el cuadro en que reaparece');
});

test('el recorrido es de ida y vuelta, con pausas en los extremos', () => {
  const path = [{ x: 0, z: 0 }, { x: 0, z: 10 }];
  assert.equal(patrolPosition(path, 2, 0).z, 0);
  assert.equal(patrolPosition(path, 2, 2.5).z, 5);
  assert.equal(patrolPosition(path, 2, 2.5).dirZ, 1);
  assert.equal(patrolPosition(path, 2, 5.3, 1).z, 10, 'pausa en el extremo');
  const back = patrolPosition(path, 2, 5 + 1 + 2.5, 1);
  assert.equal(back.z, 5);
  assert.equal(back.dirZ, -1);
  assert.equal(patrolPosition(path, 2, 2 * (5 + 1) + 2.5, 1).z, 5, 'se repite');
});

test('el dron de la plaza queda lejos del camino obligatorio y dentro de la sala', () => {
  const spec = L.enemies[0];
  assert.equal(spec.model, 'spam');
  assert.equal(spec.respawnSeconds, 60);
  for (let t = 0; t < 60; t += 0.25) {
    const p = patrolPosition(spec.path, spec.speed, t, spec.pause);
    assert.ok(Math.hypot(p.x, p.z) < L.plaza.radius - 1, 'sale de la sala');
    assert.ok(Math.abs(p.x) - ENEMY.RADIUS >= 3, `a ${Math.abs(p.x).toFixed(1)} m del eje central`);
    assert.ok(Math.hypot(p.x - L.reactor.x, p.z - L.reactor.z) > L.reactor.size / 2 + 1, 'sobre el reactor');
  }
});

test('el dron pasea al azar por toda su plataforma, con giros suaves y sin salirse (D83)', async () => {
  const { createWander, stepWander, seedFrom, WANDER } = await import('../../src/presentation/world3d/enemy-math.js');
  for (const spec of L.enemies) {
    assert.ok(spec.area, `${spec.id} tiene área de paseo`);
    const w = createWander({ area: spec.area, start: spec.path[0], seed: seedFrom(spec.id), pause: spec.pause });
    let minX = Infinity; let maxX = -Infinity; let minZ = Infinity; let maxZ = -Infinity; let prev = null; let maxTurn = 0;
    for (let t = 0; t < 600; t += 1 / 60) {
      const p = stepWander(w, 1 / 60, spec.speed);
      assert.ok(p.x >= spec.area.x0 - 1e-9 && p.x <= spec.area.x1 + 1e-9 && p.z >= spec.area.z0 - 1e-9 && p.z <= spec.area.z1 + 1e-9, 'sale del borde');
      minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z);
      if (prev) { const d = Math.abs(Math.atan2(p.dirX * prev.dirZ - p.dirZ * prev.dirX, p.dirX * prev.dirX + p.dirZ * prev.dirZ)); maxTurn = Math.max(maxTurn, d); }
      prev = p;
    }
    assert.ok(maxTurn <= WANDER.TURN_RATE / 60 + 1e-6, 'gira de golpe');
    assert.ok(maxX - minX > (spec.area.x1 - spec.area.x0) * 0.5 && maxZ - minZ > (spec.area.z1 - spec.area.z0) * 0.5, `${spec.id} recorre la plataforma, no una línea`);
  }
  // El mismo dron pasea igual (semilla estable) y no depende de cuántos cuadros se dibujen.
  const a = createWander({ area: L.enemies[1].area, seed: 7 }); const b = createWander({ area: L.enemies[1].area, seed: 7 });
  for (let i = 0; i < 300; i++) stepWander(a, 1 / 60, 2.1);
  for (let i = 0; i < 150; i++) stepWander(b, 1 / 30, 2.1);
  assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 1.5);
});

test('el paseo redondo cubre toda la plaza, cruza el eje de los puentes y no sale del disco (D83)', async () => {
  const { createWander, stepWander, seedFrom } = await import('../../src/presentation/world3d/enemy-math.js');
  const spec = L.enemies[0];
  const area = spec.area;
  assert.equal(area.round, true);
  assert.ok(area.x1 > 3.5 && area.x0 < -3.5, 'ya no se limita a la mitad oeste');
  const w = createWander({ area, start: spec.path[0], seed: seedFrom(spec.id), pause: spec.pause });
  const cx = (area.x0 + area.x1) / 2; const cz = (area.z0 + area.z1) / 2; const rx = (area.x1 - area.x0) / 2; const rz = (area.z1 - area.z0) / 2;
  let east = false; let west = false; let north = false; let south = false;
  for (let t = 0; t < 1200; t += 1 / 60) {
    const p = stepWander(w, 1 / 60, spec.speed);
    assert.ok(Math.hypot((p.x - cx) / rx, (p.z - cz) / rz) <= 1 + 1e-9, 'sale del disco');
    if (p.x > 2) east = true; if (p.x < -2) west = true; if (p.z > 2) south = true; if (p.z < -2) north = true;
  }
  assert.ok(east && west && north && south, 'recorre toda la plaza');
  assert.ok(Math.hypot(rx, rz) > 0 && area.x1 - 0 < L.plaza.radius, 'cabe en la plaza');
  assert.equal(typeof L.plazaWalkArea.round, 'boolean');
  assert.ok(L.plazaWalkArea.x1 < L.plaza.radius);
});

test('una persona de una plataforma redonda pasea por todo el piso sin salirse', async () => {
  const { createWander, stepWander } = await import('../../src/presentation/world3d/enemy-math.js');
  const area = { x0: 18, x1: 30, z0: -10, z1: 2, round: true };
  const w = createWander({ area, start: { x: 40, z: 40 }, seed: 3, pause: 1 }); // el inicio se recorta al disco
  const dist = () => Math.hypot((w.x - 24) / 6, (w.z + 4) / 6);
  assert.ok(dist() <= 1 + 1e-9);
  let minX = Infinity; let maxX = -Infinity;
  for (let t = 0; t < 600; t += 1 / 60) { const p = stepWander(w, 1 / 60, 1.3); assert.ok(dist() <= 1 + 1e-9); minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); }
  assert.ok(maxX - minX > 8);
});

test('D146: más drones y más rápidos, sin salirse de su plataforma ni pisar el punto de reaparición del jefe', async () => {
  const { DRONE } = await import('../../src/content/world-1/layout.js');
  // Antes: 2,1 m/s y 2 drones. Ahora: +25 % a +35 % de velocidad y un dron más en cada sitio.
  assert.ok(DRONE.SPEED / 2.1 >= 1.25 && DRONE.SPEED / 2.1 <= 1.35, 'la subida de velocidad es moderada');
  assert.ok(DRONE.FIGHT_SPEED > DRONE.SPEED && DRONE.FIGHT_SPEED < 6.2 * 0.6, 'en la pelea van más rápido, pero se pueden esquivar');
  assert.equal(L.enemies.length, 12, 'plaza, piso base y las otras cuatro zonas: dos drones en cada una (D148)');
  for (const spec of L.enemies) assert.equal(spec.speed, DRONE.SPEED);
  assert.equal(L.bossFightDrones.length, 2);
  for (const spec of L.bossFightDrones) {
    assert.equal(spec.speed, DRONE.FIGHT_SPEED);
    assert.ok(spec.area.round && Math.hypot(spec.path[0].x, spec.path[0].z) < L.plaza.radius - 1, 'nace dentro de la plaza');
    assert.ok(Math.hypot(spec.path[0].x - 0, spec.path[0].z - 6) > 4, 'nace lejos del punto de reaparición');
  }
  assert.equal(new Set([...L.enemies, ...L.bossFightDrones].map((e) => e.id)).size, 14, 'ids únicos');
});

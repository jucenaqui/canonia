// T026 (007), parte de aplicación: reglas de la zona 4 (tiempo). Pisos 2/5/10, "otra cantidad" con el piso más cercano,
// pieza con hoursPerWeek, floor y routine, y que la zona no llama a la IA ni guarda nada de la balanza (SC-006).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIME_ZONE as TIME_CONTENT } from '../../src/content/world-1/zone-time.js';
import { WORLD_1_ZONE_CONTENT } from '../../src/content/world-1/zones.js';
import { TIME_RULES, nearestFloor, floorForFreeHours, readOwnHours } from '../../src/application/zones/time-rules.js';
import { ZONE_RULES, rulesOf } from '../../src/application/zones/index.js';
import { setupPlayed, spyAi, PLAYED_CONTENT, commandsNamed, approveDirect } from '../fixtures/played-fixture.js';
import { WORLD3D_COMMANDS } from '../../src/application/events.js';

const rulesData = TIME_CONTENT.rulesData;
const ctx = { rulesData };
const content = { ...PLAYED_CONTENT, timeAvailable: WORLD_1_ZONE_CONTENT.timeAvailable };
const rules = { time: TIME_RULES };
const prepare = (choice, edits) => TIME_RULES.prepare(ctx, choice, edits);

test('la zona 4 está registrada en ZONE_RULES con el id "time" y no pide propuestas', () => {
  assert.equal(rulesOf({ rules: 'time' }, ZONE_RULES), TIME_RULES);
  assert.equal(WORLD_1_ZONE_CONTENT.timeAvailable.rules, 'time');
  assert.equal(WORLD_1_ZONE_CONTENT.timeAvailable.proposalKind, null);
});

// --- Balanza: el piso señalado (pista) ---

test('la balanza señala el piso más alto que no supera las horas libres; con cero o menos, ninguno', () => {
  const pick = (free) => floorForFreeHours(rulesData, free);
  assert.deepEqual([0, -1, -40, NaN, undefined, '5'].map(pick), [null, null, null, null, null, null]);
  assert.deepEqual([1, 4, 4.9].map(pick), [2, 2, 2]);
  assert.deepEqual([5, 9, 9.9].map(pick), [5, 5, 5]);
  assert.deepEqual([10, 11, 40, 112].map(pick), [10, 10, 10, 10]); // más de 10 horas libres: el piso más alto
  assert.equal(TIME_RULES.floorForFreeHours(ctx, 6), 5);
});

// --- Otra cantidad ---

test('el piso más cercano: menos de 3,5 → 2; de 3,5 a menos de 7,5 → 5; si no → 10', () => {
  const near = (hours) => nearestFloor(rulesData, hours);
  assert.deepEqual([1, 2, 3, 3.4].map(near), [2, 2, 2, 2]);
  assert.deepEqual([3.5, 4, 7, 7.4].map(near), [5, 5, 5, 5]);
  assert.deepEqual([7.5, 8, 10, 40].map(near), [10, 10, 10, 10]);
  assert.deepEqual([0, -3, NaN, '4', null].map(near), [null, null, null, null, null]);
  assert.equal(TIME_RULES.nearestFloor(ctx, 4), 5);
});

test('otra cantidad: entero de 1 a 40; fuera de rango o no entero se rechaza', () => {
  assert.deepEqual(readOwnHours(rulesData, 8), { ok: true, hours: 8 });
  assert.deepEqual(readOwnHours(rulesData, ' 12 '), { ok: true, hours: 12 });
  assert.deepEqual([readOwnHours(rulesData, 1).ok, readOwnHours(rulesData, 40).ok], [true, true]);
  for (const bad of [0, -2, 41, 100, 2.5, '0', '41', 'abc', '3.5', '']) assert.equal(readOwnHours(rulesData, bad).reason, 'hoursOutOfRange', String(bad));
  assert.equal(readOwnHours(rulesData, undefined).reason, 'invalidChoice');
});

// --- Pieza ---

test('un piso arma la pieza con hoursPerWeek, floor, weeklyPosts y routine del contenido; origen catálogo', () => {
  for (const { floor, weeklyPosts, routine } of rulesData.floors) {
    const r = prepare({ type: 'floor', floor });
    assert.equal(r.ok, true);
    assert.equal(r.draft.content, `${floor} horas a la semana`);
    assert.deepEqual(r.draft.extras, { hoursPerWeek: String(floor), floor: String(floor), weeklyPosts: String(weeklyPosts), routine, choiceId: String(floor) });
    assert.equal(r.draft.origin, 'catalog');
    assert.deepEqual([r.draft.warnings, r.draft.editable], [[], []]);
  }
  assert.deepEqual(rulesData.floors.map((f) => f.weeklyPosts), [2, 3, 5]);
});

test('otra cantidad guarda las horas escritas y la rutina del piso más cercano; origen jugador', () => {
  const eight = prepare({ type: 'own', hoursPerWeek: 8 });
  assert.equal(eight.draft.content, '8 horas a la semana');
  assert.deepEqual([eight.draft.extras.hoursPerWeek, eight.draft.extras.floor, eight.draft.extras.weeklyPosts, eight.draft.extras.choiceId], ['8', '10', '5', 'own']);
  assert.equal(eight.draft.extras.routine, rulesData.floors.find((f) => f.floor === 10).routine);
  assert.equal(eight.draft.origin, 'player');
  assert.equal(prepare({ type: 'own', hoursPerWeek: 4 }).draft.extras.floor, '5');
  assert.equal(prepare({ type: 'own', hoursPerWeek: 3 }).draft.extras.floor, '2');
  assert.equal(prepare({ type: 'own', hoursPerWeek: 1 }).draft.content, '1 hora a la semana');
  assert.equal(prepare({ type: 'own', hoursPerWeek: '6' }).draft.extras.hoursPerWeek, '6');
});

test('elecciones y ediciones inválidas se rechazan; nada extra de la elección se cuela en la pieza', () => {
  assert.equal(prepare(null).reason, 'invalidChoice');
  assert.equal(prepare({ type: 'weird' }).reason, 'invalidChoice');
  assert.equal(prepare({ type: 'floor', floor: 3 }).reason, 'invalidChoice');
  assert.equal(prepare({ type: 'floor', floor: '5' }).reason, 'invalidChoice');
  assert.equal(prepare({ type: 'own', hoursPerWeek: 0 }).reason, 'hoursOutOfRange');
  assert.equal(prepare({ type: 'own', hoursPerWeek: 41 }).reason, 'hoursOutOfRange');
  assert.equal(prepare({ type: 'floor', floor: 5 }, { hoursPerWeek: 9 }).reason, 'invalidEdit');
  assert.equal(prepare({ type: 'floor', floor: 5 }, {}).ok, true);
  // Aunque alguien meta los bloques en la elección a mano, no llegan a la pieza.
  const sneaky = prepare({ type: 'floor', floor: 2, blocks: { work: 47 }, free: 9 });
  assert.equal(JSON.stringify(sneaky.draft).includes('work'), false);
  assert.deepEqual(Object.keys(sneaky.draft.extras), ['hoursPerWeek', 'floor', 'weeklyPosts', 'routine', 'choiceId']);
});

// --- Flujo completo: sin IA, aprobar abre el puente a la zona 5 ---

test('aprobar un piso guarda la pieza, enciende la zona, abre el puente a la meta, no suma chispas y no llama a la IA', async () => {
  const { ai, calls } = spyAi();
  const { session, zoneFlow, commands } = setupPlayed({ ai, zoneContent: content, rules });
  approveDirect(session, ['audience']);
  assert.equal((await zoneFlow.prepareApproval('timeAvailable', { type: 'floor', floor: 5 })).ok, true);
  assert.equal(session.inventory.get('timeAvailable').status, 'pending');
  const approved = await zoneFlow.approveZoneChoice('timeAvailable', { choice: { type: 'floor', floor: 5 } });
  assert.equal(approved.ok, true);
  const piece = session.inventory.get('timeAvailable');
  assert.deepEqual([piece.status, piece.content, piece.origin], ['approved', '5 horas a la semana', 'catalog']);
  assert.deepEqual([piece.extras.hoursPerWeek, piece.extras.floor, piece.extras.choiceId], ['5', '5', '5']);
  assert.ok(commandsNamed(commands, WORLD3D_COMMANDS.OPEN_BRIDGE).some((d) => d.zoneId === 'goal90Days'));
  assert.ok(commandsNamed(commands, WORLD3D_COMMANDS.SET_CHOSEN).some((d) => d.zoneId === 'timeAvailable' && d.optionId === '5'));
  assert.ok(commandsNamed(commands, WORLD3D_COMMANDS.LIGHT_ZONE).some((d) => d.zoneId === 'timeAvailable'));
  assert.equal(session.world3d.sparks, 0);
  assert.equal(calls.length, 0);
});

test('cambiar el tiempo por otra cantidad deja por revisar a la meta', async () => {
  const { session, zoneFlow } = setupPlayed({ zoneContent: content, rules });
  assert.equal((await zoneFlow.approveZoneChoice('timeAvailable', { choice: { type: 'floor', floor: 2 } })).ok, true);
  approveDirect(session, ['goal90Days']);
  const changed = await zoneFlow.changeZoneChoice('timeAvailable', { choice: { type: 'own', hoursPerWeek: 8 } });
  assert.equal(changed.ok, true);
  assert.ok(changed.markedForReview.includes('goal90Days'));
  assert.equal(session.inventory.get('timeAvailable').extras.floor, '10');
});

// --- Privacidad (SC-006) ---

test('lo guardado de la zona 4 no tiene bloques ni horas libres, y no sale ninguna petición a la IA', async () => {
  const { ai, calls } = spyAi();
  const { session, zoneFlow, store } = setupPlayed({ ai, zoneContent: content, rules });
  const choice = { type: 'floor', floor: 2, blocks: { work: 47, family: 13 }, freeHours: 52 };
  assert.equal((await zoneFlow.approveZoneChoice('timeAvailable', { choice })).ok, true);
  const saved = JSON.stringify(session.toSavedGame()) + JSON.stringify(await store.load());
  for (const key of ['blocks', 'freeHours', 'work', 'family']) assert.equal(saved.includes(`"${key}"`), false, key);
  assert.equal(calls.length, 0);
});

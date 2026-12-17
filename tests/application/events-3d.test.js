// T006: eventos del mundo 3D (specs/006-motor-3d/contracts/eventos-3d.md).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createEventBus, WORLD3D_EVENTS, WORLD3D_COMMANDS, ENGINE_EVENTS, APP_COMMANDS, chosenForApprovalData } from '../../src/application/events.js';

test('el contrato del mundo 3D tiene exactamente sus eventos y comandos', () => {
  // `signalCollected` era del juego viejo de la zona 2 y se retira (T065): aquí no se exige ni se prohíbe.
  assert.deepEqual(Object.values(WORLD3D_EVENTS).filter((name) => name !== 'signalCollected').sort(), [
    'bossDefeated', 'bossHit', 'bossPresented', 'chosenForApproval', 'levelPaused', 'levelResumed',
    'minigameFinished', 'optionInspected', 'playerFailed', 'recommendationAsked', 'sparkCollected', 'zoneEntered',
  ]);
  assert.deepEqual(Object.values(WORLD3D_COMMANDS).sort(), [
    'announceBoss', 'bossRewarded', 'denyBoss', 'lightZone', 'markRecommended', 'offerBossReturn', 'openBridge',
    'proposalsFailed', 'say', 'setChosen', 'showBoss', 'showProposals', 'worldClosed',
  ]);
});

test('ningún evento del mundo 3D es una orden de aprobar, reabrir o descartar', () => {
  // `chosenForApproval` solo abre la tarjeta: el nombre empieza por "chosen", no es una orden.
  for (const name of Object.values(WORLD3D_EVENTS)) assert.doesNotMatch(name, /^(approve|reopen|discard|setPiece)/i);
});

test('la pausa es el mismo evento en el motor 2D y en el mundo 3D', () => {
  assert.equal(WORLD3D_EVENTS.LEVEL_PAUSED, ENGINE_EVENTS.LEVEL_PAUSED);
  assert.equal(WORLD3D_EVENTS.LEVEL_RESUMED, ENGINE_EVENTS.LEVEL_RESUMED);
});

test('el bus acepta los eventos del mundo 3D y entrega sus datos', () => {
  const bus = createEventBus();
  const seen = [];
  bus.on(WORLD3D_EVENTS.MINIGAME_FINISHED, (data) => seen.push(data));
  bus.emit(WORLD3D_EVENTS.MINIGAME_FINISHED, { zoneId: 'incomeSource', optionId: 'ugc', lessonId: 'ugc-1', trustDelta: 0 });
  bus.emit(WORLD3D_COMMANDS.OPEN_BRIDGE, { zoneId: 'niche' });
  assert.deepEqual(seen, [{ zoneId: 'incomeSource', optionId: 'ugc', lessonId: 'ugc-1', trustDelta: 0 }]);
  assert.throws(() => bus.emit('approvePiece', {}));
});

// --- Zonas con juego propio (007, T003) ---

test('showProposals, proposalsFailed y announceBoss existen y el bus los entrega', () => {
  const bus = createEventBus();
  const seen = [];
  bus.on('showProposals', (d) => seen.push(d));
  for (const name of ['showProposals', 'proposalsFailed', 'announceBoss']) bus.emit(name, { zoneId: 'niche' });
  assert.deepEqual(seen, [{ zoneId: 'niche' }]);
  assert.equal(WORLD3D_COMMANDS.SHOW_PROPOSALS, 'showProposals');
  assert.equal(WORLD3D_COMMANDS.PROPOSALS_FAILED, 'proposalsFailed');
  assert.equal(WORLD3D_COMMANDS.ANNOUNCE_BOSS, 'announceBoss');
});

test('proposalsRequested y goalChecked no son eventos (ajuste A5)', () => {
  const bus = createEventBus();
  assert.throws(() => bus.emit('proposalsRequested', {}));
  assert.throws(() => bus.emit('goalChecked', {}));
});

test('chosenForApprovalData acepta exactamente una de optionId, ownText o choice', () => {
  assert.deepEqual(chosenForApprovalData('niche', { choice: { type: 'path', proposalId: 'p1' } }), { zoneId: 'niche', choice: { type: 'path', proposalId: 'p1' } });
  assert.deepEqual(chosenForApprovalData('z', { optionId: 'a' }), { zoneId: 'z', optionId: 'a' });
  assert.deepEqual(chosenForApprovalData('z', { ownText: 'x' }), { zoneId: 'z', ownText: 'x' });
  for (const bad of [
    { optionId: 'a', choice: { type: 'current' } }, { ownText: 'x', choice: { type: 'current' } },
    { choice: {} }, { choice: { type: 5 } }, { choice: 'path' }, { choice: null }, {}, null,
  ]) assert.equal(chosenForApprovalData('z', bad), null, JSON.stringify(bad));
  assert.equal(chosenForApprovalData('', { choice: { type: 'current' } }), null);
});

// --- Jefe del Mundo 1 (010, T004): contracts/jefe.md ---

test('bossHit y bossPresented existen; bossDefeated, denyBoss y worldClosed se reutilizan por valor', () => {
  assert.equal(WORLD3D_EVENTS.BOSS_HIT, 'bossHit');
  assert.equal(WORLD3D_EVENTS.BOSS_PRESENTED, 'bossPresented');
  assert.equal(WORLD3D_EVENTS.BOSS_DEFEATED, ENGINE_EVENTS.BOSS_DEFEATED);
  assert.equal(WORLD3D_COMMANDS.DENY_BOSS, APP_COMMANDS.DENY_BOSS);
  assert.equal(WORLD3D_COMMANDS.WORLD_CLOSED, APP_COMMANDS.WORLD_CLOSED);
  assert.equal(WORLD3D_COMMANDS.BOSS_REWARDED, 'bossRewarded');
  assert.equal(WORLD3D_COMMANDS.OFFER_BOSS_RETURN, 'offerBossReturn');
});

test('el bus entrega los eventos y las órdenes del jefe', () => {
  const bus = createEventBus();
  const seen = [];
  for (const name of ['bossHit', 'bossPresented', 'bossDefeated', 'denyBoss', 'worldClosed', 'bossRewarded', 'offerBossReturn']) {
    bus.on(name, (d) => seen.push([name, d]));
    bus.emit(name, { worldId: 'world-1' });
  }
  assert.equal(seen.length, 7);
});

test('ninguna orden ni evento del jefe es de aprobar, reabrir o descartar', () => {
  for (const name of [...Object.values(WORLD3D_EVENTS), ...Object.values(WORLD3D_COMMANDS)]) {
    assert.doesNotMatch(name, /^(approve|reopen|discard|setPiece)/i);
  }
});

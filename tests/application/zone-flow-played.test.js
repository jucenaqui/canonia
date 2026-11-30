// T007 (007): flujo de las zonas con juego propio (`zoneKind: 'played'`): ninguna acción de juego
// aprueba (SC-003), el borrador no escribe nada y solo "Aprobar" fija la pieza (FR-005, FR-044, FR-045).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setupPlayed, approveDirect, commandsNamed, PATH_ITEMS } from '../fixtures/played-fixture.js';
import { createDemoAiAdapter } from '../../src/adapters/ai/demo-ai-adapter.js';
import { WORLD3D_EVENTS, WORLD3D_COMMANDS } from '../../src/application/events.js';
import { PIECE_STATUS } from '../../src/domain/piece.js';

const statusOf = (session, id) => session.inventory.get(id).status;
const snapshot = (session) => JSON.stringify({ inventory: session.inventory.toData(), gates: [...session.gates.values()].map((g) => g.toData()) });
const tick = () => new Promise((resolve) => setTimeout(resolve, 20));

/** Deja la zona del nicho con caminos mostrados y la fuente de ingreso aprobada. */
const pathsAi = () => {
  const demo = createDemoAiAdapter();
  return { ...demo, proposeZoneItems: (request, opts) => (request.kind === 'nichePaths' ? Promise.resolve({ ok: true, items: PATH_ITEMS.map((i) => ({ ...i })) }) : demo.proposeZoneItems(request, opts)) };
};

async function withPaths(options = {}) {
  const setup = setupPlayed({ ai: pathsAi(), ...options });
  approveDirect(setup.session, ['incomeSource']);
  const shown = await setup.proposals.requestProposals('niche', {});
  assert.equal(shown.ok, true);
  return { ...setup, items: shown.items };
}

// --- Ninguna acción de juego aprueba (SC-003) ---

test('ningún evento de juego aprueba, cambia ni resuelve (SC-003)', async () => {
  const { session, events, items } = await withPaths();
  const before = snapshot(session);
  events.emit(WORLD3D_EVENTS.ZONE_ENTERED, { zoneId: 'niche' });
  events.emit(WORLD3D_EVENTS.SIGNAL_COLLECTED, { zoneId: 'niche', signalId: 'cooking' });
  events.emit(WORLD3D_EVENTS.CHOSEN_FOR_APPROVAL, { zoneId: 'niche', choice: { type: 'path', proposalId: items[0].id } });
  events.emit(WORLD3D_EVENTS.CHOSEN_FOR_APPROVAL, { zoneId: 'audience', choice: { type: 'capsule', primaryId: 'p1' } });
  events.emit(WORLD3D_EVENTS.CHOSEN_FOR_APPROVAL, { zoneId: 'timeAvailable', choice: { type: 'floor', floor: 5 } });
  events.emit(WORLD3D_EVENTS.CHOSEN_FOR_APPROVAL, { zoneId: 'goal90Days', choice: { type: 'proposal', proposalId: 'p1' } });
  events.emit(WORLD3D_EVENTS.SPARK_COLLECTED, {});
  await tick();
  assert.equal(snapshot(session), before);
  assert.equal(statusOf(session, 'niche'), 'pending');
  assert.equal(session.gates.get('niche').status, 'unresolved');
});

test('recoger una señal la anota y no suma chispas ni aprueba (D71)', async () => {
  const { zoneFlow, session } = setupPlayed();
  const result = await zoneFlow.collectSignal('cooking');
  assert.deepEqual(result, { ok: true, signals: ['cooking'], duplicate: false });
  assert.deepEqual(await zoneFlow.collectSignal('cooking'), { ok: true, signals: ['cooking'], duplicate: true });
  assert.deepEqual(await zoneFlow.collectSignal('travel'), { ok: true, signals: ['cooking', 'travel'], duplicate: false });
  assert.deepEqual(await zoneFlow.collectSignal('ghost'), { ok: false, reason: 'unknownSignal' });
  for (const bad of [null, undefined, 5, '', {}]) assert.equal((await zoneFlow.collectSignal(bad)).ok, false);
  assert.equal(session.world3d.sparks, 0);
  assert.equal(statusOf(session, 'niche'), 'pending');
});

test('el evento signalCollected llama a collectSignal y se guarda', async () => {
  const { events, session, store } = setupPlayed();
  events.emit(WORLD3D_EVENTS.SIGNAL_COLLECTED, { zoneId: 'niche', signalId: 'travel' });
  await tick();
  assert.deepEqual(session.world3d.signals, ['travel']);
  assert.deepEqual((await store.load()).world3d.signals, ['travel']);
});

// --- prepareApproval ---

test('prepareApproval arma el borrador y no escribe en el inventario ni en la partida', async () => {
  const { zoneFlow, session, items, store } = await withPaths();
  const before = snapshot(session);
  const saved = JSON.stringify(await store.load());
  const result = zoneFlow.prepareApproval('niche', { type: 'path', proposalId: items[0].id });
  assert.equal(result.ok, true);
  assert.deepEqual(Object.keys(result.draft).sort(), ['content', 'editable', 'extras', 'origin', 'warnings']);
  assert.equal(result.draft.content, 'Cocina > Rápida > Para estudiantes');
  assert.equal(snapshot(session), before);
  assert.equal(JSON.stringify(await store.load()), saved);
});

test('prepareApproval devuelve la razón de las reglas: propuesta desconocida, elección inválida, zona o forma mala', async () => {
  const { zoneFlow } = await withPaths();
  assert.equal(zoneFlow.prepareApproval('niche', { type: 'path', proposalId: 'p9' }).reason, 'unknownProposal');
  assert.equal(zoneFlow.prepareApproval('niche', { type: 'nada' }).reason, 'invalidChoice');
  for (const bad of [null, undefined, 'path', [], { type: 5 }, {}]) assert.equal(zoneFlow.prepareApproval('niche', bad).reason, 'invalidChoice', JSON.stringify(bad));
  assert.equal(zoneFlow.prepareApproval('nope', { type: 'current' }).reason, 'unknownZone');
  assert.equal(zoneFlow.prepareApproval('audience', { type: 'capsule' }).reason, 'noPrimary');
});

test('prepareApproval en una zona de catálogo da notCatalog', () => {
  const { zoneFlow } = setupPlayed();
  assert.deepEqual(zoneFlow.prepareApproval('incomeSource', { type: 'path' }), { ok: false, reason: 'notCatalog' });
});

test('una zona played sin reglas registradas no se puede aprobar: noRules', async () => {
  const { zoneFlow } = setupPlayed({ rules: {} });
  assert.equal(zoneFlow.prepareApproval('niche', { type: 'current' }).reason, 'nothingToConfirm');
  assert.equal(zoneFlow.prepareApproval('niche', { type: 'path', proposalId: 'p1' }).reason, 'noRules');
});

// --- Aprobar ---

test('aprobar con { choice } vuelve a armar la pieza, la fija, enciende la zona y abre el puente', async () => {
  const { zoneFlow, session, items, commands, store } = await withPaths();
  const result = await zoneFlow.approveZoneChoice('niche', { choice: { type: 'path', proposalId: items[1].id } });
  assert.equal(result.ok, true);
  const piece = session.inventory.get('niche');
  assert.equal(piece.status, PIECE_STATUS.APPROVED);
  assert.equal(piece.content, 'Cocina > Sana > Para oficinistas');
  assert.equal(piece.origin, 'ai');
  assert.equal(piece.extras.choiceId, 'p2');
  assert.equal(piece.extras.publicLabel, 'Cocina de oficina');
  assert.equal(session.gates.get('niche').status, 'resolved');
  assert.deepEqual(commandsNamed(commands, WORLD3D_COMMANDS.LIGHT_ZONE), [{ zoneId: 'niche' }]);
  assert.deepEqual(commandsNamed(commands, WORLD3D_COMMANDS.SET_CHOSEN), [{ zoneId: 'niche', optionId: 'p2' }]);
  assert.deepEqual(commandsNamed(commands, WORLD3D_COMMANDS.OPEN_BRIDGE), [{ zoneId: 'audience' }]);
  assert.equal(commandsNamed(commands, WORLD3D_COMMANDS.ANNOUNCE_BOSS).length, 0);
  assert.equal((await store.load()).inventory.find((p) => p.id === 'niche').content, piece.content);
});

test('la aprobación no recibe el borrador: lo que la vista añada a mano no se guarda (A4)', async () => {
  const { zoneFlow, session, items } = await withPaths();
  const result = await zoneFlow.approveZoneChoice('niche', {
    choice: { type: 'path', proposalId: items[0].id },
    draft: { content: 'Texto inventado por la vista', extras: { x: 'y' }, origin: 'player' },
    content: 'otro', extras: { z: 'w' }, origin: 'player',
  });
  assert.equal(result.ok, true);
  const piece = session.inventory.get('niche');
  assert.equal(piece.content, 'Cocina > Rápida > Para estudiantes');
  assert.equal(piece.extras.x, undefined);
  assert.equal(piece.extras.z, undefined);
  assert.equal(piece.origin, 'ai');
});

test('las ediciones permitidas se aplican y validan; el origen lo decide la regla', async () => {
  const { zoneFlow, session, items } = await withPaths();
  const result = await zoneFlow.approveZoneChoice('niche', { choice: { type: 'path', proposalId: items[0].id }, edits: { publicLabel: 'Cocina para estudiantes' } });
  assert.equal(result.ok, true);
  assert.equal(session.inventory.get('niche').extras.publicLabel, 'Cocina para estudiantes');
  assert.equal(session.inventory.get('niche').origin, 'aiEdited');
});

test('ediciones inválidas o no permitidas se rechazan sin tocar nada', async () => {
  const { zoneFlow, session, items } = await withPaths();
  const before = snapshot(session);
  for (const edits of [{ publicLabel: 'x' }, { publicLabel: 'y'.repeat(41) }, { origin: 'player' }, { hack: 'z' }]) {
    assert.equal((await zoneFlow.approveZoneChoice('niche', { choice: { type: 'path', proposalId: items[0].id }, edits })).ok, false, JSON.stringify(edits));
  }
  assert.equal(snapshot(session), before);
});

test('una propuesta desconocida o una elección mal formada no aprueban nada', async () => {
  const { zoneFlow, session } = await withPaths();
  const before = snapshot(session);
  for (const input of [{ choice: { type: 'path', proposalId: 'p9' } }, { choice: null }, {}, null, undefined, { choice: { type: 'x' } }]) {
    assert.equal((await zoneFlow.approveZoneChoice('niche', input)).ok, false, JSON.stringify(input));
  }
  assert.equal(snapshot(session), before);
});

test('las propuestas caducadas (basedOn cambió) ya no sirven para aprobar', async () => {
  const { zoneFlow, session, items } = await withPaths();
  session.inventory.approve('incomeSource', { content: 'Marketing de afiliados', origin: 'catalog', now: '2026-11-18T00:00:00.000Z' });
  const result = await zoneFlow.approveZoneChoice('niche', { choice: { type: 'path', proposalId: items[0].id } });
  assert.deepEqual(result, { ok: false, reason: 'unknownProposal' });
  assert.equal(statusOf(session, 'niche'), 'pending');
});

test('una meta trampa no se aprueba aunque la llamada se construya a mano (FR-040)', async () => {
  const setup = setupPlayed();
  const before = snapshot(setup.session);
  const result = await setup.zoneFlow.approveZoneChoice('goal90Days', { choice: { type: 'trap-viral' } });
  assert.equal(result.ok, false);
  assert.equal(snapshot(setup.session), before);
});

test('una pieza resuelta no se aprueba con otra cosa sin pasar por cambiar: useChange', async () => {
  const { zoneFlow, items } = await withPaths();
  await zoneFlow.approveZoneChoice('niche', { choice: { type: 'path', proposalId: items[0].id } });
  assert.deepEqual(await zoneFlow.approveZoneChoice('niche', { choice: { type: 'path', proposalId: items[1].id } }), { ok: false, reason: 'useChange' });
});

test('aprobar de nuevo lo mismo es inofensivo en aprobar y sameChoice en cambiar', async () => {
  const { zoneFlow, items } = await withPaths();
  const choice = { choice: { type: 'path', proposalId: items[0].id } };
  await zoneFlow.approveZoneChoice('niche', choice);
  assert.equal((await zoneFlow.approveZoneChoice('niche', choice)).ok, true);
  assert.deepEqual(await zoneFlow.changeZoneChoice('niche', choice), { ok: false, reason: 'sameChoice' });
});

test('la zona del tiempo (sin propuestas) se aprueba con su regla', async () => {
  const { zoneFlow, session, commands } = setupPlayed();
  const result = await zoneFlow.approveZoneChoice('timeAvailable', { choice: { type: 'floor', floor: 5 } });
  assert.equal(result.ok, true);
  assert.equal(session.inventory.get('timeAvailable').extras.choiceId, '5');
  assert.deepEqual(commandsNamed(commands, WORLD3D_COMMANDS.SET_CHOSEN), [{ zoneId: 'timeAvailable', optionId: '5' }]);
  assert.equal((await zoneFlow.approveZoneChoice('timeAvailable', { choice: { type: 'floor', floor: 7 } })).ok, false);
});

test('al aprobar la zona 5 por primera vez se abre el puente a la plaza y PIX anuncia al jefe', async () => {
  const { zoneFlow, session, commands, proposals } = setupPlayed();
  approveDirect(session, ['incomeSource', 'niche', 'timeAvailable']);
  const shown = await proposals.requestProposals('goal90Days', {});
  const choice = { choice: { type: 'proposal', proposalId: shown.items[0].id } };
  assert.equal((await zoneFlow.approveZoneChoice('goal90Days', choice)).ok, true);
  assert.deepEqual(commandsNamed(commands, WORLD3D_COMMANDS.OPEN_BRIDGE), [{ zoneId: 'plaza' }]);
  assert.deepEqual(commandsNamed(commands, WORLD3D_COMMANDS.ANNOUNCE_BOSS), [{ worldId: 'world-1' }]);
  // Cambiarla después no lo vuelve a anunciar.
  const second = await proposals.requestProposals('goal90Days', {}, { fresh: true });
  await zoneFlow.changeZoneChoice('goal90Days', { choice: { type: 'proposal', proposalId: second.items[second.items.length - 1].id } });
  assert.equal(commandsNamed(commands, WORLD3D_COMMANDS.ANNOUNCE_BOSS).length, 1);
});

// --- Cambiar y "por revisar" ---

test('cambiar una pieza deja por revisar a las que dependen, sin borrarlas (FR-044)', async () => {
  const { zoneFlow, session, items } = await withPaths();
  await zoneFlow.approveZoneChoice('niche', { choice: { type: 'path', proposalId: items[0].id } });
  session.inventory.approve('audience', { content: 'Audiencia aprobada', origin: 'ai', now: '2026-11-18T00:00:00.000Z' });
  const result = await zoneFlow.changeZoneChoice('niche', { choice: { type: 'path', proposalId: items[1].id } });
  assert.equal(result.ok, true);
  assert.equal(result.contentChanged, true);
  assert.ok(result.markedForReview.includes('audience'));
  assert.equal(statusOf(session, 'audience'), PIECE_STATUS.NEEDS_REVIEW);
  assert.equal(session.inventory.get('audience').content, 'Audiencia aprobada');
  assert.equal(statusOf(session, 'timeAvailable'), PIECE_STATUS.PENDING);
});

test('cambiar solo los extras (la etiqueta pública) es un cambio válido y no deja nada por revisar (A9)', async () => {
  const { zoneFlow, session, items } = await withPaths();
  await zoneFlow.approveZoneChoice('niche', { choice: { type: 'path', proposalId: items[0].id } });
  session.inventory.approve('audience', { content: 'Audiencia aprobada', origin: 'ai', now: '2026-11-18T00:00:00.000Z' });
  const result = await zoneFlow.changeZoneChoice('niche', { choice: { type: 'path', proposalId: items[0].id }, edits: { publicLabel: 'Otra etiqueta' } });
  assert.equal(result.ok, true);
  assert.equal(result.contentChanged, false);
  assert.equal(session.inventory.get('niche').extras.publicLabel, 'Otra etiqueta');
  assert.equal(statusOf(session, 'audience'), PIECE_STATUS.APPROVED);
});

test('cambiar una pieza que no está aprobada da notApproved', async () => {
  const { zoneFlow, items } = await withPaths();
  assert.deepEqual(await zoneFlow.changeZoneChoice('niche', { choice: { type: 'path', proposalId: items[0].id } }), { ok: false, reason: 'notApproved' });
});

test('confirmar una pieza "por revisar" con { type: "current" } no necesita propuestas (A7)', async () => {
  const { zoneFlow, session, items, proposals } = await withPaths();
  await zoneFlow.approveZoneChoice('niche', { choice: { type: 'path', proposalId: items[0].id } });
  session.inventory.approve('audience', { content: 'Audiencia aprobada', origin: 'ai', now: '2026-11-18T00:00:00.000Z' });
  session.inventory.approve('incomeSource', { content: 'Marketing de afiliados', origin: 'catalog', now: '2026-11-19T00:00:00.000Z' });
  assert.equal(statusOf(session, 'niche'), PIECE_STATUS.NEEDS_REVIEW);
  // Las propuestas del nicho ya no sirven (basedOn cambió), pero confirmar lo anterior sí se puede.
  const entered = zoneFlow.enterZone('niche');
  assert.equal(entered.zone.proposals, null);
  const result = await zoneFlow.approveZoneChoice('niche', { choice: { type: 'current' } });
  assert.equal(result.ok, true);
  assert.equal(statusOf(session, 'niche'), PIECE_STATUS.APPROVED);
  assert.equal(session.inventory.get('niche').content, 'Cocina > Rápida > Para estudiantes');
  assert.equal(session.inventory.get('niche').extras.choiceId, 'p1');
  assert.ok(proposals);
});

test('{ type: "current" } sin pieza aprobada no confirma nada', async () => {
  const { zoneFlow, session } = setupPlayed();
  assert.deepEqual(await zoneFlow.approveZoneChoice('niche', { choice: { type: 'current' } }), { ok: false, reason: 'nothingToConfirm' });
  assert.equal(statusOf(session, 'niche'), PIECE_STATUS.PENDING);
});

// --- Entrar, estado y operaciones de catálogo ---

test('entrar en una zona played devuelve su estado propio sin leer options', async () => {
  const { zoneFlow, session, commands, items } = await withPaths();
  const result = zoneFlow.enterZone('niche');
  assert.equal(result.ok, true);
  assert.equal(result.zone.zoneKind, 'played');
  assert.equal(result.zone.status, 'pending');
  assert.equal(result.zone.choiceId, null);
  assert.deepEqual(result.zone.proposals.items, items);
  assert.equal(result.zone.proposals.fromCache, true);
  assert.deepEqual(result.zone.signals, []);
  assert.equal(session.resume.gateId, 'niche');
  assert.deepEqual(commandsNamed(commands, WORLD3D_COMMANDS.SAY), [{ textId: 'zone.niche.intro', vars: {} }]);
  await zoneFlow.approveZoneChoice('niche', { choice: { type: 'path', proposalId: items[0].id } });
  const after = zoneFlow.enterZone('niche').zone;
  assert.equal(after.choiceId, 'p1');
  assert.equal(after.currentText, 'Cocina > Rápida > Para estudiantes');
});

test('las operaciones de catálogo devuelven notCatalog en una zona played', async () => {
  const { zoneFlow } = setupPlayed();
  const expected = { ok: false, reason: 'notCatalog' };
  assert.deepEqual(zoneFlow.inspectOption('niche', 'x'), expected);
  assert.deepEqual(await zoneFlow.recordMinigame('niche', 'x', { lessonId: 'l', trustDelta: 1 }), expected);
  assert.deepEqual(await zoneFlow.recommendOption('niche'), expected);
  assert.deepEqual(await zoneFlow.explainOtherOption('niche', 'Algo'), expected);
  assert.deepEqual(zoneFlow.readOtherGuideAnswer('niche', 'Algo', '{}'), expected);
});

test('la zona de catálogo no cambia: entrar, inspeccionar y aprobar siguen igual', async () => {
  const { zoneFlow, session } = setupPlayed();
  assert.equal(zoneFlow.enterZone('incomeSource').zone.options.length, 3);
  assert.equal(zoneFlow.inspectOption('incomeSource', 'ugc').ok, true);
  const result = await zoneFlow.approveZoneChoice('incomeSource', { optionId: 'ugc' });
  assert.equal(result.ok, true);
  assert.equal(session.inventory.get('incomeSource').content, 'UGC AI para marcas');
  assert.equal(session.inventory.get('incomeSource').extras.choiceId, undefined);
});

// --- checkGoal ---

test('checkGoal pasa una meta por el detector sin guardar ni aprobar nada', async () => {
  const { zoneFlow, session, proposals } = setupPlayed();
  approveDirect(session, ['incomeSource', 'niche', 'timeAvailable']);
  const shown = await proposals.requestProposals('goal90Days', {});
  const before = snapshot(session);
  const savedGame = JSON.stringify(session.toSavedGame());
  const good = zoneFlow.checkGoal('goal90Days', { proposalId: shown.items[0].id });
  assert.deepEqual(good, { ok: true, passed: true, trap: false, criteria: { number: true, date: true, fitsTime: true, tiedToIncome: true }, missing: [] });
  const trap = zoneFlow.checkGoal('goal90Days', { goalId: 'trap-viral' });
  assert.equal(trap.ok, true);
  assert.equal(trap.passed, false);
  assert.equal(trap.trap, true);
  assert.deepEqual(trap.missing, ['number']);
  assert.equal(snapshot(session), before);
  assert.equal(JSON.stringify(session.toSavedGame()), savedGame);
});

test('checkGoal rechaza zonas sin detector, metas desconocidas y referencias mal formadas', () => {
  const { zoneFlow } = setupPlayed();
  assert.equal(zoneFlow.checkGoal('niche', { goalId: 'x' }).ok, false);
  assert.equal(zoneFlow.checkGoal('incomeSource', {}).ok, false);
  assert.equal(zoneFlow.checkGoal('nope', {}).ok, false);
  assert.equal(zoneFlow.checkGoal('goal90Days', { proposalId: 'p9' }).ok, false);
  for (const bad of [null, undefined, 'x', 5]) assert.equal(zoneFlow.checkGoal('goal90Days', bad).ok, false);
});

// --- Recarga ---

test('restoreWorld repite lo aprobado y las propuestas guardadas de las zonas sin aprobar; no anuncia al jefe', async () => {
  const first = await withPaths();
  await first.zoneFlow.approveZoneChoice('niche', { choice: { type: 'path', proposalId: first.items[0].id } });
  await first.proposals.requestProposals('audience', {});
  const second = setupPlayed({ store: first.store, ai: pathsAi() });
  await second.session.loadSavedGame();
  second.session.continueSavedGame();
  const { restored } = second.zoneFlow.restoreWorld();
  assert.equal(restored, 2); // la fuente de ingreso (catálogo) y el nicho
  assert.deepEqual(commandsNamed(second.commands, WORLD3D_COMMANDS.SET_CHOSEN).find((c) => c.zoneId === 'niche'), { zoneId: 'niche', optionId: 'p1' });
  assert.ok(commandsNamed(second.commands, WORLD3D_COMMANDS.OPEN_BRIDGE).some((c) => c.zoneId === 'audience'));
  const shown = commandsNamed(second.commands, WORLD3D_COMMANDS.SHOW_PROPOSALS);
  assert.deepEqual(shown.map((s) => s.zoneId), ['audience']);
  assert.equal(shown[0].fromCache, true);
  assert.equal(commandsNamed(second.commands, WORLD3D_COMMANDS.ANNOUNCE_BOSS).length, 0);
});

test('restoreWorld no muestra propuestas caducadas', async () => {
  const first = await withPaths();
  first.session.inventory.approve('incomeSource', { content: 'Marketing de afiliados', origin: 'catalog', now: '2026-11-18T00:00:00.000Z' });
  const shownBefore = commandsNamed(first.commands, WORLD3D_COMMANDS.SHOW_PROPOSALS).length;
  first.zoneFlow.restoreWorld();
  assert.equal(commandsNamed(first.commands, WORLD3D_COMMANDS.SHOW_PROPOSALS).length, shownBefore);
});

test('PATH_ITEMS de la prueba sigue siendo válido para el adaptador', () => {
  assert.equal(PATH_ITEMS.filter((p) => p.recommended).length, 1);
});

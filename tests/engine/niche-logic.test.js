import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createNicheLogic, checkTopic, levelNumber } from '../../src/presentation/world3d/games/niche-logic.js';
import { NICHE_ZONE } from '../../src/content/world-1/zone-niche.js';

const data = NICHE_ZONE.rulesData;
const make = (initialCollected = []) => createNicheLogic({ signals: data.signals, ladders: data.ladders, ladderHeights: data.ladderHeights, ownFields: data.ownFields, initialCollected });

test('lleva una señal en la mano; al tomar otra, la anterior se suelta', () => {
  const logic = make();
  const first = logic.pickUp('travel');
  assert.deepEqual([first.ok, first.previous, first.firstTime], [true, null, true]);
  const second = logic.pickUp('gaming');
  assert.equal(second.previous, 'travel');
  assert.equal(logic.carried, 'gaming');
  assert.deepEqual(logic.collected, ['travel', 'gaming']);
  assert.equal(logic.pickUp('nope').ok, false);
});

test('lanzar al radar da las lecturas del contenido y vacía la mano; sin señal no hay lectura', () => {
  const logic = make();
  assert.equal(logic.throwAtRadar().reason, 'emptyHand');
  logic.pickUp('financeBusiness');
  const thrown = logic.throwAtRadar();
  assert.equal(thrown.ok, true);
  assert.deepEqual([thrown.reading.interest, thrown.reading.competition], ['medium', 'medium']);
  assert.equal(logic.carried, null);
  assert.deepEqual(logic.collected, ['financeBusiness']); // sigue como contexto
  const marks = logic.radarMarks(thrown.reading);
  assert.equal(marks.lights, 2);
  assert.equal(marks.towers.length, 2);
});

test('el yunque tiene tres niveles y las torres bajan', () => {
  const logic = make();
  const ladder = logic.ladderFor('tech', 'IA para estudiar');
  assert.deepEqual(ladder.levels.map((l) => l.key), ['main', 'sub', 'micro']);
  assert.equal(ladder.levels[1].text, 'IA para estudiar');
  const [a, b, c] = ladder.levels.map((l) => l.height);
  assert.ok(a > b && b > c);
});

test('"Recomiéndame" elige entre las señales recogidas por la regla visible, con empate a la primera', () => {
  const logic = make(['financeBusiness', 'travel', 'tech']);
  assert.equal(logic.recommend('passion').signalId, 'tech'); // la de más interés
  assert.equal(logic.recommend('standOut').signalId, 'tech'); // menos competencia (medio, como finanzas) y a igualdad, más interés
  assert.equal(make(['travel', 'financeBusiness']).recommend('standOut').signalId, 'financeBusiness'); // viajes tiene más competencia
  assert.equal(make().recommend('passion').reason, 'noSignals');
});

test('"Otro" valida y arma la elección del contrato; sin caminos', () => {
  const logic = make();
  assert.deepEqual(logic.ownChoice({ mainNiche: ' Cocina vegana ', publicLabel: 'Verde y fácil' }), { ok: true, choice: { type: 'own', mainNiche: 'Cocina vegana', publicLabel: 'Verde y fácil' } });
  assert.equal(logic.ownChoice({ mainNiche: 'a' }).reason, 'tooShort');
  assert.equal(logic.ownChoice({ mainNiche: 'Cocina', publicLabel: 'x'.repeat(41) }).reason, 'tooLong');
  assert.deepEqual(logic.pathChoice('p2'), { type: 'path', proposalId: 'p2' });
});

test('los caminos son de 2 a 4 pasarelas con el recomendado en dorado, y el texto de la IA queda como texto', () => {
  const logic = make();
  const items = ['p1', 'p2', 'p3', 'p4', 'p5'].map((id, i) => ({ id, mainNiche: 'Viajes', subNiche: '<b>x</b>', microNiche: 'm', publicLabel: `Camino ${i}`, advantage: 'a', risk: 'r', recommended: i === 1 }));
  const specs = logic.pathSpecs(items);
  assert.equal(specs.length, 4);
  assert.equal(specs.filter((s) => s.recommended).length, 1);
  assert.ok(specs.every((s) => s.kind === 'path' && s.choosable && s.solid === 0));
  assert.equal(new Set(specs.map((s) => s.x)).size, 4);
  assert.equal(logic.pathSpecs(undefined).length, 0);
});

test('el tema del yunque sin sentido se rechaza con amabilidad', () => {
  assert.equal(checkTopic('ejercicio en casa').ok, true);
  for (const bad of ['', 'ab', 'asdfghjkl', 'qwrtpsdfgh', '12345', 'aaaaaa', '!!!!!!!']) assert.equal(checkTopic(bad).ok, false, bad);
  assert.equal(levelNumber('high'), 3);
});

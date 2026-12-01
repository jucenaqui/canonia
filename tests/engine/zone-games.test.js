import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createZoneGames } from '../../src/presentation/world3d/zone-games.js';
import { ringRadius, actionLabel, focusLine } from '../../src/presentation/world3d/zone-math.js';

test('el registro arranca el juego de una zona una sola vez y reparte acciones y órdenes', () => {
  const games = createZoneGames();
  const seen = [];
  let starts = 0;
  games.register('niche', () => { starts++; return { onAction: (i) => seen.push(['action', i.id]), onCommand: (n) => seen.push(['cmd', n]), onEnter: () => seen.push(['enter']), destroy: () => seen.push(['destroy']) }; });
  assert.equal(games.has('niche'), true);
  assert.equal(games.has('goal90Days'), false);
  games.start('niche', {});
  games.start('niche', {});
  assert.equal(starts, 1);
  assert.equal(games.action({ zoneId: 'niche', id: 'radar' }), true);
  assert.equal(games.action({ zoneId: 'audience', id: 'x' }), false);
  games.enter('niche');
  games.command('showProposals', { zoneId: 'niche' });
  games.destroy();
  assert.deepEqual(seen, [['action', 'radar'], ['enter'], ['cmd', 'showProposals'], ['destroy']]);
});

test('un juego que falla al arrancar o al recibir una acción no rompe el mundo', () => {
  const games = createZoneGames();
  games.register('niche', () => { throw new Error('x'); });
  assert.equal(games.start('niche', {}), null);
  games.register('time', () => ({ onAction() { throw new Error('x'); } }));
  games.start('time', {});
  assert.doesNotThrow(() => games.action({ zoneId: 'time', id: 'a' }));
});

test('un objeto declarado por el contenido trae su alcance, su botón y su frase', () => {
  const spec = { id: 'radar', kind: 'radar', solid: 0.5, reach: 2, action: 'Lanzar al radar', short: 'Ve qué responde el radar.' };
  assert.equal(ringRadius(spec), 2);
  assert.equal(actionLabel(spec, undefined, {}), 'Lanzar al radar');
  assert.equal(focusLine(spec, undefined), 'Ve qué responde el radar.');
  assert.equal(ringRadius({ solid: 1 }), 1.55); // sin `reach`, igual que antes
});

test('prepare avisa al juego de su zona y un juego que falla no rompe el mundo', () => {
  const games = createZoneGames();
  const seen = [];
  games.register('audience', () => ({ onPrepare: (id) => seen.push(id) }));
  games.register('time', () => ({ onPrepare() { throw new Error('x'); } }));
  games.start('audience', {});
  games.start('time', {});
  games.prepare('audience');
  assert.doesNotThrow(() => games.prepare('time'));
  assert.doesNotThrow(() => games.prepare('inexistente'));
  assert.deepEqual(seen, ['audience']);
});

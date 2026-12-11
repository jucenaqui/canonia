// Juego de la zona 3: pedido adelantado en silencio (onPrepare), aviso al entrar y fallo silencioso.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAudienceGame } from '../../src/presentation/world3d/games/audience-game.js';

// DOM mínimo: el juego solo crea un aviso y una pila.
class FakeNode {
  constructor() { this.hidden = false; this.style = {}; this.children = []; this.textContent = ''; }
  append(...c) { this.children.push(...c); }
  remove() {}
  setAttribute() {}
  addEventListener() {}
}
globalThis.Node = FakeNode;
globalThis.document = { createElement: () => new FakeNode(), createTextNode: () => new FakeNode() };

function setup(result = { ok: true }) {
  const said = []; const added = []; const stars = []; const requests = []; let resolve;
  const container = new FakeNode();
  const game = createAudienceGame({
    zoneId: 'audience', container,
    content: { screen: { waiting: 'esperando', waitingSlow: 'tarda más', persona: {}, capsule: {}, messages: {} }, rulesData: {} },
    texts: { aiErrors: { unavailable: 'sin IA' } },
    runtime: { addObjects: (_z, specs) => added.push(...specs), removeObjects() {}, markRecommended: (_z, id) => stars.push(id) },
    say: (key) => said.push(key), requestApproval() {}, setScreenOpen() {},
    requestProposals: () => { requests.push(1); return new Promise((r) => { resolve = () => r(result); }); },
  });
  return { game, said, stars, requests, container, finish: () => resolve() };
}
const tick = (ms = 30) => new Promise((r) => setTimeout(r, ms));

test('onPrepare pide las personas una vez, sin aviso ni voz; onEnter durante el pedido no pide otra vez y avisa', async () => {
  const { game, said, requests, finish } = setup();
  game.onPrepare();
  game.onPrepare();
  assert.equal(requests.length, 1);
  await tick(450);
  assert.deepEqual(said, []); // en silencio
  game.onEnter();
  assert.equal(requests.length, 1);
  await tick(450);
  assert.deepEqual(said, ['audience.waiting']);
  finish(); await tick();
  game.destroy();
});

test('un fallo silencioso no abre el modo guía ni habla; al entrar se reintenta una vez normal', async () => {
  const { game, said, stars, requests, finish } = setup({ ok: false, reason: 'failed' });
  game.onPrepare();
  finish(); await tick(450);
  assert.deepEqual(said, []);
  assert.deepEqual(stars, ['other']);
  game.onEnter();
  assert.equal(requests.length, 2);
  game.destroy();
});

test('un fallo silencioso en modo guía no habla al adelantar; al entrar PIX avisa y abre la guía', async () => {
  const { game, said, finish } = setup({ ok: false, reason: 'guideMode', guide: {} });
  game.onPrepare();
  finish(); await tick(450);
  assert.deepEqual(said, []);
  game.onEnter(); // sin guideBridge no abre la pantalla, pero PIX avisa y no vuelve a pedir
  await tick(450);
  assert.deepEqual(said, ['sin IA']);
  game.destroy();
});

test('si las personas no llegan al entrar, la plaza muestra un aviso con botón para reintentar (no queda vacía en silencio)', async () => {
  const { game, container, finish } = setup({ ok: false, reason: 'failed', canRetry: true });
  const [stack] = container.children;
  const [, failBox] = stack.children;
  assert.equal(failBox.hidden, true);
  game.onEnter();
  finish(); await tick();
  assert.equal(failBox.hidden, false);
  assert.equal(stack.hidden, false);
  game.destroy();
});

test('un fallo silencioso no muestra el aviso de fallo hasta que el jugador entra', async () => {
  const { game, container, finish } = setup({ ok: false, reason: 'failed', canRetry: true });
  const [stack] = container.children;
  const [, failBox] = stack.children;
  game.onPrepare();
  finish(); await tick();
  assert.equal(failBox.hidden, true);
  game.destroy();
});

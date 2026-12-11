// Silueta de luz (D88, D90, D92): rasgos según lo aprobado y curvas de la celebración, sin three.js.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NICHE_STALLS } from '../../src/content/world-1/zone-niche.js';
import { PIX_LINES } from '../../src/content/world-1/pix-lines.js';
import {
  lightStateOf, newTraits, nearestFloorOf, nicheColorOf, popScale, flashAmount, reviewBlink, burstSpark,
  TRAIT_OF_ZONE, TRAIT_PIX_KEY, CELEBRATION_SECONDS, DEFAULT_FLOW_COLOR,
} from '../../src/presentation/world3d/hero-light-math.js';

const approved = (extras = {}) => ({ status: 'approved', content: 'algo', extras });
const pending = { status: 'pending', content: null, extras: {} };
const piecesOf = (map) => (id) => map[id] ?? pending;

test('sin nada aprobado no hay rasgos: la silueta de inicio', () => {
  const state = lightStateOf({ pieceOf: piecesOf({}), stalls: NICHE_STALLS });
  assert.deepEqual(Object.values(state.on).filter(Boolean), []);
  assert.equal(state.full, false);
});

test('cada pieza aprobada enciende su rasgo; por revisar sigue encendido y parpadea', () => {
  const state = lightStateOf({
    pieceOf: piecesOf({ incomeSource: approved(), audience: { ...approved(), status: 'needsReview' } }),
    stalls: NICHE_STALLS,
  });
  assert.deepEqual([state.on.core, state.on.flow, state.on.audience, state.on.bands, state.on.star], [true, false, true, false, false]);
  assert.deepEqual([state.review.core, state.review.audience], [false, true]);
  assert.equal(Object.keys(TRAIT_OF_ZONE).length, 5);
});

test('el nicho toma el color del puesto (antes de la primera barra) y un camino propio usa el nicho principal o el color de inicio', () => {
  const gaming = NICHE_STALLS.find((s) => s.id === 'gaming');
  assert.equal(nicheColorOf({ choiceId: 'gaming/sub1/micro2' }, NICHE_STALLS), gaming.color);
  assert.equal(nicheColorOf({ choiceId: 'own', mainNiche: 'Gaming' }, NICHE_STALLS), gaming.color);
  assert.equal(nicheColorOf({ choiceId: 'own', mainNiche: 'Cualquier cosa' }, NICHE_STALLS), DEFAULT_FLOW_COLOR);
  const state = lightStateOf({ pieceOf: piecesOf({ niche: approved({ choiceId: 'travel/a/b' }) }), stalls: NICHE_STALLS });
  assert.equal(state.nicheColor, NICHE_STALLS.find((s) => s.id === 'travel').color);
});

test('los brazaletes laten según el piso más cercano: 2 h lento, 5 h medio, 10 h rápido', () => {
  assert.deepEqual([2, 5, 10].map(nearestFloorOf), [2, 5, 10]);
  assert.deepEqual([1, 3, 4, 6, 7, 8, 20, 40].map(nearestFloorOf), [2, 2, 5, 5, 5, 10, 10, 10]);
  assert.equal(nearestFloorOf('x'), 5);
  const beat = (extras) => lightStateOf({ pieceOf: piecesOf({ timeAvailable: approved(extras) }) }).beat;
  assert.deepEqual([beat({ floor: '2' }), beat({ floor: '5' }), beat({ floor: '10' })], [1.6, 3.2, 5.6]);
  assert.equal(beat({ hoursPerWeek: '9' }), 5.6);
});

test('luz completa solo con el mundo cerrado', () => {
  assert.equal(lightStateOf({ pieceOf: piecesOf({}), worldClosed: true }).full, true);
});

test('newTraits: solo lo que se enciende ahora; cargar con lo aprobado (mismo estado) no celebra', () => {
  const base = lightStateOf({ pieceOf: piecesOf({ incomeSource: approved() }), stalls: NICHE_STALLS });
  assert.deepEqual(newTraits(base, base), []);
  const next = lightStateOf({ pieceOf: piecesOf({ incomeSource: approved(), niche: approved({ choiceId: 'tech/a/b' }) }), stalls: NICHE_STALLS });
  assert.deepEqual(newTraits(base, next), [{ key: 'flow', phrase: true }]);
  const changed = lightStateOf({ pieceOf: piecesOf({ incomeSource: approved(), niche: approved({ choiceId: 'travel/a/b' }) }), stalls: NICHE_STALLS });
  assert.deepEqual(newTraits(next, changed), [{ key: 'flow', phrase: false }], 'cambiar de puesto solo destella');
  const review = lightStateOf({ pieceOf: piecesOf({ incomeSource: { ...approved(), status: 'needsReview' } }), stalls: NICHE_STALLS });
  assert.deepEqual(newTraits(review, base), [], 'confirmar una pieza por revisar no es un rasgo nuevo');
  assert.deepEqual(newTraits(base, { ...base, full: true }), [{ key: 'full', phrase: false }]);
});

test('cada rasgo tiene su frase de PIX en el contenido', () => {
  for (const key of Object.values(TRAIT_PIX_KEY)) assert.equal(typeof PIX_LINES[key], 'string', key);
});

test('el destello crece desde 0 con rebote y termina en 1; con movimiento reducido, sin rebote', () => {
  assert.equal(popScale(0), 0);
  assert.ok(popScale(0.4) > 0 && popScale(0.4) < 1.3);
  const peak = Math.max(...Array.from({ length: 90 }, (_, i) => popScale(i / 100)));
  assert.ok(peak > 1.02 && peak < 1.3, `rebote pequeño (${peak})`);
  assert.equal(popScale(5), 1);
  const calm = Array.from({ length: 60 }, (_, i) => popScale(i / 100, { reduced: true }));
  assert.ok(calm.every((v, i) => v <= 1 && (i === 0 || v >= calm[i - 1])), 'sube suave sin pasarse');
});

test('el brillo de la celebración baja a 0 en 2 a 3 segundos y el parpadeo se queda entre 0,5 y 1', () => {
  assert.equal(flashAmount(0), 1);
  assert.equal(flashAmount(CELEBRATION_SECONDS), 0);
  assert.ok(CELEBRATION_SECONDS >= 2 && CELEBRATION_SECONDS <= 3);
  for (let t = 0; t < 6; t += 0.1) { const b = reviewBlink(t); assert.ok(b >= 0.55 && b <= 1); }
});

test('las chispas de la ráfaga son números finitos y se apagan al final', () => {
  for (let i = 0; i < 40; i++) {
    const spark = burstSpark(i / 40, 1.2);
    assert.ok([spark.x, spark.y, spark.z, spark.fade].every(Number.isFinite));
  }
  assert.equal(burstSpark(0.3, CELEBRATION_SECONDS).fade, 0);
});

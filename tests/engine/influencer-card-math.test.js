import { test } from 'node:test';
import assert from 'node:assert/strict';
import { litCountOf, cardRowsOf, pixLineOf, barsOf, newBadgeVisible, CARD_TRAITS } from '../../src/presentation/screens/influencer-card-math.js';
import { lightStateOf } from '../../src/presentation/world3d/hero-light-math.js';
import { es as texts } from '../../src/content/es.js';

const t = texts.influencerCard;
const piece = (content) => ({ status: content === null ? 'pending' : 'approved', content, extras: {} });
const lightWith = (decided) => lightStateOf({ pieceOf: (id) => piece(decided[id] ?? null) });

test('las filas siguen el orden del diseño y cada una tiene su zona', () => {
  assert.deepEqual(CARD_TRAITS.map((r) => r.zoneId), ['incomeSource', 'niche', 'audience', 'timeAvailable', 'goal90Days']);
});

test('cuenta las luces encendidas', () => {
  assert.equal(litCountOf(lightWith({})), 0);
  assert.equal(litCountOf(lightWith({ incomeSource: 'Productos digitales' })), 1);
  assert.equal(litCountOf(lightWith({ incomeSource: 'a', niche: 'b', audience: 'c', timeAvailable: 'd', goal90Days: 'e' })), 5);
  assert.equal(litCountOf(null), 0);
});

test('filas apagadas muestran "por encender" y encendidas lo que eligió el jugador', () => {
  const decided = { incomeSource: 'Productos digitales', niche: 'IA y tecnología' };
  const light = lightWith(decided);
  const rows = cardRowsOf({ light, pieceOf: (id) => piece(decided[id] ?? null), texts: t });
  assert.equal(rows.length, 5);
  assert.deepEqual(rows[0], { key: 'core', zoneId: 'incomeSource', on: true, label: 'Núcleo dorado · Cómo gana dinero', value: 'Productos digitales' });
  assert.equal(rows[1].value, 'IA y tecnología');
  assert.equal(rows[1].label, 'Color del nicho · Nicho');
  assert.equal(rows[2].on, false);
  assert.equal(rows[2].value, null);
  assert.equal(rows[2].label, 'Anillo de audiencia · por encender');
});

test('un texto del jugador nunca se interpreta: llega tal cual', () => {
  const light = lightWith({ incomeSource: '<b>x</b>' });
  const rows = cardRowsOf({ light, pieceOf: () => piece('<b>x</b>'), texts: t });
  assert.equal(rows[0].value, '<b>x</b>');
});

test('si no se puede leer la pieza, la fila queda apagada y no rompe', () => {
  const light = { on: { core: true } };
  const rows = cardRowsOf({ light, pieceOf: () => { throw new Error('x'); }, texts: t });
  assert.equal(rows[0].on, false);
});

test('frase de PIX por avance, con las dos fijas del diseño', () => {
  assert.equal(pixLineOf({ lit: 1, texts: t }), '¡Motor encendido! Sigue a la zona 2 para darle color.');
  assert.equal(pixLineOf({ lit: 5, closed: true, texts: t }), '¡Brillas entero! Mundo 1 completo: el portal al Mundo 2 ya está encendido.');
  for (let n = 0; n <= 5; n++) assert.ok(pixLineOf({ lit: n, texts: t }).length > 10);
  assert.notEqual(pixLineOf({ lit: 5, texts: t }), pixLineOf({ lit: 5, closed: true, texts: t }));
  assert.equal(pixLineOf({ lit: 99, texts: t }), t.pix[5]);
});

test('barritas: la primera dorada, las demás celestes y las apagadas grises', () => {
  assert.deepEqual(barsOf(0), ['off', 'off', 'off', 'off', 'off']);
  assert.deepEqual(barsOf(3), ['gold', 'cyan', 'cyan', 'off', 'off']);
  assert.deepEqual(barsOf(5), ['gold', 'cyan', 'cyan', 'cyan', 'cyan']);
});

test('la etiqueta NUEVO se ve hasta abrir la tarjeta por primera vez', () => {
  assert.equal(newBadgeVisible(false), true);
  assert.equal(newBadgeVisible(undefined), true);
  assert.equal(newBadgeVisible(true), false);
});

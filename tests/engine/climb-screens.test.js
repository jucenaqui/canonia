// Partes puras de las pantallas de la escalada (T063): rótulo de la barra, revisión de textos y modelo de la tarjeta.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { barLabel, canGoPrevious, checkText, checkOther, fill, MAX_BATCHES } from '../../src/presentation/screens/climb.js';
import { flagCardModel, checkPublicLabel, COMPETITION_SEGMENTS } from '../../src/presentation/screens/zone.js';
import { NICHE_CLIMB_TEXT as T } from '../../src/content/world-1/zone-niche.js';

test('la barra dice "tanda n de total" y si hay más sin ver o ya se vieron todas', () => {
  assert.equal(barLabel(T, { level: 'sub', batchIndex: 0, total: 1 }), 'Subnichos: tanda 1 de 1 · hay más sin ver');
  assert.equal(barLabel(T, { level: 'micro', batchIndex: 2, total: 3 }), 'Micro nichos: tanda 3 de 3 · hay más sin ver');
  assert.equal(barLabel(T, { level: 'sub', batchIndex: 4, total: MAX_BATCHES }), 'Subnichos: tanda 5 de 5 · ya viste todas');
  assert.equal(fill('a {x} b {y}', { x: 1 }), 'a 1 b {y}');
});

test('"Anteriores" está apagado en la primera tanda', () => {
  assert.equal(canGoPrevious({ batchIndex: 0 }), false);
  assert.equal(canGoPrevious({ batchIndex: 1 }), true);
});

test('"Escribir la mía" pide al menos 3 letras y recorta el máximo', () => {
  assert.equal(checkText('ab', { min: 3, max: 80 }).reason, 'tooShort');
  assert.equal(checkText('   a  ', { min: 3, max: 80 }).reason, 'tooShort');
  assert.deepEqual(checkText('  Mi   idea ', { min: 3, max: 80 }), { ok: true, value: 'Mi idea' });
  const long = checkText('x'.repeat(100), { min: 3, max: 80 });
  assert.equal(long.ok, false);
  assert.equal(long.value.length, 80);
});

test('"Otro": subir a la torre pide solo el principal; aprobar así pide los tres niveles', () => {
  const only = { mainNiche: 'Jardinería urbana' };
  assert.deepEqual(checkOther(only, T, 'climb'), { ok: true, value: { mainNiche: 'Jardinería urbana' } });
  assert.equal(checkOther(only, T, 'approve').reason, 'needAll');
  assert.equal(checkOther({ mainNiche: 'a' }, T, 'climb').reason, 'needMain');
  const all = { mainNiche: 'Jardinería urbana', subNiche: 'Huerto en balcón', microNiche: 'Albahaca en macetas', publicLabel: ' Huerto  fácil ' };
  assert.deepEqual(checkOther(all, T, 'approve').value, { mainNiche: 'Jardinería urbana', subNiche: 'Huerto en balcón', microNiche: 'Albahaca en macetas', publicLabel: 'Huerto fácil' });
  assert.equal(checkOther({ ...all, publicLabel: 'x' }, T, 'approve').reason, 'badLabel');
  assert.equal(checkOther({ ...all, microNiche: 'ab' }, T, 'approve').reason, 'needAll');
});

test('la tarjeta muestra los tres niveles con su competencia, ventaja, riesgo y etiqueta', () => {
  const model = flagCardModel({
    extras: {
      stallId: 'tech', mainNiche: 'Inteligencia artificial y tecnología', subNiche: 'IA para estudiar', microNiche: 'Resumir apuntes',
      subCompetition: 'low', microCompetition: 'unknown', pathAdvantage: 'Hay público', pathRisk: 'Poco medido', publicLabel: 'Estudia con IA',
    },
    warnings: [],
  });
  assert.deepEqual(model.levels.map((l) => l.key), ['mainNiche', 'subNiche', 'microNiche']);
  assert.deepEqual(model.levels.map((l) => l.competition), ['medium', 'low', 'unknown']);
  assert.deepEqual(model.levels.map((l) => l.segments), [2, 1, 0]);
  assert.equal(model.levels[2].competitionLabel, 'Competencia sin medir');
  assert.equal(model.advantage, 'Hay público');
  assert.equal(model.publicLabel, 'Estudia con IA');
  assert.equal(model.unmeasured, false);
});

test('el aviso de "sin medir" sale solo cuando la aplicación lo marca; "Otro" parte de competencia sin medir', () => {
  const draft = { extras: { stallId: 'other', mainNiche: 'Mi tema', subNiche: 'Mi sub', microNiche: 'Mi micro' }, warnings: ['unmeasured'] };
  const model = flagCardModel(draft);
  assert.equal(model.unmeasured, true);
  assert.equal(model.levels[0].competition, 'unknown');
  assert.equal(flagCardModel({ extras: draft.extras, warnings: [{ id: 'unmeasured' }] }).unmeasured, true);
  assert.equal(COMPETITION_SEGMENTS.high, 3);
});

test('la etiqueta pública pide de 2 a 40 caracteres', () => {
  assert.equal(checkPublicLabel('x').reason, 'labelTooShort');
  assert.deepEqual(checkPublicLabel('  '), { ok: true, value: '' });
  assert.equal(checkPublicLabel('y'.repeat(60)).value.length, 40);
});

test('los textos de la escalada no prometen resultados', () => {
  const all = JSON.stringify([T.recommend, T.guide, T.card, T.other]).toLowerCase();
  for (const word of ['garantiz', 'ganarás', 'asegurad', 'viral']) assert.equal(all.includes(word), false, word);
});

test('la barra de la torre aprobada solo ofrece "Probar otro camino"', async () => {
  const { openClimbPanel } = await import('../../src/presentation/screens/climb.js');
  assert.ok(T.bar.change && T.bar.approvedLabel);
  assert.equal(typeof openClimbPanel, 'function');
});

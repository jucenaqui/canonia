// Tolerancia al leer respuestas de la IA (modo guía y directa): recortes, recomendada, envoltorios
// y motivo del rechazo. Incluye una respuesta real de una IA externa que antes se rechazaba.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { guidePrompt, readGuideAnswer } from '../../src/adapters/ai/guide.js';
import { extractJson, fitText, ITEM_LIMITS, validateGoals, validateNichePaths, validatePersonas, validateOptions, validateOtherSheet, validateRecommendReason } from '../../src/adapters/ai/validate.js';
import { NICHE_RULES } from '../../src/application/zones/niche-rules.js';

const REAL = readFileSync(new URL('../fixtures/guide-niche-answer.json', import.meta.url), 'utf8');
const FENCE = '```';
const REQUEST = { kind: 'nichePaths', worldId: 'world-1', instruction: 'Haz algo.', pieces: {}, signals: [], input: {} };
const path = (n, extra = {}) => ({ mainNiche: 'Cocina', subNiche: `Rápida ${n}`, microNiche: `Para estudiantes ${n}`, publicLabel: `Cocina ${n}`, advantage: 'Es fácil de mostrar.', risk: 'Hay mucha oferta.', recommended: false, ...extra });
const persona = (n, extra = {}) => ({ name: `Persona ${n}`, balloon: 'Busco cenas', fit: true, fitReason: 'Encaja.', ...extra });
const goal = (n, extra = {}) => ({ text: `Meta ${n}`, indicator: 'followers', target: 100 + n, deadlineDays: 90, weeklyPosts: 2, ...extra });
const read = (text, kind = 'nichePaths') => readGuideAnswer(kind, { ...REQUEST, kind }, text);
const long = (words) => Array.from({ length: words }, () => 'palabra').join(' ');

test('la respuesta real da 4 caminos, con el primero recomendado y sin recortar', () => {
  const source = JSON.parse(REAL);
  for (const text of [REAL, `Claro, aquí tienes:\n${FENCE}json\n${REAL}\n${FENCE}\n¡Suerte!`]) {
    const result = read(text);
    assert.equal(result.ok, true);
    assert.deepEqual(result.items, source);
    assert.deepEqual(result.items.map((i) => i.recommended), [true, false, false, false]);
  }
});

test('las reglas de la zona 2 conservan los 4 caminos reales y los dejan preparar', () => {
  const items = read(REAL).items.map((item, i) => ({ ...item, id: `p${i + 1}` }));
  const refined = NICHE_RULES.refineProposals({}, items);
  assert.equal(refined.length, 4);
  for (const item of refined) assert.equal(NICHE_RULES.prepare({ proposals: refined }, { type: 'path', proposalId: item.id }).ok, true);
});

test('fitText recorta en límite de palabra, sin dejar puntuación colgando', () => {
  assert.equal(fitText('uno dos tres', 20), 'uno dos tres');
  assert.equal(fitText('uno dos, tres', 10), 'uno dos');
  assert.equal(fitText('uno dos tres', 7), 'uno dos');
  assert.equal(fitText('x'.repeat(50), 40), 'x'.repeat(40));
  assert.equal(fitText('   ', 10), null);
  assert.equal(fitText(5, 10), null);
});

test('un texto largo se recorta, el elemento no se descarta y las reglas de la zona lo aceptan', () => {
  const big = long(80);
  const result = validateNichePaths([path(1, { mainNiche: big, subNiche: big, microNiche: big, publicLabel: big, advantage: big, risk: big }), path(2)]);
  assert.equal(result.items.length, 2);
  const [item] = result.items;
  for (const [field, max] of [['mainNiche', 80], ['subNiche', 80], ['microNiche', 120], ['publicLabel', 40], ['advantage', 300], ['risk', 300]]) {
    assert.ok(item[field].length <= max && item[field].endsWith('palabra'), field);
  }
  assert.equal(ITEM_LIMITS.microNiche, 120);
  assert.equal(NICHE_RULES.refineProposals({}, result.items).length, 2);
  assert.equal(validatePersonas([1, 2, 3, 4].map((n) => persona(n, { balloon: big, fitReason: big, interests: [big, big] }))).items.length, 4);
  assert.equal(validateGoals([1, 2, 3].map((n) => goal(n, { text: big, incomeLink: big }))).items.length, 3);
  assert.equal(validateOptions([{ text: big, pros: big, risks: big }]).options.length, 1);
  assert.ok(validateOtherSheet({ fields: { a: big } }, ['a']).sheet.fields.a.length <= 300);
  assert.ok(validateRecommendReason({ reason: big }).reason.length <= 400);
});

test('una promesa descarta el elemento aunque quede en la parte que se recortaría', () => {
  const hidden = `${long(60)} garantizado`;
  assert.equal(validateNichePaths([path(1, { advantage: hidden }), path(2), path(3)]).items.length, 2);
  assert.deepEqual(validateRecommendReason({ reason: `${long(80)} garantizado` }), { ok: false });
});

test('sin recomendada o con varias, queda una sola: la primera marcada o la primera', () => {
  const flags = (result) => (result.items ?? result.options).map((i) => i.recommended);
  assert.deepEqual(flags(validateNichePaths([path(1), path(2)])), [true, false]);
  assert.deepEqual(flags(validateNichePaths([path(1), path(2, { recommended: true }), path(3, { recommended: true })])), [false, true, false]);
  assert.deepEqual(flags(validateGoals([goal(1), goal(2), goal(3)])), [true, false, false]);
  assert.deepEqual(flags(validateOptions([{ text: 'a', pros: 'b', risks: 'c' }, { text: 'd', pros: 'e', risks: 'f' }])), [true, false]);
});

test('acepta envoltorios, bloques de código, texto alrededor, comas finales y comillas tipográficas', () => {
  const list = [path(1, { recommended: true }), path(2)];
  const json = JSON.stringify(list);
  const trailing = JSON.stringify(list, null, 2).replace(/\n( *)\}/g, ',\n$1}').replace(/\n\]$/, ',\n]');
  for (const text of [
    JSON.stringify({ paths: list }),
    JSON.stringify({ items: list }),
    JSON.stringify({ data: { caminos: list } }),
    `Nota [1]: mira esto {así}.\n${FENCE}json\n${json}\n${FENCE}\nFin [2].`,
    trailing,
    json.replace(/"([^"]*)"/g, '“$1”'),
  ]) {
    const result = read(text);
    assert.equal(result.ok, true, text.slice(0, 60));
    assert.equal(result.items.length, 2);
  }
});

test('las comillas tipográficas dentro de un texto no rompen el bloque', () => {
  const result = read(JSON.stringify([path(1, { advantage: 'Muestra el “antes y después” y «trucos».' }), path(2)]));
  assert.equal(result.items[0].advantage, 'Muestra el “antes y después” y «trucos».');
});

test('las comas dentro de un texto no se tocan', () => {
  assert.deepEqual(extractJson('[{"a": "x, ] y", "b": [1, 2,],}]', 'array'), [{ a: 'x, ] y', b: [1, 2] }]);
});

test('la ficha de "Otra" y el porqué aceptan envoltorios y comas finales', () => {
  assert.equal(validateOtherSheet({ sheet: { fields: { a: 'Bien' } } }, ['a']).ok, true);
  assert.equal(validateRecommendReason({ result: { reason: 'Encaja.' } }).ok, true);
  assert.equal(readGuideAnswer('recommendReason', {}, '[{"reason": "Encaja.",}]').ok, true);
});

test('el rechazo dice si no había bloque, faltaban campos o venían pocas opciones', () => {
  const detail = (text, kind) => read(text, kind).detail;
  assert.equal(detail('No sé qué decirte'), 'noJson');
  assert.equal(detail('[{"mainNiche": "cortado'), 'noJson');
  assert.equal(detail(JSON.stringify([path(1)])), 'tooFew');
  assert.equal(detail(JSON.stringify([path(1), path(1)])), 'tooFew');
  assert.equal(detail('[]'), 'tooFew');
  assert.equal(detail(JSON.stringify([path(1), path(2, { risk: '' })])), 'missingFields');
  assert.equal(detail(JSON.stringify([persona(1)]), 'personas'), 'tooFew');
  assert.equal(readGuideAnswer('options', {}, '[{"text":"a"}]').detail, 'missingFields');
  assert.equal(readGuideAnswer('options', { exclude: ['a'] }, '[{"text":"a","pros":"b","risks":"c"}]').detail, 'tooFew');
  assert.equal(readGuideAnswer('otherSheet', { sheetFields: [{ id: 'a' }] }, '{"fields":{}}').detail, 'missingFields');
});

test('las preguntas del modo guía piden largos más cortos que el validador y solo el bloque', () => {
  const text = guidePrompt('nichePaths', REQUEST).text;
  for (const part of ['máximo 40 caracteres', 'máximo 60 caracteres', 'máximo 80 caracteres', 'máximo 30 caracteres', 'máximo 200 caracteres', 'Responde SOLO', 'antes o después del bloque']) {
    assert.ok(text.includes(part), part);
  }
  for (const kind of ['personas', 'goals']) assert.ok(guidePrompt(kind, REQUEST).text.includes('máximo'), kind);
  assert.ok(guidePrompt('options', { instruction: 'x' }).text.includes('200 caracteres'));
});

// Tolerancia al leer respuestas de la IA (modo guía y directa): recortes, recomendada, envoltorios
// y motivo del rechazo. Incluye una respuesta real de una IA externa que antes se rechazaba.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { guidePrompt, readGuideAnswer } from '../../src/adapters/ai/guide.js';
import { extractJson, fitText, ITEM_LIMITS, validateGoals, validatePersonas, validateOptions, validateOtherSheet, validateRecommendReason } from '../../src/adapters/ai/validate.js';

const FENCE = '```';
const REQUEST = { kind: 'personas', worldId: 'world-1', instruction: 'Haz algo.', pieces: {}, input: {} };
const persona = (n, extra = {}) => ({ name: `Persona ${n}`, balloon: 'Busco cenas', fit: true, fitReason: 'Encaja.', ...extra });
const goal = (n, extra = {}) => ({ text: `Meta ${n}`, indicator: 'followers', target: 100 + n, deadlineDays: 90, weeklyPosts: 2, ...extra });
const read = (text, kind = 'personas') => readGuideAnswer(kind, { ...REQUEST, kind }, text);
const long = (words) => Array.from({ length: words }, () => 'palabra').join(' ');

test('fitText recorta en límite de palabra, sin dejar puntuación colgando', () => {
  assert.equal(fitText('uno dos tres', 20), 'uno dos tres');
  assert.equal(fitText('uno dos, tres', 10), 'uno dos');
  assert.equal(fitText('uno dos tres', 7), 'uno dos');
  assert.equal(fitText('x'.repeat(50), 40), 'x'.repeat(40));
  assert.equal(fitText('   ', 10), null);
  assert.equal(fitText(5, 10), null);
});

test('un texto largo se recorta y el elemento no se descarta', () => {
  const big = long(80);
  const result = validatePersonas([1, 2, 3, 4].map((n) => persona(n, { balloon: big, fitReason: big, interests: [big, big] })));
  assert.equal(result.items.length, 4);
  for (const field of ['balloon', 'fitReason']) {
    assert.ok(result.items[0][field].length <= ITEM_LIMITS[field] && result.items[0][field].endsWith('palabra'), field);
  }
  assert.equal(validateGoals([1, 2, 3].map((n) => goal(n, { text: big, incomeLink: big }))).items.length, 3);
  assert.equal(validateOptions([{ text: big, pros: big, risks: big }]).options.length, 1);
  assert.ok(validateOtherSheet({ fields: { a: big } }, ['a']).sheet.fields.a.length <= 300);
  assert.ok(validateRecommendReason({ reason: big }).reason.length <= 400);
});

test('una promesa descarta el elemento aunque quede en la parte que se recortaría', () => {
  const hidden = `${long(60)} garantizado`;
  assert.equal(validatePersonas([1, 2, 3, 4, 5].map((n) => persona(n, n === 1 ? { fitReason: hidden } : {}))).items.length, 4);
  assert.deepEqual(validateRecommendReason({ reason: `${long(80)} garantizado` }), { ok: false });
});

test('sin recomendada o con varias, queda una sola: la primera marcada o la primera', () => {
  const flags = (result) => (result.items ?? result.options).map((i) => i.recommended);
  assert.deepEqual(flags(validateGoals([goal(1), goal(2), goal(3)])), [true, false, false]);
  assert.deepEqual(flags(validateOptions([{ text: 'a', pros: 'b', risks: 'c' }, { text: 'd', pros: 'e', risks: 'f' }])), [true, false]);
});

test('acepta envoltorios, bloques de código, texto alrededor, comas finales y comillas tipográficas', () => {
  const list = [1, 2, 3, 4].map((n) => persona(n));
  const json = JSON.stringify(list);
  const trailing = JSON.stringify(list, null, 2).replace(/\n( *)\}/g, ',\n$1}').replace(/\n\]$/, ',\n]');
  for (const text of [
    JSON.stringify({ personas: list }),
    JSON.stringify({ items: list }),
    JSON.stringify({ data: { personas: list } }),
    `Nota [1]: mira esto {así}.\n${FENCE}json\n${json}\n${FENCE}\nFin [2].`,
    trailing,
    json.replace(/"([^"]*)"/g, '“$1”'),
  ]) {
    const result = read(text);
    assert.equal(result.ok, true, text.slice(0, 60));
    assert.equal(result.items.length, 4);
  }
});

test('las comillas tipográficas dentro de un texto no rompen el bloque', () => {
  const result = read(JSON.stringify([1, 2, 3, 4].map((n) => persona(n, n === 1 ? { balloon: 'Muestra el “antes y después” y «trucos».' } : {}))));
  assert.equal(result.items[0].balloon, 'Muestra el “antes y después” y «trucos».');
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
  assert.equal(detail('[{"name": "cortado'), 'noJson');
  assert.equal(detail(JSON.stringify([persona(1)])), 'tooFew');
  assert.equal(detail(JSON.stringify([persona(1), persona(1)])), 'tooFew');
  assert.equal(detail('[]'), 'tooFew');
  assert.equal(detail(JSON.stringify([persona(1), persona(2), persona(3), persona(4, { fitReason: '' })])), 'missingFields');
  assert.equal(readGuideAnswer('options', {}, '[{"text":"a"}]').detail, 'missingFields');
  assert.equal(readGuideAnswer('options', { exclude: ['a'] }, '[{"text":"a","pros":"b","risks":"c"}]').detail, 'tooFew');
  assert.equal(readGuideAnswer('otherSheet', { sheetFields: [{ id: 'a' }] }, '{"fields":{}}').detail, 'missingFields');
});

test('las preguntas del modo guía piden largos más cortos que el validador y solo el bloque', () => {
  for (const kind of ['personas', 'goals']) {
    const text = guidePrompt(kind, REQUEST).text;
    for (const part of ['máximo', 'Responde SOLO', 'antes o después del bloque']) assert.ok(text.includes(part), `${kind}: ${part}`);
  }
  assert.ok(guidePrompt('options', { instruction: 'x' }).text.includes('200 caracteres'));
});

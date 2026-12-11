// Voz de PIX en la torre: una frase a la vez, la más reciente gana.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSpeechDirector, SPEECH } from '../../src/presentation/world3d/games/speech-queue.js';

function setup() {
  const log = [];
  let speaking = false;
  const director = createSpeechDirector({
    say: (key) => { log.push(key); speaking = true; }, stop: () => { log.push('stop'); speaking = false; }, isSpeaking: () => speaking,
  });
  const run = (seconds, state, step = 0.1) => { for (let t = 0; t < seconds - 1e-9; t += step) director.tick(step, state); };
  return { director, log, run, endSpeech: () => { speaking = false; } };
}
const on = (floorId) => ({ floorId, grounded: true });

test('una frase de piso solo suena si el jugador se queda en el piso unos 0,8 s', () => {
  const { director, log, run } = setup();
  director.floor('sub', 'A');
  run(0.5, on('A'));
  assert.deepEqual(log, []);
  run(0.5, on('A'));
  assert.deepEqual(log, ['stop', 'sub']);
});

test('si salta a otro piso antes, la frase del primero no suena y la del segundo sí', () => {
  const { director, log, run } = setup();
  director.floor('sub', 'A');
  run(0.4, on('A'));
  director.floor('micro', 'B');
  run(1, on('B'));
  assert.deepEqual(log, ['stop', 'micro']);
  const other = setup();
  other.director.floor('sub', 'A');
  other.run(0.4, on('A'));
  other.run(0.2, { floorId: 'A', grounded: false }); // en el aire: el reloj se reinicia
  other.run(0.5, on('A'));
  assert.deepEqual(other.log, [], 'un salto en el sitio reinicia la espera');
  other.run(0.5, on('A'));
  assert.deepEqual(other.log, ['stop', 'sub']);
});

test('al decirse una frase de piso corta lo que suene y vacía las pistas pendientes', () => {
  const { director, log, run } = setup();
  director.hint('edges');
  director.floor('sub', 'A');
  assert.deepEqual(director.state.hints, [], 'registrar el piso ya descarta lo de pisos anteriores');
  director.hint('options');
  run(1, on('A'));
  assert.deepEqual(log, ['stop', 'sub']);
  assert.deepEqual(director.state.hints, [], 'nada pendiente sobrevive a la frase del piso');
});

test('una pista no se dice detrás de otra frase: espera 3 s de silencio y solo si sigue teniendo sentido', () => {
  const { director, log, run, endSpeech } = setup();
  director.floor('base', 'A', { then: [{ key: 'edges' }] });
  run(1, on('A'));
  assert.deepEqual(log, ['stop', 'base']);
  run(2, on('A'));
  assert.deepEqual(log, ['stop', 'base'], 'PIX aún habla: la pista no se encola detrás');
  endSpeech();
  run(2.5, on('A'));
  assert.equal(log.includes('edges'), false, 'menos de 3 s de silencio');
  run(0.8, on('A'));
  assert.deepEqual(log.slice(-1), ['edges']);
});

test('una pista cuya condición no se cumple se descarta a los 10 s, y cada una suena una sola vez', () => {
  const { director, log, run } = setup();
  let ok = false;
  director.hint('options', { when: () => ok });
  run(9, on('A'));
  assert.deepEqual(log, []);
  run(2, on('A'));
  assert.deepEqual(director.state.hints, []);
  ok = true; run(5, on('A'));
  assert.deepEqual(log, [], 'descartada: no suena después');
  director.hint('waiting'); run(4, on('A'));
  assert.deepEqual(log, ['waiting']);
  assert.equal(director.hint('waiting'), false, 'una vez por zona');
  assert.equal(director.floor('waiting', 'A'), false);
});

test('las pistas salen de una en una, con silencio entre ellas', () => {
  const { director, log, run, endSpeech } = setup();
  director.hint('a'); director.hint('b');
  run(3.2, on('A'));
  assert.deepEqual(log, ['a']);
  run(1, on('A'));
  assert.deepEqual(log, ['a'], 'b espera a que a termine y haya silencio');
  endSpeech(); run(3.2, on('A'));
  assert.deepEqual(log, ['a', 'b']);
  assert.ok(SPEECH.silent >= 3 && SPEECH.ttl >= 10);
});

test('una frase de piso pendiente retiene las pistas: no hay dos voces a la vez', () => {
  const { director, log, run } = setup();
  director.hint('a');
  director.floor('micro', 'B');
  run(0.7, on('B'));
  assert.deepEqual(log, []);
});

import { isProtectedLine } from '../../src/presentation/world3d/games/speech-queue.js';

test('las frases de selección, aprobación, momento de luz y presentación son protegidas; pisos, focos y pistas no', () => {
  for (const key of ['niche.climb.summit', 'niche.climb.approved', 'incomeSource.chosen', 'audience.chosen', 'niche.chosen', 'avatar.trait.niche', 'incomeSource.intro', 'niche.climb.intro', 'niche.climb.recommend'.replace('recommend', 'approved')]) assert.equal(isProtectedLine(key), true, key);
  for (const key of ['niche.climb.base', 'niche.climb.sub', 'niche.climb.micro', 'niche.climb.down', 'niche.climb.edges', 'niche.stall.gaming', 'niche.climb.stall', 'incomeSource.focus.ugc', 'tips.3', 'world.fell']) assert.equal(isProtectedLine(key), false, key);
});

test('mientras suena una frase protegida, lo que dispara el movimiento se descarta y no se encola', () => {
  const log = []; let speaking = false; let protectedNow = false;
  const director = createSpeechDirector({
    say: (key) => { log.push(key); speaking = true; }, stop: () => { log.push('stop'); },
    isSpeaking: () => speaking, isProtectedSpeaking: () => protectedNow,
  });
  const run = (s) => { for (let t = 0; t < s - 1e-9; t += 0.1) director.tick(0.1, { floorId: 'A', grounded: true }); };
  protectedNow = true; speaking = true;
  director.floor('sub', 'A'); director.hint('edges');
  run(2);
  assert.deepEqual(log, [], 'ni corta ni se dice');
  assert.deepEqual(director.state, { pending: null, hints: [] }, 'y tampoco queda en cola');
  protectedNow = false; speaking = false;
  run(4);
  assert.deepEqual(log, [], 'al terminar la protegida no sale lo descartado');
});

test('otra frase protegida nueva (la cima) sí puede cortar a una protegida', () => {
  const log = []; let protectedNow = true;
  const director = createSpeechDirector({ say: (k) => log.push(k), stop: () => log.push('stop'), isSpeaking: () => true, isProtectedSpeaking: () => protectedNow });
  director.floor('niche.climb.summit', 'S');
  for (let t = 0; t < 1; t += 0.1) director.tick(0.1, { floorId: 'S', grounded: true });
  assert.deepEqual(log, ['stop', 'niche.climb.summit']);
  protectedNow = false;
});

import { approvalAddsNothing } from '../../src/presentation/world3d/games/speech-queue.js';
import { es } from '../../src/content/es.js';

test('tras el momento de luz, "Es tu elección actual." no se repite; las que dicen qué hacer después sí', () => {
  assert.equal(approvalAddsNothing('incomeSource.chosen'), true);
  for (const key of ['audience.chosen', 'niche.climb.approved', 'niche.climb.flagDone']) assert.equal(approvalAddsNothing(key), false, key);
});

test('el botón de saltar la animación tiene su texto en es.js', () => {
  assert.equal(es.lightMoment.skip, 'Saltar animación');
});

import { createSpeechHold } from '../../src/presentation/world3d/games/speech-queue.js';

test('secuencia de la bandera: cima → izar → salto → base → fin del momento: solo summit (cortada), avatar.trait.niche y niche.climb.approved', () => {
  let clock = 0;
  const now = () => clock * 1000;
  const said = []; let current = null; // lo que suena ahora
  const voice = {
    say: (key, { yieldToProtected = false } = {}) => { if (yieldToProtected && (current?.protected || hold.active)) return false; said.push(key); current = { key, protected: isProtectedLine(key) }; return true; },
    stop: () => { current = null; },
  };
  const hold = createSpeechHold({ now });
  const director = createSpeechDirector({
    say: (key) => voice.say(key, isProtectedLine(key) ? {} : { yieldToProtected: true }), stop: () => voice.stop(),
    isSpeaking: () => current !== null, isProtectedSpeaking: () => Boolean(current?.protected), isMuted: () => hold.active,
  });
  const step = (state, seconds) => { for (let t = 0; t < seconds - 1e-9; t += 0.1) { clock += 0.1; director.tick(0.1, state); } };
  // 1. El jugador llega a la cima y suena su frase; las pistas de la cima esperan.
  director.floor('niche.climb.summit', 'summit'); director.hint('niche.climb.options');
  step({ floorId: 'summit', grounded: true }, 1);
  assert.deepEqual(said, ['niche.climb.summit']);
  // 2. Iza la bandera: desde ya, silencio de aprobación. Empieza el momento: corta lo que suene (la cima) y suena solo la del rasgo.
  hold.hold();
  voice.stop();
  voice.say('avatar.trait.niche');
  step({ floorId: 'summit', grounded: true }, 1.2); // salto de luz
  // 3. Aterriza en el piso base: ni frases de piso ni pistas ni "down".
  director.floor('niche.climb.base', 'base'); director.hint('niche.climb.edges'); director.floor('niche.climb.down', 'base');
  step({ floorId: 'base', grounded: true }, 4); // el momento y la frase del rasgo
  voice.stop(); current = null; // la frase del rasgo terminó
  // 4. Devuelve el control: solo la de aprobación, una vez, y 2 s de silencio después.
  voice.say('niche.climb.approved'); current = null; hold.release();
  step({ floorId: 'base', grounded: true }, 1.9);
  director.hint('niche.climb.waiting'); director.floor('niche.climb.sub', 'base');
  step({ floorId: 'base', grounded: true }, 0.1);
  assert.deepEqual(said, ['niche.climb.summit', 'avatar.trait.niche', 'niche.climb.approved']);
  assert.equal(hold.active, true, 'aún no pasan 2 s desde que acabó la aprobación');
});

test('el silencio de aprobación se levanta 2 s después y se acaba solo si nadie lo libera', () => {
  let t = 0; const hold = createSpeechHold({ now: () => t, cap: 15000, tail: 2000 });
  hold.hold(); t = 14000; assert.equal(hold.active, true);
  t = 15001; assert.equal(hold.active, false, 'tope de seguridad');
  hold.hold(); hold.release(); t += 1999; assert.equal(hold.active, true); t += 2; assert.equal(hold.active, false);
});

test('nicho: la bandera y el rasgo van en una sola frase protegida durante el momento de luz', async () => {
  const { mergedMomentLine, isProtectedLine } = await import('../../src/presentation/world3d/games/speech-queue.js');
  const { PIX_LINES: pixLines } = await import('../../src/content/world-1/pix-lines.js');
  assert.equal(mergedMomentLine('niche.climb.approved'), 'niche.climb.flagMoment');
  assert.equal(mergedMomentLine('audience.chosen'), null);
  assert.ok(isProtectedLine('niche.climb.flagMoment'));
  assert.ok(pixLines['niche.climb.flagMoment'].startsWith('¡Bandera arriba!'));
});

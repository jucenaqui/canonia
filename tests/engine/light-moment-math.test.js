// Momento de luz nueva: tiempos, fases, curvas y textos, sin three.js.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { es } from '../../src/content/es.js';
import { TRAIT_KEYS } from '../../src/presentation/world3d/hero-light-math.js';
import { lerpAngle } from '../../src/presentation/world3d/camera-math.js';
import {
  MOMENT, momentPhase, isMomentDone, canSkipMoment, cameraFront, sweepProgress, momentFlash, momentPopScale,
  spiralSpark, bannerStyle, bannerContent, traitLabel, zoneOfTrait, CHIME_NOTES,
} from '../../src/presentation/world3d/light-moment-math.js';

test('dura unos 3 segundos y las fases van en orden', () => {
  assert.ok(MOMENT.total >= 3 && MOMENT.total <= 3.5);
  assert.equal(momentPhase(-1), 'idle');
  assert.equal(momentPhase(0.1), 'turn');
  assert.equal(momentPhase(0.8), 'sweep');
  assert.equal(momentPhase(2), 'bloom');
  assert.equal(momentPhase(MOMENT.total), 'done');
  assert.equal(isMomentDone(MOMENT.total - 0.01), false);
  assert.equal(isMomentDone(MOMENT.total), true);
});

test('un toque no salta el momento en el primer instante, pero sí después', () => {
  assert.equal(canSkipMoment(0.05), false);
  assert.equal(canSkipMoment(MOMENT.skipGrace), true);
});

test('la cámara está de frente hasta poco antes del final; con movimiento reducido, nunca', () => {
  assert.equal(cameraFront(0.1), true);
  assert.equal(cameraFront(MOMENT.cameraOutAt - 0.01), true);
  assert.equal(cameraFront(MOMENT.cameraOutAt), false);
  assert.equal(cameraFront(1, { reduced: true }), false);
});

test('el barrido sube de los pies a la cabeza en 0,8 s y no existe con movimiento reducido', () => {
  assert.equal(sweepProgress(0.2), null);
  assert.equal(sweepProgress(MOMENT.sweepAt), 0);
  assert.ok(Math.abs(sweepProgress(MOMENT.sweepAt + MOMENT.sweepSeconds) - 1) < 1e-9);
  assert.equal(sweepProgress(MOMENT.sweepAt + MOMENT.sweepSeconds + 0.1), null);
  assert.equal(MOMENT.sweepSeconds, 0.8);
  assert.equal(sweepProgress(1, { reduced: true }), null);
});

test('el destello sube de golpe en su instante y se apaga; el reducido es más suave', () => {
  assert.equal(momentFlash(MOMENT.flashAt - 0.1), 0);
  const peak = Math.max(...Array.from({ length: 40 }, (_, i) => momentFlash(MOMENT.flashAt + i * 0.01)));
  assert.ok(peak > 0.8 && peak <= 1);
  assert.equal(momentFlash(MOMENT.flashAt + MOMENT.flashSeconds + 0.01), 0);
  assert.ok(momentFlash(MOMENT.flashAt + 0.1, { reduced: true }) < momentFlash(MOMENT.flashAt + 0.1));
});

test('el rasgo está oculto hasta el destello, entra a 1,8 y se asienta en 1 con rebote', () => {
  assert.equal(momentPopScale(MOMENT.popAt - 0.2), 0);
  const samples = Array.from({ length: 100 }, (_, i) => momentPopScale(MOMENT.popAt + (i / 100) * MOMENT.popSeconds));
  assert.ok(Math.max(...samples) >= 1.7 && Math.max(...samples) <= 1.85);
  assert.ok(Math.min(...samples.slice(30)) < 1, 'rebota por debajo de 1');
  assert.equal(momentPopScale(MOMENT.popAt + MOMENT.popSeconds + 0.5), 1);
  const reduced = Array.from({ length: 20 }, (_, i) => momentPopScale(MOMENT.popAt + i * 0.05, { reduced: true }));
  assert.ok(Math.max(...reduced) <= 1);
});

test('las chispas suben en espiral, son más que antes y se apagan al final', () => {
  assert.equal(spiralSpark(0.3, 0.2).fade, 0);
  const a = spiralSpark(0.3, MOMENT.sparkAt + 0.4);
  const b = spiralSpark(0.3, MOMENT.sparkAt + 1.4);
  assert.ok(b.y > a.y, 'suben');
  assert.ok(Math.hypot(b.x, b.z) > 0.3, 'giran alrededor del cuerpo, no en el eje');
  assert.ok(Math.abs(Math.atan2(b.z, b.x) - Math.atan2(a.z, a.x)) > 0.1, 'el ángulo cambia (espiral)');
  assert.equal(spiralSpark(0.3, MOMENT.sparkAt + MOMENT.sparkSeconds + 0.1).fade, 0);
  assert.ok(MOMENT.sparkSeconds >= 1.5);
});

test('el letrero entra con escala, se va con fundido y con movimiento reducido solo cambia la opacidad', () => {
  assert.equal(bannerStyle(0).opacity, 0);
  const mid = bannerStyle(MOMENT.bannerAt + MOMENT.bannerIn);
  assert.ok(Math.abs(mid.opacity - 1) < 1e-9);
  assert.ok(Math.abs(mid.scale - 1) < 0.01);
  assert.ok(bannerStyle(MOMENT.bannerAt + 0.1).scale < 1);
  assert.ok(bannerStyle(MOMENT.bannerOutAt + 0.2).opacity < 1);
  assert.equal(bannerStyle(MOMENT.bannerOutAt + MOMENT.bannerOutSeconds).opacity, 0);
  for (const t of [0.4, 0.5, 1, 2.8]) assert.equal(bannerStyle(t, { reduced: true }).scale, 1);
});

test('cada rasgo tiene su texto en es.js y su zona; el letrero no se arma sin texto', () => {
  assert.equal(es.lightMoment.title, '¡Nueva luz!');
  const expected = { core: 'Núcleo de ingreso', flow: 'Color de tu nicho', audience: 'Anillo de tu audiencia', bands: 'Tu ritmo', star: 'Estrella de tu meta' };
  for (const key of TRAIT_KEYS) {
    assert.equal(traitLabel(es, key), expected[key]);
    assert.deepEqual(bannerContent(es, key), { title: '¡Nueva luz!', trait: expected[key] });
    assert.ok(zoneOfTrait(key));
  }
  assert.equal(bannerContent(es, 'nada'), null);
  assert.equal(bannerContent({}, 'core'), null);
});

test('las campanitas son un arpegio corto y creciente, y la vibración es la pedida', () => {
  assert.ok(CHIME_NOTES.length >= 3);
  for (let i = 1; i < CHIME_NOTES.length; i++) { assert.ok(CHIME_NOTES[i].freq > CHIME_NOTES[i - 1].freq); assert.ok(CHIME_NOTES[i].at > CHIME_NOTES[i - 1].at); }
  assert.deepEqual([...MOMENT.vibration], [30, 40, 60]);
  assert.ok(MOMENT.chimeAt < MOMENT.flashAt);
});

test('lerpAngle gira por el camino corto', () => {
  assert.ok(Math.abs(lerpAngle(0, Math.PI / 2, 0.5) - Math.PI / 4) < 1e-9);
  assert.ok(Math.abs(lerpAngle(-3, 3, 0.5) - (-3 - (2 * Math.PI - 6) / 2)) < 1e-9);
  assert.equal(lerpAngle(1, 2, 0), 1);
});

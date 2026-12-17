// Pelea del Generalista (maqueta, spec 010/D134 a D135): golpes, brillo, fallos e Impulso.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  BOSS, createFight, tickFight, bossPosition, coreTop, resolveContact, registerStomp, registerFail,
  isGlowing, isDefeated, tickFire, stepProjectile, projectileHits, orbPosition, createOrb, createRing, orbBursting,
  createImpulse, tickImpulse, exampleReview, pendingWarnings, impactOf, IMPACT,
} from '../../src/presentation/world3d/boss-math.js';

/** Avanza la pelea hasta que su centro brilla. */
function toOpen(fight, aim = { x: 0, z: 5 }) {
  for (let i = 0; i < 5000 && !isGlowing(fight); i++) tickFight(fight, 0.05, aim);
  return fight;
}
const above = (fight) => { const pos = bossPosition(fight); return { x: pos.x, y: coreTop(pos) + 0.1, z: pos.z, vy: -8 }; };

test('la pelea empieza arriba, sin brillar, y el centro brilla después de bajar', () => {
  const fight = createFight();
  assert.equal(isGlowing(fight), false);
  assert.equal(bossPosition(fight).y, BOSS.HIGH_Y);
  toOpen(fight);
  assert.equal(isGlowing(fight), true);
  assert.ok(Math.abs(bossPosition(fight).y - BOSS.LOW_Y) < 1e-9);
});

test('baja del lado donde está el jugador', () => {
  const fight = toOpen(createFight(), { x: 5, z: 0 });
  const pos = bossPosition(fight);
  assert.ok(pos.x > 3 && Math.abs(pos.z) < 1.5);
});

test('caerle encima con el centro brillando es un golpe; sin brillar solo rebota', () => {
  const glowing = toOpen(createFight());
  const body = above(glowing);
  assert.equal(resolveContact({ fight: glowing, body, prevY: body.y + 0.3 }), 'stomp');
  const cold = createFight();
  cold.phase = 'descend';
  const b2 = above(cold);
  assert.equal(resolveContact({ fight: cold, body: b2, prevY: b2.y + 0.3 }), 'bounce');
});

test('arriba del todo el jefe no toca a nadie', () => {
  const fight = createFight();
  const pos = bossPosition(fight);
  assert.equal(resolveContact({ fight, body: { x: pos.x, y: 0, z: pos.z, vy: 0 }, prevY: 0 }), null);
});

test('tocarlo de lado es fallo, salvo durante la invulnerabilidad', () => {
  const fight = toOpen(createFight());
  const pos = bossPosition(fight);
  const body = { x: pos.x + 0.3, y: 0, z: pos.z, vy: 0 };
  assert.equal(resolveContact({ fight, body, prevY: 0 }), 'side');
  assert.equal(resolveContact({ fight, body, prevY: 0, invulnerable: true }), null);
  assert.equal(resolveContact({ fight, body: { ...body, x: pos.x + 3 }, prevY: 0 }), null);
});

test('tres golpes vencen al jefe; cada golpe lo hace subir', () => {
  const fight = toOpen(createFight());
  assert.deepEqual(registerStomp(fight), { hits: 1, won: false });
  assert.equal(fight.phase, 'rise');
  toOpen(fight);
  assert.deepEqual(registerStomp(fight), { hits: 2, won: false });
  toOpen(fight);
  assert.deepEqual(registerStomp(fight), { hits: 3, won: true });
  assert.equal(isDefeated(fight), true);
  assert.equal(resolveContact({ fight, body: above(fight), prevY: 9 }), null);
});

test('un fallo conserva el daño y da unos segundos de calma sin lanzar nada', () => {
  const fight = toOpen(createFight());
  registerStomp(fight); toOpen(fight);
  const result = registerFail(fight);
  assert.equal(fight.hits, 1);
  assert.deepEqual(result, { fails: 1 });
  assert.equal(fight.phase, 'hover');
  assert.deepEqual(tickFire(fight, 1, { x: 0, z: 5 }), []);
  assert.equal(fight.grace > 0, true);
});

test('los fallos se acumulan sin ofrecer ayuda ni salto: la pelea sigue y el daño se queda', () => {
  const fight = createFight();
  registerFail(fight); registerFail(fight);
  toOpen(fight); registerStomp(fight);
  for (let i = 0; i < 5; i += 1) assert.deepEqual(Object.keys(registerFail(fight)), ['fails']);
  assert.equal(fight.fails, 7);
  assert.equal(fight.hits, 1);
  assert.equal(isDefeated(fight), false);
  assert.equal(fight.phase, 'hover');
});

test('los fragmentos solo hacen daño al estallar en su marca; las ondas se saltan', () => {
  const orb = createOrb({ x: 0, y: 5, z: 0 }, { x: 3, z: 3 });
  const there = { x: 3, y: 0, z: 3 };
  assert.equal(projectileHits(orb, there), false);
  stepProjectile(orb, BOSS.ORB_SECONDS + 0.1);
  assert.equal(orbBursting(orb), true);
  assert.equal(projectileHits(orb, there), true);
  assert.equal(projectileHits(orb, { ...there, y: 2 }), false);
  assert.equal(projectileHits(orb, { x: 6, y: 0, z: 6 }), false);
  stepProjectile(orb, BOSS.ORB_BURST_SECONDS);
  assert.equal(orb.done, true);
  const ring = createRing();
  stepProjectile(ring, 0.5);
  assert.equal(projectileHits(ring, { x: 0.8, y: 0, z: 0 }), false); // aún avisa
  stepProjectile(ring, 2);
  assert.equal(ring.r > 3, true);
  assert.equal(projectileHits(ring, { x: ring.r, y: 0, z: 0 }), true);
  assert.equal(projectileHits(ring, { x: ring.r, y: 1, z: 0 }), false); // saltándola, nada
  const pos = orbPosition(createOrb({ x: 0, y: 5, z: 0 }, { x: 2, z: 2 }));
  assert.equal(pos.y, 5);
});

test('suelta fragmentos con su ritmo y ondas solo desde el primer golpe', () => {
  const fight = createFight();
  fight.firstHover = false; fight.t = 0;
  assert.equal(tickFire(fight, 0.5, { x: 1, z: 1 }).length, 0);
  assert.equal(tickFire(fight, BOSS.FIRE_EVERY, { x: 1, z: 1 }).filter((p) => p.kind === 'orb').length, 1);
  fight.ringClock = 99;
  assert.equal(tickFire(fight, 0.01, { x: 1, z: 1 }).some((p) => p.kind === 'ring'), false);
  fight.hits = 1; fight.ringClock = 99;
  assert.equal(tickFire(fight, 0.01, { x: 1, z: 1 }).some((p) => p.kind === 'ring'), true);
});

test('Impulso: un avance en el aire por salto, solo desbloqueado y no en el despegue', () => {
  const imp = createImpulse();
  const body = { onGround: false, face: 0 };
  assert.equal(tickImpulse(imp, body, { dt: 0.016, jumpPressed: true, unlocked: true }), null); // el propio despegue
  assert.equal(tickImpulse(imp, body, { dt: 0.2, jumpPressed: true, unlocked: false }), null); // sin desbloquear
  const push = tickImpulse(imp, body, { dt: 0.016, jumpPressed: true, unlocked: true });
  assert.ok(push && push.vz === BOSS.IMPULSE_SPEED && Math.abs(push.vx) < 1e-9);
  assert.equal(tickImpulse(imp, body, { dt: 0.016, jumpPressed: true, unlocked: true }), null); // solo una vez
  tickImpulse(imp, { onGround: true, face: 0 }, { dt: 0.016, jumpPressed: false, unlocked: true });
  assert.equal(imp.used, false);
});

test('revisión de ejemplo: cinco piezas, al menos un aviso, y los avisos se cierran al decidirlos', () => {
  const texts = { items: {
    incomeSource: { status: 'solid', text: 'a' }, niche: { status: 'warn', text: 'b' }, audience: { status: 'solid', text: 'c' },
    timeAvailable: { status: 'solid', text: 'd' }, goal90Days: { status: 'warn', text: 'e' },
  } };
  const review = exampleReview(texts);
  assert.equal(review.length, 5);
  assert.equal(pendingWarnings(review, new Set()).length, 2);
  assert.equal(pendingWarnings(review, new Set(['niche', 'goal90Days'])).length, 0);
});

test('cada golpe al pisarlo marca 1/3, 2/3, 3/3 y el último es el más fuerte', () => {
  const [a, b, c] = [1, 2, 3].map(impactOf);
  assert.deepEqual([a.label, b.label, c.label], ['1/3', '2/3', '3/3']);
  assert.deepEqual([a.final, b.final, c.final], [false, false, true]);
  assert.ok(Math.abs(a.hitStop - 0.12) < 1e-9 && a.hitStop === IMPACT.HIT_STOP);
  assert.ok(c.hitStop > b.hitStop && c.bounce > b.bounce && c.strength > b.strength && b.strength > a.strength);
  assert.ok(a.bounce > 11, 'rebote más alto que el anterior (11)');
  assert.deepEqual([a.lifeLeft, b.lifeLeft, c.lifeLeft].map((x) => Math.round(x * 3)), [2, 1, 0]);
  assert.ok(c.vibrate.length > a.vibrate.length);
  assert.equal(impactOf(9).label, '3/3');
});

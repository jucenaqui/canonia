// Impulso (D135): física real con y sin `body.dash`, y el saliente de la primera vez.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBody, advance, respawn } from '../../src/presentation/world3d/physics3d.js';
import { BOSS, LEDGE, createImpulse, tickImpulse } from '../../src/presentation/world3d/boss-math.js';

const floor = { minX: -9.3, maxX: 40, minZ: -40, maxZ: 40, minY: -1, maxY: 0 };
const rail = { minX: -9.3, maxX: -9.1, minZ: -10, maxZ: 10, minY: 0, maxY: 0.9 }; // cristal del borde de la sala
const ledge = { minX: LEDGE.x - LEDGE.w / 2, maxX: LEDGE.x + LEDGE.w / 2, minZ: LEDGE.z - LEDGE.d / 2, maxZ: LEDGE.z + LEDGE.d / 2, minY: LEDGE.top - 0.8, maxY: LEDGE.top };
const boxes = [floor, rail, ledge];
const idle = { moveX: 0, moveZ: 0, jumpHeld: false, jumpPressed: false };
const FRAME = 1 / 60;

// Corre hacia -x desde 3 m antes del despegue, salta al llegar a `takeoffX` y, si `dash`, usa el Impulso `wait` s después de despegar.
function attempt(takeoffX, { dash, wait = 0.2 }) {
  const body = createBody({ x: takeoffX + 3, y: 0, z: LEDGE.z });
  body.onGround = true;
  const imp = createImpulse();
  let air = 0; let jumped = false;
  for (let t = 0; t < 5; t += FRAME) {
    const input = { moveX: -1, moveZ: 0, jumpHeld: true, jumpPressed: false };
    if (!jumped && body.x <= takeoffX) { input.jumpPressed = true; jumped = true; }
    advance(body, input, boxes, FRAME);
    if (dash && jumped && !body.onGround) {
      air += FRAME;
      const push = tickImpulse(imp, body, { dt: FRAME, jumpPressed: air > wait, unlocked: true });
      if (push) { body.dash = { vx: push.vx, vz: push.vz, t: push.t }; body.vy = Math.max(body.vy, push.lift); body.forcedLift = true; }
    }
    if (jumped && body.onGround && body.x < ledge.maxX) return true;
    if (body.y < -3) return false;
  }
  return false;
}

test('sin dash la física es la de siempre: la velocidad horizontal se mezcla con la palanca', () => {
  const a = createBody({ x: 0, y: 0, z: 0 }); const b = createBody({ x: 0, y: 0, z: 0 });
  b.dash = null;
  for (let i = 0; i < 120; i++) { advance(a, { ...idle, moveX: 1 }, [floor], FRAME); advance(b, { ...idle, moveX: 1 }, [floor], FRAME); }
  assert.equal(a.x, b.x);
  assert.ok(a.vx > 5.5 && a.vx <= 6.2);
});

test('con dash la velocidad horizontal se mantiene el tiempo pedido y luego se apaga sola', () => {
  const body = createBody({ x: 0, y: 5, z: 0 });
  body.dash = { vx: 0, vz: -15, t: 0.35 };
  advance(body, idle, [floor], 0.2);
  assert.equal(body.vz, -15, 'sigue a 15 m/s aunque la palanca esté quieta');
  advance(body, idle, [floor], 0.3);
  assert.equal(body.dash, null);
  assert.ok(Math.abs(body.vz) < 15);
  const far = createBody({ x: 0, y: 5, z: 0 }); far.dash = { vx: 0, vz: -15, t: 0.35 };
  far.vy = 0; respawn(far); assert.equal(far.dash, null);
});

test('la isla: con el salto normal no se alcanza, con Impulso sí', () => {
  for (const x of [-7.9, -7.0]) assert.equal(attempt(x, { dash: false }), false, `salto normal desde x=${x}`);
  for (const x of [-7.9, -7.0]) for (const wait of [0.15, 0.3, 0.45]) assert.equal(attempt(x, { dash: true, wait }), true, `Impulso desde x=${x}, ${wait}s en el aire`);
});

test('la isla está más allá del cristal de la sala, a ras de suelo y el Impulso tiene la fuerza pedida', () => {
  assert.ok(ledge.maxX < rail.minX - 4);
  assert.equal(LEDGE.top, 0);
  assert.ok(BOSS.IMPULSE_SPEED >= 14 && BOSS.IMPULSE_SPEED <= 16);
});

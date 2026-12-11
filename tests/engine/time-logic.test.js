// T026 (007), parte del motor: balanza, torre y "otra cantidad" de la zona 4, y que los pisos se alcancen y se pisen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTimeLogic, isFloorSpec, towerSolids, BALCONY } from '../../src/presentation/world3d/games/time-logic.js';
import { createTimeGame } from '../../src/presentation/world3d/games/time-game.js';
import { TIME_ZONE } from '../../src/content/world-1/zone-time.js';
import { WORLD_1_LAYOUT as L, zoneRailSegments, railColliderBoxes } from '../../src/content/world-1/layout.js';
import { reachOf, solidBox } from '../../src/presentation/world3d/zone-math.js';
import { PHYSICS3D } from '../../src/presentation/world3d/physics3d.js';

// DOM mínimo con clics: la pantalla de la semana solo usa elementos, texto y botones.
class FakeEl {
  constructor(tag) { this.tag = tag; this.children = []; this.className = ''; this.textContent = ''; this.listeners = {}; this.style = {}; this.attrs = {}; }
  append(...c) { this.children.push(...c); }
  replaceChildren(...c) { this.children = c; }
  remove() { this.removed = true; }
  focus() {}
  setAttribute(k, v) { this.attrs[k] = v; }
  addEventListener(name, fn) { this.listeners[name] = fn; }
  click() { this.listeners.click?.({}); }
  all() { return this.children.flatMap((c) => (c instanceof FakeEl ? [c, ...c.all()] : [])); }
}
globalThis.Node = FakeEl;
const keyListeners = new Set();
globalThis.document = { addEventListener: (n, fn) => { if (n === 'keydown') keyListeners.add(fn); }, removeEventListener: (n, fn) => { keyListeners.delete(fn); }, createElement: (tag) => new FakeEl(tag), createTextNode: (t) => { const n = new FakeEl('#text'); n.textContent = String(t); return n; } };

const make = () => createTimeLogic(TIME_ZONE.rulesData, TIME_ZONE.screen);

test('la balanza parte de cero: 112 horas libres; resta los bloques', () => {
  const logic = make();
  assert.deepEqual(logic.blockIds, ['work', 'family', 'rest', 'study', 'other']);
  assert.deepEqual([logic.balance().free, logic.balance().floor], [112, 10]);
  logic.setBlock('work', 48); logic.setBlock('family', 20); logic.setBlock('rest', 30);
  const b = logic.balance();
  assert.deepEqual([b.used, b.free, b.floor], [98, 14, 10]);
});

test('los bloques son enteros de 0 a 80; lo que no es número queda en 0', () => {
  const logic = make();
  assert.equal(logic.setBlock('work', 200), 80);
  assert.equal(logic.setBlock('work', -4), 0);
  assert.equal(logic.setBlock('work', '12.6'), 13);
  assert.equal(logic.setBlock('work', 'abc'), 0);
  assert.equal(logic.setBlock('work', ''), 0);
  assert.equal(logic.nudgeBlock('work', 1), 1);
  assert.equal(logic.nudgeBlock('work', -5), 0);
  assert.equal(logic.setBlock('ghost', 3), 0);
  logic.setBlock('study', 9); logic.clearBlocks();
  assert.equal(logic.balance().used, 0);
});

test('la balanza señala un piso sin elegirlo, y con cero o menos horas libres ninguno', () => {
  const logic = make();
  const pointedAt = (free) => {
    logic.clearBlocks();
    let rest = 112 - free;
    for (const id of logic.blockIds) { const v = Math.min(80, rest); logic.setBlock(id, v); rest -= v; }
    return logic.balance();
  };
  assert.deepEqual([pointedAt(11).floor, pointedAt(10).floor], [10, 10]);
  assert.deepEqual([pointedAt(9).floor, pointedAt(5).floor], [5, 5]);
  assert.deepEqual([pointedAt(4).floor, pointedAt(1).floor], [2, 2]);
  assert.deepEqual([pointedAt(0).floor, pointedAt(0).over], [null, true]);
  logic.clearBlocks(); for (const id of logic.blockIds) logic.setBlock(id, 80);
  assert.deepEqual([logic.balance().free, logic.balance().floor], [-288, null]);
});

test('otra cantidad: 1 a 40 horas, con la rutina del piso más cercano', () => {
  const logic = make();
  assert.deepEqual(logic.ownChoice('8'), { ok: true, choice: { type: 'own', hoursPerWeek: 8 }, floor: 10 });
  assert.equal(logic.ownChoice('3').floor, 2);
  assert.equal(logic.ownChoice('4').floor, 5);
  assert.equal(logic.ownChoice(' 40 ').floor, 10);
  assert.deepEqual([logic.summaryOf(1), logic.summaryOf(8)], ['1 hora a la semana', '8 horas a la semana']);
  for (const bad of ['0', '41', '-1', '2.5', 'dos', '', null, undefined]) assert.deepEqual(logic.ownChoice(bad), { ok: false, reason: 'outOfRange' }, String(bad));
});

test('las elecciones no llevan nada de los bloques', () => {
  const logic = make();
  logic.setBlock('work', 47);
  assert.deepEqual(logic.floorChoice(5), { type: 'floor', floor: 5 });
  assert.equal(logic.floorChoice(3), null);
  assert.deepEqual(Object.keys(logic.ownChoice('6').choice), ['type', 'hoursPerWeek']);
});

test('la torre tiene tres pisos que suben, cada uno con su rutina y su cartel, y su id es el choiceId', () => {
  const specs = make().floorSpecs();
  assert.deepEqual(specs.map((s) => s.id), ['2', '5', '10']);
  assert.ok(specs.every((s) => isFloorSpec(s) && s.choosable && s.action === 'Probar este piso' && s.shape === 'none' && s.solid === 0 && s.ringY === s.height));
  assert.deepEqual(specs.map((s) => s.short), TIME_ZONE.rulesData.floors.map((f) => f.routine));
  assert.deepEqual(specs.map((s) => s.sign.lines), [['2 h a la semana', '2 publicaciones'], ['5 h a la semana', '3 publicaciones'], ['10 h a la semana', '5 publicaciones']]);
  assert.deepEqual(specs.map((s) => s.height), [0.7, 1.4, 2.1]);
  assert.deepEqual(specs.map((s) => s.color), [0x19c6e6, 0x7b5cff, 0xd9b25a]);
  const apex = PHYSICS3D.JUMP_SPEED ** 2 / (2 * PHYSICS3D.GRAVITY);
  [0.7, 1.4, 2.1].reduce((below, h) => { assert.ok(h - below < apex - 0.5, `escalón de ${h - below} m`); return h; }, 0);
});

test('se sube de un piso a otro saltando: la separación cabe en el salto con margen y los escalones son bajos', () => {
  const logic = make(); const specs = logic.floorSpecs();
  const R = BALCONY.size * BALCONY.disc; // radio del disco
  const g = PHYSICS3D.GRAVITY; const v = PHYSICS3D.JUMP_SPEED;
  for (const [a, b] of [[specs[0], specs[1]], [specs[1], specs[2]]]) {
    const rise = b.height - a.height;
    const flight = (v + Math.sqrt(v * v - 2 * g * rise)) / g; // tiempo hasta caer a la altura del siguiente
    const reach = PHYSICS3D.SPEED * flight;
    const gap = Math.hypot(b.x - a.x, b.z - a.z) - 2 * R;
    assert.ok(gap > 0.5 && gap + 1 < reach, `separación ${gap.toFixed(2)} m, alcance ${reach.toFixed(2)} m`);
  }
  const steps = logic.steps(0).sort((p, q) => p.maxY - q.maxY);
  const heights = [0, ...steps.map((s) => s.maxY), specs[0].height];
  heights.slice(1).forEach((h, i) => assert.ok(h - heights[i] <= PHYSICS3D.STEP_UP, `escalón de ${(h - heights[i]).toFixed(2)} m`));
});

test('la torre y los balcones caben en la zona, no tocan los pasillos de 4 m ni los objetos fijos, y se llega a cada objeto', () => {
  const zone = L.zones.find((z) => z.id === 'timeAvailable');
  const fixed = L.zoneObjects.timeAvailable.map((o) => ({ id: o.id, box: solidBox(o, zone.top) })).filter((o) => o.box);
  const tower = towerSolids(zone.top).map((box) => ({ id: box.id, box }));
  const boxes = [...fixed, ...tower];
  for (const { id, box } of boxes) {
    assert.ok(box.minX >= zone.x - zone.w / 2 && box.maxX <= zone.x + zone.w / 2 && box.minZ >= zone.z - zone.d / 2 && box.maxZ <= zone.z + zone.d / 2, `${id} se sale`);
    // Pasillos libres: norte (x de 24 a 28, hasta z = 25) y oeste (z de 23 a 27, hasta x = 26).
    const inNorth = box.maxX > zone.x - 2 && box.minX < zone.x + 2 && box.minZ < zone.z;
    const inWest = box.minX < zone.x && box.maxZ > zone.z - 2 && box.minZ < zone.z + 2;
    assert.ok(!inNorth && !inWest, `${id} invade un pasillo`);
  }
  // Entre objetos fijos y la torre, nada se solapa (los balcones y escalones de la torre sí se tocan entre sí, a propósito).
  for (const a of fixed) for (const b of tower) {
    assert.ok(a.box.maxX <= b.box.minX || b.box.maxX <= a.box.minX || a.box.maxZ <= b.box.minZ || b.box.maxZ <= a.box.minZ, `${a.id} se solapa con ${b.id}`);
  }
  for (const [i, a] of fixed.entries()) for (const b of fixed.slice(i + 1)) {
    assert.ok(a.box.maxX <= b.box.minX || b.box.maxX <= a.box.minX || a.box.maxZ <= b.box.minZ || b.box.maxZ <= a.box.minZ, `${a.id} se solapa con ${b.id}`);
  }
  const R = PHYSICS3D.RADIUS;
  // Solo estorba lo que el personaje no sube andando: una caja baja (escalón) se pisa, no cierra el paso.
  const solids = [...boxes.map((b) => b.box).filter((b) => b.maxY - zone.top > PHYSICS3D.STEP_UP), ...railColliderBoxes(zoneRailSegments(zone, L.bridges))];
  const blocked = (x, z) => solids.some((b) => x + R > b.minX && x - R < b.maxX && z + R > b.minZ && z - R < b.maxZ);
  const step = 0.2;
  const bridge = L.bridges.find((b) => b.to === 'timeAvailable');
  const start = [Math.round(bridge.x / step), Math.round((zone.z - zone.d / 2 + 1) / step)];
  const seen = new Set([start.join(',')]); const queue = [start];
  while (queue.length) {
    const [i, j] = queue.pop();
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ni = i + di; const nj = j + dj; const x = ni * step; const z = nj * step; const k = `${ni},${nj}`;
      if (seen.has(k) || blocked(x, z) || Math.abs(x - zone.x) > zone.w / 2 || Math.abs(z - zone.z) > zone.d / 2) continue;
      seen.add(k); queue.push([ni, nj]);
    }
  }
  const walkTo = (o) => [...seen].some((k) => { const [i, j] = k.split(',').map(Number); return Math.hypot(i * step - o.x, j * step - o.z) <= reachOf(o); });
  for (const o of L.zoneObjects.timeAvailable) assert.ok(walkTo(o), `no se llega al alcance de ${o.id}`);
  // El primer balcón se alcanza por los escalones; los demás se suben saltando desde el anterior.
  const first = make().floorSpecs()[0];
  const lastStep = make().steps(zone.top).sort((p, q) => q.maxY - p.maxY)[0];
  assert.ok([...seen].some((k) => { const [i, j] = k.split(',').map(Number); return i * step > lastStep.minX && i * step < lastStep.maxX && j * step < lastStep.minZ - 0.4 && j * step > lastStep.minZ - 1.4; }), 'no se llega a los escalones');
  assert.ok(lastStep.maxZ - (first.z - BALCONY.size / 2) < 0.05, 'el escalón alto toca el balcón');
});

test('el juego pone los pisos; "Probar este piso" abre la semana y elegir desde ahí solo pide la tarjeta (no aprueba) sin IA', () => {
  const added = []; const requests = []; const said = []; const stars = []; let open = 0;
  const forbidden = () => { throw new Error('la zona 4 no pide nada a la IA ni informa señales'); };
  const container = new FakeEl('div');
  const game = createTimeGame({
    zoneId: 'timeAvailable', container, content: { rulesData: TIME_ZONE.rulesData, screen: TIME_ZONE.screen },
    runtime: { addObjects: (_zone, specs) => added.push(...specs), markRecommended: (_zone, id) => stars.push(id) },
    say: (key) => said.push(key), requestApproval: (choice) => requests.push(choice), setScreenOpen: (v) => { open += v ? 1 : -1; },
    requestProposals: forbidden, checkGoal: forbidden,
  });
  assert.deepEqual(added.map((s) => s.id), ['2', '5', '10']);
  game.onAction({ zoneId: 'timeAvailable', id: '5', kind: 'floor', spec: added[1] });
  assert.deepEqual(requests, []); // abrir la semana no pide la tarjeta
  assert.equal(open, 1);
  const screen = container.children[0];
  const find = (text) => screen.all().find((n) => n.tag === 'button' && n.textContent === text);
  const options = () => screen.all().filter((n) => n.className === 'week-option');
  const has = (text) => screen.all().some((n) => n.textContent === text);
  const days = () => screen.all().filter((n) => n.className.split(' ')[0] === 'week-day');
  // Portada: piso, pregunta, explicación, "Empezar la semana" y "Salir"; tira de 7 días sin día resaltado; barras en 50 y 100.
  assert.ok(has('Piso de 5 horas a la semana') && has('¿Aguantas una semana con este ritmo?'));
  assert.ok(find('Empezar la semana') && find('Salir'));
  assert.equal(days().length, 7);
  assert.equal(days().filter((d) => d.className.includes('is-today')).length, 0);
  assert.ok(has('50') && has('100'));
  game.onAction({ zoneId: 'timeAvailable', id: '2', kind: 'floor', spec: added[0] }); // con la semana abierta no abre otra
  assert.equal(container.children.length, 1);
  find('Empezar la semana').click();
  assert.ok(has('Lunes · crear') && has('Toca crear tu contenido: 2 horas.'));
  assert.equal(options().length, 2);
  assert.equal(days()[0].className.includes('is-today'), true);
  options()[0].click(); // lunes: lo hago hoy
  assert.ok(has('+12 constancia'), 'texto flotante de constancia');
  assert.ok(has('Bien: empezar la semana cumpliendo da impulso.') && has('62'));
  assert.equal(days()[0].className.includes('is-ok'), true);
  assert.equal(requests.length, 0);
  find('Siguiente día').click();
  assert.ok(has('Martes · editar'));
  for (let i = 0; i < 5; i += 1) { options()[0].click(); if (i < 4) find('Siguiente día').click(); }
  assert.ok(find('Ver cómo te fue'), 'último día');
  assert.equal(find('Elegir este piso'), undefined, 'no se puede elegir antes del final');
  find('Ver cómo te fue').click();
  assert.ok(has('¡Tu semana aguantó!') && find('Elegir este piso') && find('Jugar otra vez'));
  assert.equal(requests.length, 0, 'aguantar la semana tampoco aprueba');
  find('Jugar otra vez').click();
  assert.ok(find('Empezar la semana') && has('50'));
  find('Empezar la semana').click();
  for (let i = 0; i < 5; i += 1) { options()[0].click(); if (i < 4) find('Siguiente día').click(); }
  find('Siguiente día').click();
  options()[0].click(); find('Ver cómo te fue').click();
  find('Elegir este piso').click();
  assert.deepEqual(requests, [{ type: 'floor', floor: 5 }]);
  assert.deepEqual(said, ['timeAvailable.floor.5']);
  assert.equal(open, 0, 'la semana se cerró');
  game.onCommand('setChosen', { zoneId: 'timeAvailable', optionId: '5' });
  assert.deepEqual(stars, [null]);
  game.destroy();
});

test('al quemarse sale "Elegir este piso igual" y el final nombra el día; "a medias" también deja elegir igual', () => {
  const added = []; const requests = []; let open = 0;
  const container = new FakeEl('div');
  const game = createTimeGame({
    zoneId: 'timeAvailable', container, content: { rulesData: TIME_ZONE.rulesData, screen: TIME_ZONE.screen },
    runtime: { addObjects: (_z, specs) => added.push(...specs), markRecommended() {} },
    say() {}, requestApproval: (c) => requests.push(c), setScreenOpen: (v) => { open += v ? 1 : -1; },
  });
  const screen = () => container.children[container.children.length - 1];
  const find = (text) => screen().all().find((n) => n.tag === 'button' && n.textContent === text);
  const options = () => screen().all().filter((n) => n.className === 'week-option');
  game.onAction({ zoneId: 'timeAvailable', id: '10', kind: 'floor', spec: added[2] });
  find('Empezar la semana').click();
  for (let i = 0; i < 3; i += 1) { options()[0].click(); find('Siguiente día').click(); } // lunes, martes, jueves
  options()[0].click(); // viernes: se acaba la energía
  assert.ok(screen().all().some((n) => n.textContent === 'Te quemaste el viernes'));
  assert.equal(find('Siguiente día'), undefined);
  assert.ok(find('Elegir este piso igual'));
  assert.equal(find('Elegir este piso'), undefined);
  find('Jugar otra vez').click();
  assert.ok(find('Empezar la semana'));
  find('Salir').click();
  assert.equal(requests.length, 0);
  game.onAction({ zoneId: 'timeAvailable', id: '5', kind: 'floor', spec: added[1] });
  find('Empezar la semana').click();
  const half = [1, 1, 2, 2, 0, 1];
  half.forEach((pick, i) => { options()[pick].click(); if (i < 5) find('Siguiente día').click(); });
  assert.ok(find('Ver cómo te fue'));
  find('Ver cómo te fue').click();
  assert.ok(screen().all().some((n) => n.textContent === 'Llegaste, pero a medias'));
  find('Elegir este piso igual').click();
  assert.deepEqual(requests, [{ type: 'floor', floor: 5 }]);
  assert.equal(open, 0);
  game.destroy();
});

test('"Salir" y Escape cierran la semana sin elegir nada y devuelven el juego a como estaba', () => {
  const requests = []; let open = 0; const added = [];
  const container = new FakeEl('div');
  const game = createTimeGame({
    zoneId: 'timeAvailable', container, content: { rulesData: TIME_ZONE.rulesData, screen: TIME_ZONE.screen },
    runtime: { addObjects: (_z, specs) => added.push(...specs), markRecommended() {} },
    say() {}, requestApproval: (c) => requests.push(c), setScreenOpen: (v) => { open += v ? 1 : -1; },
  });
  const find = (el, text) => el.all().find((n) => n.tag === 'button' && n.textContent === text);
  const openIt = () => { game.onAction({ zoneId: 'timeAvailable', id: '2', kind: 'floor', spec: added[0] }); return container.children[container.children.length - 1]; };
  let screen = openIt();
  find(screen, 'Salir').click(); // en la portada
  assert.deepEqual([open, screen.removed, requests.length, keyListeners.size], [0, true, 0, 0]);
  screen = openIt();
  find(screen, 'Empezar la semana').click();
  screen.all().filter((el) => el.className === 'week-option')[0].click();
  const [exit] = screen.all().filter((n) => n.tag === 'button' && n.className === 'week-exit'); // a mitad, el botón de la cabecera
  exit.click();
  assert.deepEqual([open, screen.removed, requests.length], [0, true, 0]);
  screen = openIt();
  find(screen, 'Empezar la semana').click();
  keyListeners.forEach((fn) => fn({ key: 'Escape', preventDefault() {} }));
  assert.deepEqual([open, screen.removed, requests.length, keyListeners.size], [0, true, 0, 0]);
  screen = openIt(); // se puede abrir de nuevo y vuelve a empezar desde cero
  assert.ok(find(screen, 'Empezar la semana'));
  game.destroy();
});

test('el juego no pide nada si no hay escenario (sin three.js) y lo limpia al destruir', () => {
  const removed = []; const added = [];
  const game = createTimeGame({
    zoneId: 'timeAvailable', container: new FakeEl('div'), content: { rulesData: TIME_ZONE.rulesData, screen: TIME_ZONE.screen },
    runtime: { addObjects() {}, markRecommended() {} }, say() {}, requestApproval() {}, setScreenOpen() {},
    layout: { zone: { top: 1.5 } },
    stage: { scene: null, addSolid: (box) => { added.push(box); return box; }, removeSolid: (box) => removed.push(box) },
  });
  assert.equal(added.length, 0); // sin `scene` no se añade nada
  game.destroy();
  assert.equal(removed.length, 0);
});

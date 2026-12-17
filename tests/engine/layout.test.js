// T017: la distribución del Mundo 1 se puede recorrer (spec 006/FR-011, FR-012).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WORLD_1_LAYOUT, boxOf, polar, plazaRailSegments, bridgeRailSegments, zoneRailSegments, railColliderBoxes } from '../../src/content/world-1/layout.js';
import { reachOf, ringRadius } from '../../src/presentation/world3d/zone-math.js';
import { PHYSICS3D, createBody, advance } from '../../src/presentation/world3d/physics3d.js';
import { ASSIST } from '../../src/presentation/world3d/assist-math.js';

const pieces = ['incomeSource', 'niche', 'audience', 'timeAvailable', 'goal90Days'];

test('hay una zona por pieza de F01, en el orden de la factoría', () => {
  assert.deepEqual(WORLD_1_LAYOUT.zones.map((z) => z.id), pieces);
});

test('solo el primer puente está abierto al empezar; cada zona abre el siguiente', () => {
  const [first, ...rest] = WORLD_1_LAYOUT.bridges;
  assert.equal(first.opensAfter, null);
  assert.deepEqual(rest.map((b) => b.opensAfter), pieces);
});

test('la sala circular tiene suelo en todo su borde: nadie se cae donde se ve suelo', () => {
  const strips = WORLD_1_LAYOUT.plazaBoxes.map((s) => boxOf(s));
  const r = WORLD_1_LAYOUT.plaza.radius - PHYSICS3D.RADIUS;
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const x = Math.sin(a) * r; const z = Math.cos(a) * r;
    assert.ok(strips.some((b) => x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ), `sin suelo en ${(a * 180 / Math.PI).toFixed(0)}°`);
  }
});

test('el personaje aparece sobre la plaza', () => {
  const plaza = boxOf(WORLD_1_LAYOUT.plaza);
  const { x, z } = WORLD_1_LAYOUT.spawn;
  assert.ok(x > plaza.minX && x < plaza.maxX && z > plaza.minZ && z < plaza.maxZ);
});

test('cada puente toca sus dos orillas y, en el sentido del recorrido, las subidas se hacen sin saltar', () => {
  const places = new Map([['plaza', WORLD_1_LAYOUT.plaza], ...WORLD_1_LAYOUT.zones.map((z) => [z.id, z])]);
  let from = 'plaza';
  for (const bridge of WORLD_1_LAYOUT.bridges) {
    const b = boxOf(bridge);
    for (const id of [from, bridge.to]) {
      const p = boxOf(places.get(id));
      const gapX = Math.max(0, p.minX - b.maxX, b.minX - p.maxX);
      const gapZ = Math.max(0, p.minZ - b.maxZ, b.minZ - p.maxZ);
      assert.ok(gapX < PHYSICS3D.RADIUS * 2 && gapZ < PHYSICS3D.RADIUS * 2, `${bridge.to}: hueco con ${id}`);
    }
    // Bajar se puede siempre; subir, solo escalones bajos (spec 006/FR-007).
    assert.ok(bridge.top - places.get(from).top <= PHYSICS3D.STEP_UP, `${bridge.to}: subida al puente`);
    assert.ok(places.get(bridge.to).top - bridge.top <= PHYSICS3D.STEP_UP, `${bridge.to}: subida a la orilla`);
    from = bridge.to;
  }
});

// --- Ambientación de PIX Central (T050/T051): lo colocado no cierra las salidas ------------------

const L = WORLD_1_LAYOUT;
const BRIDGE_HALF = 1.38; // medio ancho útil de los puentes que salen de la sala (entre las caras de sus cristales)

/** Objetos redondos que se colocan en la sala: centro y radio aproximado de su huella. */
function roundObstacles() {
  return [
    ...L.plazaPortals.map((p) => ({ name: `portal ${p.id}`, ...polar(p.angle, p.radius), r: 1.8 })),
    ...L.plazaVisitors.map((v, i) => ({ name: `visitante ${i}`, ...polar(v.angle, v.radius), r: 0.4 })),
    ...L.plazaCapsules.map((a, i) => ({ name: `cápsula ${i}`, ...polar(a, L.plaza.radius - 1.6), r: 1 })),
    ...L.plazaPlanters.map((a, i) => ({ name: `jardinera ${i}`, ...polar(a, L.plaza.radius - 2.4), r: 1.41 })),
  ];
}

/** Franja de una salida: las salidas van a 0 o 180 grados, así que la franja está alineada con un eje. */
function exitStrip(angle) {
  const dx = Math.round(Math.sin(angle)); const dz = Math.round(Math.cos(angle));
  assert.ok(Math.abs(dx) + Math.abs(dz) === 1, 'las salidas de la sala van en la dirección de un eje');
  // Desde el borde del reactor hasta el final del borde de la sala.
  const reach = [2.6, L.plaza.radius + 1.7];
  return dx === 0
    ? { minX: -BRIDGE_HALF, maxX: BRIDGE_HALF, minZ: Math.min(dz * reach[0], dz * reach[1]), maxZ: Math.max(dz * reach[0], dz * reach[1]) }
    : { minZ: -BRIDGE_HALF, maxZ: BRIDGE_HALF, minX: Math.min(dx * reach[0], dx * reach[1]), maxX: Math.max(dx * reach[0], dx * reach[1]) };
}
const boxesOverlap = (a, b) => a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ;

test('portales, visitantes, cápsulas y jardineras no tapan la salida de ningún puente', () => {
  for (const exit of L.plazaExits) {
    const strip = exitStrip(exit);
    for (const o of roundObstacles()) {
      assert.ok(!boxesOverlap(strip, { minX: o.x - o.r, maxX: o.x + o.r, minZ: o.z - o.r, maxZ: o.z + o.r }), `${o.name} tapa la salida a ${(exit * 180 / Math.PI).toFixed(0)}°`);
    }
  }
});

test('el cristal del borde de la sala deja libre cada salida y cada portal, y sus cajas de choque también', () => {
  const segments = plazaRailSegments(L);
  assert.ok(segments.length > 20, 'hay cristal alrededor de la sala');
  const boxes = railColliderBoxes(segments);
  for (const exit of L.plazaExits) {
    const strip = exitStrip(exit);
    assert.ok(boxes.every((b) => !boxesOverlap(strip, b)), `una caja de la cristal cierra la salida a ${(exit * 180 / Math.PI).toFixed(0)}°`);
  }
  for (const p of L.plazaPortals) {
    const at = polar(p.angle, p.radius);
    assert.ok(boxes.every((b) => !boxesOverlap({ minX: at.x - 1.64, maxX: at.x + 1.64, minZ: at.z - 1.64, maxZ: at.z + 1.64 }, b)), `el cristal choca con el portal ${p.id}`);
  }
  // La cristal queda dentro del suelo: nadie llega al borde.
  for (const s of segments) assert.ok(Math.hypot(s.x1, s.z1) < L.plaza.radius && Math.hypot(s.x2, s.z2) < L.plaza.radius);
});

test('los portales miran al centro, no coinciden con las salidas y entran enteros en la sala', () => {
  assert.ok(L.plazaPortals.length >= 2 && L.plazaPortals.length <= 3);
  for (const p of L.plazaPortals) {
    for (const exit of L.plazaExits) assert.ok(Math.abs(Math.atan2(Math.sin(p.angle - exit), Math.cos(p.angle - exit))) > 0.8, `${p.id} está demasiado cerca de una salida`);
    assert.ok(p.radius + 0.9 <= L.plaza.radius, `${p.id} se sale del suelo`);
  }
});

test('hay de 4 a 6 visitantes con altura de persona, dentro de la sala y sin pisarse entre sí ni con el resto', () => {
  const visitors = L.plazaVisitors;
  assert.ok(visitors.length >= 4 && visitors.length <= 6);
  for (const v of visitors) {
    assert.ok(v.height >= 1.65 && v.height <= 1.75, `altura ${v.height}`);
    assert.ok(v.radius > L.reactor.size / 2 + 0.8 && v.radius < L.plaza.radius - 2, 'en la sala, fuera del reactor y del borde');
  }
  assert.deepEqual([...new Set(visitors.map((v) => v.model))].sort(), ['visitante-a', 'visitante-b']);
  const all = roundObstacles();
  for (const [i, a] of all.entries()) {
    for (const b of all.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) >= Math.min(a.r, b.r) + 0.4, `${a.name} y ${b.name} se pisan`);
  }
});


test('los puentes miden de 4 a 7 m de largo, 3 m o más de ancho y las zonas son grandes y no se solapan', () => {
  for (const bridge of L.bridges) {
    const length = Math.max(bridge.w, bridge.d); const width = Math.min(bridge.w, bridge.d);
    assert.ok(length >= 4 && length <= 7, `${bridge.to}: largo ${length}`);
    assert.ok(width >= 3, `${bridge.to}: ancho ${width}`);
  }
  for (const z of L.zones) assert.ok(z.w >= 20 && z.d >= 18, `${z.id} es pequeña`);
  const rects = [L.plaza, ...L.zones].map((p) => boxOf(p));
  for (const [i, a] of rects.entries()) for (const b of rects.slice(i + 1)) assert.ok(!boxesOverlap(a, b), 'dos zonas se solapan');
  // Entre dos zonas contiguas hay sitio para un puente.
  for (const [i, a] of L.zones.entries()) for (const b of L.zones.slice(i + 1)) {
    const A = boxOf(a); const B = boxOf(b);
    const gap = Math.max(B.minX - A.maxX, A.minX - B.maxX, B.minZ - A.maxZ, A.minZ - B.maxZ);
    assert.ok(gap >= 4, `${a.id} y ${b.id} están muy juntas`);
  }
});

test('los puentes conservan un ancho útil de 1,6 m o más entre sus cristales', () => {
  for (const bridge of L.bridges) {
    const boxes = railColliderBoxes(bridgeRailSegments(bridge));
    assert.ok(boxes.length > 0);
    const alongZ = bridge.d >= bridge.w;
    const centre = alongZ ? bridge.x : bridge.z;
    const inner = boxes.map((b) => (alongZ ? (b.minX > centre ? b.minX - centre : centre - b.maxX) : (b.minZ > centre ? b.minZ - centre : centre - b.maxZ)));
    assert.ok(Math.min(...inner) * 2 >= 1.6, `${bridge.to}: ancho útil ${(Math.min(...inner) * 2).toFixed(2)}`);
  }
});

test('el cristal de cada zona deja hueco solo donde llega un puente', () => {
  for (const zone of L.zones) {
    const boxes = railColliderBoxes(zoneRailSegments(zone, L.bridges));
    assert.ok(boxes.length > 0);
    for (const bridge of L.bridges) {
      const walk = { minX: bridge.x - bridge.w / 2 + 0.3, maxX: bridge.x + bridge.w / 2 - 0.3, minZ: bridge.z - bridge.d / 2 + 0.3, maxZ: bridge.z + bridge.d / 2 - 0.3 };
      for (const b of boxes) assert.ok(!boxesOverlap(walk, b), `${zone.id}: cristal sobre el puente a ${bridge.to}`);
    }
  }
});

/**
 * Recorre todo lo que se puede caminar (con todos los puentes abiertos) con un personaje de radio 0,3 m
 * y comprueba que, con los cristales y los objetos sólidos puestos, nunca llega a un punto sin suelo.
 */
test('los cristales no dejan huecos por donde caerse: desde cualquier punto alcanzable no se llega al vacío', () => {
  const floors = [...L.plazaBoxes, ...L.zones, ...L.bridges].map((p) => boxOf(p));
  const solids = [
    ...railColliderBoxes(plazaRailSegments(L)),
    ...L.zones.flatMap((z) => railColliderBoxes(zoneRailSegments(z, L.bridges))),
    ...L.bridges.flatMap((b) => railColliderBoxes(bridgeRailSegments(b))),
    { minX: -L.reactor.size / 2, maxX: L.reactor.size / 2, minZ: -L.reactor.size / 2, maxZ: L.reactor.size / 2 },
    // Portales: caja aproximada de su huella (3,3 m de ancho por 1,6 de fondo), girada según el ángulo.
    ...L.plazaPortals.map((p) => {
      const c = polar(p.angle, p.radius); const alongX = Math.abs(Math.sin(p.angle)) < 0.5;
      const hx = alongX ? 1.64 : 0.8; const hz = alongX ? 0.8 : 1.64;
      return { minX: c.x - hx, maxX: c.x + hx, minZ: c.z - hz, maxZ: c.z + hz };
    }),
    ...roundObstacles().filter((o) => !o.name.startsWith('portal')).map((o) => ({ minX: o.x - o.r * 0.7, maxX: o.x + o.r * 0.7, minZ: o.z - o.r * 0.7, maxZ: o.z + o.r * 0.7 })),
  ];
  const R = PHYSICS3D.RADIUS; const step = 0.2;
  const standing = (x, z) => floors.some((f) => x >= f.minX && x <= f.maxX && z >= f.minZ && z <= f.maxZ);
  const blocked = (x, z) => solids.some((b) => x + R > b.minX && x - R < b.maxX && z + R > b.minZ && z - R < b.maxZ);
  const key = (i, j) => `${i},${j}`;
  const start = [Math.round(L.spawn.x / step), Math.round(L.spawn.z / step)];
  const seen = new Set([key(...start)]);
  const queue = [start];
  const falls = [];
  while (queue.length) {
    const [i, j] = queue.pop();
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ni = i + di; const nj = j + dj; const k = key(ni, nj);
      if (seen.has(k)) continue;
      const x = ni * step; const z = nj * step;
      if (blocked(x, z)) continue;
      seen.add(k);
      if (!standing(x, z)) { falls.push([x.toFixed(1), z.toFixed(1)]); continue; }
      queue.push([ni, nj]);
    }
  }
  assert.deepEqual(falls.slice(0, 5), [], `se puede caer al vacío en ${falls.length} puntos`);
  for (const zone of L.zones) assert.ok(seen.has(key(Math.round(zone.x / step), Math.round(zone.z / step))), `no se llega a ${zone.id}`);
});

// --- Objetos con acción de las zonas (T023) ---------------------------------------------------------

test('los objetos de la zona de fuente de ingreso: una máquina por opción, "Otra" y "Recomiéndame", dentro de la zona', () => {
  const zone = L.zones.find((z) => z.id === 'incomeSource');
  const objects = L.zoneObjects.incomeSource;
  assert.deepEqual(objects.filter((o) => o.kind === 'option').map((o) => o.id), ['ugc', 'affiliate', 'digital', 'subscriptions', 'sponsorships']);
  assert.equal(objects.filter((o) => o.kind === 'other').length, 1);
  assert.equal(objects.filter((o) => o.kind === 'recommend').length, 1);
  for (const o of objects) {
    assert.ok(Math.abs(o.x - zone.x) + 1.2 <= zone.w / 2 && Math.abs(o.z - zone.z) + 1.2 <= zone.d / 2, `${o.id} queda pegado al borde de la zona`);
  }
});

test('lo colocado en la zona no tapa el pasillo desde el puente y no se pisa entre sí', () => {
  const zone = L.zones.find((z) => z.id === 'incomeSource');
  const bridge = L.bridges.find((b) => b.to === 'incomeSource');
  const objects = L.zoneObjects.incomeSource;
  // Pasillo: desde la llegada del puente hacia el centro de la zona, de 4 m de ancho.
  const corridor = { minX: bridge.x - 2, maxX: bridge.x + 2, minZ: zone.z - 4, maxZ: zone.z + zone.d / 2 };
  for (const o of objects) {
    const r = Math.max(o.solid, 0.5) + 0.4;
    assert.ok(!boxesOverlap(corridor, { minX: o.x - r, maxX: o.x + r, minZ: o.z - r, maxZ: o.z + r }), `${o.id} tapa el pasillo de entrada`);
  }
  for (const [i, a] of objects.entries()) for (const b of objects.slice(i + 1)) {
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) >= 2.4, `${a.id} y ${b.id} están muy juntos`);
  }
});

test('desde la entrada de la zona se llega a cada objeto con acción sin que otro objeto cierre el paso', () => {
  const zone = L.zones.find((z) => z.id === 'incomeSource');
  const objects = L.zoneObjects.incomeSource;
  const R = PHYSICS3D.RADIUS;
  const solids = objects.filter((o) => o.solid).map((o) => ({ minX: o.x - o.solid, maxX: o.x + o.solid, minZ: o.z - o.solid, maxZ: o.z + o.solid }));
  const rails = railColliderBoxes(zoneRailSegments(zone, L.bridges));
  const blocked = (x, z) => [...solids, ...rails].some((b) => x + R > b.minX && x - R < b.maxX && z + R > b.minZ && z - R < b.maxZ);
  const step = 0.2; const key = (i, j) => `${i},${j}`;
  const start = [Math.round(L.bridges.find((b) => b.to === 'incomeSource').x / step), Math.round((zone.z + zone.d / 2 - 1) / step)];
  const seen = new Set([key(...start)]); const queue = [start];
  while (queue.length) {
    const [i, j] = queue.pop();
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ni = i + di; const nj = j + dj; const x = ni * step; const z = nj * step;
      if (seen.has(key(ni, nj)) || blocked(x, z) || Math.abs(x - zone.x) > zone.w / 2 || Math.abs(z - zone.z) > zone.d / 2) continue;
      seen.add(key(ni, nj)); queue.push([ni, nj]);
    }
  }
  for (const o of objects) {
    const reachable = [...seen].some((k) => { const [i, j] = k.split(',').map(Number); return Math.hypot(i * step - o.x, j * step - o.z) <= reachOf(o); });
    assert.ok(reachable, `no se llega al alcance de ${o.id}`);
  }
});

// --- Entrar caminando a la primera zona, sin saltar ni rodear ---------------------------------------

test('desde el inicio se llega caminando a la primera zona por el puente abierto, con holgura y sin saltar nada', () => {
  const R = PHYSICS3D.RADIUS + 0.3; // un personaje más ancho que el real: la palanca táctil no es precisa
  const bridge = L.bridges[0];
  const zone = L.zones.find((z) => z.id === bridge.to);
  // Todo lo que bloquea sin poder saltarse (los cristales de 0,9 m sí se saltan, pero aquí no se cuenta con ello).
  const solids = [
    ...railColliderBoxes(plazaRailSegments(L)),
    ...railColliderBoxes(zoneRailSegments(zone, L.bridges)),
    ...railColliderBoxes(bridgeRailSegments(bridge)),
    { minX: -L.reactor.size / 2, maxX: L.reactor.size / 2, minZ: -L.reactor.size / 2, maxZ: L.reactor.size / 2 },
    ...roundObstacles().filter((o) => !o.name.startsWith('portal')).map((o) => ({ minX: o.x - o.r * 0.7, maxX: o.x + o.r * 0.7, minZ: o.z - o.r * 0.7, maxZ: o.z + o.r * 0.7 })),
    ...L.zoneObjects[zone.id].filter((o) => o.solid).map((o) => ({ minX: o.x - o.solid, maxX: o.x + o.solid, minZ: o.z - o.solid, maxZ: o.z + o.solid })),
  ];
  // Los visitantes de la sala nunca están sobre el eje del puente ni sobre su salida.
  for (const v of L.plazaVisitors) {
    const p = polar(v.angle, v.radius);
    assert.ok(Math.abs(p.x) > bridge.w / 2 + 0.4 + R || Math.abs(p.z) < L.plaza.radius - 3, `un visitante queda en el camino del puente (${p.x.toFixed(1)}, ${p.z.toFixed(1)})`);
  }
  const floors = [...L.plazaBoxes, zone, bridge].map((p) => boxOf(p));
  const standing = (x, z) => floors.some((f) => x >= f.minX && x <= f.maxX && z >= f.minZ && z <= f.maxZ);
  const blocked = (x, z) => solids.some((b) => x + R > b.minX && x - R < b.maxX && z + R > b.minZ && z - R < b.maxZ);
  const step = 0.1; const key = (i, j) => `${i},${j}`;
  const start = [Math.round(L.spawn.x / step), Math.round(L.spawn.z / step)];
  const seen = new Set([key(...start)]); const queue = [start];
  while (queue.length) {
    const [i, j] = queue.pop();
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ni = i + di; const nj = j + dj; const x = ni * step; const z = nj * step;
      if (seen.has(key(ni, nj)) || blocked(x, z) || !standing(x, z)) continue;
      seen.add(key(ni, nj)); queue.push([ni, nj]);
    }
  }
  const reached = (x, z) => seen.has(key(Math.round(x / step), Math.round(z / step)));
  assert.ok(reached(bridge.x, bridge.z), 'no se llega al puente caminando');
  assert.ok(reached(bridge.x, zone.z + zone.d / 2 - 0.5), 'no se pasa del puente a la zona caminando');
  assert.ok(reached(zone.x, zone.z), 'no se llega al centro de la zona caminando');
});

// --- Objetos de las zonas con juego propio (007, T012/T013) ------------------------------------------

const PLAYED = ['niche', 'audience', 'timeAvailable', 'goal90Days'];
const objectRadius = (o) => Math.max(o.solid ?? 0, 0.5) + 0.4;

/** Puentes que tocan una zona (el que llega y el que sale) y el lado por el que entran. */
function bridgesOf(zone) {
  return WORLD_1_LAYOUT.bridges.filter((b) => b.to === zone.id || b.opensAfter === zone.id).map((b) => {
    const horizontal = Math.abs(b.x - zone.x) / (zone.w / 2) > Math.abs(b.z - zone.z) / (zone.d / 2);
    const sign = Math.sign(horizontal ? b.x - zone.x : b.z - zone.z);
    // Punto de la orilla, medio metro dentro de la zona.
    const inside = horizontal ? { x: zone.x + sign * (zone.w / 2 - 0.5), z: b.z } : { x: b.x, z: zone.z + sign * (zone.d / 2 - 0.5) };
    // Pasillo de 4 m de ancho desde la orilla hasta el centro de la zona.
    const corridor = horizontal
      ? { minX: Math.min(zone.x, inside.x), maxX: Math.max(zone.x, inside.x), minZ: b.z - 2, maxZ: b.z + 2 }
      : { minX: b.x - 2, maxX: b.x + 2, minZ: Math.min(zone.z, inside.z), maxZ: Math.max(zone.z, inside.z) };
    return { bridge: b, inside, corridor };
  });
}

const OBJECT_SETS = [
  ...PLAYED.map((id) => [id, WORLD_1_LAYOUT.zoneObjects[id], id]),
  ['niche', WORLD_1_LAYOUT.nicheStalls, 'niche (escalada, 11 objetos)'], // 007 T060: lo que sustituye a las señales en T062
];

for (const [zoneId, objects, tag] of OBJECT_SETS) {
  const zone = WORLD_1_LAYOUT.zones.find((z) => z.id === zoneId);

  test(`zona ${tag}: hay objetos, con id único, dentro de la zona, separados y sin tapar puentes ni centro`, () => {
    assert.ok(objects?.length > 0, 'la zona no declara objetos');
    assert.equal(new Set(objects.map((o) => o.id)).size, objects.length, 'ids repetidos');
    for (const o of objects) {
      assert.ok(Math.abs(o.x - zone.x) + 1.2 <= zone.w / 2 && Math.abs(o.z - zone.z) + 1.2 <= zone.d / 2, `${o.id} queda pegado al borde de la zona`);
      assert.ok(typeof o.name === 'string' && typeof o.short === 'string' && typeof o.action === 'string', `${o.id} sin name, short o action`);
      assert.ok(o.model || o.shape, `${o.id} sin modelo ni forma simple`);
      assert.ok(o.height > 0);
    }
    for (const [i, a] of objects.entries()) for (const b of objects.slice(i + 1)) {
      assert.ok(Math.hypot(a.x - b.x, a.z - b.z) >= 2.39, `${a.id} y ${b.id} están muy juntos`);
    }
    for (const { corridor, bridge } of bridgesOf(zone)) {
      for (const o of objects) {
        const r = objectRadius(o);
        assert.ok(!boxesOverlap(corridor, { minX: o.x - r, maxX: o.x + r, minZ: o.z - r, maxZ: o.z + r }), `${o.id} tapa el pasillo del puente a ${bridge.to}`);
      }
    }
    for (const o of objects) assert.ok(Math.hypot(o.x - zone.x, o.z - zone.z) >= 2.5 + objectRadius(o), `${o.id} tapa el centro de la zona`);
  });

  test(`zona ${tag}: desde la entrada se llega a cada objeto y a la salida sin que ninguno cierre el paso`, () => {
    const R = PHYSICS3D.RADIUS;
    const solids = objects.filter((o) => o.solid).map((o) => ({ minX: o.x - o.solid, maxX: o.x + o.solid, minZ: o.z - o.solid, maxZ: o.z + o.solid }));
    const rails = railColliderBoxes(zoneRailSegments(zone, WORLD_1_LAYOUT.bridges));
    const blocked = (x, z) => [...solids, ...rails].some((b) => x + R > b.minX && x - R < b.maxX && z + R > b.minZ && z - R < b.maxZ);
    const step = 0.2; const key = (i, j) => `${i},${j}`;
    const gates = bridgesOf(zone);
    const start = [Math.round(gates[0].inside.x / step), Math.round(gates[0].inside.z / step)];
    const seen = new Set([key(...start)]); const queue = [start];
    while (queue.length) {
      const [i, j] = queue.pop();
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const ni = i + di; const nj = j + dj; const x = ni * step; const z = nj * step;
        if (seen.has(key(ni, nj)) || blocked(x, z) || Math.abs(x - zone.x) > zone.w / 2 || Math.abs(z - zone.z) > zone.d / 2) continue;
        seen.add(key(ni, nj)); queue.push([ni, nj]);
      }
    }
    for (const o of objects) {
      const reachable = [...seen].some((k) => { const [i, j] = k.split(',').map(Number); return Math.hypot(i * step - o.x, j * step - o.z) <= reachOf(o); });
      assert.ok(reachable, `no se llega al alcance de ${o.id}`);
    }
    for (const gate of gates) assert.ok(seen.has(key(Math.round(gate.inside.x / step), Math.round(gate.inside.z / step))), `no se llega al puente a ${gate.bridge.to}`);
  });
}

test('los modelos que aún no existen (detector; y radar o torre si algún objeto los usa) van marcados optional; los que existen, no', () => {
  const all = PLAYED.flatMap((id) => WORLD_1_LAYOUT.zoneObjects[id]);
  for (const model of ['radar', 'torre', 'detector']) {
    const used = all.filter((o) => o.model === model);
    if (model === 'detector') assert.ok(used.length > 0, `falta un objeto con ${model}`); // radar y torre del juego viejo se retiran en T066

    assert.ok(used.every((o) => o.optional === true), `${model} debe ser optional`);
    assert.ok(used.every((o) => o.shape), `${model} necesita una forma simple de reserva`);
  }
  for (const o of all.filter((o) => ['terminal', 'maquina-recomendar', 'capsula'].includes(o.model))) assert.ok(!o.optional, `${o.id} no es optional`);
});

test('las zonas 2 a 5 no cambian plataformas ni puentes: siguen donde estaban', () => {
  assert.deepEqual(WORLD_1_LAYOUT.zones.map((z) => [z.id, z.x, z.z, z.w, z.d, z.top]), [
    ['incomeSource', 0, -23, 20, 18, 0.5], ['niche', 26, -23, 20, 18, 1], ['audience', 26, 1, 20, 18, 1.5], ['timeAvailable', 26, 25, 20, 18, 1.5], ['goal90Days', 0, 25, 20, 18, 1],
  ]);
  assert.deepEqual(WORLD_1_LAYOUT.bridges.map((b) => [b.to, b.x, b.z, b.w, b.d, b.top]), [
    ['incomeSource', 0, -11.5, 3.2, 5, 0.25], ['niche', 13, -23, 6, 3.2, 0.75], ['audience', 26, -11, 3.2, 6, 1.25],
    ['timeAvailable', 26, 13, 3.2, 6, 1.5], ['goal90Days', 13, 25, 6, 3.2, 1.25], ['plaza', 0, 12.5, 3.2, 7, 0.3],
  ]);
});

// --- Escalada de la especialidad: torre, anexo y dron (007 T059/T060, contrato E9 a E12) ---

const TOWER = WORLD_1_LAYOUT.nicheTower;
const NICHE_ZONE_RECT = WORLD_1_LAYOUT.zones.find((z) => z.id === 'niche');
const rectBox = (r) => ({ minX: r.x - r.w / 2, maxX: r.x + r.w / 2, minZ: r.z - r.d / 2, maxZ: r.z + r.d / 2 });

/** Todos los rectángulos de la torre en el plano: piso base, tres subnichos, nueve micro nichos y nueve cimas posibles. */
function towerRects() {
  const { base, subs, micros, summit } = TOWER;
  const out = [{ ...base, name: 'base' }];
  for (const sx of subs.xs) {
    out.push({ x: base.x + sx, z: base.z + subs.z, w: subs.w, d: subs.d, name: 'sub' });
    for (const mx of micros.dx) {
      out.push({ x: base.x + sx + mx, z: base.z + micros.z, w: micros.w, d: micros.d, name: 'micro' });
      out.push({ x: base.x + sx + mx, z: base.z + summit.z, w: summit.w, d: summit.d, name: 'summit' });
    }
  }
  return out;
}

test('torre: mismas medidas que la maqueta aprobada (contenido 2.3) y piso base a la altura de la zona', () => {
  const { base, floorHeight, subs, micros, summit } = TOWER;
  assert.deepEqual([base.w, base.d], [16, 15]);
  assert.equal(base.top, NICHE_ZONE_RECT.top, 'el piso base tiene el mismo top que la zona');
  assert.equal(floorHeight, 1.5);
  assert.deepEqual([...subs.xs], [-4.8, 0, 4.8]);
  assert.deepEqual([subs.z, subs.w, subs.d], [-11.8, 4.1, 4.1]);
  assert.deepEqual([...micros.dx], [-3.5, 0, 3.5]);
  assert.deepEqual([micros.z, micros.w, micros.d], [-17.6, 2.9, 2.9]);
  assert.deepEqual([summit.z, summit.w, summit.d], [-23.2, 4.4, 4.4]);
  assert.ok(TOWER.portal && TOWER.entry, 'portal "Volver a los puestos" y punto de llegada');
  for (const point of [TOWER.portal, TOWER.entry]) {
    assert.ok(point.x > base.x - base.w / 2 + 1 && point.x < base.x + base.w / 2 - 1 && point.z > base.z - base.d / 2 + 1 && point.z < base.z + base.d / 2 - 1, 'dentro del piso base');
  }
  assert.ok(Math.hypot(TOWER.portal.x - TOWER.entry.x, TOWER.portal.z - TOWER.entry.z) >= 3, 'el portal no queda donde se llega');
});

test('torre: el hueco con la zona es de 6 m o más y mayor que el salto máximo, con y sin el ajuste de la ayuda', () => {
  const gap = (NICHE_ZONE_RECT.z - NICHE_ZONE_RECT.d / 2) - (TOWER.base.z + TOWER.base.d / 2); // borde norte de la zona (z menor) menos el sur del piso base
  assert.ok(gap >= 6, `hueco de ${gap} m`);
  const reach = (jump, coyote) => ((2 * jump) / PHYSICS3D.GRAVITY) * PHYSICS3D.SPEED + coyote * PHYSICS3D.SPEED;
  const normal = reach(PHYSICS3D.JUMP_SPEED, PHYSICS3D.COYOTE_TIME);
  const eased = reach(ASSIST.JUMP_SPEED, ASSIST.COYOTE_TIME);
  assert.ok(eased > normal);
  assert.ok(gap > eased + 2 * PHYSICS3D.RADIUS, `el salto con ayuda (${eased.toFixed(2)} m) más el radio cruzaría ${gap} m`);
});

test('torre: queda fuera de todas las zonas, puentes y la sala, y no pisa chispas ni el recorrido del dron de la sala', () => {
  const rects = towerRects();
  const others = [
    ...WORLD_1_LAYOUT.zones, ...WORLD_1_LAYOUT.bridges, ...WORLD_1_LAYOUT.plazaBoxes, WORLD_1_LAYOUT.plaza,
  ];
  for (const r of rects) {
    for (const o of others) assert.ok(!boxesOverlap(rectBox(r), rectBox(o)), `${r.name} en (${r.x}, ${r.z}) pisa ${o.id ?? o.to ?? 'la sala'}`);
  }
  for (const spark of WORLD_1_LAYOUT.sparks) {
    for (const r of rects) assert.ok(!(Math.abs(spark.x - r.x) < r.w / 2 + 1 && Math.abs(spark.z - r.z) < r.d / 2 + 1), `la chispa ${spark.id} cae en la torre`);
  }
  for (const enemy of WORLD_1_LAYOUT.enemies.filter((e) => !e.id.startsWith('spam-niche'))) {
    for (const p of enemy.path) for (const r of rects) assert.ok(!(Math.abs(p.x - r.x) < r.w / 2 + 1 && Math.abs(p.z - r.z) < r.d / 2 + 1), `${enemy.id} pasa por la torre`);
  }
});

test('torre: los micro nichos de un mismo subnicho no se pisan', () => {
  for (const s of TOWER.subs.xs) {
    const xs = TOWER.micros.dx.map((d) => s + d).sort((a, b) => a - b);
    for (let i = 1; i < xs.length; i++) assert.ok(xs[i] - xs[i - 1] - TOWER.micros.w >= 0.5, 'micro nichos de un subnicho muy juntos');
  }
});

test('anexo de zona: la torre entera cae dentro del anexo "niche" y el anexo no pisa ninguna zona ni puente', () => {
  const annexes = WORLD_1_LAYOUT.zoneAnnexes;
  assert.equal(annexes.length, 1);
  const [annex] = annexes;
  assert.equal(annex.zoneId, 'niche');
  for (const r of towerRects()) {
    const a = rectBox(annex); const b = rectBox(r);
    assert.ok(b.minX >= a.minX && b.maxX <= a.maxX && b.minZ >= a.minZ && b.maxZ <= a.maxZ, `${r.name} en (${r.x}, ${r.z}) queda fuera del anexo`);
  }
  for (const zone of WORLD_1_LAYOUT.zones) assert.ok(!boxesOverlap(rectBox(annex), rectBox(zone)), `el anexo pisa la zona ${zone.id}`);
  for (const bridge of WORLD_1_LAYOUT.bridges) assert.ok(!boxesOverlap(rectBox(annex), rectBox(bridge)), `el anexo pisa el puente a ${bridge.to}`);
});

test('dron de la torre: recorre solo el piso base y vuela a su altura (D49 sin cambios)', () => {
  const spam = WORLD_1_LAYOUT.enemies.find((e) => e.id === 'spam-niche');
  assert.ok(spam, 'falta el dron del piso base');
  assert.equal(spam.model, 'spam');
  assert.equal(spam.base, TOWER.base.top + 0.4);
  const base = rectBox(TOWER.base);
  for (const p of spam.path) assert.ok(p.x > base.minX + 1 && p.x < base.maxX - 1 && p.z > base.minZ + 1 && p.z < base.maxZ - 1, 'el recorrido sale del piso base');
  const [a, b] = spam.path;
  for (const point of [TOWER.entry, TOWER.portal]) {
    const len2 = ((b.x - a.x) ** 2) + ((b.z - a.z) ** 2) || 1;
    const t = Math.max(0, Math.min(1, ((point.x - a.x) * (b.x - a.x) + (point.z - a.z) * (b.z - a.z)) / len2));
    assert.ok(Math.hypot(a.x + (b.x - a.x) * t - point.x, a.z + (b.z - a.z) * t - point.z) >= 2, 'el dron pasa pegado al punto de llegada o al portal');
  }
});

test('puestos y modelos de la torre: van con optional y forma simple, para no retener la pantalla de carga (E12)', () => {
  const stalls = WORLD_1_LAYOUT.nicheStalls.filter((o) => o.kind === 'stall');
  assert.equal(stalls.length, 9);
  for (const o of stalls) {
    assert.equal(o.model, 'maquina', o.id);
    assert.equal(o.optional, true, `${o.id} debe ser optional`);
    assert.ok(o.shape, `${o.id} necesita forma simple de reserva`);
    assert.equal(typeof o.color, 'number');
  }
  for (const o of WORLD_1_LAYOUT.nicheStalls.filter((x) => x.kind !== 'stall')) assert.ok(!o.optional, `${o.id} usa un modelo que sí existe`);
  assert.ok((TOWER.models ?? []).length > 0, 'la torre declara sus modelos');
  assert.ok(TOWER.models.every((m) => m.optional === true), 'los modelos de la torre son optional');
});

test('zona 2: los 11 objetos caben en la plataforma con 1,5 m al borde, separados 4,2 m y con los aros de alcance sin solaparse', () => {
  const zone = WORLD_1_LAYOUT.zones.find((z) => z.id === 'niche');
  const objects = WORLD_1_LAYOUT.nicheStalls;
  for (const o of objects) {
    assert.ok(Math.abs(o.x - zone.x) <= zone.w / 2 - 1.5 && Math.abs(o.z - zone.z) <= zone.d / 2 - 1.5, `${o.id} a menos de 1,5 m del borde`);
  }
  for (const [i, a] of objects.entries()) for (const b of objects.slice(i + 1)) {
    const d = Math.hypot(a.x - b.x, a.z - b.z);
    const min = a.kind === 'stall' && b.kind === 'stall' ? 4.19 : 3.5; // los dos objetos de la entrada van juntos
    assert.ok(d >= min, `${a.id} y ${b.id} a ${d.toFixed(2)} m (mínimo ${min})`);
    assert.ok(d > ringRadius(a) + ringRadius(b), `${a.id} y ${b.id}: los aros se solapan`);
  }
});

test('el cristal de la sala y de las zonas termina donde empieza el del puente (sin bolsillos)', () => {
  const r = L.plaza.radius - L.rail.inset;
  const ring = plazaRailSegments(L);
  for (const bridge of [L.bridges[0], L.bridges[L.bridges.length - 1]]) {
    const line = bridge.w / 2 - 0.1; // línea de cristal del puente
    const ends = ring.flatMap((s) => [[s.x1, s.z1], [s.x2, s.z2]]).filter(([x, z]) => Math.abs(z) > 7 && Math.sign(z) === Math.sign(bridge.z) && Math.abs(Math.abs(x) - line) < 0.01);
    assert.ok(ends.length >= 2, `el anillo termina en la línea del puente a ${bridge.to}`);
    assert.ok(Math.hypot(...ends[0]) <= r + 1e-6);
  }
  for (const zone of L.zones) {
    for (const bridge of L.bridges) {
      const touches = bridge.to === zone.id || (bridge.to !== 'plaza' && false);
      if (!touches) continue;
      const rails = zoneRailSegments(zone, L.bridges);
      const line = bridge.d >= bridge.w ? bridge.w / 2 - 0.1 : bridge.d / 2 - 0.1;
      const centre = bridge.d >= bridge.w ? bridge.x : bridge.z;
      const ends = rails.flatMap((s) => [bridge.d >= bridge.w ? s.x1 : s.z1, bridge.d >= bridge.w ? s.x2 : s.z2]).filter((v) => Math.abs(Math.abs(v - centre) - line) < 1e-6);
      assert.ok(ends.length >= 2, `${zone.id}: el cristal de la zona termina en la línea del puente`);
    }
  }
});

test('caminando recto hacia la zona 1 con desvíos de -1,4, 0 y +1,4 m se cruza al puente sin atascarse ni caerse', () => {
  const floors = [...L.plazaBoxes, L.bridges[0], L.zones[0]].map((p) => boxOf(p));
  const solids = [
    ...railColliderBoxes(plazaRailSegments(L)),
    ...railColliderBoxes(bridgeRailSegments(L.bridges[0])),
    ...railColliderBoxes(zoneRailSegments(L.zones[0], L.bridges)),
  ];
  for (const offset of [-1.4, 0, 1.4]) {
    const body = createBody({ x: offset, y: 0, z: -4 });
    body.onGround = true;
    for (let i = 0; i < 12; i++) advance(body, { moveX: 0, moveZ: -1, jumpHeld: false, jumpPressed: false }, [...floors, ...solids], 1);
    assert.ok(body.z < -16, `desvío ${offset}: se quedó en z=${body.z.toFixed(2)}`);
    assert.ok(body.y > -0.5, `desvío ${offset}: cayó`);
  }
});

test('D148: dos drones en cada zona, dentro de su plataforma, lejos de la llegada y sin pisar objetos ni pedestales', () => {
  const zoneOf = { 'spam-income': 'incomeSource', 'spam-audience': 'audience', 'spam-time': 'timeAvailable', 'spam-goal': 'goal90Days' };
  const entries = { incomeSource: { x: 0, z: -14 }, audience: { x: 26, z: -8 }, timeAvailable: { x: 26, z: 15 }, goal90Days: { x: 10, z: 25 } };
  for (const [prefix, zoneId] of Object.entries(zoneOf)) {
    const drones = L.enemies.filter((e) => e.id === prefix || e.id === `${prefix}-2`);
    assert.equal(drones.length, 2, `${zoneId} debe tener dos drones`);
    const zone = L.zones.find((z) => z.id === zoneId);
    const box = rectBox(zone);
    const celebration = L.celebrationSpots[zoneId];
    for (const d of drones) {
      assert.equal(d.base, Number((zone.top + 0.4).toFixed(2)), `${d.id} vuela a 0,4 m del suelo de su zona`);
      assert.equal(d.respawnSeconds, 60);
      const a = d.area;
      assert.ok(a.x0 >= box.minX + 1.2 && a.x1 <= box.maxX - 1.2 && a.z0 >= box.minZ + 1.2 && a.z1 <= box.maxZ - 1.2, `${d.id} se acerca al borde`);
      for (const p of d.path) {
        assert.ok(p.x >= a.x0 && p.x <= a.x1 && p.z >= a.z0 && p.z <= a.z1, `${d.id}: el recorrido sale de su área`);
      }
      const start = d.path[0];
      assert.ok(Math.hypot(start.x - entries[zoneId].x, start.z - entries[zoneId].z) > 5, `${d.id} nace cerca de la llegada`);
      assert.ok(Math.hypot(start.x - celebration.x, start.z - celebration.z) > 5, `${d.id} nace cerca del punto de celebración`);
      // Su tramo deja fuera los objetos fijos de la zona (máquinas, terminales, balanza, torre, detector, pedestales).
      for (const o of L.zoneObjects[zoneId].filter((x) => x.kind !== 'tower')) {
        const r = Math.max(o.solid ?? 0, 0.5) + 0.3;
        const inside = o.x > a.x0 - r && o.x < a.x1 + r && o.z > a.z0 - r && o.z < a.z1 + r;
        assert.ok(!inside, `${d.id} pasea sobre ${o.id} (${o.x}, ${o.z})`);
      }
    }
  }
});

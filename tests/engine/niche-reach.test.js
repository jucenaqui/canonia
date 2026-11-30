// Zona 2: desde la entrada se llega caminando al alcance de cada objeto con acción y de cada pasarela de camino.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WORLD_1_LAYOUT as L, zoneRailSegments, railColliderBoxes } from '../../src/content/world-1/layout.js';
import { reachOf } from '../../src/presentation/world3d/zone-math.js';
import { PHYSICS3D } from '../../src/presentation/world3d/physics3d.js';
import { createNicheLogic } from '../../src/presentation/world3d/games/niche-logic.js';
import { NICHE_ZONE } from '../../src/content/world-1/zone-niche.js';

test('se llega caminando a cada objeto de la zona 2 y a cada camino propuesto', () => {
  const zone = L.zones.find((z) => z.id === 'niche');
  const d = NICHE_ZONE.rulesData;
  const logic = createNicheLogic({ signals: d.signals, ladders: d.ladders, ladderHeights: d.ladderHeights });
  const paths = logic.pathSpecs(['p1', 'p2', 'p3', 'p4'].map((id) => ({ id, publicLabel: id })));
  const objects = [...L.zoneObjects.niche, ...paths];
  const R = PHYSICS3D.RADIUS;
  const solids = L.zoneObjects.niche.filter((o) => o.solid).map((o) => ({ minX: o.x - o.solid, maxX: o.x + o.solid, minZ: o.z - o.solid, maxZ: o.z + o.solid }));
  const rails = railColliderBoxes(zoneRailSegments(zone, L.bridges));
  const blocked = (x, z) => [...solids, ...rails].some((b) => x + R > b.minX && x - R < b.maxX && z + R > b.minZ && z - R < b.maxZ);
  const step = 0.2; const key = (i, j) => `${i},${j}`;
  const bridge = L.bridges.find((b) => b.to === 'niche');
  const start = [Math.round((zone.x - zone.w / 2 + 1) / step), Math.round(bridge.z / step)];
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

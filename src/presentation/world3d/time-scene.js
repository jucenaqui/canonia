// Escenario de la zona 4 (D111): los tres balcones redondos de la torre (bases del juego, round-base.js), su soporte, el reloj
// dorado de cada uno y los dos escalones hacia el balcón de 2 h. El choque no sale de aquí: son las cajas de `towerSolids`
// (time-logic.js), que el juego añade al mundo. Cada balcón se puede marcar como "elegido" (halo).

import { THREE } from './three.js';
import { createBaseKit } from './round-base.js';
import { buildClock } from './time-models.js';

const WHITE = 0xf7f8fc;

/**
 * @param {{ scene: THREE.Scene, top: number, balconies: { id: string, x: number, z: number, rise: number, angle: number, color: number }[], steps: { minX: number, maxX: number, minZ: number, maxZ: number, minY: number, maxY: number }[], size: number, thickness: number }} o
 */
export function buildTimeScene({ scene, top, balconies, steps, size, thickness }) {
  const root = new THREE.Group();
  scene.add(root);
  const kit = createBaseKit();
  const white = new THREE.MeshStandardMaterial({ color: WHITE, roughness: 0.35, metalness: 0.05 });
  const geometries = [];
  const keep = (g) => { geometries.push(g); return g; };
  const built = new Map();

  for (const b of balconies) {
    const level = top + b.rise;
    const base = kit.build({ x: b.x, z: b.z, top: level, w: size, d: size, thickness, color: b.color });
    root.add(base.group);
    built.set(b.id, base);
    // Soporte hasta el suelo, dentro del grosor del disco hacia abajo.
    const drop = b.rise - thickness;
    if (drop > 0.02) {
      const column = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.3, 0.36, drop, 20)), white);
      column.position.set(b.x, top + drop / 2, b.z); column.castShadow = true; root.add(column);
    }
    // Reloj dorado en el borde, mirando hacia fuera de la torre.
    const clock = buildClock();
    const reach = size * 0.56 + 0.04;
    clock.position.set(b.x + Math.cos(b.angle) * reach, level - thickness * 0.45, b.z + Math.sin(b.angle) * reach);
    clock.rotation.y = -b.angle + Math.PI / 2;
    root.add(clock);
  }

  for (const s of steps) {
    const mesh = new THREE.Mesh(keep(new THREE.BoxGeometry(s.maxX - s.minX, s.maxY - s.minY, s.maxZ - s.minZ)), white);
    mesh.position.set((s.minX + s.maxX) / 2, (s.minY + s.maxY) / 2, (s.minZ + s.maxZ) / 2);
    mesh.castShadow = true; mesh.receiveShadow = true; root.add(mesh);
  }

  return {
    group: root,
    /** Halo en el balcón elegido (id del piso) y fuera en los demás; null los apaga todos. */
    setSelected(id) { for (const [key, base] of built) base.setSelected(key === id); },
    dispose() {
      scene.remove(root);
      for (const g of geometries) g.dispose();
      white.dispose();
      kit.dispose();
    },
  };
}

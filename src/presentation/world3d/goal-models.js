// Modelos por código de la zona 5 (maqueta docs/arte/3d/maquetas/zona-meta.html): los pedestales de las metas y el arco detector.
// Pocas mallas simples. `group.userData.animate(time)` lo llama el mundo cada cuadro; el arco ofrece `setLights` para sus cuatro luces.

import { THREE } from './three.js';

const GOLD = 0xd9b25a;
const CYAN = 0x19c6e6;
const GREY = 0x9aa3c2;
const GREEN = 0x2fae7a;
const RED = 0xe5637a;
const TABLET = 0xbfefff;

const white = () => new THREE.MeshStandardMaterial({ color: 0xf7f8fc, roughness: 0.35, metalness: 0.05 });
const gold = () => new THREE.MeshStandardMaterial({ color: GOLD, roughness: 0.3, metalness: 0.6 });
const glow = (color, intensity = 1.3) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, roughness: 0.4 });

function part(parent, geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh);
  return mesh;
}

/**
 * Pedestal de una meta. `shape: 'goalPedestal'`: cilindro blanco de 0,9 m con aro cian y una placa encima; la placa es cian clara,
 * dorada y brillante si la meta aguanta (`color` dorado) o gris e inclinada si se rompió (`broken`).
 * `shape: 'goalPedestalGold'`: pedestal dorado de 1,1 m con un cristal dorado que gira (las tres metas del jugador).
 * @param {{ shape?: string, color?: number, broken?: boolean }} spec
 */
export function buildGoalPedestal(spec = {}) {
  const group = new THREE.Group();
  if (spec.shape === 'goalPedestalGold') {
    part(group, new THREE.CylinderGeometry(0.6, 0.7, 1.1, 32), white(), 0, 0.55, 0);
    part(group, new THREE.TorusGeometry(0.64, 0.05, 8, 32), gold(), 0, 1.1, 0).rotation.x = Math.PI / 2;
    const gem = part(group, new THREE.OctahedronGeometry(0.3), glow(typeof spec.color === 'number' ? spec.color : GOLD), 0, 1.6, 0);
    group.userData.animate = (time) => { gem.rotation.y = time * 1.2; gem.position.y = 1.6 + Math.sin(time * 2) * 0.05; };
    return group;
  }
  part(group, new THREE.CylinderGeometry(0.45, 0.55, 0.9, 24), white(), 0, 0.45, 0);
  part(group, new THREE.TorusGeometry(0.5, 0.04, 8, 32), glow(CYAN), 0, 0.9, 0).rotation.x = Math.PI / 2;
  const lit = spec.color === GOLD;
  const tablet = part(group, new THREE.BoxGeometry(0.7, 0.45, 0.06),
    spec.broken ? new THREE.MeshStandardMaterial({ color: GREY, roughness: 0.8 }) : glow(lit ? GOLD : TABLET, lit ? 1.6 : 1.3), 0, spec.broken ? 1.2 : 1.35, 0);
  if (spec.broken) { tablet.rotation.z = 0.45; tablet.rotation.x = 0.25; }
  if (lit) group.userData.animate = (time) => { tablet.position.y = 1.35 + Math.sin(time * 2.4) * 0.05; };
  return group;
}

/**
 * Arco detector de 3,2 m (imagen de diseño): base redonda blanca con aro cian y oro, dos pilares, arco superior, diana dorada,
 * haz cian translúcido y rampa. Mira a +z (la rampa queda a ese lado). Cuatro luces de criterio, dos por pilar: número y fecha
 * a un lado, cabe en tu tiempo y va con tu ingreso al otro.
 */
export function buildDetector() {
  const group = new THREE.Group();
  const w = white(); const g = gold();
  const BASE = 0.25; // base baja: se sube sin saltar (escalón máximo 0,35 m)
  part(group, new THREE.CylinderGeometry(2.3, 2.45, BASE, 64), w, 0, BASE / 2, 0);
  part(group, new THREE.TorusGeometry(2.4, 0.05, 8, 80), glow(CYAN), 0, 0.06, 0).rotation.x = Math.PI / 2;
  part(group, new THREE.TorusGeometry(2.0, 0.035, 8, 80), g, 0, BASE + 0.01, 0).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) {
    part(group, new THREE.BoxGeometry(0.5, 2.75, 0.6), w, s * 1.35, BASE + 1.375, 0);
    part(group, new THREE.BoxGeometry(0.06, 1.6, 0.62), glow(CYAN), s * 1.12, 1.8, 0);
    part(group, new THREE.BoxGeometry(0.54, 0.08, 0.64), g, s * 1.35, BASE + 0.3, 0);
  }
  part(group, new THREE.TorusGeometry(1.35, 0.27, 16, 40, Math.PI), w, 0, 3.05, 0);
  part(group, new THREE.TorusGeometry(1.35, 0.05, 8, 40, Math.PI), glow(CYAN), 0, 3.05, 0.3);
  const target = new THREE.Group(); target.position.set(0, 4.55, 0.25); group.add(target);
  for (const r of [0.32, 0.2, 0.08]) part(target, new THREE.TorusGeometry(r, 0.035, 8, 32), g);
  const beamMaterial = new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false });
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.4), beamMaterial);
  beam.position.set(0, 1.75, 0); group.add(beam);
  // Rampa corta apoyada en el suelo: una cuña que sube suave hasta el borde de la base (de z 2,9 a 2,3).
  const wedge = new THREE.Shape(); wedge.moveTo(0, 0); wedge.lineTo(0, BASE); wedge.lineTo(0.6, 0); wedge.closePath();
  const ramp = new THREE.Mesh(new THREE.ExtrudeGeometry(wedge, { depth: 1.6, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: 0xe8ebf3, roughness: 0.4 }));
  ramp.geometry.translate(0, 0, -0.8); ramp.rotation.y = -Math.PI / 2; ramp.position.set(0, 0, 2.3); ramp.castShadow = ramp.receiveShadow = true; group.add(ramp);
  const lights = [[-1, 2.3], [-1, 1.8], [1, 2.3], [1, 1.8]].map(([s, y]) => {
    const material = glow(0xcdd3ea, 0.25);
    part(group, new THREE.SphereGeometry(0.17, 16, 16), material, s * 1.35, y, 0.34);
    return material;
  });
  /** `rows`: `{ ok }` por criterio, en el orden del detector (verde si cumple, rojo si falta); null las apaga. */
  group.userData.setLights = (rows) => {
    lights.forEach((material, i) => {
      const state = rows?.[i];
      const color = !state ? 0xcdd3ea : state.ok ? GREEN : RED;
      material.color.setHex(color); material.emissive.setHex(color); material.emissiveIntensity = state ? 1.6 : 0.25;
    });
  };
  group.userData.animate = (time) => { beamMaterial.opacity = 0.18 + Math.sin(time * 3) * 0.1; target.rotation.z = time * 0.6; };
  return group;
}

// --- Modelos 3D de la zona 5 (Magnific, assets/models/): detector.glb, pedestal-practica.glb, pedestal-dorado.glb y tablero.glb ---
// Los cuatro traen su frente en +x (el arco, la rampa y el panel), así que se giran -90 grados para que el frente mire a +z del objeto.

/** Giro y corrimiento de cada modelo. `shiftX`: parte del alto que se corre a lo ancho (el hueco del arco queda a 0,043 de alto del centro de la caja). */
export const GOAL_MODEL_FIT = Object.freeze({
  detector: { front: -Math.PI / 2, shiftX: -0.0427 },
  tablero: { front: -Math.PI / 2 },
  'pedestal-practica': { front: 0 },
  'pedestal-dorado': { front: 0 },
});

/** Pone el giro y el corrimiento propios del modelo. `height`: el alto con el que se colocó. */
export function fitGoalModel(model, name, height) {
  const fit = GOAL_MODEL_FIT[name];
  if (!fit) return false;
  model.rotation.y = fit.front;
  if (fit.shiftX) model.position.x += fit.shiftX * height; // en ejes del objeto: x local (antes del giro del grupo)
  return true;
}

/** Copia los materiales del modelo para pintarlos sin tocar el original. */
function ownMaterials(model) {
  const list = [];
  model.traverse((node) => {
    if (!node.isMesh || !node.material) return;
    const clone = (m) => { const c = m.clone(); list.push(c); return c; };
    node.material = Array.isArray(node.material) ? node.material.map(clone) : clone(node.material);
  });
  return list;
}

/**
 * Estados y luces de los objetos de la zona 5 puestos sobre su modelo. Devuelve un grupo con `userData.animate(time)` (y `setLights`
 * en el arco) para añadir al objeto, o null si el modelo no necesita nada.
 *  - Pedestal de práctica: gris y ladeado si la meta se rompió; dorado y con brillo que late si aguanta.
 *  - Pedestal dorado: un halo dorado late alrededor del cristal.
 *  - Arco: cuatro luces de criterio (verde cumple, rojo falta), dos por pilar, sobre la cara del pilar que mira a la rampa.
 * @param {{ shape?: string, model?: string, color?: number, broken?: boolean }} spec
 * @param {THREE.Object3D} model el modelo ya colocado
 * @param {number} height
 */
export function buildGoalModelFx(spec, model, height) {
  if (spec.model === 'pedestal-practica') {
    const materials = ownMaterials(model);
    if (spec.broken) {
      const grey = new THREE.Color(GREY);
      for (const m of materials) { m.color?.lerp(grey, 0.65); if (m.emissive) m.emissiveIntensity = (m.emissiveIntensity ?? 1) * 0.25; }
      model.rotation.z = 0.13; model.rotation.x = 0.07; // ladeado: pivota sobre su base
      return null;
    }
    if (spec.color === GOLD) {
      const gold = new THREE.Color(GOLD);
      for (const m of materials) { m.color?.lerp(gold, 0.4); m.emissive?.copy(gold); }
      const group = new THREE.Group();
      group.userData.animate = (time) => { for (const m of materials) m.emissiveIntensity = 0.35 + Math.sin(time * 2.4) * 0.2; };
      return group;
    }
    return null;
  }
  if (spec.model === 'pedestal-dorado') {
    const group = new THREE.Group();
    const material = new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
    const halo = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 48), material);
    halo.rotation.x = -Math.PI / 2; halo.position.y = height * 0.8; halo.scale.setScalar(height * 0.25);
    group.add(halo);
    group.userData.animate = (time) => { const k = 0.5 + Math.sin(time * 2.2) * 0.5; halo.scale.setScalar(height * (0.22 + k * 0.06)); material.opacity = 0.25 + k * 0.45; };
    return group;
  }
  if (spec.model === 'detector') {
    const group = new THREE.Group();
    // Pilares a ±0,3 de alto del centro del hueco y cara a la rampa 0,02 de alto delante del centro del arco (medido sobre el modelo).
    const rows = [[-1, 0.55], [-1, 0.68], [1, 0.55], [1, 0.68]];
    const lights = rows.map(([s, y]) => {
      const material = glow(0xcdd3ea, 0.25);
      part(group, new THREE.SphereGeometry(0.095, 16, 16), material, s * height * 0.3, y * height, -0.07 + 0.1);
      return material;
    });
    group.userData.setLights = (list) => {
      lights.forEach((material, i) => {
        const state = list?.[i];
        const color = !state ? 0xcdd3ea : state.ok ? GREEN : RED;
        material.color.setHex(color); material.emissive.setHex(color); material.emissiveIntensity = state ? 1.6 : 0.25;
      });
    };
    return group;
  }
  return null;
}

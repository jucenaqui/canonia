// Modelos por código de la zona 4 (D111; maqueta docs/arte/3d/maquetas/zona-tiempo.html): la balanza de platos y el reloj dorado
// de los balcones. Pocas mallas, geometrías y materiales compartidos.

import { THREE } from './three.js';

const GOLD = 0xd9b25a;
const CYAN = 0x19c6e6;
const VIOLET = 0x7b5cff;
const shared = {};
const mats = () => (shared.mats ??= {
  white: new THREE.MeshStandardMaterial({ color: 0xf7f8fc, roughness: 0.35, metalness: 0.05 }),
  gold: new THREE.MeshStandardMaterial({ color: GOLD, roughness: 0.3, metalness: 0.6 }),
  cyan: new THREE.MeshStandardMaterial({ color: CYAN, emissive: CYAN, emissiveIntensity: 1.3, roughness: 0.4 }),
  violet: new THREE.MeshStandardMaterial({ color: VIOLET, roughness: 0.35 }),
  face: new THREE.MeshStandardMaterial({ color: 0xfff7e0, roughness: 0.4 }),
  hand: new THREE.MeshStandardMaterial({ color: 0x3a2f10, roughness: 0.5 }),
});
const geo = (key, make) => (shared[key] ??= make());

function part(parent, geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh);
  return mesh;
}

/**
 * Balanza de platos de 1,6 m: base redonda blanca con aro cian, columna dorada y un brazo con dos platos.
 * `group.userData.arm` es el brazo: el mundo lo balancea suavemente (rotation.z).
 */
export function buildBalance() {
  const m = mats();
  const group = new THREE.Group();
  part(group, geo('balBase', () => new THREE.CylinderGeometry(0.9, 1.0, 0.2, 40)), m.white, 0, 0.1, 0);
  const ring = part(group, geo('balRing', () => new THREE.TorusGeometry(0.9, 0.04, 8, 48)), m.cyan, 0, 0.2, 0); ring.rotation.x = Math.PI / 2;
  part(group, geo('balColumn', () => new THREE.CylinderGeometry(0.09, 0.12, 1.3, 16)), m.gold, 0, 0.85, 0);
  const arm = new THREE.Group(); arm.position.y = 1.5; group.add(arm);
  part(arm, geo('balBeam', () => new THREE.BoxGeometry(1.9, 0.07, 0.1)), m.gold, 0, 0, 0);
  part(arm, geo('balKnob', () => new THREE.SphereGeometry(0.12, 16, 16)), m.gold, 0, 0.05, 0);
  for (const side of [-1, 1]) {
    const pan = new THREE.Group(); pan.position.x = side * 0.9; arm.add(pan);
    part(pan, geo('balString', () => new THREE.CylinderGeometry(0.01, 0.01, 0.5, 6)), m.gold, 0, -0.25, 0);
    part(pan, geo('balDish', () => new THREE.CylinderGeometry(0.38, 0.28, 0.08, 32)), m.gold, 0, -0.52, 0);
    part(pan, geo('balWeight', () => new THREE.BoxGeometry(0.22, 0.14, 0.22)), side < 0 ? m.violet : m.cyan, 0, -0.41, 0);
  }
  group.userData.arm = arm;
  return group;
}

/** Reloj dorado (cara blanca y dos agujas) que mira a +z. */
export function buildClock() {
  const m = mats();
  const group = new THREE.Group();
  const rim = part(group, geo('clkRim', () => new THREE.CylinderGeometry(0.28, 0.28, 0.08, 32)), m.gold); rim.rotation.x = Math.PI / 2;
  const face = part(group, geo('clkFace', () => new THREE.CylinderGeometry(0.22, 0.22, 0.09, 32)), m.face, 0, 0, 0.01); face.rotation.x = Math.PI / 2;
  part(group, geo('clkMinute', () => new THREE.BoxGeometry(0.03, 0.16, 0.02)), m.hand, 0, 0.06, 0.06);
  part(group, geo('clkHour', () => new THREE.BoxGeometry(0.12, 0.03, 0.02)), m.hand, 0.05, 0, 0.06);
  return group;
}

export const TIME_MODELS_SHARED = shared;

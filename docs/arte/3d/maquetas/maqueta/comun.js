// Piezas 3D compartidas por los dos modos de la maqueta.

import { THREE } from '../../../../../src/presentation/world3d/three.js';
import { placeModel } from '../../../../../src/presentation/world3d/assets.js';

/** Giro que lleva el frente de cada modelo hacia +z. */
const FRONT = { 'visitante-a': Math.PI, 'visitante-b': -Math.PI / 2, portal: Math.PI / 2 };

export const COLORS = { cyan: 0x19c6e6, violet: 0x7b5cff, gold: 0xd9b25a, white: 0xf8fbff, side: 0xd3daee, red: 0xe2725b, green: 0x2f9e68 };

export const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, metalness: 0.3, roughness: 0.4, ...extra });
export const glow = (color, intensity = 1) => mat(color, { emissive: color, emissiveIntensity: intensity });

/** Plataforma sólida: caja de choque y dibujo (con el modelo "plataforma" si llegó). La tapa queda en `top`. */
export function createPlatform(ctx, parent, { x, z, top, w, d, edge = COLORS.cyan, thickness = 0.7 }) {
  const group = new THREE.Group();
  const side = mat(COLORS.side);
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, thickness, d), [side, side, mat(COLORS.white), side, side, side]);
  mesh.position.set(x, top - thickness / 2, z);
  mesh.receiveShadow = true;
  const gltf = ctx.loader.get('plataforma');
  if (gltf) {
    const copy = gltf.scene.clone(true);
    copy.traverse((o) => { if (o.isMesh) o.receiveShadow = true; });
    const bounds = new THREE.Box3().setFromObject(copy);
    const size = bounds.getSize(new THREE.Vector3());
    copy.position.sub(bounds.getCenter(new THREE.Vector3()));
    const holder = new THREE.Group();
    holder.add(copy);
    holder.scale.set(w / size.x, thickness / size.y, d / size.z);
    holder.position.copy(mesh.position);
    group.add(holder);
    // Una tapa lisa encima deja claro dónde se puede pisar.
    const cap = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.94, d * 0.94), mat(0xeef2ff, { transparent: true, opacity: 0.72 }));
    cap.rotation.x = -Math.PI / 2; cap.position.set(x, top + 0.006, z); cap.receiveShadow = true;
    group.add(cap);
  } else {
    group.add(mesh);
  }
  const strip = glow(edge, 1);
  for (const [sx, sz, px, pz] of [[w, 0.09, 0, d / 2], [w, 0.09, 0, -d / 2], [0.09, d, w / 2, 0], [0.09, d, -w / 2, 0]]) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(sx, 0.08, sz), strip);
    line.position.set(x + px, top, z + pz);
    group.add(line);
  }
  parent.add(group);
  const box = { minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, minY: top - thickness, maxY: top };
  ctx.boxes.push(box);
  return { x, z, top, w, d, group, box, edge: strip };
}

/** Quita una plataforma y su caja. */
export function removePlatform(ctx, platform) {
  platform.group.removeFromParent();
  const i = ctx.boxes.indexOf(platform.box);
  if (i >= 0) ctx.boxes.splice(i, 1);
}

/** Persona (visitante) dentro de un soporte que se puede girar y mover. Con un color de identidad opcional. */
export function createPerson(ctx, parent, { model, height = 1.6, tint = null, x = 0, y = 0, z = 0 }) {
  const holder = new THREE.Group();
  holder.position.set(x, y, z);
  const gltf = ctx.loader.get(model);
  if (gltf) {
    const person = placeModel(gltf, height);
    const inner = new THREE.Group();
    inner.add(person);
    inner.rotation.y = FRONT[model] ?? 0;
    if (tint !== null) {
      const color = new THREE.Color(tint);
      person.traverse((node) => {
        if (!node.isMesh) return;
        const copy = node.material.clone();
        copy.color?.lerp(color, 0.35);
        node.material = copy;
      });
    }
    holder.add(inner);
  } else {
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.75, 6, 14), mat(tint ?? COLORS.violet));
    body.position.y = height * 0.45;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), mat(tint ?? COLORS.violet));
    head.position.y = height * 0.88;
    holder.add(body, head);
  }
  if (tint !== null) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.05, 8, 32), glow(tint, 0.9));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.04;
    holder.add(ring);
  }
  parent.add(holder);
  return holder;
}

/** Modelo de decoración (jardinera, portal, máquina) a una altura dada. */
export function createProp(ctx, parent, name, height, { x, y = 0, z, rotation = 0, solid = 0 }) {
  const holder = new THREE.Group();
  holder.position.set(x, y, z);
  holder.rotation.y = rotation;
  const gltf = ctx.loader.get(name);
  if (gltf) {
    const model = placeModel(gltf, height);
    model.rotation.y = FRONT[name] ?? 0;
    holder.add(model);
  } else {
    const shape = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, height, 20), mat(COLORS.violet));
    shape.position.y = height / 2;
    holder.add(shape);
  }
  parent.add(holder);
  if (solid) ctx.boxes.push({ minX: x - solid, maxX: x + solid, minZ: z - solid, maxZ: z + solid, minY: y, maxY: y + Math.min(height, 2.6) });
  return holder;
}

/** Empuje suave de una persona contra el personaje, sin sacarlo de su plataforma. */
export function softPush(body, person, platform, dt) {
  const dx = body.x - person.position.x;
  const dz = body.z - person.position.z;
  const dist = Math.hypot(dx, dz);
  if (dist > 0.75 || dist < 0.001 || Math.abs(body.y - person.position.y) > 1) return false;
  const push = Math.min(0.75 - dist, 3.2 * dt);
  const margin = 0.35;
  body.x = Math.min(platform.box.maxX - margin, Math.max(platform.box.minX + margin, body.x + (dx / dist) * push));
  body.z = Math.min(platform.box.maxZ - margin, Math.max(platform.box.minZ + margin, body.z + (dz / dist) * push));
  return true;
}

/** Gira un soporte hacia un punto del suelo, por el camino corto. */
export function faceTo(holder, x, z, k) {
  const want = Math.atan2(x - holder.position.x, z - holder.position.z);
  const diff = Math.atan2(Math.sin(want - holder.rotation.y), Math.cos(want - holder.rotation.y));
  holder.rotation.y += diff * Math.min(1, k);
}

/** Lluvia corta de confeti para celebrar. */
export function createConfetti(scene) {
  const bits = [];
  const geometry = new THREE.PlaneGeometry(0.14, 0.22);
  const colors = [COLORS.cyan, COLORS.violet, COLORS.gold, COLORS.red, COLORS.green];
  const materials = colors.map((color) => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
  return {
    burst(x, y, z, count = 70) {
      for (let i = 0; i < count; i++) {
        const mesh = new THREE.Mesh(geometry, materials[i % materials.length]);
        mesh.position.set(x, y, z);
        const a = Math.random() * Math.PI * 2; const s = 1 + Math.random() * 3;
        scene.add(mesh);
        bits.push({ mesh, vx: Math.cos(a) * s, vy: 3 + Math.random() * 4, vz: Math.sin(a) * s, life: 2.2 });
      }
    },
    update(dt) {
      for (let i = bits.length - 1; i >= 0; i--) {
        const b = bits[i];
        b.vy -= 7 * dt; b.life -= dt;
        b.mesh.position.x += b.vx * dt; b.mesh.position.y += Math.max(b.vy, -2) * dt; b.mesh.position.z += b.vz * dt;
        b.mesh.rotation.x += dt * 6; b.mesh.rotation.y += dt * 4;
        if (b.life <= 0) { b.mesh.removeFromParent(); bits.splice(i, 1); }
      }
    },
  };
}

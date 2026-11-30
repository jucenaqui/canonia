// Bases redondas del juego (007): disco blanco, canto con paneles y remaches dorados, borde dorado y aro de luz cian,
// según docs/arte/3d/modelos/puesto-diseno.png. Las usan las plataformas de la escalada (piso base, subnichos, micro nichos
// y cima). El color de competencia va como franja de luz en el canto y aro en el borde; la plataforma elegida suma un halo.
// Pocas mallas por base; geometrías y materiales compartidos dentro del kit (rendimiento en teléfono).
// El choque son dos cajas en cruz que quedan dentro del disco (no hay suelo invisible) y el disco apenas las sobrepasa.

import { THREE } from './three.js';

const GOLD = 0xd9b25a;
const CYAN = 0x19c6e6;
const LIP = 0.56; // el disco llega a 0,56 del ancho (la cruz de choque llega a 0,5)
const CROSS = 0.62; // fracción corta de cada caja de la cruz
const SEGMENTS = 44;

/**
 * @returns {{ build: Function, tick: (time: number) => void, dispose: () => void }}
 */
export function createBaseKit() {
  const mats = {
    side: new THREE.MeshStandardMaterial({ color: 0xe3e9f5, metalness: 0.35, roughness: 0.38 }),
    top: new THREE.MeshStandardMaterial({ color: 0xfafcff, metalness: 0.15, roughness: 0.3, emissive: 0xdfeeff, emissiveIntensity: 0.18 }),
    sideGold: new THREE.MeshStandardMaterial({ color: 0xf1d98f, metalness: 0.6, roughness: 0.3 }),
    topGold: new THREE.MeshStandardMaterial({ color: 0xfff1c4, metalness: 0.3, roughness: 0.3, emissive: 0xffe39a, emissiveIntensity: 0.3 }),
    gold: new THREE.MeshStandardMaterial({ color: GOLD, metalness: 0.85, roughness: 0.28 }),
    seam: new THREE.MeshStandardMaterial({ color: 0x9aa6c4, metalness: 0.3, roughness: 0.5 }),
    cyan: new THREE.MeshStandardMaterial({ color: CYAN, emissive: CYAN, emissiveIntensity: 1.6 }),
    halo: new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0.9, depthWrite: false }),
    glow: new THREE.MeshBasicMaterial({ color: 0xbff4ff, transparent: true, opacity: 0.2, depthWrite: false }),
  };
  const bands = new Map(); // color -> material de la franja de competencia
  const bandMat = (color) => {
    if (!bands.has(color)) bands.set(color, new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.25 }));
    return bands.get(color);
  };
  const cache = new Map(); // geometrías compartidas por tamaño
  const geo = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };
  const q = (n) => Math.round(n * 20) / 20;
  const rivetGeometry = new THREE.BoxGeometry(1, 1, 1);

  const ringOf = (radius, tube) => geo(`ring:${q(radius)}:${q(tube * 4)}`, () => new THREE.TorusGeometry(radius, tube, 6, SEGMENTS));

  function flatRing(group, radius, tube, material, y, ratio) {
    const mesh = new THREE.Mesh(ringOf(radius, tube), material);
    mesh.rotation.x = Math.PI / 2;
    mesh.scale.set(1, ratio, 1); // elipse si la base no es cuadrada
    mesh.position.y = y;
    group.add(mesh);
    return mesh;
  }

  /** Solo la franja y el aro de la competencia, para pintar encima de una base que ya existe (el piso base al entrar a la torre). */
  function overlay({ x, z, top, w, d, thickness = 0.8, color }) {
    const rx = w * LIP; const rz = d * LIP; const ratio = rz / rx;
    const group = new THREE.Group();
    group.position.set(x, top, z);
    const bandGeometry = geo(`band:${thickness}`, () => new THREE.CylinderGeometry(1, 1, thickness * 0.2, SEGMENTS, 1, true));
    const band = new THREE.Mesh(bandGeometry, bandMat(color));
    band.scale.set(rx * 1.012, 1, rz * 1.012);
    band.position.y = -thickness * 0.68;
    const ring = flatRing(group, rx * 0.9, Math.min(0.1, Math.max(0.04, rx * 0.022)), bandMat(color), 0.03, ratio);
    group.add(band);
    return { group, ring };
  }

  /**
   * @param {{ x: number, z: number, top: number, w: number, d: number, thickness: number, color: number, summit?: boolean, big?: boolean }} o
   */
  function build({ x, z, top, w, d, thickness, color, summit = false }) {
    const rx = w * LIP; const rz = d * LIP; const ratio = rz / rx;
    const group = new THREE.Group();
    group.position.set(x, top, z);

    // Cuerpo: cilindro (elipse si hace falta) con la tapa blanca brillante.
    const bodyGeometry = geo(`body:${thickness}`, () => new THREE.CylinderGeometry(1, 1, thickness, SEGMENTS));
    const body = new THREE.Mesh(bodyGeometry, [summit ? mats.sideGold : mats.side, summit ? mats.topGold : mats.top, mats.side]);
    body.scale.set(rx, 1, rz);
    body.position.y = -thickness / 2;
    body.receiveShadow = true;
    group.add(body);

    // Canto: franja de luz de la competencia (o dorada en la cima).
    const bandGeometry = geo(`band:${thickness}`, () => new THREE.CylinderGeometry(1, 1, thickness * 0.2, SEGMENTS, 1, true));
    const band = new THREE.Mesh(bandGeometry, bandMat(summit ? GOLD : color));
    band.scale.set(rx * 1.006, 1, rz * 1.006);
    band.position.y = -thickness * 0.68;
    group.add(band);

    // Borde dorado, aro de competencia y aro cian de luz.
    const t = (f, lo, hi) => Math.min(hi, Math.max(lo, rx * f));
    flatRing(group, rx * 0.985, t(0.03, 0.05, 0.12), mats.gold, 0, ratio);
    flatRing(group, rx * 0.9, t(0.022, 0.04, 0.1), bandMat(summit ? GOLD : color), 0.012, ratio);
    flatRing(group, rx * 0.72, t(0.015, 0.03, 0.07), mats.cyan, 0.012, ratio);
    if (rx > 5) flatRing(group, rx * 0.42, t(0.012, 0.03, 0.07), mats.cyan, 0.012, ratio);

    // Remaches dorados y juntas de los paneles del canto (instanciados: una malla cada uno).
    const count = rx > 5 ? 20 : 10;
    const size = Math.min(0.34, Math.max(0.12, rx * 0.075));
    const rivets = new THREE.InstancedMesh(rivetGeometry, mats.gold, count);
    const seams = new THREE.InstancedMesh(rivetGeometry, mats.seam, count);
    const m = new THREE.Matrix4(); const rot = new THREE.Quaternion(); const pos = new THREE.Vector3(); const sc = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      rot.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a);
      pos.set(Math.cos(a) * rx * 1.005, -thickness * 0.34, Math.sin(a) * rz * 1.005);
      m.compose(pos, rot, sc.set(size * 0.6, size, size)); rivets.setMatrixAt(i, m);
      const b = a + Math.PI / count;
      rot.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -b);
      pos.set(Math.cos(b) * rx * 1.004, -thickness * 0.5, Math.sin(b) * rz * 1.004);
      m.compose(pos, rot, sc.set(size * 0.25, thickness * 0.95, size * 0.25)); seams.setMatrixAt(i, m);
    }
    rivets.instanceMatrix.needsUpdate = true; seams.instanceMatrix.needsUpdate = true;
    group.add(rivets, seams);

    // Halo de "aquí estás": aro blanco dorado y un resplandor sobre el disco.
    const haloGroup = new THREE.Group();
    flatRing(haloGroup, rx * 1.03, t(0.05, 0.08, 0.2), mats.halo, 0.03, ratio);
    const glowGeometry = geo(`glow:${q(rx)}`, () => new THREE.CircleGeometry(1, SEGMENTS));
    const glow = new THREE.Mesh(glowGeometry, mats.glow);
    glow.rotation.x = -Math.PI / 2; glow.scale.set(rx * 0.97, rz * 0.97, 1); glow.position.y = 0.02;
    haloGroup.add(glow);
    haloGroup.visible = false;
    group.add(haloGroup);

    // Choque: dos cajas en cruz dentro del disco.
    const hx = w / 2; const hz = d / 2;
    const solid = (ax, az) => ({ minX: x - ax, maxX: x + ax, minZ: z - az, maxZ: z + az, minY: top - thickness, maxY: top });
    const solids = [solid(hx, hz * CROSS), solid(hx * CROSS, hz)];
    const bounds = { minX: x - hx, maxX: x + hx, minZ: z - hz, maxZ: z + hz, minY: top - thickness, maxY: top };
    return { group, solids, bounds, setSelected(on) { haloGroup.visible = Boolean(on); } };
  }

  return {
    build,
    overlay,
    /** Pulso del halo de la plataforma elegida. */
    tick(time) { mats.halo.opacity = 0.65 + 0.3 * Math.sin(time * 4); mats.glow.opacity = 0.16 + 0.07 * Math.sin(time * 4); },
    dispose() {
      for (const g of cache.values()) g.dispose();
      rivetGeometry.dispose();
      for (const mat of [...Object.values(mats), ...bands.values()]) mat.dispose();
      cache.clear(); bands.clear();
    },
  };
}

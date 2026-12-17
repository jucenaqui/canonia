// Figura provisional del Generalista (maqueta, spec 010/D133): un holograma inestable celeste y violeta, "un influencer sin forjar".
// Tres copias de la misma silueta que se desfasan, rebanadas que se corren de lado, interferencias que parpadean e iconos de
// varios nichos flotando alrededor. Todo por código, sin modelos. Es solo lo que se ve: la pelea vive en boss-math.js.

import { THREE } from './three.js';
import { placeModel } from './assets.js';

/** Alto del modelo 3D del jefe (el avatar mide 1,55 m): coincide con BOSS.BODY_HALF * 2 de boss-math.js. */
export const BOSS_MODEL_HEIGHT = 2.0;
/** Altura del núcleo dorado del pecho respecto al centro del modelo (el modelo queda centrado en el origen). */
const MODEL_CORE_Y = 0.5;
const MODEL_CORE_Z = 0.22;

const CYAN = 0x0fb0dc;
const VIOLET = 0x6a3df0;
const PINK = 0xe24ac0;
const GOLD = 0xffd36e;
const ICONS = ['🏋️', '📷', '🎵', '🍳', '✈️', '💄', '💻', '🐶'];

// Mezcla normal: con mezcla aditiva el holograma se lavaba contra la sala clara.
const holo = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
const lines = (color, opacity) => new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false });

/** Una silueta de persona hecha de piezas simples (altura total ~2 m, centro en el origen). Un brazo queda suelto, sin unir. */
function buildSilhouette(color) {
  const group = new THREE.Group();
  const parts = [];
  const add = (geometry, x, y, z, { rx = 0, rz = 0, name } = {}) => {
    const mesh = new THREE.Mesh(geometry, holo(color, 0.2));
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geometry, 25), lines(color, 0.85));
    const holder = new THREE.Group();
    holder.position.set(x, y, z); holder.rotation.set(rx, 0, rz);
    holder.add(mesh, edges);
    holder.userData = { base: holder.position.clone(), name };
    group.add(holder); parts.push(holder);
    return holder;
  };
  add(new THREE.SphereGeometry(0.28, 12, 8), 0, 0.78, 0, { name: 'head' });
  add(new THREE.CapsuleGeometry(0.34, 0.62, 4, 10), 0, 0.15, 0, { name: 'torso' });
  add(new THREE.CapsuleGeometry(0.1, 0.55, 3, 8), -0.52, 0.2, 0, { rz: 0.35, name: 'armL' });
  add(new THREE.CapsuleGeometry(0.1, 0.55, 3, 8), 0.78, 0.55, 0.1, { rz: -1.0, name: 'armR' }); // el brazo suelto, desunido
  add(new THREE.ConeGeometry(0.4, 0.95, 10, 1, true), 0, -0.75, 0, { rx: Math.PI, name: 'tail' }); // sin piernas: se deshace hacia abajo
  return { group, parts };
}

function emojiSprite(char) {
  const canvas = document.createElement('canvas');
  canvas.width = 96; canvas.height = 96;
  const g = canvas.getContext('2d');
  g.font = '64px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(char, 48, 52);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
  sprite.scale.set(0.55, 0.55, 1);
  return sprite;
}

/** Ruido barato y repetible en [-1, 1]. */
const noise = (x) => Math.sin(x * 12.9898) * Math.sin(x * 4.1414 + 1.7);

/**
 * @returns {{ group: THREE.Group, update: (time: number, dt: number, state: { glow: number, damage: number, dissolve: number, appear: number }) => void, hurt: () => void, dispose: () => void }}
 */
export function createBossFigure() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  // La figura provisional (respaldo si el modelo no carga) vive en su propio grupo.
  const provisional = new THREE.Group();
  body.add(provisional);
  const layers = [buildSilhouette(CYAN), buildSilhouette(VIOLET), buildSilhouette(PINK)];
  layers.forEach((layer, i) => { layer.group.userData.layer = i; provisional.add(layer.group); });

  // Rebanadas que se corren de lado, como interferencia.
  const slices = [];
  for (let i = 0; i < 6; i++) {
    const slice = new THREE.Mesh(new THREE.CylinderGeometry(0.62 - i * 0.03, 0.62 - i * 0.03, 0.025, 20), holo(i % 2 ? VIOLET : CYAN, 0.35));
    slice.position.y = -0.7 + i * 0.32;
    provisional.add(slice); slices.push(slice);
  }

  // Centro: la esfera que brilla cuando se le puede caer encima.
  const coreMaterial = new THREE.MeshBasicMaterial({ color: 0x7be8ff, transparent: true, opacity: 0.95, depthWrite: false });
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.3, 18, 14), coreMaterial);
  core.position.y = 0.15;
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.55, 18, 14), new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  halo.position.y = 0.15;
  // Disco en lo alto del cuerpo: dónde se pisa.
  const target = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.72, 28), new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
  target.rotation.x = -Math.PI / 2; target.position.y = 1.03;
  body.add(core, halo, target);

  // Modelo 3D "Mosaico de pantallas": el cuerpo real. Una copia opaca y dos "fantasmas" tintados que se desfasan en las ráfagas.
  const model = { holder: null, main: [], ghosts: [], coreK: 1 };
  /** Pone el modelo cargado (gltf) en lugar de la figura provisional. Si es nulo no hace nada. */
  function setModel(gltf) {
    if (!gltf || model.holder) return;
    const holder = new THREE.Group();
    const makeCopy = (ghostColor) => {
      const copy = placeModel(gltf, BOSS_MODEL_HEIGHT, { ground: false });
      copy.rotation.y = -Math.PI / 2; // el modelo mira a -x; la figura mira a +z (hacia el jugador)
      copy.traverse((child) => {
        if (!child.isMesh) return;
        child.castShadow = false; child.receiveShadow = false;
        const base = child.material;
        child.material = ghostColor === undefined
          ? Object.assign(base.clone(), { transparent: true, depthWrite: true, emissive: new THREE.Color(0xffffff), emissiveMap: base.map ?? null, emissiveIntensity: 0.18 })
          : new THREE.MeshBasicMaterial({ color: ghostColor, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
      });
      return copy;
    };
    const main = makeCopy();
    const ghostA = makeCopy(CYAN); const ghostB = makeCopy(PINK);
    holder.add(ghostA, ghostB, main);
    model.holder = holder; model.main = main; model.ghosts = [ghostA, ghostB];
    body.add(holder);
    provisional.visible = false;
    core.position.set(0, MODEL_CORE_Y, MODEL_CORE_Z); halo.position.copy(core.position);
    core.geometry.dispose(); core.geometry = new THREE.SphereGeometry(0.09, 18, 14);
    halo.geometry.dispose(); halo.geometry = new THREE.SphereGeometry(0.2, 18, 14);
    target.position.y = 1.08;
    model.coreK = 1;
  }

  // Iconos de varios nichos que giran alrededor.
  const icons = ICONS.map((char, i) => {
    const sprite = emojiSprite(char);
    body.add(sprite);
    return { sprite, angle: (i / ICONS.length) * Math.PI * 2, radius: 1.25 + (i % 3) * 0.18, height: -0.5 + (i * 0.37) % 1.8, speed: 0.55 + (i % 4) * 0.12, gone: 0, vx: 0, vy: 0, vz: 0 };
  });

  let hurtAt = -10;
  let hurtDur = 0.7;
  let hurtPower = 1;
  let extraDrop = 0;
  let lastDamage = 0;
  let clock = 0;

  function update(time, dt, { glow = 0, damage = 0, dissolve = 0, appear = 1 } = {}) {
    clock = time;
    const calm = 1 - Math.min(1, damage / 3) * 0.7; // cada golpe lo vuelve más estable
    const burst = Math.max(0, noise(time * 1.3) * noise(time * 0.7 + 3) * 3 - 0.55) > 0.12; // ráfaga de interferencia
    const flicker = 0.78 + 0.22 * noise(time * 31.7);
    const hurt = Math.max(0, 1 - (time - hurtAt) / hurtDur) * hurtPower;
    // Parpadeo fuerte: mientras dura el golpe se apaga y enciende a toda velocidad.
    const strobe = hurt > 0 ? (Math.floor(time * 36) % 2 ? 0.12 : 1.15) : 1;

    layers.forEach((layer, i) => {
      const spread = (0.05 + (burst ? 0.22 : 0)) * calm * (1 + hurt * 2) + 0.02 + hurt * 0.45;
      layer.group.position.set(Math.sin(time * 1.7 + i * 2.1) * spread * (i === 0 ? 0 : i === 1 ? 1 : -1), 0, Math.cos(time * 1.3 + i) * spread * 0.6);
      layer.parts.forEach((part, k) => {
        const jitter = (burst ? noise(time * 17 + k * 5 + i) * 0.12 * calm : 0) + (hurt > 0 ? noise(time * 43 + k * 7 + i * 3) * 0.3 * hurt : 0);
        part.position.x = part.userData.base.x + jitter;
        part.position.y = part.userData.base.y + Math.sin(time * 2 + k + i) * 0.03;
        // El brazo suelto y la cola se desfasan más que el resto.
        if (part.userData.name === 'armR') part.position.y += Math.sin(time * 1.6) * 0.1;
        part.children.forEach((child) => {
          if (child.material) child.material.opacity = (child.isLineSegments ? 1 : 0.42) * flicker * (1 - dissolve) * appear * (0.55 + 0.45 * calm) * strobe + hurt * 0.35;
        });
      });
    });
    slices.forEach((slice, i) => {
      slice.position.x = (burst ? noise(time * 9 + i * 3) * 0.35 * calm : Math.sin(time * 1.1 + i) * 0.04);
      slice.material.opacity = (0.3 + 0.25 * Math.abs(noise(time * 6 + i))) * (1 - dissolve) * appear;
    });

    if (model.holder) {
      // Parpadeo y glitch de holograma del modelo: opacidad, fantasmas desfasados y rebanadas que se corren de lado.
      const alpha = Math.min(1, flicker * (1 - dissolve) * appear * (0.8 + 0.2 * calm) * strobe + hurt * 0.2);
      const hot = Math.min(1, glow * 0.35 + hurt * 0.9);
      model.main.traverse((m) => { if (m.isMesh) { m.material.opacity = Math.max(0, alpha); m.material.emissiveIntensity = 0.18 + hot; m.material.emissive.setHex(glow > 0.5 || hurt > 0 ? 0xffd9a0 : 0xffffff); } });
      const spread = ((burst ? 0.16 : 0.03) * calm + hurt * 0.4);
      model.ghosts.forEach((ghost, i) => {
        const sign = i ? -1 : 1;
        ghost.position.set(sign * spread * (0.6 + 0.4 * noise(time * 9 + i)), 0, sign * spread * 0.3);
        ghost.traverse((m) => { if (m.isMesh) m.material.opacity = (burst || hurt > 0 ? 0.35 + hurt * 0.3 : 0.08) * (1 - dissolve) * appear; });
      });
      model.holder.position.x = burst ? noise(time * 19) * 0.07 * calm : 0;
      model.holder.rotation.z = burst ? noise(time * 23 + 1) * 0.03 * calm : 0;
    }

    const pulse = 0.5 + 0.5 * Math.sin(time * 7);
    const coreScale = model.coreK * (1 + glow * (0.6 + 0.25 * pulse) + hurt * 0.4);
    core.scale.setScalar(coreScale);
    coreMaterial.color.setHex(glow > 0.5 ? 0xffd36e : 0x7be8ff);
    coreMaterial.opacity = (0.55 + 0.4 * flicker + glow * 0.3) * (1 - dissolve) * appear;
    halo.material.opacity = glow * (0.35 + 0.25 * pulse) * (1 - dissolve);
    halo.scale.setScalar(1 + glow * 0.5 * pulse);
    target.material.opacity = glow * (0.6 + 0.4 * pulse) * (1 - dissolve);
    target.scale.setScalar(1 + 0.15 * pulse);

    // Cada golpe le arranca iconos: salen volando y se apagan.
    if (damage > lastDamage) {
      let toDrop = Math.round((damage - lastDamage) * 3) + extraDrop; extraDrop = 0;
      for (const icon of icons) {
        if (toDrop <= 0) break;
        if (icon.gone > 0) continue;
        icon.gone = 0.001; icon.vx = (Math.random() - 0.5) * 4; icon.vy = 2 + Math.random() * 2; icon.vz = (Math.random() - 0.5) * 4; toDrop--;
      }
      lastDamage = damage;
    }
    for (const icon of icons) {
      if (icon.gone > 0) {
        icon.gone += dt;
        icon.sprite.position.x += icon.vx * dt; icon.sprite.position.y += icon.vy * dt; icon.sprite.position.z += icon.vz * dt;
        icon.vy -= 6 * dt;
        icon.sprite.material.opacity = Math.max(0, 1 - icon.gone / 1.2);
        continue;
      }
      icon.angle += dt * icon.speed;
      icon.sprite.position.set(Math.cos(icon.angle) * icon.radius, icon.height + Math.sin(time * 1.5 + icon.angle) * 0.1, Math.sin(icon.angle) * icon.radius);
      icon.sprite.material.opacity = (burst && noise(time * 25 + icon.angle) > 0.3 ? 0.25 : 0.95) * (1 - dissolve) * appear;
    }

    const shrink = 1 - dissolve * 0.85;
    // Al recibir el golpe se aplasta: más bajo y más ancho, y vuelve de golpe.
    const squash = Math.min(0.55, hurt * 0.4);
    body.scale.set(shrink * (1 + squash * 0.7), shrink * (1 + dissolve * 0.5) * (1 - squash), shrink * (1 + squash * 0.7));
    root.visible = appear > 0.01;
  }

  return {
    group: root,
    update,
    setModel,
    /** `strength` 1 es un golpe normal; más es más fuerte (dura más, se aplasta más y suelta más iconos). */
    hurt(strength = 1) { hurtAt = clock; hurtPower = Math.min(1.6, strength); hurtDur = 0.55 + 0.3 * strength; extraDrop = Math.round((strength - 1) * 4); },
    dispose() {
      root.traverse((o) => { o.geometry?.dispose?.(); if (o.material) { o.material.map?.dispose?.(); o.material.dispose?.(); } });
    },
  };
}

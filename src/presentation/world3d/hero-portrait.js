// Retrato del avatar para la tarjeta "Tu influencer" (D127): una foto del héroe con su silueta de luz, de frente y con
// fondo transparente. Se dibuja un solo cuadro con una cámara temporal, se lee y se devuelve todo a como estaba.
// Si algo falla devuelve null: la tarjeta funciona igual sin imagen.

import { THREE } from './three.js';

export const PORTRAIT = Object.freeze({ width: 420, height: 600, fov: 28, distance: 3.9, lookY: 0.82 });

/**
 * @param {{ view: { renderer: THREE.WebGLRenderer }, scene: THREE.Scene, hero: { group: THREE.Group } }} world
 * @returns {string | null} Imagen PNG como data URL.
 */
export function captureHeroPortrait(world) {
  const renderer = world?.view?.renderer;
  const scene = world?.scene;
  const group = world?.hero?.group;
  if (!renderer || !scene || !group) return null;
  const hidden = [];
  const saved = { background: scene.background, fog: scene.fog, groupVisible: group.visible };
  const target = new THREE.WebGLRenderTarget(PORTRAIT.width, PORTRAIT.height, { type: THREE.UnsignedByteType, samples: 4 });
  target.texture.colorSpace = THREE.SRGBColorSpace;
  const clear = new THREE.Color();
  renderer.getClearColor(clear);
  const clearAlpha = renderer.getClearAlpha();
  const previousTarget = renderer.getRenderTarget();
  try {
    // Solo se queda el héroe, su luz (lo marcado como flotante) y las luces de la escena.
    for (const child of scene.children) {
      const keep = child === group || child.isLight || child.userData?.keepFloating;
      if (!keep && child.visible) { child.visible = false; hidden.push(child); }
    }
    group.visible = true;
    scene.background = null;
    scene.fog = null;
    group.updateWorldMatrix(true, true);
    const origin = group.getWorldPosition(new THREE.Vector3());
    const yaw = group.rotation.y;
    const camera = new THREE.PerspectiveCamera(PORTRAIT.fov, PORTRAIT.width / PORTRAIT.height, 0.1, 50);
    camera.position.set(origin.x + Math.sin(yaw) * PORTRAIT.distance, origin.y + PORTRAIT.lookY, origin.z + Math.cos(yaw) * PORTRAIT.distance);
    camera.lookAt(origin.x, origin.y + PORTRAIT.lookY, origin.z);
    renderer.setRenderTarget(target);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(scene, camera);
    const pixels = new Uint8Array(PORTRAIT.width * PORTRAIT.height * 4);
    renderer.readRenderTargetPixels(target, 0, 0, PORTRAIT.width, PORTRAIT.height, pixels);
    const canvas = document.createElement('canvas');
    canvas.width = PORTRAIT.width; canvas.height = PORTRAIT.height;
    const context = canvas.getContext('2d');
    const image = context.createImageData(PORTRAIT.width, PORTRAIT.height);
    const row = PORTRAIT.width * 4;
    for (let y = 0; y < PORTRAIT.height; y++) image.data.set(pixels.subarray((PORTRAIT.height - 1 - y) * row, (PORTRAIT.height - y) * row), y * row); // se voltea: GL va de abajo arriba
    context.putImageData(image, 0, 0);
    return canvas.toDataURL('image/png');
  } catch (error) {
    console.warn('Retrato del avatar:', error);
    return null;
  } finally {
    renderer.setRenderTarget(previousTarget);
    renderer.setClearColor(clear, clearAlpha);
    for (const child of hidden) child.visible = true;
    scene.background = saved.background; scene.fog = saved.fog; group.visible = saved.groupVisible;
    target.dispose();
  }
}

// Cartel grande y legible desde lejos (zona 4, D111; maqueta zona-tiempo): placa oscura con borde de color, una línea grande y
// otra más pequeña. Es un Sprite (mira siempre a la cámara) y el texto va como texto plano en un lienzo.

import { THREE } from './three.js';
import { signOpacity } from './sign-fade.js';

/** Dónde está el personaje (lo pone el mundo cada cuadro): los carteles se aclaran si le tapan a la cámara. */
const target = { x: 0, y: 0, z: 0, set: false };
export function setSignTarget(body) {
  if (!body) { target.set = false; return; }
  target.x = body.x; target.y = body.y; target.z = body.z; target.set = true;
}
const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;

/**
 * @param {string[]} lines una o dos líneas (hasta cuatro: título y pasos)
 * @param {{ color?: number, width?: number }} [options] `width` en metros (alto = 400/1024 del ancho)
 */
export function buildBigSign(lines, { color = 0x19c6e6, width = 2.4 } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024; canvas.height = 400;
  const g = canvas.getContext('2d');
  g.fillStyle = 'rgba(29,27,58,0.92)';
  g.beginPath(); g.roundRect?.(8, 8, 1008, 384, 60); if (!g.roundRect) g.rect(8, 8, 1008, 384); g.fill();
  g.lineWidth = 14; g.strokeStyle = hex(color); g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const fit = (text, weight, size, min) => { // baja el tamaño hasta que el texto cabe en el cartel
    for (let s = size; s >= min; s -= 4) { g.font = `${weight} ${s}px "Space Grotesk","Segoe UI",sans-serif`; if (g.measureText(text).width <= 900) return; }
  };
  const all = lines.map((l) => String(l ?? '')).filter((l, i) => i === 0 || l !== '').slice(0, 4);
  if (all.length > 2) { // tablero de varias líneas ("Cómo se juega"): un título y los pasos, todos del mismo tamaño legible
    const size = 62; const gap = size * 1.2;
    all.forEach((line, i) => {
      g.fillStyle = i === 0 ? '#ffffff' : '#cfd3ff';
      fit(line, i === 0 ? 700 : 500, size, 34);
      g.fillText(line, 512, 200 + (i - (all.length - 1) / 2) * gap);
    });
  } else {
    const [first, second] = all;
    g.fillStyle = '#ffffff';
    fit(first, 700, 128, 56);
    g.fillText(first, 512, second ? 150 : 200);
    if (second) { g.fillStyle = '#cfd3ff'; fit(second, 500, 76, 40); g.fillText(second, 512, 282); }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.userData.floatingText = true;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthWrite: false, toneMapped: false }));
  sprite.scale.set(width, (width * 400) / 1024, 1);
  return fadeNearCamera(sprite, width);
}

/**
 * Hace que cualquier cartel (Sprite) se aclare cerca de la cámara o si tapa al personaje. Vale para todos los carteles del
 * juego (zonas, escalada), no solo los grandes. `width` en metros.
 */
export function fadeNearCamera(sprite, width) {
  const cam = { x: 0, y: 0, z: 0 }; const pos = { x: 0, y: 0, z: 0 };
  const base = sprite.material.opacity ?? 1;
  sprite.material.transparent = true;
  sprite.onBeforeRender = (_renderer, _scene, camera) => {
    camera.getWorldPosition(sprite.userData.camPos ??= new THREE.Vector3());
    sprite.getWorldPosition(sprite.userData.worldPos ??= new THREE.Vector3());
    Object.assign(cam, sprite.userData.camPos); Object.assign(pos, sprite.userData.worldPos);
    sprite.material.opacity = base * signOpacity({ camera: cam, sign: pos, width, avatar: target.set ? target : null });
  };
  return sprite;
}

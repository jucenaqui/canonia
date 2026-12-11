// Puesto de mercado futurista de la zona 2, hecho solo con código (variante A de la comparación).
// Unos 2 m de ancho y 2,2 m de alto (el personaje mide 1,55 m): mostrador de vidrio con borde de luz, toldo de luz y un
// letrero grande con el nombre corto del nicho (texto de lienzo, texto plano). Frente hacia +z. Materiales y geometrías compartidos.

import { THREE } from './three.js';

const WHITE = 0xf4f7ff;
const GOLD = 0xd9b25a;
const shared = {};
const glowByColor = new Map();

function box(w, h, d) { const key = `${w},${h},${d}`; return (shared[key] ??= new THREE.BoxGeometry(w, h, d)); }
function sharedMats() {
  return (shared.mats ??= {
    body: new THREE.MeshStandardMaterial({ color: WHITE, metalness: 0.35, roughness: 0.3 }),
    glass: new THREE.MeshStandardMaterial({ color: 0xcfefff, metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.38, depthWrite: false }),
    gold: new THREE.MeshStandardMaterial({ color: GOLD, emissive: GOLD, emissiveIntensity: 0.6, metalness: 0.6, roughness: 0.3 }),
  });
}
function glowOf(color) {
  let m = glowByColor.get(color);
  if (!m) { m = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.5, metalness: 0.2, roughness: 0.4 }); glowByColor.set(color, m); }
  return m;
}
const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;

/** Símbolo blanco simple (sobre el disco del color del nicho), centrado en (x, y). Sin ícono conocido: un rombo. */
function drawIcon(g, icon, x, y) {
  g.save(); g.translate(x, y); g.fillStyle = '#ffffff'; g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.lineCap = 'round'; g.lineJoin = 'round';
  const r = (a, b, w, h) => g.fillRect(a, b, w, h);
  switch (icon) {
    case 'chip': r(-14, -14, 28, 28); for (const k of [-8, 0, 8]) { r(k - 2, -24, 4, 8); r(k - 2, 16, 4, 8); r(-24, k - 2, 8, 4); r(16, k - 2, 8, 4); } break;
    case 'house': g.beginPath(); g.moveTo(-24, -2); g.lineTo(0, -24); g.lineTo(24, -2); g.closePath(); g.fill(); r(-16, -2, 32, 24); break;
    case 'hanger': g.beginPath(); g.arc(0, -16, 6, Math.PI * 1.1, Math.PI * 2.3); g.stroke(); g.beginPath(); g.moveTo(0, -8); g.lineTo(-24, 14); g.lineTo(24, 14); g.closePath(); g.stroke(); break;
    case 'dumbbell': r(-22, -4, 44, 8); r(-24, -14, 8, 28); r(16, -14, 8, 28); break;
    case 'suitcase': r(-22, -10, 44, 30); g.beginPath(); g.moveTo(-8, -10); g.lineTo(-8, -18); g.lineTo(8, -18); g.lineTo(8, -10); g.stroke(); break;
    case 'gamepad': g.beginPath(); g.roundRect?.(-26, -12, 52, 28, 12); if (!g.roundRect) g.rect(-26, -12, 52, 28); g.fill(); g.fillStyle = '#1d1a3d'; r(-18, -1, 12, 4); r(-14, -5, 4, 12); g.beginPath(); g.arc(12, 0, 3, 0, 7); g.arc(19, 6, 3, 0, 7); g.fill(); break;
    case 'chart': r(-22, 4, 10, 18); r(-5, -8, 10, 30); r(12, -22, 10, 44); break;
    case 'clapper': r(-22, -4, 44, 26); g.beginPath(); g.moveTo(-24, -8); g.lineTo(24, -20); g.lineTo(24, -10); g.lineTo(-24, 0); g.closePath(); g.fill(); break;
    case 'camera': r(-24, -10, 48, 30); r(-10, -18, 20, 8); g.fillStyle = '#1d1a3d'; g.beginPath(); g.arc(0, 5, 10, 0, 7); g.fill(); break;
    default: g.beginPath(); g.moveTo(0, -26); g.lineTo(26, 0); g.lineTo(0, 26); g.lineTo(-26, 0); g.closePath(); g.fill();
  }
  g.restore();
}

/** Letrero: nombre corto grande y legible, con una insignia simple. Dos líneas como mucho. */
function signTexture(label, color, icon) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 176;
  const g = canvas.getContext('2d');
  g.fillStyle = '#1d1a3d'; g.fillRect(0, 0, 512, 176);
  g.strokeStyle = hex(color); g.lineWidth = 12; g.strokeRect(6, 6, 500, 164);
  // Insignia: disco del color del nicho con un rombo dorado.
  g.fillStyle = hex(color); g.beginPath(); g.arc(70, 88, 44, 0, Math.PI * 2); g.fill();
  drawIcon(g, icon, 70, 88);
  g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  let size = 66; let lines;
  for (; size >= 40; size -= 4) {
    g.font = `700 ${size}px "Space Grotesk", "Segoe UI", sans-serif`;
    lines = ['']; for (const w of String(label).split(' ')) { const t = `${lines.at(-1)} ${w}`.trim(); if (g.measureText(t).width > 340 && lines.at(-1)) lines.push(w); else lines[lines.length - 1] = t; }
    if (lines.length <= 2 && lines.every((l) => g.measureText(l).width <= 340)) break;
  }
  lines = lines.slice(0, 2);
  lines.forEach((l, i) => g.fillText(l, 300, 88 + (i - (lines.length - 1) / 2) * size * 1.08));
  const texture = new THREE.CanvasTexture(canvas);
  texture.userData.floatingText = true; // se oculta durante el momento de luz nueva
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function signMaterial(label, color, icon) { return new THREE.MeshBasicMaterial({ map: signTexture(label, color, icon), color: 0xffffff, toneMapped: false }); }

/** Medidas del panel del letrero y de la cápsula del modelo `puesto`, tomadas sobre el modelo cargado puesto a 2,3 m de alto (frente a +x, antes de girarlo). */
export const MODEL_STALL = Object.freeze({
  signWidth: 0.9, signHeight: 0.19, signY: 2.15, signFront: 0.275, // panel: z de -0.46 a 0.46 y y de 2.05 a 2.25; su cara queda en x = 0.25 a 0.27
  holoY: 1.35, holoSize: 0.46,                                       // cápsula de vidrio: y de 0.85 a 1.9 y ancho útil de 0.6
});

/** Letrero apaisado para el panel: borde del color del nicho, ícono a la izquierda y el nombre corto (texto plano). */
function panelTexture(label, color, icon) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 1024; canvas.height = 216;
  const g = canvas.getContext('2d');
  g.fillStyle = '#1d1a3d'; g.fillRect(0, 0, 1024, 216);
  g.strokeStyle = hex(color); g.lineWidth = 14; g.strokeRect(7, 7, 1010, 202);
  g.fillStyle = hex(color); g.beginPath(); g.arc(108, 108, 70, 0, Math.PI * 2); g.fill();
  drawIcon(g, icon, 108, 108);
  g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  let size = 104; let lines;
  for (; size >= 52; size -= 4) {
    g.font = `700 ${size}px "Space Grotesk", "Segoe UI", sans-serif`;
    lines = ['']; for (const w of String(label).split(' ')) { const t = `${lines.at(-1)} ${w}`.trim(); if (g.measureText(t).width > 700 && lines.at(-1)) lines.push(w); else lines[lines.length - 1] = t; }
    if (lines.length <= 2 && lines.every((l) => g.measureText(l).width <= 700)) break;
  }
  lines = lines.slice(0, 2);
  lines.forEach((l, i) => g.fillText(l, 590, 110 + (i - (lines.length - 1) / 2) * size * 1.05));
  const texture = new THREE.CanvasTexture(canvas);
  texture.userData.floatingText = true; // se oculta durante el momento de luz nueva
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/**
 * Letrero (nombre corto + ícono) del tamaño del panel del modelo 3D `puesto`. Origen en el centro del panel; mira a +z.
 * @param {{ color?: number, label?: string, icon?: string, width?: number, height?: number }} o
 */
export function buildModelSign({ color = 0x19c6e6, label = '', icon = '', width = MODEL_STALL.signWidth, height = MODEL_STALL.signHeight } = {}) {
  const group = new THREE.Group();
  const material = new THREE.MeshBasicMaterial({ map: panelTexture(label, color, icon), color: 0xffffff, toneMapped: false });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  sign.renderOrder = 2; group.add(sign);
  return group;
}

const holoTextures = new Map();
function holoTexture(icon) {
  if (typeof document === 'undefined') return null;
  let t = holoTextures.get(icon);
  if (!t) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const g = canvas.getContext('2d');
    g.scale(2, 2); g.shadowColor = '#ffffff'; g.shadowBlur = 8;
    drawIcon(g, icon, 32, 32); // glifo blanco; el color del nicho lo pone el material
    t = new THREE.CanvasTexture(canvas); t.userData.floatingText = true; t.colorSpace = THREE.SRGBColorSpace;
    holoTextures.set(icon, t);
  }
  return t;
}

/**
 * Holograma del nicho para la cápsula del modelo `puesto`: el glifo en un plano de dos caras, emisivo, que se gira despacio.
 * Origen en el centro de la cápsula; `group.userData.spin` es el plano que hay que girar.
 * @param {{ color?: number, icon?: string }} o
 */
export function buildHologram({ color = 0x19c6e6, icon = '' } = {}) {
  const group = new THREE.Group();
  const material = new THREE.MeshBasicMaterial({
    map: holoTexture(icon), color, transparent: true, opacity: 0.95, side: THREE.DoubleSide,
    depthWrite: false, toneMapped: false,
  });
  const plane = new THREE.Mesh((shared.holo ??= new THREE.PlaneGeometry(MODEL_STALL.holoSize, MODEL_STALL.holoSize)), material);
  plane.renderOrder = 3;
  group.add(plane);
  group.userData.spin = plane;
  return group;
}

/**
 * @param {{ color?: number, label?: string }} options
 * @returns {THREE.Group} Origen en el suelo, centrado; frente hacia +z.
 */
export function buildStall({ color = 0x19c6e6, label = '', icon = '' } = {}) {
  const m = sharedMats(); const glow = glowOf(color);
  const group = new THREE.Group();
  const add = (geo, mat, x, y, z, rx = 0) => { const mesh = new THREE.Mesh(geo, mat); mesh.position.set(x, y, z); mesh.rotation.x = rx; group.add(mesh); return mesh; };
  add(box(1.9, 0.9, 0.65), m.body, 0, 0.45, 0.05).castShadow = true;        // cuerpo del mostrador
  add(box(1.9, 0.04, 0.65), glow, 0, 0.9, 0.05);                              // borde de luz del mostrador
  add(box(1.86, 0.3, 0.6), m.glass, 0, 1.07, 0.05);                           // vitrina de vidrio claro
  add(box(1.9, 0.06, 0.67), glow, 0, 0.04, 0.05);                             // franja de luz en la base
  for (const s of [-1, 1]) {
    add(box(0.08, 2.2, 0.08), m.body, s * 0.95, 1.1, -0.3);                   // postes traseros
    add(box(0.05, 2.1, 0.05), m.gold, s * 0.95, 1.05, 0.42);                  // postes delanteros dorados
  }
  add(new THREE.PlaneGeometry(1.8, 0.62), signMaterial(label, color, icon), 0, 1.62, -0.28).renderOrder = 2;
  add(box(2.0, 0.07, 0.06), glow, 0, 2.17, -0.28);                            // arco de luz superior
  add(box(2.1, 0.05, 0.85), m.body, 0, 2.1, 0.08, 0.18);                      // toldo inclinado
  add(box(2.1, 0.05, 0.05), glow, 0, 2.02, 0.5);                              // borde de luz del toldo
  return group;
}

// Cinta de anuncios (spec 009, D124): franja delgada que repite los anuncios uno tras otro y se desplaza despacio,
// como las luces LED de una cancha. Mismo código en el juego y en el editor del panel. Sin rastreo ni datos del jugador.
import { THREE } from './three.js';
import { CINTA_ALTO, AD_LIMITS } from './ad-place.js';
import { stripAdIndex } from './ad-math.js';

export const STRIP_SPEED = 0.3; // metros por segundo
const FONT = '"Space Grotesk", "Inter", sans-serif';

/** Cuadro de un anuncio dentro de la tira de lienzo (portada entera y, si sobra espacio, la marca al lado). */
function paintTile(g, ad, image, x, w, h) {
  const bg = g.createLinearGradient(x, 0, x + w, h);
  bg.addColorStop(0, '#1e1b3a'); bg.addColorStop(1, '#3b1d8f');
  g.fillStyle = bg; g.fillRect(x, 0, w, h);
  if (image?.width) {
    const k = Math.min(w / image.width, h / image.height); // la imagen completa, sin recortar
    const iw = image.width * k; const side = w - iw;
    const ix = side >= h * 1.2 ? x + side * 0.15 : x + side / 2; // con espacio, la imagen a la izquierda y la marca al lado
    g.save(); g.beginPath(); g.rect(x, 0, w, h); g.clip();
    g.drawImage(image, ix, (h - image.height * k) / 2, iw, image.height * k);
    if (side >= h * 1.2) {
      g.fillStyle = '#ffffff'; g.font = `700 ${Math.round(h * 0.22)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      const tx = ix + iw; g.fillText(String(ad.marca ?? ''), tx + (x + w - tx) / 2, h / 2, x + w - tx - 20);
    }
    g.restore();
  } else {
    g.fillStyle = '#ffffff'; g.font = `700 ${Math.round(h * 0.2)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(ad.marca ?? ''), x + w / 2, h / 2, w - 20);
  }
  g.textAlign = 'left'; g.textBaseline = 'middle';
  g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(x + 8, 8, Math.min(w * 0.36, h * 0.62), h * 0.17, h * 0.085); g.fill();
  g.fillStyle = '#1a1433'; g.font = `700 ${Math.round(h * 0.1)}px ${FONT}`; g.fillText('Publicidad', x + 8 + Math.min(w, h * 1.7) * 0.04, 8 + h * 0.085);
  g.fillStyle = '#19c6e6'; g.fillRect(x, 0, 3, h); // separa un anuncio del siguiente
}

/**
 * @param {number} length Largo de la franja en metros.
 * @param {{ ads?: object[], arc?: { radius: number }, alto?: number }} [options] `arc`: la franja se curva con ese radio (sala redonda).
 */
export function createAdStrip(length, options = {}) {
  const list = (Array.isArray(options.ads) ? options.ads : []).filter((a) => a && a.id);
  const n = Math.max(1, list.length);
  const alto = Math.max(AD_LIMITS.GROSOR.min, Math.min(AD_LIMITS.GROSOR.max, Number.isFinite(Number(options.alto)) && options.alto !== null ? Number(options.alto) : CINTA_ALTO)); // grosor de la franja (m)
  // La franja se reparte entre los anuncios: cada uno ocupa largo/n y aparece una sola vez por vuelta (D124, 2026-12-15).
  const th = 256;
  const tilePx = Math.max(64, Math.min(Math.floor(4096 / n), Math.round(th * (length / n) / alto)));
  const canvas = document.createElement('canvas'); canvas.width = tilePx * n; canvas.height = th;
  const images = new Array(n).fill(null);
  const draw = () => {
    const g = canvas.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < n; i++) paintTile(g, list[i] ?? {}, images[i], i * tilePx, tilePx, th);
  };
  draw();
  const texture = new THREE.CanvasTexture(canvas); texture.userData.floatingText = true; texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4;
  texture.wrapS = THREE.RepeatWrapping; texture.wrapT = THREE.ClampToEdgeWrapping;
  const period = length; // una vuelta = la franja entera, con cada anuncio una vez
  texture.repeat.set(1, 1);
  list.forEach((ad, i) => {
    try {
      const img = new Image();
      img.onload = () => { images[i] = img; try { draw(); texture.needsUpdate = true; } catch { /* queda el cuadro simple */ } };
      img.src = ad.portada;
    } catch { /* sin imagen */ }
  });
  try { document.fonts?.ready?.then(() => { draw(); texture.needsUpdate = true; }); } catch { /* sin fuentes */ }

  const segments = options.arc ? Math.max(8, Math.ceil(length / 0.5)) : 1;
  const bend = (geometry, flipU) => {
    const pos = geometry.attributes.position; const uv = geometry.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      if (options.arc) { // sobre un arco centrado en (0, 0, radio): el frente mira al centro
        const phi = pos.getX(i) / options.arc.radius;
        pos.setX(i, options.arc.radius * Math.sin(phi)); pos.setZ(i, options.arc.radius * (1 - Math.cos(phi)));
      }
      if (flipU) uv.setX(i, 1 - uv.getX(i)); // desde atrás también se lee de izquierda a derecha
    }
    return geometry;
  };
  const make = (side, flipU) => {
    const mat = new THREE.MeshBasicMaterial({ map: texture, transparent: true, opacity: 1, side, depthWrite: false, fog: false, toneMapped: false });
    const mesh = new THREE.Mesh(bend(new THREE.PlaneGeometry(length, alto, segments, 1), flipU), mat);
    return mesh;
  };
  const group = new THREE.Group();
  const faces = [make(THREE.FrontSide, false), make(THREE.BackSide, true)];
  group.add(...faces);

  let time = 0; let last = null;
  group.userData.update = function update() {
    const now = (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
    if (last === null) last = now;
    time += Math.min(0.25, now - last); last = now;
    const alpha = group.userData.alpha ?? 1;
    group.visible = alpha > 0.01 && list.length > 0;
    texture.offset.x = -((time * STRIP_SPEED) % period) / period; // la franja avanza hacia +x
    for (const mesh of faces) { // solo las dos caras: el editor cuelga aquí el marco de selección, que no tiene material
      const m = mesh.material;
      m.userData.baseOpacity = alpha; m.opacity = m.userData.faded ? 0 : alpha; m.depthWrite = false;
      if (m.userData.baseTransparent === undefined) m.userData.baseTransparent = m.transparent;
      m.transparent = true;
    }
  };
  group.userData.reset = () => { time = 0; last = null; };
  /** Anuncio más cercano al punto tocado (en coordenadas del mundo); sin punto, el primero. */
  group.userData.currentAd = (point) => {
    if (!list.length) return null;
    if (!point) return list[0];
    const local = group.worldToLocal(point.clone());
    let x = local.x;
    if (options.arc) x = options.arc.radius * Math.atan2(local.x, options.arc.radius - local.z); // del arco a la distancia sobre él
    return list[stripAdIndex(x, length, (time * STRIP_SPEED) % period, n, length / n)] ?? list[0];
  };
  group.userData.dispose = () => { texture.dispose?.(); };
  group.userData.height = alto;
  return Object.assign(group, { update: group.userData.update });
}

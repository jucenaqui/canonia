// Pantalla de publicidad del mundo (spec 009, D93 a D96): muestra los anuncios que da el servidor, uno tras otro,
// con la etiqueta "Publicidad" y un marco de luz. Sin rastreo ni datos del jugador.
// Cada anuncio: { id, marca, tipo: 'imagen'|'video', boton, enlace, archivo, portada }.
import { THREE } from './three.js';
import { adSlot as slot, safeAdUrl } from './ad-math.js';

const W = 1024; const H = 576;
export const AD_WIDTH = 4.2;
export const AD_SECONDS = 7;
const FADE = 0.9;
const FONT = '"Space Grotesk", "Inter", sans-serif';

/** Datos públicos de un anuncio (para la ampliación). */
export function adInfo(ad) {
  if (!ad || typeof ad !== 'object') return null;
  return { id: String(ad.id ?? ''), brand: String(ad.marca ?? ''), cta: String(ad.boton ?? ''), type: ad.tipo === 'video' ? 'video' : 'image', url: safeAdUrl(ad.enlace), file: ad.archivo, cover: ad.portada };
}

/** Dibuja la portada (recortada para llenar el cuadro) y la etiqueta fija "Publicidad", siempre legible.
 *  En el tótem (cuadro vertical) el anuncio va entero, a lo ancho, con el nombre de la marca debajo. */
function paint(canvas, ad, image = null) {
  const g = canvas.getContext('2d');
  const cw = canvas.width; const ch = canvas.height; const vertical = ch > cw;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, cw, ch);
  const bg = g.createLinearGradient(0, 0, cw, ch);
  bg.addColorStop(0, '#1e1b3a'); bg.addColorStop(1, '#3b1d8f');
  g.fillStyle = bg; g.fillRect(0, 0, cw, ch);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (vertical) {
    const h = cw * (H / W); const top = (ch - h) / 2 - 40;
    if (image?.width) {
      const k = Math.max(cw / image.width, h / image.height);
      g.save(); g.beginPath(); g.rect(0, top, cw, h); g.clip();
      g.drawImage(image, (cw - image.width * k) / 2, top + (h - image.height * k) / 2, image.width * k, image.height * k);
      g.restore();
    }
    g.fillStyle = '#ffffff'; g.font = `700 54px ${FONT}`;
    g.fillText(String(ad.marca ?? ''), cw / 2, top + h + 90, cw - 60);
  } else if (image?.width) {
    const k = Math.max(cw / image.width, ch / image.height);
    const w = image.width * k; const h = image.height * k;
    g.drawImage(image, (cw - w) / 2, (ch - h) / 2, w, h);
  } else {
    g.fillStyle = '#ffffff'; g.font = `700 72px ${FONT}`;
    g.fillText(String(ad.marca ?? ''), cw / 2, ch / 2, cw - 120);
  }
  g.textAlign = 'left'; g.textBaseline = 'middle';
  g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(24, 22, 190, 48, 24); g.fill();
  g.fillStyle = '#1a1433'; g.font = `700 28px ${FONT}`; g.fillText('Publicidad', 46, 47);
}

function newVideo() {
  const v = document.createElement('video');
  v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true; v.preload = 'none';
  v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
  return v;
}

/**
 * @param {number} width Ancho en metros.
 * @param {{ ads?: object[], seconds?: number, offset?: number }} [options]
 */
export function createAdScreen(width = AD_WIDTH, options = {}) {
  const vertical = options.forma === 'totem'; // tótem: panel vertical 9:16 con el anuncio entero
  const still = options.forma === 'portico' || vertical; // no se mece: tiene postes o pie en el suelo
  const CW = vertical ? H : W; const CH = vertical ? W : H;
  const list = (Array.isArray(options.ads) ? options.ads : []).filter((a) => a && a.id);
  const seconds = Number.isFinite(options.seconds) && options.seconds >= 2 ? options.seconds : AD_SECONDS;
  const offset = Number.isFinite(options.offset) ? options.offset : 0;
  const group = new THREE.Group();
  const height = vertical ? width * (16 / 9) : width * (H / W);
  const planes = list.map((ad, i) => {
    const canvas = document.createElement('canvas'); canvas.width = CW; canvas.height = CH;
    paint(canvas, ad);
    const texture = new THREE.CanvasTexture(canvas); texture.userData.floatingText = true; texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4;
    // La portada llega después; si falla, queda el cuadro con el nombre de la marca.
    try {
      const img = new Image();
      img.onload = () => { try { paint(canvas, ad, img); texture.needsUpdate = true; } catch { /* queda el cuadro simple */ } };
      img.src = ad.portada;
    } catch { /* sin imagen */ }
    const mat = new THREE.MeshBasicMaterial({ map: texture, transparent: true, opacity: i === Math.floor(offset / seconds) % list.length ? 1 : 0, side: THREE.FrontSide, depthWrite: false, fog: false, toneMapped: false });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
    mesh.position.z = 0.01 + i * 0.002;
    // Segunda cara, girada, con el mismo material: el anuncio se lee bien desde atrás y se turnan a la vez.
    const back = new THREE.Mesh(mesh.geometry, mat);
    back.rotation.y = Math.PI; back.position.z = -0.01 - i * 0.002;
    group.add(mesh, back);
    return { canvas, ad, texture, mat, meshes: [mesh, back], video: null, videoTexture: null, active: false, shown: false, failed: false };
  });

  // Video: solo se crea y se baja cuando la pantalla está cerca y es su turno (en el teléfono pesa); siempre mudo.
  function prepareVideo(p) {
    if (p.video || p.failed) return;
    try {
      p.video = newVideo();
      p.videoTexture = new THREE.VideoTexture(p.video); p.videoTexture.colorSpace = THREE.SRGBColorSpace;
      p.video.addEventListener('playing', () => { p.shown = true; });
      p.video.addEventListener('error', () => { p.failed = true; p.shown = false; });
    } catch { p.video = null; p.failed = true; }
  }
  function startVideo(p) {
    prepareVideo(p);
    if (!p.video || p.failed) return;
    try {
      if (!p.video.getAttribute('src')) p.video.src = p.ad.archivo;
      p.video.currentTime = 0;
      p.video.play?.().catch?.(() => { /* sin permiso para empezar solo: queda la portada */ });
    } catch { p.failed = true; }
  }
  function stopVideo(p) {
    if (!p.video) return;
    try { p.video.pause(); p.video.removeAttribute('src'); p.video.load?.(); } catch { /* nada */ }
    p.shown = false;
  }
  try { document.fonts?.ready?.then(() => planes.forEach((p) => { paint(p.canvas, p.ad); p.texture.needsUpdate = true; })); } catch { /* sin fuentes */ }

  // Marco fino de luz: cian arriba y a la izquierda, violeta abajo y a la derecha.
  const t = 0.09 * (width / AD_WIDTH);
  const bars = [];
  const bar = (w, h, x, y, color) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.04), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 2.4, metalness: 0.2, roughness: 0.4, fog: false, toneMapped: false }));
    m.position.set(x, y, 0); group.add(m); bars.push(m);
  };
  const hw = width / 2 + t / 2; const hh = height / 2 + t / 2;
  bar(width + t * 2, t, 0, hh, 0x19c6e6); bar(t, height, -hw, 0, 0x19c6e6);
  bar(width + t * 2, t, 0, -hh, 0x7b5cff); bar(t, height, hw, 0, 0x7b5cff);

  let time = offset; let last = null;
  group.userData.update = function update() {
    // Reloj propio en segundos; empieza siempre con el primer anuncio.
    const now = (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
    if (last === null) last = now;
    time += Math.min(0.25, now - last); last = now;
    const { idx, next, k } = slot(time, list.length, seconds, FADE);
    // addFadeable (scene.js) clona los materiales por malla: se anima el de cada malla y, si está
    // desvanecida por quedar entre la cámara y el personaje, queda casi transparente.
    const alpha = group.userData.alpha ?? 1; // entrada y salida suaves (lo fija quien la coloca)
    group.visible = alpha > 0.01 && list.length > 0;
    const near = alpha > 0.5; // "cerca": dentro de su lugar
    planes.forEach((p, i) => {
      const v = (list.length === 1 ? 1 : i === idx ? 1 - k : i === next ? k : 0) * alpha;
      for (const mesh of p.meshes) {
        const m = mesh.material;
        m.userData.baseOpacity = v; m.opacity = m.userData.faded ? 0 : v; m.depthWrite = false;
        if (p.video && p.shown && m.map !== p.videoTexture) { m.map = p.videoTexture; m.needsUpdate = true; }
        else if ((!p.video || !p.shown) && m.map !== p.texture) { m.map = p.texture; m.needsUpdate = true; }
      }
      if (p.ad.tipo === 'video' && !p.failed && !vertical) {
        const want = group.visible && near && (list.length === 1 || i === idx || (i === next && k > 0));
        if (want && !p.active) { p.active = true; startVideo(p); }
        else if (!want && p.active) { p.active = false; stopVideo(p); }
      }
    });
    for (const m of bars) {
      const mat = m.material;
      if (mat.userData.baseTransparent === undefined) mat.userData.baseTransparent = mat.transparent;
      mat.transparent = alpha < 1 || mat.userData.baseTransparent || Boolean(mat.userData.faded);
      mat.opacity = mat.userData.faded ? 0 : alpha; // desvanecida: del todo invisible
    }
    if (!still) group.position.y = (group.userData.baseY ?? group.position.y) + Math.sin(time * 1.2) * 0.08;
  };
  /** Vuelve a empezar la rotación (al quitarse la pantalla de carga): lo primero que se ve es su primer anuncio. */
  group.userData.reset = () => { time = offset; last = null; for (const p of planes) { if (p.active) stopVideo(p); p.active = false; } };
  /** Anuncio que se ve ahora (el de mayor opacidad), para la ampliación. */
  group.userData.currentAd = () => {
    const { idx, next, k } = slot(time, list.length, seconds, FADE);
    return list[k > 0.5 ? next : idx];
  };
  group.userData.dispose = () => { for (const p of planes) stopVideo(p); };
  group.userData.height = height;
  return Object.assign(group, { update: group.userData.update });
}

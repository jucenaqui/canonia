// Maqueta de la pantalla de publicidad de la sala de inicio (D93). Solo se muestra con `?anuncio=1`.
// Marcas inventadas; sin rastreo ni datos del jugador. Prototipo visual, no la función final.
import { THREE } from './three.js';

const W = 1024; const H = 576;
export const AD_WIDTH = 4.2;
export const AD_SECONDS = 7;
const FADE = 0.9;

import { pickAdIds, adSlot as slot, safeAdUrl } from './ad-math.js';

export { adScreenEnabled } from './ad-flag.js';

const FONT = '"Space Grotesk", "Inter", sans-serif';
const ADS = [
  { id: 'nubo', url: 'https://nubo.example/microfono', brand: 'Nubo Mic', title: 'Micrófono inalámbrico para creadores', line: 'Graba con voz clara en cualquier lugar', cta: 'Conócelo', a: '#3b1d8f', b: '#6d4aff', draw: drawMic },
  { id: 'lumen', url: 'https://lumen.example/curso', brand: 'Lumen Academy', title: 'Edita tus videos con IA', line: 'Curso para principiantes', cta: 'Empieza gratis', a: '#0b7fa8', b: '#19c6e6', draw: drawPlay },
  { id: 'pulso', url: 'https://pulso.example/live', type: 'video', brand: 'Pulso Live', title: 'Transmite en vivo sin cortes', line: 'Directos estables desde tu celular', cta: 'Pruébalo', a: '#052e2b', b: '#0e8a6e', draw: drawPulse, src: 'assets/ads/pulso-live.mp4', packed: 'assets/ads/packed/pulso-live.js', poster: 'assets/ads/pulso-live-poster.jpg' },
  { id: 'aro', url: 'https://aro.example/oferta', brand: 'Aro Studio', title: 'Edita tus videos en minutos', line: 'Plantillas y subtítulos automáticos', cta: 'Pruébalo gratis', a: '#c2410c', b: '#f0643f', draw: drawFilm },
];

function drawMic(g, x, y, c) {
  g.fillStyle = c; g.strokeStyle = c; g.lineWidth = 12; g.lineCap = 'round';
  g.beginPath(); g.roundRect(x - 40, y - 120, 80, 150, 40); g.fill();
  g.beginPath(); g.arc(x, y - 10, 78, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
  g.beginPath(); g.moveTo(x, y + 68); g.lineTo(x, y + 120); g.moveTo(x - 46, y + 122); g.lineTo(x + 46, y + 122); g.stroke();
  g.lineWidth = 7; g.globalAlpha = 0.5;
  for (const r of [105, 140]) { g.beginPath(); g.arc(x, y - 45, r, -0.35 * Math.PI, 0.35 * Math.PI); g.stroke(); g.beginPath(); g.arc(x, y - 45, r, 0.65 * Math.PI, 1.35 * Math.PI); g.stroke(); }
  g.globalAlpha = 1;
}
function drawPulse(g, x, y, c) {
  g.fillStyle = c; g.strokeStyle = c; g.lineWidth = 10;
  g.globalAlpha = 0.5; g.beginPath(); g.arc(x, y, 118, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1;
  g.fillStyle = '#ff3b5c'; g.beginPath(); g.arc(x, y, 46, 0, Math.PI * 2); g.fill();
  g.fillStyle = c; for (let i = 0; i < 7; i++) { const h = 30 + Math.abs(Math.sin(i * 0.9)) * 54; g.beginPath(); g.roundRect(x - 84 + i * 28, y + 150 - h / 2, 14, h, 7); g.fill(); }
}
function drawFilm(g, x, y, c) {
  g.fillStyle = c; g.strokeStyle = c; g.lineWidth = 12; g.lineJoin = 'round';
  g.beginPath(); g.arc(x, y, 92, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.moveTo(x - 24, y - 40); g.lineTo(x + 42, y); g.lineTo(x - 24, y + 40); g.closePath(); g.fill();
  g.fillRect(x - 132, y + 112, 264, 6); g.fillRect(x - 132, y + 134, 264, 6);
}
function drawPlay(g, x, y, c) {
  g.fillStyle = c; g.strokeStyle = c; g.lineWidth = 12; g.lineJoin = 'round';
  g.beginPath(); g.roundRect(x - 120, y - 85, 240, 170, 26); g.stroke();
  g.beginPath(); g.moveTo(x - 30, y - 45); g.lineTo(x + 50, y); g.lineTo(x - 30, y + 45); g.closePath(); g.fill();
  g.globalAlpha = 0.6; g.fillRect(x - 120, y + 115, 240, 12); g.globalAlpha = 1; g.fillRect(x - 120, y + 115, 120, 12);
}

/** Ajusta un texto a la columna: una línea con el mayor tamaño posible; si no cabe, dos mitades de frases enteras. */
function fit(g, text, weight, startPx, minPx, maxW) {
  let px = startPx; const set = () => { g.font = `${weight} ${px}px ${FONT}`; };
  set();
  while (px > minPx && g.measureText(text).width > maxW) { px -= 2; set(); }
  if (g.measureText(text).width <= maxW) return { lines: [text], px };
  const w = text.split(' '); const mid = Math.ceil(w.length / 2);
  const lines = [w.slice(0, mid).join(' '), w.slice(mid).join(' ')];
  px = Math.min(startPx - 8, startPx); set();
  while (px > 28 && lines.some((l) => g.measureText(l).width > maxW)) { px -= 2; set(); }
  return { lines, px };
}

function paint(canvas, ad, scale = 1) {
  const g = canvas.getContext('2d');
  g.setTransform(scale, 0, 0, scale, 0, 0);
  g.clearRect(0, 0, W, H);
  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, ad.a); bg.addColorStop(1, ad.b);
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const CX = 794; const R = 174; const x = 56;
  g.fillStyle = 'rgba(255,255,255,0.10)'; g.beginPath(); g.arc(CX, 300, R, 0, Math.PI * 2); g.fill();
  g.save(); g.translate(CX, 300); g.scale(1.1, 1.1); ad.draw(g, 0, 0, '#ffffff'); g.restore();
  g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  const maxW = CX - R - x - 30;
  const B = fit(g, ad.brand, 700, 92, 64, maxW); const brand = B.lines; const bpx = B.px;
  const T = fit(g, ad.title, 700, 56, 40, maxW); const title = T.lines; const tpx = T.px;
  const S = fit(g, ad.line, 500, 38, 30, maxW); const sub = S.lines; const spx = S.px;
  const total = brand.length * 96 + title.length * (tpx + 8) + sub.length * (spx + 8) + 40 + 76;
  let y = 84 + Math.max(0, (H - 84 - 40 - total) / 2) + 80;
  g.fillStyle = '#ffffff'; g.font = `700 ${bpx}px ${FONT}`;
  for (const l of brand) { g.fillText(l, x, y); y += 96; }
  y += -22; g.font = `700 ${tpx}px ${FONT}`;
  for (const l of title) { g.fillText(l, x, y); y += tpx + 8; }
  y += -10; g.font = `500 ${spx}px ${FONT}`; g.fillStyle = 'rgba(255,255,255,0.92)';
  for (const l of sub) { g.fillText(l, x, y); y += spx + 8; }
  y += 14;
  g.font = `700 34px ${FONT}`;
  const bw = g.measureText(ad.cta).width + 64;
  g.fillStyle = '#f2c14e'; g.beginPath(); g.roundRect(x, y, bw, 76, 38); g.fill();
  g.fillStyle = '#1a1433'; g.textBaseline = 'middle'; g.fillText(ad.cta, x + 32, y + 39);
  // Etiqueta fija, siempre legible.
  g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(24, 22, 190, 48, 24); g.fill();
  g.fillStyle = '#1a1433'; g.font = `700 28px ${FONT}`; g.fillText('Publicidad', 46, 47);
  return { x, y, w: bw, h: 76 }; // el botón (CTA) en coordenadas del lienzo de W x H
}

// --- Anuncios en video: el archivo se baja una vez (bytes -> Blob) y se comparte entre la pantalla y la ampliación.
// Si el servidor no deja bajar el .mp4 (página publicada), se prueba el .js empaquetado en base64 (como el audio de PIX).
const videoUrls = new Map();
function injectScript(src) {
  return new Promise((resolve) => {
    if (typeof document === 'undefined') { resolve(false); return; }
    const script = document.createElement('script');
    script.src = src; script.onload = () => resolve(true); script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });
}
function videoUrl(ad) {
  if (!videoUrls.has(ad.id)) {
    videoUrls.set(ad.id, (async () => {
      try {
        const response = await globalThis.fetch?.(ad.src);
        if (response?.ok) return URL.createObjectURL(new Blob([await response.arrayBuffer()], { type: 'video/mp4' }));
      } catch { /* sin archivo: se prueba el empaquetado */ }
      try {
        const read = () => globalThis.CANONIA_ADS?.[ad.id];
        if (!read() && ad.packed) await injectScript(ad.packed);
        const text = read();
        if (text) {
          const binary = atob(text); const bytes = new Uint8Array(binary.length);
          for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
          return URL.createObjectURL(new Blob([bytes], { type: 'video/mp4' }));
        }
      } catch { /* sin video */ }
      return null;
    })());
  }
  return videoUrls.get(ad.id);
}
function newVideo() {
  const v = document.createElement('video');
  v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true; v.autoplay = true; v.preload = 'auto';
  v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
  return v;
}
function loadPoster(ad, canvas, onDone) {
  try {
    const img = new Image();
    img.onload = () => { try { canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height); onDone(); } catch { /* se queda el dibujo propio */ } };
    img.src = ad.poster;
  } catch { /* sin imagen */ }
}

/**
 * Destino del anuncio. Los de prueba apuntan a la página de demostración que viaja con el juego
 * (assets/ads/demo.html#<marca>), resuelta contra la dirección actual; si no se puede resolver, se usa la dirección inventada.
 */
function resolveAdUrl(ad) {
  try {
    if (typeof location !== 'undefined' && /^https?:$/.test(location.protocol)) return new URL(`assets/ads/demo.html#${ad.id}`, location.href).href;
  } catch { /* sin dirección base */ }
  return ad.url;
}

/** Datos públicos de un anuncio (para la ampliación). */
export function adInfo(id) {
  const ad = ADS.find((a) => a.id === id);
  return ad ? { id: ad.id, brand: ad.brand, cta: ad.cta, type: ad.type ?? 'image', url: safeAdUrl(resolveAdUrl(ad)) } : null;
}

// Posición del botón del anuncio (el pastillero dorado) como fracciones del cuadro (0 a 1), para poner encima un
// botón real. En las imágenes sale del mismo trazado que paint(); en el video es la posición fija de sus cuadros.
const VIDEO_CTA = { x: 56 / 960, y: 422 / 540, w: 220 / 960, h: 76 / 540 };
export function adCtaRect(id) {
  const ad = ADS.find((a) => a.id === id);
  if (!ad) return null;
  if (ad.type === 'video') return { ...VIDEO_CTA };
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const r = paint(canvas, ad);
  return { x: r.x / W, y: r.y / H, w: r.w / W, h: r.h / H };
}

/**
 * Contenido ampliado de un anuncio: un lienzo nítido (imagen) o un video silencioso en bucle.
 * Devuelve el elemento ya listo para insertar.
 */
/** Versión fija (sin video) del contenido ampliado: el cuadro pintado del anuncio. */
export function createAdZoomStill(id) {
  const ad = ADS.find((a) => a.id === id);
  if (!ad) return null;
  const canvas = document.createElement('canvas'); canvas.width = W * 2; canvas.height = H * 2;
  paint(canvas, ad, 2);
  if (ad.type === 'video') loadPoster(ad, canvas, () => {});
  canvas.className = 'ad-zoom-media';
  canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', ad.brand);
  return canvas;
}

export function createAdZoomContent(id) {
  const ad = ADS.find((a) => a.id === id);
  if (!ad) return null;
  if (ad.type === 'video') {
    const poster = document.createElement('canvas'); poster.width = 960; poster.height = 540;
    paint(poster, ad, poster.width / W);
    loadPoster(ad, poster, () => {});
    const video = newVideo();
    video.className = 'ad-zoom-media';
    video.setAttribute('aria-label', ad.brand);
    // Nunca bloquea: si no llega el video (falla o tarda), queda el cuadro fijo como póster.
    videoUrl(ad).then((url) => { if (url) { video.src = url; video.play?.().catch?.(() => {}); } }).catch(() => {});
    video.addEventListener('error', () => { video.removeAttribute('src'); });
    // Mientras no hay video, se ve el cuadro fijo como fondo.
    try { video.poster = poster.toDataURL('image/jpeg', 0.9); } catch { /* sin póster */ }
    return video;
  }
  const canvas = document.createElement('canvas'); canvas.width = W * 2; canvas.height = H * 2;
  paint(canvas, ad, 2);
  canvas.className = 'ad-zoom-media';
  canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', ad.brand);
  try { document.fonts?.ready?.then(() => paint(canvas, ad, 2)); } catch { /* sin fuentes */ }
  return canvas;
}

export function createAdScreen(width = AD_WIDTH, options = {}) {
  const list = pickAdIds(options.ads).map((id) => ADS.find((a) => a.id === id));
  const offset = Number.isFinite(options.offset) ? options.offset : 0;
  const group = new THREE.Group();
  const height = width * (H / W);
  const planes = list.map((ad, i) => {
    const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
    paint(canvas, ad);
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4;
    if (ad.type === 'video') loadPoster(ad, canvas, () => { texture.needsUpdate = true; });
    const mat = new THREE.MeshBasicMaterial({ map: texture, transparent: true, opacity: i === Math.floor(offset / AD_SECONDS) % list.length ? 1 : 0, side: THREE.FrontSide, depthWrite: false, fog: false, toneMapped: false });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
    mesh.position.z = 0.01 + i * 0.002;
    // Segunda cara, girada, con el mismo material: el anuncio se lee bien desde atrás y se turnan a la vez.
    const back = new THREE.Mesh(mesh.geometry, mat);
    back.rotation.y = Math.PI; back.position.z = -0.01 - i * 0.002;
    group.add(mesh, back);
    return { canvas, ad, texture, mat, meshes: [mesh, back], video: null, videoTexture: null, active: false, shown: false };
  });
  // Video: se prepara el elemento y su textura; hasta que suena de verdad se ve el cuadro fijo.
  const videoPlanes = planes.filter((p) => p.ad.type === 'video');
  for (const p of videoPlanes) {
    try {
      p.video = newVideo();
      p.videoTexture = new THREE.VideoTexture(p.video); p.videoTexture.colorSpace = THREE.SRGBColorSpace;
      p.video.addEventListener('playing', () => { p.shown = true; });
      videoUrl(p.ad).then((url) => { if (url && p.video) { p.video.src = url; if (p.active) tryPlay(p); } });
    } catch { p.video = null; }
  }
  function tryPlay(p) { try { p.video.play?.().catch?.(() => { blocked = true; }); } catch { blocked = true; } }
  // Si el navegador no deja empezar solo, el primer toque o tecla lo arranca.
  let blocked = false;
  const onGesture = () => { if (blocked) { blocked = false; for (const p of videoPlanes) if (p.active && p.video) tryPlay(p); } };
  if (videoPlanes.length) for (const name of ['pointerdown', 'keydown']) { try { document.addEventListener(name, onGesture, true); } catch { /* sin DOM */ } }
  // Si la fuente del juego llega tarde, se repinta.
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
  group.userData.update = function update(dt) {
    // Reloj propio en segundos (no depende de la unidad de dt); empieza siempre con el primer anuncio.
    const now = (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
    if (last === null) last = now;
    time += Math.min(0.25, now - last); last = now;
    const { idx, next, k } = slot(time, list.length, AD_SECONDS, FADE);
    // addFadeable (scene.js) clona los materiales por malla: se anima el de cada malla y, si está
    // desvanecida por quedar entre la cámara y el personaje, queda casi transparente.
    const alpha = group.userData.alpha ?? 1; // entrada y salida suaves (lo fija quien la coloca)
    group.visible = alpha > 0.01;
    planes.forEach((p, i) => {
      const v = (list.length === 1 ? 1 : i === idx ? 1 - k : i === next ? k : 0) * alpha;
      for (const mesh of p.meshes) {
        const m = mesh.material;
        m.userData.baseOpacity = v; m.opacity = m.userData.faded ? 0 : v; m.depthWrite = false;
        if (p.video && p.shown && m.map !== p.videoTexture) { m.map = p.videoTexture; m.needsUpdate = true; }
      }
      if (p.video) {
        // Suena (desde el inicio) mientras es su turno o entra; se detiene cuando no se ve.
        const want = group.visible && (list.length === 1 || i === idx || (i === next && k > 0));
        if (want && !p.active) { p.active = true; try { p.video.currentTime = 0; } catch { /* aún sin datos */ } if (p.video.src) tryPlay(p); }
        else if (!want && p.active) { p.active = false; try { p.video.pause(); } catch { /* nada */ } }
      }
    });
    for (const m of bars) {
      const mat = m.material;
      if (mat.userData.baseTransparent === undefined) mat.userData.baseTransparent = mat.transparent;
      mat.transparent = alpha < 1 || mat.userData.baseTransparent || Boolean(mat.userData.faded);
      mat.opacity = mat.userData.faded ? 0 : alpha; // desvanecida: del todo invisible
    }
    group.position.y = (group.userData.baseY ?? group.position.y) + Math.sin(time * 1.2) * 0.08;
  };
  /** Vuelve a empezar la rotación (al quitarse la pantalla de carga): lo primero que se ve es su primer anuncio. */
  group.userData.reset = () => { time = offset; last = null; for (const p of videoPlanes) p.active = false; };
  /** Anuncio que se ve ahora (el de mayor opacidad) y su id, para la ampliación. */
  group.userData.currentAdId = () => {
    const { idx, next, k } = slot(time, list.length, AD_SECONDS, FADE);
    return list[k > 0.5 ? next : idx].id;
  };
  group.userData.dispose = () => { for (const name of ['pointerdown', 'keydown']) { try { document.removeEventListener(name, onGesture, true); } catch { /* nada */ } } for (const p of videoPlanes) { try { p.video?.pause(); } catch { /* nada */ } } };
  return Object.assign(group, { update: group.userData.update });
}

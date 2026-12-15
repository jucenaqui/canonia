// Panel de anuncios (spec 009): validación de lo que guarda el servidor y lectura de lo vigente.
// Los límites repiten los del editor del juego (src/presentation/world3d/ad-place.js, si existe): si cambian
// allí, cambiarlos aquí. No se importa desde functions/ (regla de capas de la 008).

export const PLACES = ['hall', 'incomeSource', 'niche', 'nicheTower', 'audience', 'timeAvailable', 'goal90Days'];
export const WALLS = ['N', 'S', 'E', 'O'];
export const SPANS = ['izq', 'cen', 'der'];
export const LIMITS = {
  corrido: [-14, 14], alto: [1.5, 12], ancho: [2, 10], segundos: [4, 20],
  distancia: [0, 8], giroY: [-45, 45], giroX: [-30, 30],
  imagenBytes: 1024 * 1024, videoBytes: 8 * 1024 * 1024, videoSegundos: 15,
  marca: 60, boton: 30, enlace: 500,
};
// Formas de pantalla (D124) y sus límites propios de alto y ancho (repiten los de ad-place.js).
export const GROSOR = { rango: [0.5, 3], porDefecto: 0.7 }; // grosor de la cinta (m), repite ad-place.js
export const FORMS = ['pared', 'portico', 'cinta', 'totem'];
export const FORM_LIMITS = {
  pared: { alto: [1.5, 12], ancho: [2, 10], anchoPorDefecto: 6.4 },
  portico: { alto: [1.5, 12], ancho: [2, 10], anchoPorDefecto: 6.4 },
  cinta: { alto: [0.5, 12], ancho: [2, 24], anchoPorDefecto: 12 },
  totem: { alto: [0, 3], ancho: [1, 3], anchoPorDefecto: 1.4 },
};
export const DEFAULT_BUTTON = 'Conócelo';
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const VIDEO_TYPES = ['video/mp4', 'video/webm'];

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const ID = /^[0-9a-f]{16}$/;

/** Id corto al azar (16 hex), con crypto. */
export function newId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, '0')).join('');
}
export const isId = (v) => typeof v === 'string' && ID.test(v);

export const todayOf = (now = Date.now()) => new Date(now).toISOString().slice(0, 10);

function validDate(text) {
  if (typeof text !== 'string' || !DATE.test(text)) return false;
  const [y, m, d] = text.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

/** Enlace opcional: solo https, sin usuario ni clave. Devuelve { ok, valor } con valor null si va vacío. */
export function checkLink(value) {
  const text = String(value ?? '').trim();
  if (!text) return { ok: true, valor: null };
  if (text.length > LIMITS.enlace) return { ok: false, error: 'El enlace es demasiado largo.' };
  let url;
  try { url = new URL(text); } catch { return { ok: false, error: 'El enlace no es una dirección válida.' }; }
  if (url.protocol !== 'https:') return { ok: false, error: 'El enlace debe empezar con https://.' };
  if (url.username || url.password) return { ok: false, error: 'El enlace no puede llevar usuario ni clave.' };
  return { ok: true, valor: url.href };
}

/** Campos de texto de un anuncio. `partial` permite omitir los que no cambian (edición). */
export function checkAdFields(input, { partial = false } = {}) {
  const errores = [];
  const out = {};
  const has = (k) => input[k] !== undefined && input[k] !== null;
  if (!partial || has('marca')) {
    const marca = String(input.marca ?? '').trim();
    if (!marca) errores.push('Falta la marca.');
    else if (marca.length > LIMITS.marca) errores.push(`La marca no puede pasar de ${LIMITS.marca} letras.`);
    else out.marca = marca;
  }
  if (!partial || has('boton')) {
    const boton = String(input.boton ?? '').trim() || DEFAULT_BUTTON;
    if (boton.length > LIMITS.boton) errores.push(`El texto del botón no puede pasar de ${LIMITS.boton} letras.`);
    else out.boton = boton;
  }
  if (!partial || has('enlace')) {
    const link = checkLink(input.enlace);
    if (!link.ok) errores.push(link.error); else out.enlace = link.valor;
  }
  for (const k of ['desde', 'hasta']) {
    if (!partial || has(k)) {
      if (!validDate(input[k])) errores.push(`La fecha "${k}" debe ser AAAA-MM-DD.`);
      else out[k] = input[k];
    }
  }
  if (has('encendido')) out.encendido = input.encendido === true || input.encendido === 1 || input.encendido === '1' || input.encendido === 'true' ? 1 : 0;
  else if (!partial) out.encendido = 1;
  return { errores, valores: out };
}

/** Comprueba el orden de las fechas ya completas. */
export const datesInOrder = (desde, hasta) => desde <= hasta;

function startsWith(bytes, ...sig) { return sig.every((b, i) => b === null || bytes[i] === b); }
/** Tipo real según los primeros bytes; null si no es de los permitidos. */
export function sniffType(bytes) {
  if (startsWith(bytes, 0xff, 0xd8, 0xff)) return 'image/jpeg';
  if (startsWith(bytes, 0x89, 0x50, 0x4e, 0x47)) return 'image/png';
  if (startsWith(bytes, 0x52, 0x49, 0x46, 0x46, null, null, null, null, 0x57, 0x45, 0x42, 0x50)) return 'image/webp';
  if (startsWith(bytes, null, null, null, null, 0x66, 0x74, 0x79, 0x70)) return 'video/mp4';
  if (startsWith(bytes, 0x1a, 0x45, 0xdf, 0xa3)) return 'video/webm';
  return null;
}

/** Valida un archivo (File/Blob) como imagen o video. Devuelve { ok, bytes, type } o { ok:false, error }. */
export async function checkFile(file, kind, label) {
  if (!file || typeof file.arrayBuffer !== 'function' || !file.size) return { ok: false, error: `Falta ${label}.` };
  const allowed = kind === 'imagen' ? IMAGE_TYPES : VIDEO_TYPES;
  const max = kind === 'imagen' ? LIMITS.imagenBytes : LIMITS.videoBytes;
  if (file.size > max) return { ok: false, error: `${label[0].toUpperCase()}${label.slice(1)} pesa demasiado (máximo ${max / (1024 * 1024)} MB).` };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const real = sniffType(bytes);
  if (!allowed.includes(file.type) || real !== file.type) {
    return { ok: false, error: `${label[0].toUpperCase()}${label.slice(1)} no es de un tipo permitido (${allowed.map((t) => t.split('/')[1]).join(', ')}).` };
  }
  return { ok: true, bytes, type: real };
}

/** Duración declarada de un video: número > 0 y ≤ 15 s. */
export function checkDuration(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return { ok: false, error: 'Falta la duración del video.' };
  if (n > LIMITS.videoSegundos) return { ok: false, error: `El video no puede pasar de ${LIMITS.videoSegundos} segundos.` };
  return { ok: true };
}

const inRange = (v, [min, max]) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;

/** Valida una lista de pantallas de un lugar. `knownIds` = ids de anuncios que existen. */
export function checkScreens(lugar, list, knownIds) {
  if (!PLACES.includes(lugar)) return { ok: false, errores: ['Ese lugar no existe.'] };
  if (!Array.isArray(list)) return { ok: false, errores: ['Faltan las pantallas.'] };
  const errores = [];
  const screens = list.map((s, i) => {
    const n = `Pantalla ${i + 1}`;
    if (!s || typeof s !== 'object') { errores.push(`${n}: formato inválido.`); return null; }
    const forma = s.forma ?? 'pared'; // las pantallas viejas no traen forma
    if (!FORMS.includes(forma)) errores.push(`${n}: forma inválida.`);
    const fl = FORM_LIMITS[forma] ?? FORM_LIMITS.pared;
    const conPared = forma !== 'portico'; // el pórtico va sobre el puente: no usa pared, tramo ni corrimiento
    if (conPared && !WALLS.includes(s.pared)) errores.push(`${n}: pared inválida.`);
    if (conPared && !SPANS.includes(s.tramo)) errores.push(`${n}: lugar en la pared inválido.`);
    const corrido = conPared ? (s.corrido ?? 0) : 0;
    const ancho = s.ancho ?? fl.anchoPorDefecto;
    const segundos = s.segundos ?? 7;
    const distancia = s.distancia ?? 0;
    const giroY = s.giroY ?? 0;
    const giroX = s.giroX ?? 0;
    const grosor = s.grosor ?? GROSOR.porDefecto; // solo lo usa la cinta, pero se guarda siempre
    if (!inRange(grosor, GROSOR.rango)) errores.push(`${n}: el grosor va de ${GROSOR.rango[0]} a ${GROSOR.rango[1]} m.`);
    if (!inRange(corrido, LIMITS.corrido)) errores.push(`${n}: el corrimiento va de ${LIMITS.corrido[0]} a ${LIMITS.corrido[1]} m.`);
    if (!inRange(s.alto, fl.alto)) errores.push(`${n}: la altura va de ${fl.alto[0]} a ${fl.alto[1]} m.`);
    if (!inRange(ancho, fl.ancho)) errores.push(`${n}: el ancho va de ${fl.ancho[0]} a ${fl.ancho[1]} m.`);
    if (!inRange(distancia, LIMITS.distancia)) errores.push(`${n}: la distancia va de ${LIMITS.distancia[0]} a ${LIMITS.distancia[1]} m.`);
    if (!inRange(giroY, LIMITS.giroY)) errores.push(`${n}: el giro a los lados va de ${LIMITS.giroY[0]} a ${LIMITS.giroY[1]} grados.`);
    if (!inRange(giroX, LIMITS.giroX)) errores.push(`${n}: la inclinación va de ${LIMITS.giroX[0]} a ${LIMITS.giroX[1]} grados.`);
    if (!Number.isInteger(segundos) || !inRange(segundos, LIMITS.segundos)) errores.push(`${n}: los segundos van de ${LIMITS.segundos[0]} a ${LIMITS.segundos[1]}.`);
    if (!Array.isArray(s.anuncios) || s.anuncios.some((a) => !isId(a) || !knownIds.has(a))) errores.push(`${n}: algún anuncio no existe.`);
    return { id: newId(), lugar, forma, pared: WALLS.includes(s.pared) ? s.pared : 'N', tramo: SPANS.includes(s.tramo) ? s.tramo : 'cen', corrido, alto: s.alto, ancho, grosor, distancia, giroY, giroX, segundos,
      anuncios: Array.isArray(s.anuncios) ? [...new Set(s.anuncios)] : [], encendida: s.encendida === false || s.encendida === 0 ? 0 : 1 };
  });
  return errores.length ? { ok: false, errores } : { ok: true, pantallas: screens };
}

export const isCurrent = (ad, today) => ad.encendido === 1 && ad.desde <= today && today <= ad.hasta;

/** Campos de colocación de una fila, con los valores por defecto si la fila viene de antes de las formas (D124). */
export function screenShape(s) {
  const n = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
  return {
    forma: FORMS.includes(s.forma) ? s.forma : 'pared', pared: s.pared, tramo: s.tramo, corrido: s.corrido, alto: s.alto, ancho: s.ancho,
    distancia: n(s.distancia, 0), giroY: n(s.giroY, 0), giroX: n(s.giroX, 0), grosor: n(s.grosor, GROSOR.porDefecto), segundos: s.segundos,
  };
}

/** Pantallas encendidas con sus anuncios vigentes, en la forma pública (sin claves de R2). */
export async function currentAds(db, now = Date.now()) {
  const today = todayOf(now);
  const adRows = (await db.prepare('SELECT * FROM anuncios').bind().all()).results ?? [];
  const live = new Map(adRows.filter((a) => isCurrent(a, today)).map((a) => [a.id, a]));
  const screenRows = (await db.prepare('SELECT * FROM pantallas WHERE encendida = 1').bind().all()).results ?? [];
  const pantallas = [];
  const anuncios = {};
  for (const s of screenRows) {
    let ids;
    try { ids = JSON.parse(s.anuncios); } catch { ids = []; }
    ids = (Array.isArray(ids) ? ids : []).filter((id) => live.has(id));
    if (!ids.length) continue;
    pantallas.push({ id: s.id, lugar: s.lugar, ...screenShape(s), anuncios: ids });
    for (const id of ids) {
      const a = live.get(id);
      anuncios[id] = { marca: a.marca, tipo: a.tipo, boton: a.boton, enlace: a.enlace ?? null, archivo: `/api/anuncios/archivo/${id}`, portada: `/api/anuncios/portada/${id}` };
    }
  }
  return { pantallas, anuncios };
}

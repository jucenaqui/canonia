// Página "Anuncios" del panel (spec 009): biblioteca (A018) y, en otra parte, el editor de pantallas (pantallas.js).
// Todo texto con textContent; nada de innerHTML con datos.
import { revisarArchivo, revisarDuracion, revisarCampos, estadoDe, TEXTO_ESTADO, hoyTexto, LIMITES } from './anuncios-logic.js';

const $ = (id) => document.getElementById(id);
const NO_ACCESS = 'No tienes acceso. Entra con tu correo de administrador.';
let anuncios = [];
let editando = null; // anuncio en edición, o null si es uno nuevo
const nuevo = { archivo: null, duracion: null, portada: null, urlVideo: null, urlPortada: null };
let pantallas = null; // módulo del editor, se carga al abrir "Pantallas del juego"

function banner(text, kind) { const el = $('msg'); el.textContent = text; el.className = `msg ${kind ?? ''}`; el.hidden = !text; }

async function api(path, options = {}) {
  const headers = { Accept: 'application/json', ...(typeof options.body === 'string' ? { 'Content-Type': 'application/json' } : {}) };
  const res = await fetch(path, { credentials: 'same-origin', headers, ...options });
  if (res.status === 401 || res.status === 403) { const e = new Error(NO_ACCESS); e.noAccess = true; throw e; }
  let data = null;
  try { data = await res.json(); } catch { /* sin cuerpo */ }
  return { status: res.status, data, ok: res.ok && data?.ok !== false };
}
const erroresDe = (data) => (Array.isArray(data?.errores) && data.errores.length ? data.errores.map(String) : ['No se pudo guardar. Inténtalo de nuevo.']);
const fallo = (e) => banner(e.noAccess ? e.message : 'No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.', 'bad');

function showErrors(list) {
  const ul = $('errores'); ul.replaceChildren();
  for (const e of list) { const li = document.createElement('li'); li.textContent = String(e); ul.append(li); }
  ul.hidden = list.length === 0;
  if (list.length) ul.scrollIntoView({ block: 'center', behavior: 'smooth' });
}

/* ---------- Lista ---------- */
const fechaCorta = (t) => { const [y, m, d] = String(t).split('-'); return d ? `${d}/${m}/${y}` : String(t); };

function renderLista() {
  const ul = $('anuncios'); ul.replaceChildren();
  $('sin-anuncios').hidden = anuncios.length > 0;
  const hoy = hoyTexto();
  for (const ad of anuncios) {
    const li = document.createElement('li'); li.className = 'ad';
    const thumb = document.createElement('div'); thumb.className = 'thumb';
    const img = document.createElement('img'); img.alt = `Vista previa de ${ad.marca}`; img.loading = 'lazy'; img.src = `/api/admin/anuncios?id=${encodeURIComponent(ad.id)}&archivo=portada`;
    img.addEventListener('error', () => { thumb.textContent = 'Sin vista previa'; });
    thumb.append(img);
    const info = document.createElement('div');
    const h = document.createElement('h3'); h.textContent = ad.marca;
    const estado = estadoDe(ad, hoy);
    const pill = document.createElement('span'); pill.className = `pill ${estado}`; pill.textContent = TEXTO_ESTADO[estado];
    const meta = document.createElement('p'); meta.className = 'meta';
    meta.textContent = `${ad.tipo === 'video' ? 'Video' : 'Imagen'} · del ${fechaCorta(ad.desde)} al ${fechaCorta(ad.hasta)} · botón "${ad.boton}"`;
    const acts = document.createElement('div'); acts.className = 'acts';
    acts.append(
      boton('Editar', () => abrirForm(ad)),
      boton(ad.encendido ? 'Apagar' : 'Encender', () => alternar(ad)),
      boton('Borrar', () => borrar(ad), 'danger'));
    const top = document.createElement('div'); top.append(h, pill);
    info.append(top, meta, acts);
    li.append(thumb, info); ul.append(li);
  }
}
function boton(text, onClick, extra) {
  const b = document.createElement('button'); b.type = 'button'; b.className = `btn ${extra ?? ''}`; b.textContent = text; b.addEventListener('click', onClick); return b;
}

async function cargar() {
  try {
    const { data, ok } = await api('/api/admin/anuncios');
    if (!ok || !Array.isArray(data?.anuncios)) throw new Error('respuesta inesperada');
    anuncios = data.anuncios; renderLista(); pantallas?.actualizarAnuncios(anuncios);
  } catch (e) { banner(e.noAccess ? e.message : 'No pude cargar los anuncios. Revisa tu conexión y recarga.', 'bad'); }
}

async function alternar(ad) {
  banner('');
  try {
    const { data, ok } = await api(`/api/admin/anuncios?id=${encodeURIComponent(ad.id)}`, { method: 'PUT', body: JSON.stringify({ encendido: !ad.encendido }) });
    if (!ok) return banner(erroresDe(data).join(' '), 'bad');
    banner(ad.encendido ? 'Anuncio apagado.' : 'Anuncio encendido.', 'ok'); await cargar();
  } catch (e) { fallo(e); }
}

async function borrar(ad) {
  if (!window.confirm(`¿Borrar el anuncio de ${ad.marca}? Se quita también de las pantallas donde se muestra y no se puede deshacer.`)) return;
  banner('');
  try {
    const { data, ok } = await api(`/api/admin/anuncios?id=${encodeURIComponent(ad.id)}`, { method: 'DELETE' });
    if (!ok) return banner(erroresDe(data).join(' '), 'bad');
    banner('Anuncio borrado.', 'ok'); await cargar();
  } catch (e) { fallo(e); }
}

/* ---------- Formulario ---------- */
const tipoElegido = () => document.querySelector('input[name=tipo]:checked').value;

function soltarUrls() {
  if (nuevo.urlVideo) URL.revokeObjectURL(nuevo.urlVideo);
  if (nuevo.urlPortada) URL.revokeObjectURL(nuevo.urlPortada);
  Object.assign(nuevo, { archivo: null, duracion: null, portada: null, urlVideo: null, urlPortada: null });
}

function ajustarTipo() {
  const video = tipoElegido() === 'video';
  $('archivo').accept = video ? 'video/mp4,video/webm' : 'image/jpeg,image/png,image/webp';
  $('archivo-et').textContent = video ? `Video (MP4 o WebM, hasta 8 MB y ${LIMITES.videoSegundos} segundos)` : 'Imagen (JPG, PNG o WebP, hasta 1 MB)';
  $('bloque-video').hidden = !video;
}

function abrirForm(ad) {
  soltarUrls(); showErrors([]); banner('');
  editando = ad ?? null;
  $('form').hidden = false;
  $('form-titulo').textContent = ad ? `Editar el anuncio de ${ad.marca}` : 'Nuevo anuncio';
  $('bloque-archivo').hidden = !!ad; $('aviso-edicion').hidden = !ad;
  document.querySelector('input[name=tipo][value=imagen]').checked = true;
  $('archivo').value = ''; $('portada').value = ''; $('bloque-video').hidden = true; mostrarPortada(); ajustarTipo();
  $('marca').value = ad?.marca ?? ''; $('boton').value = ad && ad.boton !== 'Conócelo' ? ad.boton : '';
  $('enlace').value = ad?.enlace ?? '';
  const hoy = hoyTexto(); const fin = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
  $('desde').value = ad?.desde ?? hoy; $('hasta').value = ad?.hasta ?? fin;
  $('encendido').checked = ad ? !!ad.encendido : true;
  $('form').scrollIntoView({ block: 'start', behavior: 'smooth' });
  $('marca').focus({ preventScroll: true });
}
function cerrarForm() { soltarUrls(); $('form').hidden = true; editando = null; }

function mostrarPortada() {
  const hay = !!nuevo.portada;
  $('portada-prev').hidden = !hay;
  $('portada-info').textContent = hay ? `Portada lista (${Math.round(nuevo.portada.size / 1024)} KB).` : 'Aún no hay portada.';
  if (nuevo.urlPortada) URL.revokeObjectURL(nuevo.urlPortada);
  nuevo.urlPortada = hay ? URL.createObjectURL(nuevo.portada) : null;
  if (hay) $('portada-prev').src = nuevo.urlPortada; else $('portada-prev').removeAttribute('src');
}

function elegirArchivo() {
  const file = $('archivo').files?.[0] ?? null;
  const tipo = tipoElegido();
  nuevo.archivo = null; nuevo.duracion = null; showErrors([]);
  if (nuevo.urlVideo) { URL.revokeObjectURL(nuevo.urlVideo); nuevo.urlVideo = null; }
  if (!file) return;
  const error = revisarArchivo(file, tipo);
  if (error) { $('archivo').value = ''; return showErrors([error]); }
  nuevo.archivo = file;
  if (tipo !== 'video') return;
  nuevo.urlVideo = URL.createObjectURL(file);
  const v = $('video-prev');
  $('video-info').textContent = 'Leyendo el video…';
  v.onloadedmetadata = () => {
    const d = v.duration;
    const malo = revisarDuracion(d);
    if (malo) { $('archivo').value = ''; nuevo.archivo = null; v.removeAttribute('src'); v.load(); $('video-info').textContent = malo; return showErrors([malo]); }
    nuevo.duracion = d;
    $('video-t').max = String(d); $('video-t').value = '0';
    $('video-info').textContent = `Dura ${d.toFixed(1)} segundos.`;
    v.currentTime = Math.min(0.1, d / 2);
  };
  v.onerror = () => { $('archivo').value = ''; nuevo.archivo = null; showErrors(['No pude abrir ese video. Prueba con otro MP4 o WebM.']); };
  v.src = nuevo.urlVideo;
}

function fotograma() {
  const v = $('video-prev');
  if (!nuevo.archivo || !v.videoWidth) return showErrors(['Primero elige un video válido (hasta 15 segundos y 8 MB).']);
  const w = Math.min(1024, v.videoWidth); const h = Math.round((v.videoHeight * w) / v.videoWidth);
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  canvas.getContext('2d').drawImage(v, 0, 0, w, h);
  const intentar = (calidad) => canvas.toBlob((blob) => {
    if (!blob) return showErrors(['No pude sacar el fotograma. Sube una portada tú mismo.']);
    if (blob.size > LIMITES.imagenBytes && calidad > 0.3) return intentar(calidad - 0.2);
    nuevo.portada = new File([blob], 'portada.jpg', { type: 'image/jpeg' }); showErrors([]); mostrarPortada();
  }, 'image/jpeg', calidad);
  intentar(0.85);
}

function elegirPortada() {
  const file = $('portada').files?.[0] ?? null;
  const error = file ? revisarArchivo(file, 'imagen', 'la portada') : null;
  if (error) { $('portada').value = ''; return showErrors([error]); }
  nuevo.portada = file; showErrors([]); mostrarPortada();
}

function leerCampos() {
  return { marca: $('marca').value, boton: $('boton').value, enlace: $('enlace').value, desde: $('desde').value, hasta: $('hasta').value };
}

async function guardarAnuncio(ev) {
  ev.preventDefault(); banner('');
  const campos = leerCampos();
  const errores = revisarCampos(campos);
  const tipo = tipoElegido();
  if (!editando) {
    const eA = revisarArchivo(nuevo.archivo, tipo); if (eA) errores.unshift(eA);
    if (tipo === 'video') {
      if (nuevo.archivo && nuevo.duracion === null) errores.push('Espera a que se lea el video.');
      if (!nuevo.portada) errores.push('Falta la portada: usa un fotograma del video o sube una imagen.');
    }
  }
  showErrors(errores);
  if (errores.length) return;
  $('guardar-anuncio').disabled = true;
  try {
    let res;
    if (editando) {
      res = await api(`/api/admin/anuncios?id=${encodeURIComponent(editando.id)}`, { method: 'PUT', body: JSON.stringify({ ...campos, enlace: campos.enlace.trim(), encendido: $('encendido').checked }) });
    } else {
      const fd = new FormData();
      fd.set('tipo', tipo); fd.set('archivo', nuevo.archivo, nuevo.archivo.name);
      const portada = tipo === 'video' ? nuevo.portada : nuevo.archivo; // una imagen es su propia portada
      fd.set('portada', portada, portada.name || 'portada');
      for (const [k, v] of Object.entries(campos)) fd.set(k, v);
      fd.set('encendido', $('encendido').checked ? '1' : '0');
      if (tipo === 'video') fd.set('duracion', String(nuevo.duracion));
      res = await api('/api/admin/anuncios', { method: 'POST', body: fd });
    }
    if (!res.ok) return showErrors(erroresDe(res.data));
    cerrarForm(); banner('Anuncio guardado.', 'ok'); await cargar();
  } catch (e) { showErrors([e.noAccess ? e.message : 'No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.']); }
  finally { $('guardar-anuncio').disabled = false; }
}

/* ---------- Secciones ---------- */
async function verSeccion(cual) {
  const pan = cual === 'pan';
  $('bib').hidden = pan; $('pan').hidden = !pan;
  $('ver-bib').setAttribute('aria-pressed', String(!pan)); $('ver-pan').setAttribute('aria-pressed', String(pan));
  if (!pan) return;
  if (!pantallas) {
    try {
      const mod = await import('./pantallas.js');
      pantallas = mod.iniciar({ api, banner, erroresDe, anuncios: () => anuncios });
    } catch (e) { console.warn(e); banner('No pude abrir el editor en 3D. Recarga la página e inténtalo de nuevo.', 'bad'); $('pan').hidden = true; $('bib').hidden = false; return; }
  }
  pantallas.mostrar();
}

document.querySelectorAll('input[name=tipo]').forEach((r) => r.addEventListener('change', () => { $('archivo').value = ''; elegirArchivo(); ajustarTipo(); }));
$('archivo').addEventListener('change', elegirArchivo);
$('portada').addEventListener('change', elegirPortada);
$('video-t').addEventListener('input', () => { $('video-prev').currentTime = Number($('video-t').value); });
$('usar-fotograma').addEventListener('click', fotograma);
$('form').addEventListener('submit', guardarAnuncio);
$('cancelar').addEventListener('click', cerrarForm);
$('nuevo').addEventListener('click', () => abrirForm(null));
$('ver-bib').addEventListener('click', () => verSeccion('bib'));
$('ver-pan').addEventListener('click', () => verSeccion('pan'));
cargar();

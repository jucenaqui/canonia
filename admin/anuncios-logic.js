// Lógica pura de la biblioteca de anuncios (spec 009, A018). Sin DOM: se prueba aparte.
// Repite los límites del servidor (functions/_lib/anuncios.js) para rechazar antes de subir; el servidor vuelve a validar.

export const LIMITES = Object.freeze({
  imagenBytes: 1024 * 1024, videoBytes: 8 * 1024 * 1024, videoSegundos: 15,
  marca: 60, boton: 30, enlace: 500,
});
export const TIPOS_IMAGEN = Object.freeze(['image/jpeg', 'image/png', 'image/webp']);
export const TIPOS_VIDEO = Object.freeze(['video/mp4', 'video/webm']);
const FECHA = /^\d{4}-\d{2}-\d{2}$/;

const mb = (bytes) => `${bytes / (1024 * 1024)} MB`;

/** Revisa un archivo elegido. `tipo`: 'imagen' | 'video'. `nombre`: cómo llamarlo en el aviso. Devuelve el texto del error o null. */
export function revisarArchivo(file, tipo, nombre = tipo === 'video' ? 'el video' : 'la imagen') {
  if (!file) return `Falta ${nombre}.`;
  const permitidos = tipo === 'video' ? TIPOS_VIDEO : TIPOS_IMAGEN;
  if (!permitidos.includes(file.type)) {
    return tipo === 'video' ? `${cap(nombre)} debe ser MP4 o WebM.` : `${cap(nombre)} debe ser JPG, PNG o WebP.`;
  }
  const tope = tipo === 'video' ? LIMITES.videoBytes : LIMITES.imagenBytes;
  if (file.size > tope) return `${cap(nombre)} pesa demasiado: el máximo es ${mb(tope)}.`;
  if (file.size === 0) return `${cap(nombre)} está vacío.`;
  return null;
}
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);

/** Duración de un video, en segundos. Devuelve el texto del error o null. */
export function revisarDuracion(segundos) {
  if (!Number.isFinite(segundos) || segundos <= 0) return 'No pude leer la duración del video.';
  if (segundos > LIMITES.videoSegundos) return `El video dura ${Math.round(segundos * 10) / 10} segundos y el máximo es ${LIMITES.videoSegundos} segundos. Recórtalo y súbelo otra vez.`;
  return null;
}

/** Enlace opcional: solo https, sin usuario ni clave. Devuelve el texto del error o null. */
export function revisarEnlace(texto) {
  const t = String(texto ?? '').trim();
  if (!t) return null;
  if (t.length > LIMITES.enlace) return 'El enlace es demasiado largo.';
  let url;
  try { url = new URL(t); } catch { return 'El enlace no es una dirección válida.'; }
  if (url.protocol !== 'https:') return 'El enlace debe empezar con https://.';
  if (url.username || url.password) return 'El enlace no puede llevar usuario ni clave.';
  return null;
}

/** Revisa los campos de texto y fechas. Devuelve una lista de errores (vacía si todo está bien). */
export function revisarCampos({ marca, boton, enlace, desde, hasta }) {
  const errores = [];
  const m = String(marca ?? '').trim();
  if (!m) errores.push('Falta la marca.');
  else if (m.length > LIMITES.marca) errores.push(`La marca no puede pasar de ${LIMITES.marca} letras.`);
  if (String(boton ?? '').trim().length > LIMITES.boton) errores.push(`El texto del botón no puede pasar de ${LIMITES.boton} letras.`);
  const e = revisarEnlace(enlace);
  if (e) errores.push(e);
  if (!FECHA.test(String(desde ?? ''))) errores.push('Elige la fecha de inicio.');
  if (!FECHA.test(String(hasta ?? ''))) errores.push('Elige la fecha de fin.');
  if (FECHA.test(String(desde ?? '')) && FECHA.test(String(hasta ?? '')) && desde > hasta) errores.push('La fecha de inicio no puede ser después de la de fin.');
  return errores;
}

/** Estado de un anuncio frente a hoy (AAAA-MM-DD): 'vigente' | 'apagado' | 'futuro' | 'vencido'. */
export function estadoDe(ad, hoy) {
  if (!ad.encendido) return 'apagado';
  if (ad.hasta < hoy) return 'vencido';
  if (ad.desde > hoy) return 'futuro';
  return 'vigente';
}
export const TEXTO_ESTADO = Object.freeze({ vigente: 'Se está mostrando', apagado: 'Apagado', futuro: 'Aún no empieza', vencido: 'Ya terminó' });

export const hoyTexto = (ahora = Date.now()) => new Date(ahora).toISOString().slice(0, 10);

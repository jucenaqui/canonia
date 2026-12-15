// Editor de pantallas del panel (spec 009, A019 y A020). Se carga al abrir "Pantallas del juego".
// Usa el modo editor del mundo (world-editor.js): el mismo mundo del juego. Todo texto con textContent.
import { createWorldEditor } from '../src/presentation/world3d/world-editor.js';
import {
  agregarPantalla, ponerPared, ponerTramo, correr, subir, ponerAncho, ponerSegundos, ponerForma, ponerDistancia, ponerGrosor, ponerGiroY, ponerGiroX, controlesDe, NOMBRE_FORMA, alternarAnuncio,
  alternarEncendida, eliminarPantalla, ubicacionCorta, describir, limpiarAnuncios, paraGuardar, 
} from './pantallas-logic.js';
import { avisosDe, chocesDe } from './aviso-logic.js';
import { AD_LIMITS, FORMAS } from '../src/presentation/world3d/ad-place.js';

const $ = (id) => document.getElementById(id);
const coma = (n, d = 1) => Number(n).toFixed(d).replace('.', ','); // coma decimal, en español
const LUGARES = [
  ['hall', 'Sala PIX Central'], ['incomeSource', 'Zona 1 · Fuente de ingreso'], ['niche', 'Zona 2 · Nicho'], ['nicheTower', 'Zona 2 · Torre del nicho'],
  ['audience', 'Zona 3 · Audiencia'], ['timeAvailable', 'Zona 4 · Tiempo'], ['goal90Days', 'Zona 5 · Meta'],
];
const AVISO_BIEN = 'Bien ubicada.';
const AVISO_VACIO = 'Toca "Agregar pantalla" para poner la primera en este lugar.';
const MENSAJE_INICIAL = 'Los cambios se ven en el juego al guardar, sin publicar una versión nueva.';

export function iniciar({ api, banner, erroresDe, anuncios }) {
  let editor = null;
  let lugar = LUGARES[0][0];
  let lista = [];
  let sel = 0;
  let sucio = false;

  const mapaAnuncios = () => Object.fromEntries(anuncios().map((a) => {
    const base = { id: a.id, marca: a.marca, boton: a.boton, enlace: a.enlace ?? '' };
    if (a.tipo === 'video') { const u = `/api/admin/anuncios?id=${encodeURIComponent(a.id)}&archivo=`; return [a.id, { ...base, tipo: 'video', archivo: `${u}archivo`, portada: `${u}portada` }]; }
    return [a.id, { ...base, tipo: a.tipo ?? 'imagen', archivo: a.portada, portada: a.portada }];
  }));
  const idsConocidos = () => anuncios().map((a) => a.id);
  const actual = () => lista[sel] ?? null;

  function estado(texto) { $('estado-pan').textContent = texto; }
  function marcarSucio() { sucio = true; estado('Hay cambios sin guardar.'); $('guardar-pan').classList.add('sucio'); }
  function errores(list) {
    const ul = $('errores-pan'); ul.replaceChildren();
    for (const e of list) { const li = document.createElement('li'); li.textContent = String(e); ul.append(li); }
    ul.hidden = list.length === 0;
  }
  const infoLugar = () => (editor ? editor.cajas(lugar) : { cajas: [], entrada: null });

  /* ---- Dibujo ---- */
  let confirmando = null; // id de la pantalla cuya papelera espera el segundo toque
  let temporizador = null;
  function cancelarConfirmar() { confirmando = null; clearTimeout(temporizador); temporizador = null; if (editor) pintarLista(infoLugar()); }
  function quitarDeLista(i) {
    confirmando = null; clearTimeout(temporizador); temporizador = null;
    const r = eliminarPantalla(lista, sel, i);
    sel = r.indice; cambiar(r.lista);
  }
  const chip = (texto, clase = '', title = '') => { const c = document.createElement('span'); c.className = `chip ${clase}`.trim(); c.textContent = texto; if (title) c.title = title; return c; };

  function pintarLista(info) {
    const cont = $('pantallas'); cont.replaceChildren();
    $('sin-pantallas').hidden = lista.length > 0;
    lista.forEach((p, i) => {
      const avisos = avisosDe(p, info);
      const card = document.createElement('div'); card.className = `tarjeta${p.encendida ? '' : ' off'}`;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'item';
      b.setAttribute('aria-pressed', String(i === sel));
      const dot = document.createElement('span'); dot.className = `dot ${avisos.length ? 'mal' : 'bien'}`; dot.setAttribute('aria-hidden', 'true');
      dot.title = avisos.length ? 'Choca con algo del lugar' : 'Bien ubicada';
      const txt = document.createElement('span'); txt.className = 'txt';
      const t = document.createElement('strong'); t.textContent = `Pantalla ${i + 1}`;
      const sub = document.createElement('small'); sub.textContent = ubicacionCorta(p);
      const chips = document.createElement('span'); chips.className = 'chips-mini';
      chips.append(chip(`${p.alto.toFixed(1).replace('.', ',')} m de alto`), chip(`${p.anuncios.length} anuncio${p.anuncios.length === 1 ? '' : 's'}`));
      if (avisos.length) chips.append(chip('⚠ Choca', 'mal', avisos.join(' ')));
      if (!p.encendida) chips.append(chip('Apagada', 'off'));
      txt.append(t, sub, chips);
      b.append(dot, txt);
      b.addEventListener('click', () => { sel = i; refrescar(false); });
      const x = document.createElement('button'); x.type = 'button';
      const pide = confirmando === p.id;
      x.className = `papelera${pide ? ' pide' : ''}`;
      x.setAttribute('aria-label', pide ? `Confirmar: eliminar pantalla ${i + 1}` : `Eliminar pantalla ${i + 1}`);
      x.textContent = pide ? '¿Eliminar?' : '🗑';
      x.addEventListener('click', (e) => {
        e.stopPropagation();
        if (confirmando === p.id) { quitarDeLista(i); return; }
        confirmando = p.id; clearTimeout(temporizador); temporizador = setTimeout(cancelarConfirmar, 3000);
        pintarLista(infoLugar());
      });
      card.append(b, x);
      cont.append(card);
    });
  }

  function pintarEdicion() {
    const p = actual();
    const hay = !!p;
    $('edicion').disabled = !hay; $('edicion').style.opacity = hay ? '1' : '.45';
    $('edicion-titulo').textContent = hay ? `Pantalla ${sel + 1}` : 'Pantalla';
    if (!hay) { $('descripcion').textContent = ''; return; }
    const c = controlesDe(p.forma);
    $('forma').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.f === p.forma)));
    $('grupo-pared').hidden = !c.pared;
    $('pared').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.p === p.pared)));
    $('tramo').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.t === p.tramo)));
    $('descripcion').textContent = describir(p);
    const lim = AD_LIMITS.POR_FORMA[p.forma] ?? AD_LIMITS.POR_FORMA.pared;
    $('ancho').min = String(lim.ancho.min); $('ancho').max = String(lim.ancho.max);
    $('t-ancho').textContent = p.forma === 'cinta' ? 'Largo de la cinta' : p.forma === 'totem' ? 'Ancho del tótem' : 'Ancho';
    $('ancho').value = String(p.ancho); $('o-ancho').textContent = coma(p.ancho);
    $('grupo-grosor').hidden = !c.grosor;
    $('grosor').value = String(p.grosor ?? AD_LIMITS.GROSOR.porDefecto); $('o-grosor').textContent = coma(p.grosor ?? AD_LIMITS.GROSOR.porDefecto);
    $('t-distancia').textContent = c.etiquetaDistancia;
    $('distancia').value = String(p.distancia); $('o-distancia').textContent = coma(p.distancia);
    $('t-alto').textContent = c.etiquetaAlto; $('o-alto').textContent = coma(p.alto);
    $('giro-y').value = String(p.giroY); $('o-giro-y').textContent = String(p.giroY);
    $('giro-x').value = String(p.giroX); $('o-giro-x').textContent = String(p.giroX);
    $('segundos').value = String(p.segundos); $('o-seg').textContent = String(p.segundos);
    $('encender').textContent = p.encendida ? 'Apagar' : 'Encender';
    const cont = $('ads');
    if (cont.dataset.para !== `${sel}|${idsConocidos().join(',')}|${p.anuncios.join(',')}`) {
      cont.replaceChildren();
      for (const a of anuncios()) {
        const label = document.createElement('label');
        const input = document.createElement('input'); input.type = 'checkbox'; input.value = a.id; input.checked = p.anuncios.includes(a.id);
        input.addEventListener('change', () => cambiar(alternarAnuncio(lista, sel, a.id, input.checked)));
        label.append(input, document.createTextNode(` ${a.marca}`));
        cont.append(label);
      }
      if (!anuncios().length) { const t = document.createElement('p'); t.className = 'help small'; t.textContent = 'Primero sube anuncios en la biblioteca.'; cont.append(t); }
      cont.dataset.para = `${sel}|${idsConocidos().join(',')}|${p.anuncios.join(',')}`;
    }
  }

  function pintarAviso(info) {
    const p = actual(); const el = $('aviso');
    if (!p) { el.textContent = lista.length ? '' : AVISO_VACIO; el.className = 'aviso'; return; }
    const avisos = avisosDe(p, info);
    el.textContent = avisos.length ? avisos.join(' ') : AVISO_BIEN;
    el.className = avisos.length ? 'aviso mal' : 'aviso';
  }

  function refrescar(dibujar = true) {
    if (!editor) return;
    const info = infoLugar();
    if (dibujar) editor.ponerPantallas(lista, mapaAnuncios());
    editor.seleccionar(actual()?.id ?? null);
    editor.resaltarCajas?.(actual() ? chocesDe(actual(), info) : []); // en rojo, lo que choca con la pantalla elegida
    pintarLista(info); pintarEdicion(); pintarAviso(info);
  }

  function cambiar(nueva) { lista = nueva; marcarSucio(); refrescar(true); }

  /* ---- Carga y guardado ---- */
  function aPantalla(s) {
    const forma = FORMAS.includes(s.forma) ? s.forma : 'pared';
    return { id: String(s.id), lugar: s.lugar ?? lugar, forma, distancia: Number(s.distancia) || 0, giroY: Number(s.giroY) || 0, giroX: Number(s.giroX) || 0, pared: s.pared, tramo: s.tramo, corrido: Number(s.corrido) || 0, alto: Number(s.alto), ancho: Number(s.ancho), grosor: Number.isFinite(Number(s.grosor)) && s.grosor !== null ? Number(s.grosor) : AD_LIMITS.GROSOR.porDefecto,
      segundos: Number(s.segundos), anuncios: Array.isArray(s.anuncios) ? s.anuncios : [], encendida: s.encendida !== false };
  }

  async function cargarLugar() {
    errores([]); banner('');
    try {
      const { data, ok } = await api(`/api/admin/pantallas?lugar=${encodeURIComponent(lugar)}`);
      if (!ok || !Array.isArray(data?.pantallas)) throw new Error('respuesta inesperada');
      lista = limpiarAnuncios(data.pantallas.map(aPantalla), idsConocidos()); sel = 0; sucio = false; $('guardar-pan').classList.remove('sucio');
      estado(MENSAJE_INICIAL);
    } catch (e) {
      lista = []; sel = 0;
      banner(e.noAccess ? e.message : 'No pude cargar las pantallas de este lugar. Revisa tu conexión e inténtalo de nuevo.', 'bad');
    }
    editor?.irA(lugar);
    refrescar(true);
  }

  async function guardar() {
    errores([]); banner('');
    $('guardar-pan').disabled = true;
    try {
      const { data, ok } = await api(`/api/admin/pantallas?lugar=${encodeURIComponent(lugar)}`, { method: 'PUT', body: JSON.stringify({ pantallas: paraGuardar(lista) }) });
      if (!ok) return errores(erroresDe(data));
      const yaElegida = sel;
      lista = data.pantallas.map(aPantalla); sel = Math.min(yaElegida, Math.max(0, lista.length - 1)); sucio = false; $('guardar-pan').classList.remove('sucio');
      estado('Guardado. El juego lo toma al cargar, sin publicar una versión nueva.');
      refrescar(true);
    } catch (e) { errores([e.noAccess ? e.message : 'No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.']); }
    finally { $('guardar-pan').disabled = false; }
  }

  /* ---- Enlaces de la interfaz ---- */
  function montar() {
    $('lugar').replaceChildren(...LUGARES.map(([id, nombre]) => { const o = document.createElement('option'); o.value = id; o.textContent = nombre; return o; }));
    $('lugar').addEventListener('change', async () => {
      if (sucio && !window.confirm('Hay cambios sin guardar en este lugar. ¿Cambiar de lugar y perderlos?')) { $('lugar').value = lugar; return; }
      lugar = $('lugar').value; await cargarLugar();
    });
    $('agregar').addEventListener('click', () => {
      const entrada = infoLugar().entrada;
      const iniciales = anuncios().slice(0, 2).map((a) => a.id);
      const r = agregarPantalla(lista, lugar, entrada, iniciales);
      sel = r.indice; cambiar(r.lista);
    });
    $('forma').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => actual() && cambiar(ponerForma(lista, sel, b.dataset.f))));
    $('grosor').addEventListener('input', () => actual() && cambiar(ponerGrosor(lista, sel, $('grosor').value)));
    $('distancia').addEventListener('input', () => actual() && cambiar(ponerDistancia(lista, sel, $('distancia').value)));
    $('giro-y').addEventListener('input', () => actual() && cambiar(ponerGiroY(lista, sel, $('giro-y').value)));
    $('giro-x').addEventListener('input', () => actual() && cambiar(ponerGiroX(lista, sel, $('giro-x').value)));
    $('recto-y').addEventListener('click', () => actual() && cambiar(ponerGiroY(lista, sel, 0)));
    $('recto-x').addEventListener('click', () => actual() && cambiar(ponerGiroX(lista, sel, 0)));
    $('pared').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => actual() && cambiar(ponerPared(lista, sel, b.dataset.p))));
    $('tramo').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => actual() && cambiar(ponerTramo(lista, sel, b.dataset.t))));
    $('mas-izq').addEventListener('click', () => actual() && cambiar(correr(lista, sel, -1)));
    $('mas-der').addEventListener('click', () => actual() && cambiar(correr(lista, sel, 1)));
    $('subir').addEventListener('click', () => actual() && cambiar(subir(lista, sel, 0.5)));
    $('bajar').addEventListener('click', () => actual() && cambiar(subir(lista, sel, -0.5)));
    $('ancho').addEventListener('input', () => actual() && cambiar(ponerAncho(lista, sel, $('ancho').value)));
    $('segundos').addEventListener('input', () => actual() && cambiar(ponerSegundos(lista, sel, $('segundos').value)));
    $('encender').addEventListener('click', () => actual() && cambiar(alternarEncendida(lista, sel)));
    document.addEventListener('click', (e) => { if (confirmando && !e.target.closest?.('.papelera')) cancelarConfirmar(); });
    $('guardar-pan').addEventListener('click', guardar);
    window.addEventListener('beforeunload', (e) => { if (sucio) { e.preventDefault(); e.returnValue = ''; } });
  }
  montar();

  let abierto = false;
  return {
    /** Se llama cada vez que se muestra la sección. La primera vez arma el mundo 3D. */
    async mostrar() {
      if (abierto) { editor?.irA(lugar); return; }
      abierto = true;
      editor = createWorldEditor({
        canvas: $('mundo'), modelsPath: '../assets/models/packed/', backgroundPath: '../assets/backgrounds/pix-central-isla.jpg',
        onSeleccionar: (id) => { const i = lista.findIndex((p) => p.id === id); if (i >= 0) { sel = i; refrescar(false); } },
      });
      $('cargando').hidden = false;
      await cargarLugar();
      editor.loadModels().then(() => { $('cargando').hidden = true; refrescar(true); });
    },
    actualizarAnuncios() { lista = limpiarAnuncios(lista, idsConocidos()); $('ads').dataset.para = ''; refrescar(true); },
  };
}

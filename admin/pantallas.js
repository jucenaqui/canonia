// Editor de pantallas del panel (spec 009, A019 y A020). Se carga al abrir "Pantallas del juego".
// Usa el modo editor del mundo (world-editor.js): el mismo mundo del juego. Todo texto con textContent.
import { createWorldEditor } from '../src/presentation/world3d/world-editor.js';
import {
  agregarPantalla, ponerPared, ponerTramo, correr, subir, ponerAncho, ponerSegundos, alternarAnuncio,
  alternarEncendida, quitar, indiceTrasQuitar, describir, limpiarAnuncios, paraGuardar, NOMBRE_PARED, NOMBRE_TRAMO,
} from './pantallas-logic.js';
import { avisosDe } from './aviso-logic.js';

const $ = (id) => document.getElementById(id);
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
  function marcarSucio() { sucio = true; estado('Hay cambios sin guardar.'); }
  function errores(list) {
    const ul = $('errores-pan'); ul.replaceChildren();
    for (const e of list) { const li = document.createElement('li'); li.textContent = String(e); ul.append(li); }
    ul.hidden = list.length === 0;
  }
  const infoLugar = () => (editor ? editor.cajas(lugar) : { cajas: [], entrada: null });

  /* ---- Dibujo ---- */
  function pintarLista(info) {
    const cont = $('pantallas'); cont.replaceChildren();
    $('sin-pantallas').hidden = lista.length > 0;
    lista.forEach((p, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = `item${p.encendida ? '' : ' off'}`;
      b.setAttribute('aria-pressed', String(i === sel));
      const dot = document.createElement('span'); dot.className = 'dot'; dot.setAttribute('aria-hidden', 'true');
      const txt = document.createElement('span');
      txt.textContent = `Pantalla ${i + 1}`;
      const small = document.createElement('small');
      small.textContent = `Pared ${NOMBRE_PARED[p.pared]}, ${NOMBRE_TRAMO[p.tramo].replace('a la ', '').replace('en el ', '')} · ${p.alto.toFixed(1)} m de alto · ${p.anuncios.length} anuncio${p.anuncios.length === 1 ? '' : 's'}${p.encendida ? '' : ' · apagada'}`;
      txt.append(small);
      b.append(dot, txt);
      if (avisosDe(p, info).length) { const w = document.createElement('span'); w.className = 'warn'; w.textContent = '⚠'; w.setAttribute('aria-label', 'Tiene un aviso'); b.append(w); }
      b.addEventListener('click', () => { sel = i; refrescar(false); });
      cont.append(b);
    });
  }

  function pintarEdicion() {
    const p = actual();
    const hay = !!p;
    $('edicion').disabled = !hay; $('edicion').style.opacity = hay ? '1' : '.45';
    $('edicion-titulo').textContent = hay ? `Pantalla ${sel + 1}` : 'Pantalla';
    if (!hay) { $('descripcion').textContent = ''; return; }
    $('pared').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.p === p.pared)));
    $('tramo').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.t === p.tramo)));
    $('descripcion').textContent = describir(p);
    $('ancho').value = String(p.ancho); $('o-ancho').textContent = p.ancho.toFixed(1);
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
    pintarLista(info); pintarEdicion(); pintarAviso(info);
  }

  function cambiar(nueva) { lista = nueva; marcarSucio(); refrescar(true); }

  /* ---- Carga y guardado ---- */
  function aPantalla(s) {
    return { id: String(s.id), lugar: s.lugar ?? lugar, pared: s.pared, tramo: s.tramo, corrido: Number(s.corrido) || 0, alto: Number(s.alto), ancho: Number(s.ancho),
      segundos: Number(s.segundos), anuncios: Array.isArray(s.anuncios) ? s.anuncios : [], encendida: s.encendida !== false };
  }

  async function cargarLugar() {
    errores([]); banner('');
    try {
      const { data, ok } = await api(`/api/admin/pantallas?lugar=${encodeURIComponent(lugar)}`);
      if (!ok || !Array.isArray(data?.pantallas)) throw new Error('respuesta inesperada');
      lista = limpiarAnuncios(data.pantallas.map(aPantalla), idsConocidos()); sel = 0; sucio = false;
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
      lista = data.pantallas.map(aPantalla); sel = Math.min(yaElegida, Math.max(0, lista.length - 1)); sucio = false;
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
    $('pared').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => actual() && cambiar(ponerPared(lista, sel, b.dataset.p))));
    $('tramo').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => actual() && cambiar(ponerTramo(lista, sel, b.dataset.t))));
    $('mas-izq').addEventListener('click', () => actual() && cambiar(correr(lista, sel, -1)));
    $('mas-der').addEventListener('click', () => actual() && cambiar(correr(lista, sel, 1)));
    $('subir').addEventListener('click', () => actual() && cambiar(subir(lista, sel, 0.5)));
    $('bajar').addEventListener('click', () => actual() && cambiar(subir(lista, sel, -0.5)));
    $('ancho').addEventListener('input', () => actual() && cambiar(ponerAncho(lista, sel, $('ancho').value)));
    $('segundos').addEventListener('input', () => actual() && cambiar(ponerSegundos(lista, sel, $('segundos').value)));
    $('encender').addEventListener('click', () => actual() && cambiar(alternarEncendida(lista, sel)));
    $('quitar').addEventListener('click', () => {
      if (!actual() || !window.confirm(`¿Quitar la pantalla ${sel + 1}? Se borra al guardar.`)) return;
      const nueva = quitar(lista, sel); sel = indiceTrasQuitar(sel, nueva.length); cambiar(nueva);
    });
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

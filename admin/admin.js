// Página "Ajustes de IA" (S026). Todo texto con textContent; nada de innerHTML con datos.
import { addModel, moveItem, removeItem, parseTope, validateSettings, usesDefaults, usagePercent, isFree } from './logic.js';

const $ = (id) => document.getElementById(id);
const NO_ACCESS = 'No tienes acceso. Entra con tu correo de administrador.';
const OP_NAMES = { chat: 'Conversaciones', dialogo: 'Diálogos', dialogue: 'Diálogos' };
let state = { modelos: [], topeJugador: 0, topeRed: 0, topeTotal: 0 };
let porDefecto = null;

function banner(text, kind) {
  const el = $('msg');
  el.textContent = text; el.className = `msg ${kind ?? ''}`; el.hidden = !text;
}

async function api(path, options) {
  const res = await fetch(path, { credentials: 'same-origin', headers: { Accept: 'application/json', ...(options?.body ? { 'Content-Type': 'application/json' } : {}) }, ...options });
  if (res.status === 401 || res.status === 403) { const e = new Error(NO_ACCESS); e.noAccess = true; throw e; }
  let data = null;
  try { data = await res.json(); } catch { /* sin cuerpo */ }
  return { status: res.status, data };
}

function button(label, text, onClick, disabled) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'btn icon'; b.textContent = text; b.setAttribute('aria-label', label);
  b.disabled = !!disabled; b.addEventListener('click', onClick);
  return b;
}

function renderModels() {
  const ol = $('modelos'); ol.replaceChildren();
  state.modelos.forEach((id, i) => {
    const li = document.createElement('li');
    if (!isFree(id)) li.className = 'nofree';
    const span = document.createElement('span'); span.className = 'id'; span.textContent = id;
    li.append(span,
      button('Subir', '↑', () => change(moveItem(state.modelos, i, -1)), i === 0),
      button('Bajar', '↓', () => change(moveItem(state.modelos, i, 1)), i === state.modelos.length - 1),
      button('Quitar', '✕', () => change(removeItem(state.modelos, i))));
    ol.append(li);
  });
  refreshDefaults();
}

function change(list) { state.modelos = list; renderModels(); }

function readTopes() {
  state.topeJugador = parseTope($('topeJugador').value);
  state.topeRed = parseTope($('topeRed').value);
  state.topeTotal = parseTope($('topeTotal').value);
}

function refreshDefaults() {
  const el = $('defaults');
  const same = usesDefaults(state, porDefecto);
  el.hidden = !porDefecto;
  el.textContent = same ? 'Ahora se usan los valores por defecto.' : 'Estos valores son distintos de los que trae el servidor por defecto.';
}

function setForm(a) {
  state = { modelos: [...a.modelos], topeJugador: a.topeJugador, topeRed: a.topeRed, topeTotal: a.topeTotal };
  $('topeJugador').value = String(a.topeJugador); $('topeRed').value = String(a.topeRed); $('topeTotal').value = String(a.topeTotal);
  renderModels();
}

function showErrors(list) {
  const ul = $('errores'); ul.replaceChildren();
  for (const e of list) { const li = document.createElement('li'); li.textContent = String(e); ul.append(li); }
  ul.hidden = list.length === 0;
}

async function save() {
  readTopes(); banner('');
  const errors = validateSettings(state);
  showErrors(errors);
  if (errors.length) return;
  const sure = window.confirm('¿Guardar estos ajustes? Los cambios se aplican enseguida para todos los jugadores.');
  if (!sure) return;
  $('guardar').disabled = true;
  try {
    const { data } = await api('/api/admin/ajustes-ia', { method: 'PUT', body: JSON.stringify(state) });
    if (data?.ok) { setForm(data.ajustes); showErrors([]); banner('Ajustes guardados.', 'ok'); }
    else { showErrors(Array.isArray(data?.errores) ? data.errores : ['No se pudo guardar. Inténtalo de nuevo.']); }
  } catch (e) { banner(e.noAccess ? e.message : 'No se pudo conectar. Inténtalo de nuevo.', 'bad'); }
  finally { $('guardar').disabled = false; }
}

function renderUsage(u) {
  $('uso-fecha').textContent = `Día: ${u.fecha}`;
  $('uso-texto').textContent = `${u.total} de ${u.tope} usos`;
  const pct = usagePercent(u.total, u.tope);
  $('uso-barra').style.width = `${pct}%`;
  const bar = document.querySelector('.bar'); bar.setAttribute('aria-valuenow', String(pct)); bar.classList.toggle('hot', pct >= 90);
  const ul = $('uso-ops'); ul.replaceChildren();
  for (const [op, v] of Object.entries(u.porOperacion ?? {})) {
    const li = document.createElement('li');
    li.textContent = `${OP_NAMES[op] ?? op}: ${v.ok} correctos, ${v.fallos} con fallo`;
    ul.append(li);
  }
}

async function load() {
  try {
    const [a, u] = await Promise.all([api('/api/admin/ajustes-ia'), api('/api/admin/uso-hoy')]);
    if (!a.data || !Array.isArray(a.data.modelos)) throw new Error('respuesta inesperada');
    porDefecto = a.data.porDefecto ?? null;
    setForm(a.data); $('guardar').disabled = false;
    if (u.data && typeof u.data.total === 'number') renderUsage(u.data);
  } catch (e) { banner(e.noAccess ? e.message : 'No pude cargar los ajustes. Revisa tu conexión y recarga.', 'bad'); }
}

$('add').addEventListener('submit', (ev) => {
  ev.preventDefault();
  const r = addModel(state.modelos, $('nuevo').value);
  const m = $('add-msg');
  m.hidden = !(r.error || r.warning); m.textContent = r.error ?? r.warning ?? '';
  m.className = `msg ${r.error ? 'bad' : 'warn'}`;
  if (!r.error) { $('nuevo').value = ''; change(r.list); }
});
for (const id of ['topeJugador', 'topeRed', 'topeTotal']) $(id).addEventListener('input', () => { readTopes(); refreshDefaults(); });
$('guardar').addEventListener('click', save);
load();

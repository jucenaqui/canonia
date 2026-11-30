// Capa HTML de la maqueta: estado, PIX, carteles sobre la escena, tarjetas y voz.
// Todo texto (también el que escribe el jugador) se pone como texto plano.

import { THREE } from '../../../../../src/presentation/world3d/three.js';
import { COMPETITION } from './datos.js';

const $ = (id) => document.getElementById(id);

export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** Barra de competencia con su nombre. */
export function competitionBar(level) {
  const bar = el('span', `comp ${level}`);
  bar.setAttribute('role', 'img');
  bar.setAttribute('aria-label', COMPETITION[level].label);
  bar.append(el('i'), el('i'), el('i'));
  return bar;
}

export function createVoice(button) {
  const speech = globalThis.speechSynthesis ?? null;
  let on = false;
  if (!speech) { button.disabled = true; button.textContent = 'Sin voz'; }
  function say(text) {
    if (!on || !speech || !text) return;
    speech.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const voice = speech.getVoices().find((v) => v.lang?.toLowerCase().startsWith('es'));
    if (voice) utterance.voice = voice;
    utterance.lang = voice?.lang ?? 'es-ES';
    speech.speak(utterance);
  }
  button.addEventListener('click', () => {
    on = !on;
    button.setAttribute('aria-pressed', String(on));
    button.textContent = on ? 'Voz: sí' : 'Voz: no';
    if (on) say('Voz activada. Soy PIX.'); else speech?.cancel();
  });
  return { say, stop: () => speech?.cancel() };
}

export function createUi({ camera, canvas, controls, voice }) {
  const tagLayer = $('tags');
  const tags = new Set();
  let pixCurrent = '';
  let flashTimer = 0;
  const point = new THREE.Vector3();

  /** Cartel que sigue un punto 3D. `clamp: true` lo mantiene dentro de la pantalla aunque el punto quede fuera. */
  function addTag({ position, className = '', clamp = false, priority = 0 }) {
    const node = el('div', `tag ${className}`);
    tagLayer.appendChild(node);
    const tag = {
      el: node, position, clamp, priority, visible: true,
      set(...children) { node.replaceChildren(...children); },
      remove() { node.remove(); tags.delete(tag); },
    };
    tags.add(tag);
    return tag;
  }

  function updateTags() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const topLimit = document.querySelector('.mq-top').getBoundingClientRect().bottom + 6;
    const card = $('card');
    const bubble = $('pixBox');
    const bottomLimit = !card.hidden ? card.getBoundingClientRect().top - 4
      : bubble.hidden ? height - 190 : bubble.getBoundingClientRect().top - 4;
    const placed = [];
    camera.updateMatrixWorld();
    const list = [...tags].map((tag) => {
      point.copy(tag.position).project(camera);
      return { tag, x: (point.x + 1) / 2 * width, y: (1 - point.y) / 2 * height, z: point.z };
    }).sort((a, b) => (b.tag.priority - a.tag.priority) || (a.z - b.z));
    for (const item of list) {
      const { tag } = item;
      const node = tag.el;
      const behind = item.z > 1;
      const outside = item.x < -20 || item.x > width + 20 || item.y < topLimit - 10 || item.y > bottomLimit + 10;
      if (!tag.visible || behind || (!tag.clamp && outside)) { node.style.display = 'none'; continue; }
      node.style.display = '';
      const w = node.offsetWidth; const h = node.offsetHeight;
      let left = Math.min(width - w - 4, Math.max(4, item.x - w / 2));
      let top = Math.min(bottomLimit - h, Math.max(topLimit, item.y - h));
      // Que no se tapen entre sí: se prueba debajo o encima del que ya está puesto.
      for (let tries = 0; tries < 6; tries++) {
        const hit = placed.find((r) => left < r.left + r.w + 3 && left + w + 3 > r.left && top < r.top + r.h + 3 && top + h + 3 > r.top);
        if (!hit) break;
        const above = hit.top - h - 4;
        top = above >= topLimit ? above : hit.top + hit.h + 4;
      }
      // Un cartel de adorno que no cabe sin tapar a otro, no se muestra.
      if (tag.priority < 0 && placed.some((r) => left < r.left + r.w && left + w > r.left && top < r.top + r.h && top + h > r.top)) { node.style.display = 'none'; continue; }
      placed.push({ left, top, w, h });
      node.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
    }
  }

  function status(title, text) {
    $('statusTitle').textContent = title;
    $('statusText').textContent = text;
  }

  function chips(items) {
    $('statusChips').replaceChildren(...items.map(({ text, onClick }) => {
      const button = el('button', '', text);
      button.type = 'button';
      button.appendChild(el('b', '', '✕'));
      button.addEventListener('click', () => { onClick(); button.blur(); });
      return button;
    }));
  }

  /** Botones bajo el estado (opciones de la escalada), o nada con null. */
  function options(config) {
    const box = $('statusOptions');
    if (!config) { box.replaceChildren(); return; }
    const row = el('div', 'mq-option-row');
    for (const b of config.buttons) {
      const button = el('button', b.primary ? 'primary' : '', b.text);
      button.type = 'button';
      button.disabled = Boolean(b.disabled);
      button.addEventListener('click', () => { button.blur(); b.onClick(); });
      row.appendChild(button);
    }
    box.replaceChildren(el('small', '', config.label), row);
  }

  /** Muestra lo que dice PIX (o nada). Solo habla cuando el texto cambia. */
  function pix(text) {
    const value = text || '';
    if (value === pixCurrent) return;
    pixCurrent = value;
    $('pixBox').hidden = !value;
    $('pixText').textContent = value;
    if (value) voice.say(value);
  }

  function flash(text, { warn = false, ms = 1800 } = {}) {
    const node = $('flash');
    node.hidden = true;
    void node.offsetWidth; // reinicia la animación
    node.textContent = text;
    node.classList.toggle('warn', warn);
    node.hidden = false;
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => { node.hidden = true; }, ms);
  }

  /**
   * Tarjeta inferior. `lines`: [{ label, value }] o textos. `input`: { label, value, max }.
   * `buttons`: [{ text, primary, onClick(inputValue) }].
   */
  function openCard({ title, lines = [], input = null, buttons = [], small = '' }) {
    const card = $('card');
    const heading = el('h2', '', title);
    heading.id = 'cardTitle';
    const children = [heading];
    for (const line of lines) {
      if (typeof line === 'string') { children.push(el('p', '', line)); continue; }
      const box = el('p', 'mq-line');
      box.append(el('span', '', line.label), el('strong', '', line.value));
      if (line.bar) box.append(' ', competitionBar(line.bar));
      children.push(box);
    }
    let field = null;
    if (input) {
      const label = el('label', '', input.label);
      field = el('input');
      field.type = 'text'; field.maxLength = input.max; field.value = input.value;
      field.autocomplete = 'off';
      label.appendChild(field);
      children.push(label);
    }
    const row = el('div', 'mq-buttons');
    for (const b of buttons) {
      const button = el('button', b.primary ? 'primary' : '', b.text);
      button.type = 'button';
      button.addEventListener('click', () => b.onClick(field?.value.trim() ?? ''));
      row.appendChild(button);
    }
    children.push(row);
    if (small) children.push(el('p', 'mq-small', small));
    card.replaceChildren(...children);
    card.hidden = false;
    card.scrollTop = 0;
    document.body.classList.add('mq-card-open');
    controls.setEnabled(false);
    voice.say([title, ...lines.map((l) => (typeof l === 'string' ? l : `${l.label}: ${l.value}`))].join('. '));
  }

  function closeCard() {
    $('card').hidden = true;
    document.body.classList.remove('mq-card-open');
    controls.setEnabled(true);
  }

  function reset() {
    for (const tag of [...tags]) tag.remove();
    closeCard();
    chips([]);
    options(null);
    pixCurrent = '';
    $('pixBox').hidden = true;
    $('flash').hidden = true;
  }

  return { addTag, updateTags, status, chips, options, pix, flash, openCard, closeCard, reset, say: voice.say, get cardOpen() { return !$('card').hidden; } };
}

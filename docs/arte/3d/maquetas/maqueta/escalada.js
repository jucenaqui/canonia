// Modo Escalada de la maqueta (D77): puestos de nicho en una plaza y una torre de plataformas
// que baja de nicho a subnicho y a micro nicho, hasta izar la bandera en la cima.

import { THREE } from '../../../../../src/presentation/world3d/three.js';
import { STALLS, MAIN_NICHE, SUB_BATCHES, COMPETITION, ownSub, ownMicro } from './datos.js';
import { createPlatform, removePlatform, createPerson, createProp, softPush, faceTo, mat, glow, COLORS } from './comun.js';
import { el, competitionBar } from './ui.js';

const FLOOR = 1.5; // altura entre pisos
const SUB_X = [-4.8, 0, 4.8];
const MICRO_DX = [-3.5, 0, 3.5];
const EDGE = { high: 0xd9534f, medium: 0xd9b25a, low: 0x2f9e68, unknown: 0x7b5cff };
const SWAP_SECONDS = 0.55;

export function createClimb(ctx) {
  const { ui, body } = ctx;
  const root = new THREE.Group();
  ctx.scene.add(root);

  let stage = 'plaza'; // plaza | tower | done
  let people = [];     // competidores: { holder, platform, tx, tz, wait }
  let base = null;
  let subs = [];
  let micros = [];
  let summit = null;
  let current = null;  // plataforma donde está parado: { floor, sub, micro, platform }
  let jumped = false;  // si dejó el suelo saltando (si no, es que se dejó caer)
  let stalls = [];
  let nearStall = null;
  let flag = null;
  let publicName = '';
  let raising = 0;
  let drone = null;
  let landedOnce = new Set();
  let decks = new Map(); // tandas vistas: la de subnichos y una por cada subnicho visitado
  let moving = []; // plataformas que entran o salen al cambiar de tanda
  const levels = new Map(); // caja -> plataforma de la torre

  function clearAll() {
    ui.reset();
    root.clear();
    ctx.boxes.length = 0;
    people = []; subs = []; micros = []; summit = null; current = null; flag = null; drone = null; stalls = []; nearStall = null;
    levels.clear(); landedOnce = new Set(); raising = 0; decks = new Map(); moving = [];
  }

  // ---------- Plaza de los puestos ----------
  function buildPlaza() {
    clearAll();
    ctx.focus(null);
    stage = 'plaza';
    createPlatform(ctx, root, { x: 0, z: 0, top: 0, w: 15, d: 17 });
    STALLS.forEach((stall, i) => {
      const x = (i - 1) * 4.3; const z = i === 1 ? -3.8 : -2.2;
      createProp(ctx, root, stall.model, 2.2, { x, z, rotation: -x * 0.07, solid: 0.8 });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.07, 8, 48), glow(stall.climb ? COLORS.cyan : 0x9aa3c2, stall.climb ? 1.1 : 0.3));
      ring.rotation.x = Math.PI / 2; ring.position.set(x, 0.05, z);
      root.add(ring);
      const tag = ui.addTag({ position: new THREE.Vector3(x, 2.9, z), clamp: true });
      tag.set(el('strong', '', stall.name), el('small', '', stall.climb ? 'Torre lista' : 'Solo de muestra'));
      stalls.push({ stall, x, z, tag, ring });
    });
    createProp(ctx, root, 'jardinera', 1.2, { x: -6.2, z: 3.5, solid: 0.7 });
    createProp(ctx, root, 'jardinera', 1.2, { x: 6.2, z: 3.5, rotation: 2, solid: 0.7 });
    ctx.teleport(0, 0, 4.5);
    ui.status('Plaza de los nichos', 'Acércate a un puesto y escucha a PIX. Mueve con la palanca; desliza la pantalla para mirar.');
  }

  // ---------- Torre ----------
  function addPeople(platform, count, { speed = 1.1 } = {}) {
    const added = [];
    for (let i = 0; i < count; i++) {
      const a = (i / Math.max(1, count)) * Math.PI * 2 + 0.6;
      const x = platform.x + Math.cos(a) * platform.w * 0.32;
      const z = platform.z + Math.sin(a) * platform.d * 0.3 - (platform.w < 8 ? platform.d * 0.08 : 0.8);
      const holder = createPerson(ctx, platform.group, { model: i % 2 ? 'visitante-b' : 'visitante-a', height: platform.w < 8 ? 1.25 : 1.6, x, y: platform.top, z });
      const person = { holder, platform, tx: x, tz: z, wait: Math.random() * 2, speed, phase: i * 1.3 };
      people.push(person); added.push(person);
    }
    return added;
  }

  const countText = (n) => `${n} ${n === 1 ? 'competidor' : 'competidores'}`;

  /** Mazo de tandas: las nuevas salen en orden y, agotadas, se repasan desde la primera. */
  function deck(key, pool) {
    if (!decks.has(key)) decks.set(key, { pool, used: 1, history: [pool[0]], pos: 0 });
    return decks.get(key);
  }
  const subDeck = () => deck('sub', SUB_BATCHES);
  const microDeck = (option) => deck(option, option.microBatches);
  const currentDeck = () => (current.floor === 1 ? subDeck() : microDeck(current.data));

  /** La plataforma nueva sube desde abajo. Su caja de choque ya está en su sitio: nadie se cae. */
  function rise(platform, slot) {
    platform.group.position.y = -3;
    platform.tag.el.classList.add('fresh');
    moving.push({ group: platform.group, t: -0.2 - slot * 0.12, out: false });
  }

  function createSub(option, slot, rising = false) {
    const platform = createPlatform(ctx, root, { x: SUB_X[slot], z: -11.8, top: FLOOR, w: 4.1, d: 4.1, edge: EDGE[option.competition] });
    const level = { floor: 2, slot, data: option, platform };
    levels.set(platform.box, level);
    optionTag(platform, option, 'Subnicho');
    addPeople(platform, option.competitors, { speed: 0.6 });
    if (rising) rise(platform, slot);
    return level;
  }

  function createMicro(option, slot, parent, rising = false) {
    const platform = createPlatform(ctx, root, { x: SUB_X[parent.slot] + MICRO_DX[slot], z: -17.6, top: FLOOR * 2, w: 2.9, d: 2.9, edge: EDGE[option.competition], thickness: 0.5 });
    const level = { floor: 3, slot, data: option, parent, platform };
    levels.set(platform.box, level);
    optionTag(platform, option, 'Micro nicho', 1.9);
    addPeople(platform, option.competitors, { speed: 0.35 });
    if (rising) rise(platform, slot);
    return level;
  }

  /** Cambia las tres plataformas del piso de arriba. La plataforma que se pisa no se toca. */
  function swapOptions(batch) {
    const floor = current.floor;
    const old = floor === 1 ? subs : micros;
    if (floor === 1) clearMicros(); else clearSummit();
    for (const level of old) {
      removeLevel(level, { keepVisual: true });
      moving = moving.filter((m) => m.group !== level.platform.group);
      moving.push({ group: level.platform.group, from: level.platform.group.position.y, t: 0, out: true });
    }
    if (floor === 1) subs = batch.map((option, slot) => createSub(option, slot, true));
    else micros = batch.map((option, slot) => createMicro(option, slot, current, true));
    refreshTags();
    showOptionsBar();
  }

  function moreOptions() {
    const d = currentDeck();
    let message = 'Tres opciones nuevas';
    let seen = false;
    if (d.used < d.pool.length) {
      d.history.push(d.pool[d.used]); d.used += 1; d.pos = d.history.length - 1;
    } else {
      d.pos = (d.pos + 1) % d.history.length;
      seen = true;
      message = d.pos === 0 ? 'Ya viste todas: volvemos a empezar' : 'Repasando las que ya viste';
    }
    swapOptions(d.history[d.pos]);
    ui.flash(message, { warn: seen, ms: 2200 });
  }

  function previousOptions() {
    const d = currentDeck();
    if (d.pos === 0) return;
    d.pos -= 1;
    swapOptions(d.history[d.pos]);
    ui.flash('Tanda anterior', { warn: true });
  }

  function writeOwn() {
    const floor = current.floor;
    const what = floor === 1 ? 'subnicho' : 'micro nicho';
    ui.openCard({
      title: `Escribe tu ${what}`,
      lines: ['Aparecerá en la plataforma del centro. Las otras dos se quedan.'],
      input: { label: `Tu ${what}`, value: '', max: floor === 1 ? 40 : 56 },
      buttons: [
        { text: 'Crear plataforma', primary: true, onClick: (text) => {
          const name = text.replace(/\s+/g, ' ');
          if (name.length < 3) { ui.flash('Escribe al menos 3 letras', { warn: true }); return; }
          ui.closeCard();
          const d = currentDeck();
          const batch = [...d.history[d.pos]];
          batch[1] = floor === 1 ? ownSub(name) : ownMicro(name);
          d.history.push(batch); d.pos = d.history.length - 1;
          swapOptions(batch);
          ui.flash('¡Tu plataforma está lista!');
        } },
        { text: 'Cancelar', onClick: () => ui.closeCard() },
      ],
      small: 'Queda con "competencia sin medir". Es una maqueta: no se guarda.',
    });
  }

  /** Botones de opciones: en los pisos desde los que se elige la plataforma de arriba. */
  function showOptionsBar() {
    if (stage !== 'tower' || current.floor > 2) { ui.options(null); return; }
    const d = currentDeck();
    ui.options({
      label: `${current.floor === 1 ? 'Subnichos' : 'Micro nichos'}: tanda ${d.pos + 1} de ${d.history.length}${d.used < d.pool.length ? ' · hay más sin ver' : ' · ya viste todas'}`,
      buttons: [
        { text: 'Ver otras opciones', primary: true, onClick: moreOptions },
        { text: 'Anteriores', disabled: d.pos === 0, onClick: previousOptions },
        { text: 'Escribir la mía', onClick: writeOwn },
      ],
    });
  }

  /** Solo se ven los carteles de los pisos de arriba (y el de la bandera): así no se amontonan. */
  function refreshTags() {
    for (const l of levels.values()) if (l.platform.tag) l.platform.tag.visible = l.floor === 4 || l.floor > current.floor;
  }

  function updateMoving(dt) {
    for (let i = moving.length - 1; i >= 0; i--) {
      const m = moving[i];
      m.t += dt;
      const k = Math.min(1, Math.max(0, m.t / SWAP_SECONDS));
      // La vieja se hunde; la nueva sube y frena al llegar.
      m.group.position.y = m.out ? m.from - 7 * k * k : -3 * (1 - k) ** 3;
      if (k < 1) continue;
      if (m.out) m.group.removeFromParent();
      moving.splice(i, 1);
    }
  }

  function optionTag(platform, option, floorName, height = 1.7) {
    const tag = ui.addTag({ position: new THREE.Vector3(platform.x, platform.top + height, platform.z), clamp: true, priority: platform.top, className: 'option' });
    const level = COMPETITION[option.competition].label.replace('Competencia ', 'Comp. ');
    const reading = option.competition === 'unknown' ? level : `${level} · ${countText(option.competitors)}`;
    tag.set(el('small', '', option.own ? 'Tu idea' : floorName), el('strong', '', option.name), competitionBar(option.competition), el('small', '', reading));
    platform.tag = tag;
  }

  function buildTower() {
    clearAll();
    stage = 'tower';
    publicName = '';
    base = { floor: 1, platform: createPlatform(ctx, root, { x: 0, z: 0, top: 0, w: 16, d: 15, edge: EDGE.high }) };
    levels.set(base.platform.box, base);
    addPeople(base.platform, MAIN_NICHE.competitors, { speed: 1.3 });
    createProp(ctx, root, 'jardinera', 1.2, { x: -7, z: 6.4, solid: 0.7 });
    createProp(ctx, root, 'jardinera', 1.2, { x: 7, z: 6.4, rotation: 2, solid: 0.7 });
    subs = subDeck().history[0].map((option, slot) => createSub(option, slot));
    // Un dron de spam como adorno explicado.
    drone = createProp(ctx, root, 'spam', 0.9, { x: -6, y: 3, z: -3 });
    const droneTag = ui.addTag({ position: drone.position, className: 'small', priority: -2 });
    droneTag.set(el('small', '', 'Dron de spam: ruido de un nicho lleno'));
    drone.userData.tag = droneTag;
    ctx.teleport(0, 0, 5.5);
    enter(base);
  }

  function removeLevel(level, { keepVisual = false } = {}) {
    people = people.filter((p) => p.platform !== level.platform);
    level.platform.tag?.remove();
    levels.delete(level.platform.box);
    if (keepVisual) ctx.boxes.splice(ctx.boxes.indexOf(level.platform.box), 1);
    else removePlatform(ctx, level.platform);
  }

  function clearSummit() {
    if (!summit) return;
    removeLevel(summit); summit = null; flag = null;
  }

  function clearMicros() {
    clearSummit();
    for (const level of micros) removeLevel(level);
    micros = [];
  }

  function showMicros(subLevel) {
    if (micros.length && micros[0].parent === subLevel) return;
    clearMicros();
    const d = microDeck(subLevel.data);
    micros = d.history[d.pos].map((option, slot) => createMicro(option, slot, subLevel));
  }

  function showSummit(microLevel) {
    if (summit && summit.parent === microLevel) return;
    clearSummit();
    const x = microLevel.platform.x;
    const platform = createPlatform(ctx, root, { x, z: -23.2, top: FLOOR * 3, w: 4.4, d: 4.4, edge: COLORS.gold });
    summit = { floor: 4, parent: microLevel, platform };
    levels.set(platform.box, summit);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3.2, 12), mat(COLORS.gold, { metalness: 0.8 }));
    pole.position.set(x, platform.top + 1.6, platform.z - 1);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), glow(COLORS.gold, 0.6));
    knob.position.set(x, platform.top + 3.25, platform.z - 1);
    platform.group.add(pole, knob);
    flag = createFlag(x, platform.top, platform.z - 1);
    platform.group.add(flag.mesh);
    platform.tag = ui.addTag({ position: new THREE.Vector3(x, platform.top + 3.7, platform.z - 1), clamp: true, className: 'mine', priority: 10 });
    platform.tag.set(el('small', '', 'Cima'), el('strong', '', 'Tu bandera'));
  }

  function createFlag(x, top, z) {
    const canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 256;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.95), new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide }));
    mesh.position.set(x + 1, top + 0.7, z);
    function paint(text) {
      const g = canvas.getContext('2d');
      g.fillStyle = '#6A4DF5'; g.fillRect(0, 0, 512, 256);
      g.fillStyle = '#E3B04B'; g.fillRect(0, 220, 512, 36);
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      const words = (text || '¿Tu nombre?').split(/\s+/);
      const lines = [''];
      for (const word of words) {
        if ((lines[lines.length - 1] + word).length > 14 && lines[lines.length - 1]) lines.push('');
        lines[lines.length - 1] += `${word} `;
      }
      const size = lines.length > 2 ? 50 : 66;
      g.font = `700 ${size}px "Space Grotesk", sans-serif`;
      lines.slice(0, 3).forEach((line, i, all) => g.fillText(line.trim(), 256, 112 + (i - (all.length - 1) / 2) * (size + 8), 480));
      texture.needsUpdate = true;
    }
    paint('');
    return { mesh, paint, top };
  }

  /** Reacciona al pisar una plataforma distinta. */
  function enter(level) {
    const first = !landedOnce.has(level.platform);
    landedOnce.add(level.platform);
    current = level;
    if (level.floor === 1) {
      clearMicros();
      ui.status(`Piso 1 · ${MAIN_NICHE.name} · ${MAIN_NICHE.competitors} competidores`, 'Salta a una de las 3 plataformas de enfrente. ¿No te convencen? Pide otras.');
    } else if (level.floor === 2) {
      const sub = level.data;
      clearSummit();
      showMicros(level);
      ui.status(`Piso 2 · Subnicho · ${sub.competition === 'unknown' ? 'sin medir' : countText(sub.competitors)}`, 'Salta a un micro nicho o pide otros. Para volver, camina fuera del borde.');
      if (first) ui.flash(`¡Subiste! ${sub.name}`);
    } else if (level.floor === 3) {
      const micro = level.data;
      showSummit(level);
      ui.status(`Piso 3 · Micro nicho · ${micro.competition === 'unknown' ? 'sin medir' : countText(micro.competitors)}`, 'Salta a la cima dorada. ¿Quieres otros micro nichos? Baja un piso.');
      if (first) ui.flash(micro.competition === 'unknown' ? '¡Un piso más arriba!' : `¡Subiste! ${countText(micro.competitors)}`);
    } else {
      ui.status('Cima · 0 competidores aquí', 'Acércate al mástil y pulsa "Izar mi bandera". O déjate caer para probar otro camino.');
      if (first) { ui.flash('¡Llegaste a la cima!'); ctx.confetti.burst(level.platform.x, level.platform.top + 2, level.platform.z); }
    }
    refreshTags();
    showOptionsBar();
  }

  /** Dónde reaparece en una plataforma: en su mitad delantera. */
  function putOn(level) {
    const p = level.platform;
    ctx.teleport(p.x, p.top, p.z + (level.floor === 1 ? p.d / 2 - 2 : p.d / 2 - 0.9));
    enter(level);
  }

  function levelBelow(level) {
    return level.floor > 2 ? level.parent : base;
  }

  function path() {
    const micro = current.floor === 4 ? current.parent : current;
    return { sub: micro.parent.data, micro: micro.data };
  }

  /** Mira la bandera desde delante, dejándola por encima de la tarjeta. */
  function lookAtFlag() {
    const { x, z, top } = summit.platform;
    ctx.focus({ position: { x, y: top + 3.8, z: z + 8.5 }, lookAt: { x: x + 0.5, y: top + 1.7, z: z - 1 }, shift: 0.24 });
  }

  function openFlagCard() {
    const { sub, micro } = path();
    lookAtFlag();
    ui.openCard({
      title: 'Iza tu bandera',
      lines: [
        { label: 'Nicho', value: MAIN_NICHE.name, bar: 'high' },
        { label: 'Subnicho', value: sub.name, bar: sub.competition },
        { label: 'Micro nicho', value: micro.name, bar: micro.competition },
      ],
      input: { label: 'Nombre público (puedes cambiarlo)', value: publicName || micro.publicName, max: 40 },
      buttons: [
        { text: 'Aprobar', primary: true, onClick: approve },
        { text: 'Probar otro camino', onClick: () => { ui.closeCard(); ctx.focus(null); putOn(levelBelow(current)); ui.flash('Bajaste un piso', { warn: true }); } },
      ],
      small: 'Nada queda decidido hasta que pulses Aprobar. Datos de ejemplo.',
    });
  }

  function approve(name) {
    if (name.length < 2) { ui.flash('Escribe un nombre de al menos 2 letras', { warn: true }); return; }
    publicName = name;
    const { sub, micro } = path();
    ui.closeCard();
    stage = 'done';
    ui.options(null);
    ui.status('Especialidad aprobada', `Tu bandera: ${name}`);
    flag.paint(name);
    raising = 0.001;
    summit.platform.tag.set(el('small', '', 'Aprobado'), el('strong', '', name));
    ctx.confetti.burst(summit.platform.x, summit.platform.top + 3, summit.platform.z - 1, 110);
    ui.flash('¡Bandera arriba!', { ms: 2000 });
    ctx.later(2600, () => {
      ui.openCard({
        title: '¡Especialidad aprobada!',
        lines: [
          { label: 'Nombre público', value: name },
          { label: 'Camino', value: `${MAIN_NICHE.name} › ${sub.name} › ${micro.name}` },
          { label: 'Ventaja', value: micro.advantage },
          { label: 'Riesgo', value: micro.risk },
        ],
        buttons: [
          { text: 'Ir al Barrio', primary: true, onClick: () => ctx.setMode('hood') },
          { text: 'Escalar otra vez', onClick: () => buildPlaza() },
          { text: 'Mirar mi bandera', onClick: () => { ui.closeCard(); ctx.focus(null); ui.status('Cima conquistada', 'Tu bandera quedó izada. Cambia de modo arriba cuando quieras.'); } },
        ],
        small: 'Es una maqueta: esto no se guarda.',
      });
    });
  }

  // ---------- Cada cuadro ----------
  function updatePeople(dt, time) {
    for (const p of people) {
      const h = p.holder; const pl = p.platform;
      const dx = p.tx - h.position.x; const dz = p.tz - h.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.15) {
        p.wait -= dt;
        if (p.wait <= 0) {
          // Pasea cerca del personaje a veces: así se nota la competencia.
          const toward = current?.platform === pl && Math.random() < 0.45;
          const m = 0.55;
          p.tx = toward ? body.x + (Math.random() - 0.5) * 2 : pl.x + (Math.random() - 0.5) * (pl.w - m * 2);
          p.tz = toward ? body.z + (Math.random() - 0.5) * 2 : pl.z + (Math.random() - 0.5) * (pl.d - m * 2);
          p.tx = Math.min(pl.box.maxX - m, Math.max(pl.box.minX + m, p.tx));
          p.tz = Math.min(pl.box.maxZ - m, Math.max(pl.box.minZ + m, p.tz));
          p.wait = 0.4 + Math.random() * 1.6;
        }
      } else {
        const step = Math.min(dist, p.speed * dt);
        h.position.x += (dx / dist) * step; h.position.z += (dz / dist) * step;
        faceTo(h, p.tx, p.tz, dt * 6);
      }
      h.position.y = pl.top + (dist > 0.15 ? Math.abs(Math.sin(time * 8 + p.phase)) * 0.06 : 0);
      if (current?.platform === pl && body.onGround) softPush(body, h, pl, dt);
    }
  }

  function nearbyOption() {
    if (!current || current.floor >= 4) return null;
    const next = current.floor === 1 ? subs : current.floor === 2 ? micros : (summit ? [summit] : []);
    let best = null; let bestD = current.floor === 1 ? 6.2 : 5;
    for (const level of next) {
      const p = level.platform;
      const d = Math.hypot(body.x - p.x, body.z - p.z);
      if (d < bestD) { best = level; bestD = d; }
    }
    return best;
  }

  function pixFor() {
    if (current.floor === 4) {
      const { micro } = path();
      return `Desde aquí se ve tu especialidad: "${micro.name}". Si te convence, iza la bandera. Tú decides.`;
    }
    const near = nearbyOption();
    for (const l of [...subs, ...micros]) l.platform.tag?.el.classList.toggle('near', l === near);
    if (near && near.floor === 4) return 'Arriba te espera la bandera. ¡Salta!';
    if (near) {
      const o = near.data;
      return `${o.name}\nVentaja: ${o.advantage}\nRiesgo: ${o.risk}`;
    }
    if (current.floor === 1) return `Hay ${MAIN_NICHE.competitors} competidores en este piso. Acércate a una de enfrente y te cuento su ventaja y su riesgo. Si no te convencen, pide otras.`;
    if (current.floor === 2) return `Estás en "${current.data.name}". Mira los micro nichos de enfrente, o pide otros con el botón de arriba.`;
    const m = current.data;
    return `Estás en "${m.name}". Ventaja: ${m.advantage}`;
  }

  function update(dt, time, { actionPressed }) {
    if (drone) {
      drone.position.set(Math.cos(time * 0.5) * 7.2, 2.7 + Math.sin(time * 2) * 0.25, Math.sin(time * 0.5) * 3 - 1);
      drone.rotation.y = -time * 0.5;
    }
    if (raising > 0 && raising < 1 && flag) {
      raising = Math.min(1, raising + dt * 0.5);
      flag.mesh.position.y = flag.top + 0.7 + raising * 2;
    }
    if (flag) flag.mesh.rotation.y = Math.sin(time * 2.4) * 0.12;

    updateMoving(dt);

    if (stage === 'plaza') {
      const found = stalls.find((s) => Math.hypot(body.x - s.x, body.z - s.z) < 2.7) ?? null;
      if (found !== nearStall) { nearStall = found; for (const s of stalls) s.tag.el.classList.toggle('near', s === found); }
      ui.pix(found ? found.stall.pix : 'Hola. Cada puesto es un nicho: un tema para tu influencer. Acércate a uno.');
      ctx.setAction(found ? (found.stall.climb ? 'Subir' : '¿Y esta torre?') : null);
      if (actionPressed && found) {
        if (found.stall.climb) { buildTower(); ui.flash('¡A escalar!'); }
        else ui.flash('En esta maqueta solo se escala Fitness', { warn: true });
      }
      if (body.y < -4) ctx.teleport(0, 0, 4.5);
      return;
    }

    // Si está en el aire subiendo es que saltó; si cae sin haber subido, es que se dejó caer.
    if (!body.onGround && body.vy > 4) jumped = true;
    if (body.onGround) {
      jumped = false;
      const under = [...levels.values()].find((l) => Math.abs(body.y - l.platform.top) < 0.06
        && body.x > l.platform.box.minX - 0.3 && body.x < l.platform.box.maxX + 0.3
        && body.z > l.platform.box.minZ - 0.3 && body.z < l.platform.box.maxZ + 0.3);
      // En la torre aprobada no se reconstruye nada: la bandera se queda.
      if (under && under !== current && stage === 'tower') enter(under);
    }
    updatePeople(dt, time);
    if (current && body.y < current.platform.top - 5) {
      const back = jumped || current.floor === 1 || stage === 'done' ? current : levelBelow(current);
      const same = back === current;
      putOn(back);
      ui.flash(same ? 'Casi. Vuelves a este piso' : 'Bajaste un piso: prueba otro camino', { warn: true });
      return;
    }
    if (stage === 'done') { ui.pix('Tu bandera está izada. Puedes cambiar de modo arriba.'); ctx.setAction('Escalar otra vez'); if (actionPressed) buildPlaza(); return; }
    ui.pix(pixFor());
    const atFlag = current.floor === 4 && Math.hypot(body.x - summit.platform.x, body.z - (summit.platform.z - 1)) < 2.2;
    ctx.setAction(atFlag ? 'Izar mi bandera' : current.floor > 1 ? 'Bajar un piso' : null);
    if (actionPressed) {
      if (atFlag) openFlagCard();
      else if (current.floor > 1) { putOn(levelBelow(current)); ui.flash('Bajaste un piso: prueba otro camino', { warn: true }); }
    }
  }

  return {
    start() { root.visible = true; buildPlaza(); },
    stop() { clearAll(); root.visible = false; },
    update,
  };
}

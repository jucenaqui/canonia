// Juego de la zona 2 en 3D: la escalada de la especialidad (007, T062; D77 a D80).
// Nueve puestos con letrero; "Subir" lleva a una torre que se rehace (piso base, subnichos, micro nichos y cima), con
// plataformas que suben y se hunden, competidores, el dron del piso base, el portal "Volver a los puestos" y la bandera.
// Vista del juego: usa solo los callbacks que le da zone-games.js (informan, mueven al personaje o piden abrir la tarjeta);
// no importa la aplicación ni el dominio (A3). Nada de lo que hay aquí aprueba: aprobar es solo el botón de la tarjeta.
// Caer en la torre no quita chispas ni cuenta para la ayuda (D80); el dron sí quita chispas (lo resuelve world.js).
// Todo texto de la IA o del jugador se dibuja como texto plano (lienzo y textContent).

import { THREE } from '../three.js';
import { placeModel } from '../assets.js';
import { fadeNearCamera } from '../big-sign.js';
import { createWander, stepWander, seedFrom } from '../enemy-math.js';
import { NICHE_CLIMB_TEXT, NICHE_COMPETITION_STYLE, NICHE_STALLS } from '../../../content/world-1/zone-niche.js';
import { createBaseKit } from '../round-base.js';
import { createSpeechDirector, isProtectedLine } from './speech-queue.js';
import { createClimbLogic, CLIMB_TUNING, FLOOR, arrangeOptions, withOwnOption, checkOwnText, fallDetected, createPrefetchCache, crowdPush, CROWD_PUSH, createDoorway, insideDoorway } from './climb-logic.js';

const GOLD = 0xd9b25a;
const SWAP_SECONDS = 0.55;
/** D85: el cartel de la plataforma que se pisa se hace pequeño y baja, para dejar ver los del piso siguiente. */
const TAG_HERE = { scale: 0.5, y: 1.0 };
const THICKNESS = { [FLOOR.SUB]: 0.7, [FLOOR.MICRO]: 0.5, [FLOOR.SUMMIT]: 0.7 };
const NOTICE_MS = 2600;
const IDLE_HINT_SECONDS = 25;

const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;
const styleOf = (competition) => NICHE_COMPETITION_STYLE[competition] ?? NICHE_COMPETITION_STYLE.unknown;
const countText = (n) => `${n} ${n === 1 ? 'competidor' : 'competidores'}`;

// --- Lienzos de carteles (texto plano) ---

function wrap(g, text, maxWidth, maxLines) {
  const lines = [''];
  for (const word of String(text).split(' ')) {
    const test = `${lines.at(-1)} ${word}`.trim();
    if (g.measureText(test).width > maxWidth && lines.at(-1)) lines.push(word); else lines[lines.length - 1] = test;
  }
  const shown = lines.slice(0, maxLines);
  if (lines.length > maxLines) shown[maxLines - 1] = `${shown[maxLines - 1]}…`;
  return shown;
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h);
}

/** Sprite con un lienzo dibujado por `draw`. Devuelve el sprite y cómo liberarlo. */
function canvasSprite(width, height, scaleW, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(scaleW, scaleW * height / width, 1);
  fadeNearCamera(sprite, scaleW);
  return { sprite, dispose() { texture.dispose(); material.dispose(); } };
}

/** Cartel de una plataforma: tipo, nombre, barra de competencia y lectura. */
function drawTag(g, w, h, { kicker, name, competition, reading, mine = false }) {
  const style = styleOf(competition);
  g.fillStyle = mine ? 'rgba(80,58,10,0.9)' : 'rgba(30,27,58,0.88)';
  roundRect(g, 4, 4, w - 8, h - 8, 26); g.fill();
  g.strokeStyle = hex(style.color); g.lineWidth = 6; g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#9fe8ff'; g.font = '600 26px "Space Grotesk", "Segoe UI", sans-serif';
  g.fillText(kicker, w / 2, 34);
  g.fillStyle = '#ffffff'; g.font = '700 38px "Space Grotesk", "Segoe UI", sans-serif';
  const lines = wrap(g, name, w - 56, 2);
  lines.forEach((line, i) => g.fillText(line, w / 2, 86 + (i - (lines.length - 1) / 2) * 44));
  // Barra de competencia: el largo marca el nivel y el color, igual que el borde.
  const fraction = { high: 1, medium: 0.66, low: 0.33, unknown: 0.5 }[competition] ?? 0.5;
  g.fillStyle = 'rgba(255,255,255,0.2)'; roundRect(g, 48, 150, w - 96, 16, 8); g.fill();
  g.fillStyle = hex(style.color); roundRect(g, 48, 150, Math.max(16, (w - 96) * fraction), 16, 8); g.fill();
  g.fillStyle = '#dfe6ff'; g.font = '500 26px "Space Grotesk", "Segoe UI", sans-serif';
  g.fillText(reading, w / 2, 198);
}

function drawLabel(g, w, h, text, color = 0x19c6e6) {
  g.fillStyle = 'rgba(30,27,58,0.88)'; roundRect(g, 4, 4, w - 8, h - 8, 22); g.fill();
  g.strokeStyle = hex(color); g.lineWidth = 5; g.stroke();
  g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 34px "Space Grotesk", "Segoe UI", sans-serif';
  const lines = wrap(g, text, w - 50, 2);
  lines.forEach((line, i) => g.fillText(line, w / 2, h / 2 + (i - (lines.length - 1) / 2) * 40));
}

function drawFlag(g, w, h, text) {
  g.fillStyle = '#6A4DF5'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#E3B04B'; g.fillRect(0, h - 36, w, 36);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '700 56px "Space Grotesk", "Segoe UI", sans-serif';
  const lines = wrap(g, text || ' ', w - 40, 3);
  lines.forEach((line, i) => g.fillText(line, w / 2, 112 + (i - (lines.length - 1) / 2) * 64, w - 40));
}

/**
 * @param {import('../zone-games.js').ZoneGameContext & Record<string, any>} ctx
 * @returns {import('../zone-games.js').ZoneGame | null}
 */
export function createClimbGame(ctx) {
  const { zoneId, runtime, stage } = ctx;
  const tower = ctx.layout?.nicheTower;
  const zoneRect = ctx.layout?.zone;
  const stallSpecs = ctx.layout?.nicheStalls ?? [];
  if (!tower || !zoneRect || !stage?.scene || typeof ctx.requestNicheBatch !== 'function') return null; // sin torre no hay escalada
  const T = ctx.content?.screen?.climb ?? NICHE_CLIMB_TEXT;
  const stallName = (id) => NICHE_STALLS.find((s) => s.id === id)?.name ?? '';

  let destroyed = false;
  // Voz de PIX en la torre: una frase a la vez, la más reciente gana (speech-queue.js). Las frases de piso se dicen cuando el jugador
  // aterriza y se queda; las pistas solo suenan con silencio y si siguen teniendo sentido, o se descartan.
  const speech = createSpeechDirector({
    say: (key) => { try { Promise.resolve(ctx.say(key, isProtectedLine(key) ? undefined : { yieldToProtected: true })).catch(() => false); } catch { /* sin voz */ } },
    stop: () => ctx.stopSpeech?.(),
    isSpeaking: () => Boolean(ctx.isSpeaking?.()),
    isProtectedSpeaking: () => Boolean(ctx.isProtectedSpeaking?.()),
    isMuted: () => Boolean(ctx.isSpeechHeld?.()),
  });
  /** Frase del piso donde está el jugador ahora (o el que se indique). */
  const sayFloor = (key, options) => speech.floor(key, logic.current, options);
  /** Pista que solo vale mientras el jugador siga en el piso donde se pidió (y `when`, si lo hay). */
  const hintHere = (key, when = () => true) => { const level = logic.current; return speech.hint(key, { when: () => !destroyed && logic.current === level && when() }); };
  /** Pistas del piso de abajo: solo si el jugador sigue en él cuando le toca hablar a PIX. */
  const onBase = () => !approvedMode && logic.current?.floor === FLOOR.BASE;

  const logic = createClimbLogic({
    onOpenCard: (choice) => ctx.requestApproval(choice, { onRetry: () => retryFromSummit() }),
  });

  // --- Escena ---
  const root = new THREE.Group();
  stage.scene.add(root);
  const mats = {
    side: new THREE.MeshStandardMaterial({ color: 0xd3daee, metalness: 0.4, roughness: 0.4 }),
    top: new THREE.MeshStandardMaterial({ color: 0xf8fbff, metalness: 0.2, roughness: 0.35 }),
    gold: new THREE.MeshStandardMaterial({ color: GOLD, metalness: 0.8, roughness: 0.3 }),
    glow: new THREE.MeshStandardMaterial({ color: 0x19c6e6, emissive: 0x19c6e6, emissiveIntensity: 1.3, transparent: true, opacity: 0.55 }),
    person: new THREE.MeshStandardMaterial({ color: 0xc9b6ff, roughness: 0.6 }),
    cyanSolid: new THREE.MeshStandardMaterial({ color: 0x19c6e6, emissive: 0x19c6e6, emissiveIntensity: 1.6 }),
    doorway: new THREE.MeshBasicMaterial({ color: 0x7ff0ff, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }),
  };
  const kit = createBaseKit(); // bases redondas del diseño (round-base.js)
  const prefetch = createPrefetchCache(); // micro nichos de cada subnicho, pedidos antes de llegar
  const edgeMats = new Map();
  const edgeMat = (color) => {
    if (!edgeMats.has(color)) edgeMats.set(color, new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1 }));
    return edgeMats.get(color);
  };
  const personGeometry = new THREE.CapsuleGeometry(0.22, 0.9, 4, 8);
  for (const name of ['visitante-a', 'visitante-b']) { try { stage.loader.load(name); } catch { /* sin modelos: cápsulas */ } }

  /** @type {Map<object, any>} nivel de la lógica -> lo que se ve de esa plataforma. */
  const visuals = new Map();
  const crowd = [];
  const moving = [];
  let baseLevel = null;
  let portal = null;
  let approvedMode = false;
  const portalDoor = createDoorway(); // el portal "Volver a los puestos" se cruza caminando (D84)
  let lastUnder = null; // en la torre aprobada: la última plataforma pisada

  // --- Plaza: los puestos (el modelo `puesto` con su letrero y su holograma los pone zone-runtime; aquí no se dibuja nada más) ---
  runtime.removeObjects(zoneId); // quita lo que haya en la zona antes de montar los puestos
  runtime.addObjects(zoneId, stallSpecs);
  {
    const approvedStall = ctx.approvedExtras?.()?.stallId;
    if (approvedStall) runtime.setChosen(zoneId, approvedStall);
  }
  const visited = new Set();
  let lastSpot = null;

  // --- Panel de la barra de tandas y formularios (screens/climb.js) ---
  let busy = false;
  let formOpen = false;
  let guideData = null;
  let lastGuide = null;
  let noticeTimer = null;
  const status = document.createElement('div');
  status.setAttribute('role', 'status');
  status.style.cssText = 'position:absolute;top:60px;left:92px;right:120px;padding:3px 8px;border-radius:12px;background:rgba(30,27,58,.82);color:#fff;font:600 12px/1.25 "Space Grotesk","Segoe UI",sans-serif;text-align:center;pointer-events:none;z-index:15;display:none';
  ctx.container.append(status);

  const barWanted = () => logic.state.stage === 'approved' || logic.state.stage === 'tower' && (logic.current?.floor === FLOOR.BASE || logic.current?.floor === FLOOR.SUB);
  function syncPanel() {
    if (!panel) return;
    const form = panel.root.dataset.view !== 'bar';
    panel.root.style.display = (form || barWanted()) ? '' : 'none';
    if (form !== formOpen) { formOpen = form; ctx.setScreenOpen(form); } // un formulario abierto congela el mundo
  }
  const panelData = { level: 'sub', batchIndex: 0, total: 1, busy: false, notice: '', guide: null };
  const panel = ctx.openClimbPanel?.({ ...panelData }, {
    onChangePath: () => changePath(),
    onMore: () => moreOptions(),
    onPrevious: () => previousOptions(),
    onOwn: (level, text) => ownPlatform(level, text),
    onClimbOther: (draft) => { panel.showBar(); climbFromOther(draft); },
    onApproveOther: (draft) => { panel.showBar(); approveOther(draft); },
    onRecommend: (answerId) => recommend(answerId),
    onGuideOptions: () => applyGuide(),
    onClose: () => syncPanel(),
  }) ?? null;
  let observer = null;
  if (panel) {
    panel.root.style.display = 'none';
    if (typeof MutationObserver !== 'undefined') {
      observer = new MutationObserver(syncPanel);
      observer.observe(panel.root, { attributes: true, attributeFilter: ['data-view'] });
    }
  }

  // --- Mazos: dónde está el jugador en cada uno y las plataformas propias ---
  const sigOf = (deck) => (deck ? `${deck.stallId}|${deck.ownMain ?? ''}|${deck.level}|${deck.parentId ?? ''}|${deck.parentOwn ?? ''}` : '');
  const keys = new Map(); // firma del mazo -> deckKey de la aplicación
  const ownAt = new Map(); // firma -> { key, index, text }
  const keyOf = (deck) => keys.get(sigOf(deck)) ?? (deck.level === 'sub' ? 'sub' : deck.parentId ? `micro:${deck.parentId}` : null);

  function updateBar(notice = '') {
    const deck = logic.deckOf();
    if (panel && approvedMode && !deck) panel.update({ busy, notice, guide: guideData, approved: true }); // aprobado desde la cima: sin mazo que mostrar
    else if (panel && deck) {
      const key = keyOf(deck);
      const d = key ? logic.deck(key) : { index: 0, total: 1 };
      panel.update({ level: deck.level, batchIndex: d.index, total: Math.max(1, d.total), busy, notice, guide: guideData, approved: approvedMode });
      clearTimeout(noticeTimer);
      if (notice) noticeTimer = setTimeout(() => { if (!destroyed) panel.update({ notice: '' }); }, NOTICE_MS);
    }
    syncPanel();
  }
  function updateStatus() {
    const info = approvedMode ? { title: logic.tower?.flag ? `${T.statusApproved ?? 'Nicho aprobado'}: ${logic.tower.flag}` : '' } : logic.status();
    status.textContent = info?.title ?? '';
    status.style.display = info?.title && logic.state.stage !== 'plaza' ? '' : 'none';
  }

  // --- Plataformas ---
  function slotSpec(level) {
    const baseTop = tower.base.top; const h = tower.floorHeight;
    if (level.floor === FLOOR.SUB) return { x: tower.base.x + tower.subs.xs[level.slot], z: tower.base.z + tower.subs.z, top: baseTop + h, w: tower.subs.w, d: tower.subs.d };
    if (level.floor === FLOOR.MICRO) {
      const parent = visuals.get(level.parent);
      return { x: (parent?.x ?? tower.base.x) + tower.micros.dx[level.slot], z: tower.base.z + tower.micros.z, top: baseTop + 2 * h, w: tower.micros.w, d: tower.micros.d };
    }
    const parent = visuals.get(level.parent);
    return { x: parent?.x ?? tower.base.x, z: tower.base.z + tower.summit.z, top: baseTop + 3 * h, w: tower.summit.w, d: tower.summit.d };
  }

  function addPeople(vis, count, { speed, height }) {
    const models = ['visitante-a', 'visitante-b'].map((name) => stage.loader.get(name));
    for (let i = 0; i < count; i++) {
      const a = (i / Math.max(1, count)) * Math.PI * 2 + 0.6;
      const x = vis.x + Math.cos(a) * vis.w * 0.32;
      const z = vis.z + Math.sin(a) * vis.d * 0.3 - (vis.w < 8 ? vis.d * 0.08 : 0.8);
      const holder = new THREE.Group();
      const model = models[i % 2];
      let look;
      if (model) look = placeModel(model, height);
      else { look = new THREE.Mesh(personGeometry, mats.person); look.position.y = 0.55; look.scale.setScalar(height / 1.4); }
      look.traverse((n) => { if (n.isMesh) n.castShadow = false; }); // sin sombras propias: son muchos
      holder.add(look);
      holder.position.set(x, vis.top, z);
      vis.group.add(holder);
      // Pasea al azar por toda su plataforma (D83), sin salirse del borde: el área es el disco del piso a 0,7 m del canto.
      const hx = Math.max(0.5, vis.w / 2 - 0.7); const hz = Math.max(0.5, vis.d / 2 - 0.7);
      const area = { x0: vis.x - hx, x1: vis.x + hx, z0: vis.z - hz, z1: vis.z + hz, round: true };
      const walk = createWander({ area, start: { x, z }, seed: seedFrom(`${vis.level.floor}-${vis.level.slot}-${i}-${Math.round(vis.x)}`), pause: 1.2 });
      walk.heading = a;
      const person = { holder, vis, walk, speed, phase: i * 1.3 };
      crowd.push(person); vis.people.push(person);
    }
  }

  function makeTag(vis) {
    const level = vis.level;
    const data = level.data;
    const style = styleOf(data.competition);
    const base = style.label.replace('Competencia', 'Comp.');
    const reading = data.competition === 'unknown' ? base : `${base} · ${countText(level.competitors)}`;
    let kicker = level.floor === FLOOR.SUB ? 'Subnicho' : 'Micro nicho';
    if (data.own) kicker = data.tag ?? 'Tu idea';
    else if (data.recommended) kicker += ` · ${T.stall?.recommended ?? 'Recomendada'}`;
    if (data.filler) return null; // plataforma de relleno: sin cartel
    const tag = canvasSprite(512, 232, 2.7, (g, w, h) => drawTag(g, w, h, { kicker, name: data.name, competition: data.competition, reading, mine: Boolean(data.own) }));
    tag.sprite.position.set(vis.x, vis.top + (level.floor === FLOOR.SUB ? 1.8 : 1.9), vis.z);
    root.add(tag.sprite);
    return tag;
  }

  function createVisual(level, { animate = true } = {}) {
    const spec = slotSpec(level);
    const th = THICKNESS[level.floor] ?? 0.7;
    const vis = { level, group: new THREE.Group(), geometries: [], people: [], tag: null, flag: null, ...spec, thickness: th, box: null, t: 0 };
    const built = kit.build({ x: spec.x, z: spec.z, top: spec.top, w: spec.w, d: spec.d, thickness: th, color: styleOf(level.data.competition).color, summit: level.floor === FLOOR.SUMMIT });
    vis.group.add(built.group);
    vis.built = built; vis.solids = built.solids; vis.box = built.bounds;
    for (const solid of built.solids) stage.addSolid(solid); // las plataformas de la torre no son oclusores ni se desvanecen (E11)
    root.add(vis.group);
    if (level.floor === FLOOR.SUMMIT) addFlag(vis);
    else {
      addPeople(vis, level.competitors, { speed: level.floor === FLOOR.SUB ? 0.6 : 0.35, height: 1.25 });
    }
    vis.tag = level.floor === FLOOR.SUMMIT ? summitTag(vis) : makeTag(vis);
    visuals.set(level, vis);
    if (animate) {
      vis.group.position.y = -3;
      if (vis.tag) vis.tag.sprite.position.y -= 3;
      moving.push({ vis, t: -0.2 - level.slot * 0.12, out: false });
    }
    return vis;
  }

  function summitTag(vis) {
    const label = vis.level.data.label ?? vis.level.data.name;
    const tag = canvasSprite(512, 160, 2.4, (g, w, h) => drawLabel(g, w, h, label, GOLD));
    tag.sprite.position.set(vis.x, vis.top + 3.9, vis.z - 1);
    root.add(tag.sprite);
    return tag;
  }

  function addFlag(vis) {
    const x = vis.x; const z = vis.z - 1; const top = vis.top;
    const poleGeometry = new THREE.CylinderGeometry(0.07, 0.09, 3.2, 12);
    const pole = new THREE.Mesh(poleGeometry, mats.gold);
    pole.position.set(x, top + 1.6, z);
    const knobGeometry = new THREE.SphereGeometry(0.15, 16, 12);
    const knob = new THREE.Mesh(knobGeometry, mats.gold);
    knob.position.set(x, top + 3.25, z);
    const label = vis.level.data.label ?? vis.level.data.name;
    const canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 256;
    drawFlag(canvas.getContext('2d'), 512, 256, label);
    const texture = new THREE.CanvasTexture(canvas);
    texture.userData.floatingText = true; // se oculta durante el momento de luz nueva
    texture.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
    const planeGeometry = new THREE.PlaneGeometry(1.9, 0.95);
    const cloth = new THREE.Mesh(planeGeometry, material);
    cloth.position.set(x + 1, top + 0.7, z);
    vis.group.add(pole, knob, cloth);
    vis.geometries.push(poleGeometry, knobGeometry, planeGeometry);
    vis.flag = { cloth, top, raise: 0, texture, material };
  }

  function disposeVisual(vis) {
    vis.group.removeFromParent();
    for (const g of vis.geometries) g.dispose();
    vis.flag?.texture.dispose(); vis.flag?.material.dispose();
    if (vis.tag) { vis.tag.sprite.removeFromParent(); vis.tag.dispose(); vis.tag = null; }
  }

  function removeVisual(level, { sink = true } = {}) {
    const vis = visuals.get(level);
    if (!vis) return;
    visuals.delete(level);
    for (const solid of vis.solids ?? []) stage.removeSolid(solid);
    for (let i = crowd.length - 1; i >= 0; i--) if (crowd[i].vis === vis) crowd.splice(i, 1);
    if (vis.tag) { vis.tag.sprite.removeFromParent(); vis.tag.dispose(); vis.tag = null; }
    if (sink) moving.push({ vis, t: 0, out: true, from: vis.group.position.y });
    else disposeVisual(vis);
  }

  /** Pone en escena lo que hay en la lógica y quita lo que ya no. Los pisos de arriba suben desde abajo. */
  function syncVisuals({ animate = true } = {}) {
    for (const floor of [FLOOR.SUB, FLOOR.MICRO, FLOOR.SUMMIT]) {
      const wanted = logic.levelsAt(floor);
      for (const level of [...visuals.keys()]) if (level.floor === floor && !wanted.includes(level)) removeVisual(level, { sink: animate });
      for (const level of wanted) if (!visuals.has(level)) createVisual(level, { animate });
    }
    refreshVisibility();
    syncGhosts();
  }

  /** En la torre aprobada: ¿es una de las plataformas del camino aprobado (subnicho y micro nicho)? Quedan destacadas. */
  function onApprovedPath(level) {
    const top = logic.levelsAt(FLOOR.SUMMIT)[0];
    return Boolean(top) && (level === top.parent || level === top.parent?.parent) && level.floor !== FLOOR.BASE;
  }

  /** Las plataformas que ya se vieron del recorrido (tandas guardadas por la aplicación): subnichos del piso y micro nichos del camino. */
  function savedFill(extras) {
    const out = { fill: { subs: null, micros: null }, slots: {} };
    const get = (key, i) => { try { const r = ctx.nicheBatchAt?.(extras.stallId, key, i); return r?.ok && !r.then ? r : null; } catch { return null; } };
    const search = (key, name) => {
      const first = get(key, 0);
      if (!first) return null;
      let found = null;
      for (let i = 0; i < Math.max(1, first.total ?? 1) && i < 8; i++) {
        const r = i ? get(key, i) : first;
        if (!r) continue;
        const arranged = arrangeOptions(r.batch);
        const slot = arranged.findIndex((o) => o && o.name === name);
        if (slot >= 0) return { arranged, slot };
        found ??= { arranged, slot: -1 };
      }
      return found;
    };
    const subs = search('sub', extras.subNiche);
    if (!subs) return out;
    out.fill.subs = subs.arranged;
    if (subs.slot >= 0) {
      out.slots.sub = subs.slot;
      const id = subs.arranged[subs.slot]?.id;
      const micros = id ? search(`micro:${id}`, extras.microNiche) : null;
      if (micros) { out.fill.micros = micros.arranged; if (micros.slot >= 0) out.slots.micro = micros.slot; }
    }
    return out;
  }

  /** Solo se ven los carteles de los pisos de arriba (y el de la cima) y la gente del piso que se pisa y de arriba. */
  function refreshVisibility() {
    const floor = logic.current?.floor ?? FLOOR.BASE;
    for (const vis of visuals.values()) {
      const f = vis.level.floor;
      for (const person of vis.people) person.holder.visible = approvedMode || f >= floor;
      const standing = approvedMode ? lastUnder?.level : logic.current;
      const selected = approvedMode ? onApprovedPath(vis.level) : vis.level === logic.current && f !== FLOOR.BASE;
      const here = vis.level === standing && f !== FLOOR.BASE && f !== FLOOR.SUMMIT; // D85: la plataforma que se pisa
      vis.built?.setSelected(selected); // la plataforma donde se está parado: halo
      if (vis.tag) {
        vis.tag.sprite.visible = approvedMode || f === FLOOR.SUMMIT || f >= floor; // la elegida (y sus vecinas) siguen con su cartel
        const k = here ? TAG_HERE.scale : 1; // pequeño y bajo: no tapa los carteles del piso siguiente
        vis.tag.size ??= [vis.tag.sprite.scale.x, vis.tag.sprite.scale.y];
        vis.tag.sprite.scale.set(vis.tag.size[0] * k, vis.tag.size[1] * k, 1);
        if (f !== FLOOR.SUMMIT) vis.tag.sprite.position.y = vis.top + (here ? TAG_HERE.y : f === FLOOR.SUB ? 1.8 : 1.9) + vis.group.position.y;
      }
    }
  }

  function updateMoving(dt) {
    for (let i = moving.length - 1; i >= 0; i--) {
      const m = moving[i];
      m.t += dt;
      const k = Math.min(1, Math.max(0, m.t / SWAP_SECONDS));
      // La vieja se hunde; la nueva sube y frena al llegar.
      const y = m.out ? m.from - 7 * k * k : -3 * (1 - k) ** 3;
      m.vis.group.position.y = y;
      if (!m.out && m.vis.tag) m.vis.tag.sprite.position.y = m.vis.top + (m.vis.level.floor === FLOOR.SUB ? 1.8 : m.vis.level.floor === FLOOR.MICRO ? 1.9 : 3.9) + y;
      if (k < 1) continue;
      if (m.out) disposeVisual(m.vis);
      moving.splice(i, 1);
    }
  }

  function updateCrowd(dt, time, body) {
    let pushX = 0; let pushZ = 0;
    for (const p of crowd) {
      if (!p.holder.visible) continue;
      const h = p.holder; const vis = p.vis; const b = vis.box;
      const step = stepWander(p.walk, dt, p.speed);
      const moving = Math.hypot(step.x - h.position.x, step.z - h.position.z) > 1e-4;
      h.position.x = step.x; h.position.z = step.z;
      h.rotation.y = Math.atan2(step.dirX, step.dirZ);
      h.position.y = vis.top + (moving ? Math.abs(Math.sin(time * 8 + p.phase)) * 0.06 : 0);
      if (body && b && !ctx.isBusy?.()) { // empuja suave: aparta al personaje sin sacarlo de la plataforma
        const push = crowdPush(body, h.position, b, vis.top, dt);
        pushX += push.dx; pushZ += push.dz;
      }
    }
    // La suma de varios competidores tiene tope: el control del jugador siempre gana (nunca lo dejan quieto).
    const len = Math.hypot(pushX, pushZ); const cap = CROWD_PUSH.MAX_SPEED * dt;
    if (len > cap && len > 0) { pushX *= cap / len; pushZ *= cap / len; }
    if (pushX || pushZ) ctx.nudgePlayer?.(pushX, pushZ);
  }

  function updateFlags(dt, time) {
    for (const vis of visuals.values()) {
      const flag = vis.flag;
      if (!flag) continue;
      if (approvedMode && flag.raise < 1) flag.raise = Math.min(1, flag.raise + dt * 0.5);
      flag.cloth.position.y = flag.top + 0.7 + flag.raise * 2;
      flag.cloth.rotation.y = Math.sin(time * 2.4) * 0.12;
    }
  }

  // --- La torre: entrar, salir y rehacerla ---
  function clearTower() {
    for (const level of [...visuals.keys()]) removeVisual(level, { sink: false });
    for (const m of moving) disposeVisual(m.vis);
    moving.length = 0; crowd.length = 0;
    if (portal) { portal.group.removeFromParent(); portal.dispose(); portal = null; }
    baseLevel = null; lastUnder = null;
  }

  /** Portal "Volver a los puestos": arco blanco con borde dorado y luz cian en el hueco, sobre una base redonda del mismo estilo. */
  function buildPortal(top) {
    const p = tower.portal;
    const group = new THREE.Group();
    group.position.set(p.x, top, p.z);
    group.rotation.y = Math.atan2(tower.base.x - p.x, tower.base.z - p.z); // el hueco mira al piso base
    const geometries = [];
    const add = (geometry, material, x, y, z) => { geometries.push(geometry); const mesh = new THREE.Mesh(geometry, material); mesh.position.set(x, y, z); group.add(mesh); return mesh; };
    add(new THREE.CylinderGeometry(1.3, 1.4, 0.22, 32), mats.side, 0, 0.11, 0);
    add(new THREE.TorusGeometry(1.3, 0.05, 6, 32), mats.gold, 0, 0.22, 0).rotation.x = Math.PI / 2;
    add(new THREE.TorusGeometry(1.05, 0.035, 6, 32), mats.cyanSolid, 0, 0.23, 0).rotation.x = Math.PI / 2;
    const bottom = 0.22; const half = 0.95; const rise = 1.05;
    for (const side of [-1, 1]) {
      add(new THREE.CylinderGeometry(0.14, 0.16, rise, 14), mats.side, side * half, bottom + rise / 2, 0);
      add(new THREE.BoxGeometry(0.34, 0.14, 0.34), mats.gold, side * half, bottom + 0.07, 0); // pie dorado
    }
    add(new THREE.TorusGeometry(half, 0.14, 10, 36, Math.PI), mats.side, 0, bottom + rise, 0);
    add(new THREE.TorusGeometry(half - 0.15, 0.04, 6, 36, Math.PI), mats.gold, 0, bottom + rise, 0); // borde dorado interior
    add(new THREE.TorusGeometry(half + 0.14, 0.035, 6, 36, Math.PI), mats.gold, 0, bottom + rise, 0); // y exterior
    for (const side of [-1, 1]) add(new THREE.BoxGeometry(0.05, rise, 0.05), mats.gold, side * (half - 0.15), bottom + rise / 2, 0);
    add(new THREE.BoxGeometry(0.3, 0.18, 0.3), mats.gold, 0, bottom + rise + half + 0.02, 0); // remache de la clave del arco
    // Luz cian en el hueco (puerta de vuelta).
    const shape = new THREE.Shape();
    const inner = half - 0.15;
    shape.moveTo(-inner, 0); shape.lineTo(inner, 0); shape.lineTo(inner, rise); shape.absarc(0, rise, inner, 0, Math.PI, false); shape.lineTo(-inner, 0);
    const doorway = add(new THREE.ShapeGeometry(shape, 24), mats.doorway, 0, bottom, 0);
    const label = canvasSprite(512, 128, 2.4, (g, w, h) => drawLabel(g, w, h, T.actions?.portal ?? 'Volver a los puestos'));
    label.sprite.position.set(p.x, top + 3.1, p.z);
    root.add(group, label.sprite);
    return { group, doorway, dispose() { for (const g of geometries) g.dispose(); label.sprite.removeFromParent(); label.dispose(); } };
  }

  function buildBase() {
    baseLevel = logic.current;
    const info = logic.baseOf();
    const rect = tower.base;
    const vis = { level: baseLevel, group: new THREE.Group(), geometries: [], people: [], tag: null, flag: null, x: rect.x, z: rect.z, w: rect.w, d: rect.d, top: rect.top, thickness: 0.8,
      box: { minX: rect.x - rect.w / 2, maxX: rect.x + rect.w / 2, minZ: rect.z - rect.d / 2, maxZ: rect.z + rect.d / 2, minY: rect.top - 0.8, maxY: rect.top }, fixed: true };
    const overlay = kit.overlay({ x: rect.x, z: rect.z, top: rect.top, w: rect.w, d: rect.d, color: styleOf(info.competition).color }); // franja y aro de su competencia
    vis.group.add(overlay.group);
    root.add(vis.group);
    visuals.set(baseLevel, vis); // el piso base lo pone el mundo (layout.nicheTower.base): aquí no se añade caja
    addPeople(vis, info.competitors, { speed: 1.3, height: 1.6 });
    portal = buildPortal(rect.top);
    return vis;
  }

  /** Sube a la torre de un puesto (o a la torre aprobada si ese puesto es el aprobado). */
  function climb(id, ownMain) {
    const extras = ctx.approvedExtras?.();
    const sameApproved = extras && extras.stallId === id && (id !== 'other' || extras.mainNiche === ownMain);
    const saved = sameApproved ? savedFill(extras) : null;
    const base = sameApproved ? logic.restoreApproved(extras, saved.slots, saved.fill) : null;
    if (!base && !logic.enterTower({ stallId: id, ownMain })) return false;
    visited.add(id);
    clearTower();
    approvedMode = logic.state.stage === 'approved';
    buildBase();
    if (approvedMode) { syncVisuals({ animate: false }); lastUnder = visuals.get(baseLevel); }
    ctx.placePlayer(tower.entry, { yaw: tower.entry.yaw ?? 0 });
    portalDoor.reset();
    ctx.setFullJump?.(CLIMB_TUNING.oneTapFullJump);
    shown = null; idle = 0; jumped = false;
    updateStatus(); refreshVisibility();
    if (approvedMode) { guideToPortal(); updateBar(); return true; } // la frase de aprobación la dice solo la vista (zone-view), tras el momento de luz
    sayFloor('niche.climb.base', { then: [{ key: 'niche.climb.edges', when: onBase }] });
    ensureOptions(); updateBar();
    return true;
  }

  function climbFromOther(draft) {
    lastSpot = stallSpecs.find((s) => s.id === 'other') ?? null;
    climb('other', draft?.mainNiche);
  }

  /** Rehace la torre como aprobada, con la bandera subiendo (cuando la aplicación avisa de la elección). */
  function rebuildApproved() {
    const extras = ctx.approvedExtras?.();
    // La torre se queda tal cual (todas sus plataformas, para bajar con seguridad); solo se marca el camino aprobado.
    if (!extras) return;
    if (!logic.approveInPlace(extras)) { // el jugador no estaba en la cima: se rehace con lo guardado
      const saved = savedFill(extras);
      if (!logic.restoreApproved(extras, saved.slots, saved.fill)) return;
      clearTower(); buildBase(); syncVisuals({ animate: false });
    }
    approvedMode = true;
    const summit = logic.levelsAt(FLOOR.SUMMIT)[0];
    lastUnder = visuals.get(summit) ?? null;
    refreshVisibility();
    guideToPortal();
    updateStatus(); updateBar();
  }

  /** Con la torre aprobada, el haz de luz guía a la puerta "Volver a los puestos". */
  function guideToPortal() {
    const p = tower.portal;
    if (p) ctx.setGuidePoint?.({ x: p.x, y: tower.base.top, z: p.z });
  }

  /**
   * En la torre aprobada: "Probar otro camino". Rehace la torre del mismo puesto para escalar de nuevo; lo aprobado no se toca
   * hasta que el jugador apruebe otra cima (entonces sigue la regla de cambio, FR-011 y FR-020d).
   */
  function changePath() {
    if (!approvedMode) return;
    const t = logic.tower;
    const id = t?.stallId;
    if (!id) return;
    const entered = logic.enterTower({ stallId: id, ownMain: id === 'other' ? t.base?.name : undefined });
    if (!entered) return;
    clearTower();
    approvedMode = false;
    buildBase();
    ctx.placePlayer(tower.entry, { yaw: tower.entry.yaw ?? 0 });
    portalDoor.reset();
    shown = null; idle = 0; jumped = false;
    updateStatus(); refreshVisibility();
    ensureOptions(); updateBar();
  }

  function leaveToPlaza() {
    const wasApproved = approvedMode;
    portalDoor.reset();
    ctx.setGuidePoint?.(null);
    logic.leaveTower();
    clearTower();
    approvedMode = false;
    ctx.setFullJump?.(false);
    status.style.display = 'none';
    syncPanel();
    const spot = lastSpot ?? { x: zoneRect.x, z: zoneRect.z };
    const z = Math.min(spot.z + 2.2, zoneRect.z + zoneRect.d / 2 - 1.2);
    ctx.placePlayer({ x: spot.x, y: zoneRect.top, z }, { yaw: 0 });
    shown = null;
    if (wasApproved) { try { ctx.onApprovedReturn?.(); } catch { /* la guía es opcional */ } } // el haz pasa al puente de la zona siguiente
  }

  function retryFromSummit() {
    const vis = visuals.get(logic.current);
    if (vis) placeOn(vis);
  }

  function placeOn(vis) {
    const z = vis.level.floor === FLOOR.BASE ? vis.z + vis.d / 2 - 2 : vis.z + vis.d / 2 - 0.9; // en su mitad delantera
    ctx.placePlayer({ x: vis.x, y: vis.top, z }, { yaw: 0 });
    shown = null; jumped = false; portalDoor.reset();
  }

  // --- Opciones de los pisos: tandas de la aplicación ---
  let token = 0;
  let pendingSig = null;

  function setBusy(value) { busy = value; if (panel) panel.update({ busy: value }); syncGhosts(); }

  // --- Plataformas en espera: luz sobre donde saldrán las opciones mientras llegan (en vez de nada) ---
  let ghosts = null;
  function ghostSpecs() {
    const cur = logic.current;
    if (!cur || approvedMode || logic.state.stage !== 'tower') return null;
    if (cur.floor === FLOOR.BASE && !logic.levelsAt(FLOOR.SUB).length) return [0, 1, 2].map((i) => ({ x: tower.base.x + tower.subs.xs[i], z: tower.base.z + tower.subs.z, top: tower.base.top + tower.floorHeight, r: tower.subs.w * 0.5 }));
    if (cur.floor === FLOOR.SUB && !logic.levelsAt(FLOOR.MICRO).length) {
      const px = visuals.get(cur)?.x ?? tower.base.x;
      return [0, 1, 2].map((i) => ({ x: px + tower.micros.dx[i], z: tower.base.z + tower.micros.z, top: tower.base.top + 2 * tower.floorHeight, r: tower.micros.w * 0.5 }));
    }
    return null;
  }
  function syncGhosts() {
    const specs = busy ? ghostSpecs() : null;
    if (!specs && !ghosts) return;
    if (!ghosts) {
      const ringGeometry = new THREE.TorusGeometry(1, 0.05, 6, 40);
      const discGeometry = new THREE.CircleGeometry(1, 36);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0x7ff0ff, transparent: true, opacity: 0.8, depthWrite: false });
      const discMat = new THREE.MeshBasicMaterial({ color: 0x19c6e6, transparent: true, opacity: 0.25, depthWrite: false });
      const items = [0, 1, 2].map(() => {
        const group = new THREE.Group();
        const ring = new THREE.Mesh(ringGeometry, ringMat); ring.rotation.x = Math.PI / 2;
        const disc = new THREE.Mesh(discGeometry, discMat); disc.rotation.x = -Math.PI / 2;
        group.add(ring, disc); group.visible = false; root.add(group);
        return group;
      });
      const label = canvasSprite(512, 128, 3.6, (g, w, h) => drawLabel(g, w, h, T.notices?.preparing ?? 'PIX está preparando opciones…'));
      label.sprite.visible = false; root.add(label.sprite);
      ghosts = { items, label, ringMat, discMat, dispose() { ringGeometry.dispose(); discGeometry.dispose(); ringMat.dispose(); discMat.dispose(); for (const g of items) g.removeFromParent(); label.sprite.removeFromParent(); label.dispose(); } };
    }
    ghosts.items.forEach((group, i) => {
      const spec = specs?.[i];
      group.visible = Boolean(spec);
      if (spec) { group.position.set(spec.x, spec.top + 0.05, spec.z); group.scale.set(spec.r, 1, spec.r); }
    });
    ghosts.label.sprite.visible = Boolean(specs);
    if (specs) ghosts.label.sprite.position.set(specs[1].x, specs[1].top + 2.1, specs[1].z);
  }
  function updateGhosts(time) {
    if (!ghosts || !ghosts.label.sprite.visible) return;
    const k = 0.5 + 0.5 * Math.sin(time * 4);
    ghosts.ringMat.opacity = 0.45 + 0.45 * k; ghosts.discMat.opacity = 0.12 + 0.2 * k;
    ghosts.items.forEach((g, i) => { g.position.y += (Math.sin(time * 3 + i) * 0.003); });
  }
  function disposeGhosts() { ghosts?.dispose(); ghosts = null; }

  /** En cuanto hay subnichos, se piden ya los micro nichos de cada uno (en paralelo): al aterrizar suelen estar listos. */
  function prefetchMicros() {
    if (logic.state.stage !== 'tower') return;
    for (const level of logic.levelsAt(FLOOR.SUB)) {
      if (level.data.own) continue; // el subnivel propio se pide al pisarlo (la aplicación lo registra entonces)
      const deck = logic.deckOf(level);
      if (deck) prefetch.ensure(sigOf(deck), () => ctx.requestNicheBatch(deck));
    }
  }

  /** Pide el mazo del piso en que se está (si ese piso aún no tiene plataformas de arriba). */
  function ensureOptions() {
    const deck = logic.deckOf();
    if (!deck || logic.state.stage !== 'tower') return;
    const floor = deck.level === 'sub' ? FLOOR.SUB : FLOOR.MICRO;
    if (logic.levelsAt(floor).length || pendingSig === sigOf(deck)) return;
    loadDeck(deck);
  }

  async function loadDeck(deck, { fresh = false, notice = '' } = {}) {
    const sig = sigOf(deck);
    const mine = ++token;
    pendingSig = sig;
    setBusy(true);
    const timer = setTimeout(() => hintHere('niche.climb.waiting', () => busy && onBase()), 1200);
    let result;
    const early = fresh ? null : prefetch.take(sig); // lo pedido de antemano, si lo hay
    try {
      result = early ? await early : await ctx.requestNicheBatch(deck, fresh ? { fresh: true } : undefined);
      if (early && result?.reason === 'cancelled') result = await ctx.requestNicheBatch(deck);
    } catch { result = { ok: false, reason: 'failed', canOwn: true }; }
    clearTimeout(timer);
    if (destroyed || mine !== token) return;
    pendingSig = null;
    setBusy(false);
    if (sigOf(logic.deckOf()) !== sig) { updateBar(); return; } // el jugador ya está en otro piso: la aplicación guardó la tanda
    await applyResult(deck, sig, result, notice);
  }

  async function applyResult(deck, sig, result, notice) {
    if (result?.ok) {
      if (result.deckKey) keys.set(sig, result.deckKey);
      const key = keys.get(sig);
      guideData = result.guide ? makeGuide(deck, result.guide) : null;
      if (result.exhausted && !result.batch) {
        if (key) logic.setDeck(key, { index: Math.max(0, (result.total ?? 5) - 1), total: result.total ?? 5, exhausted: true });
        hintHere('niche.climb.allSeen');
        await reviewAt(deck, sig, 0, T.notices?.wrapped ?? '');
        return;
      }
      if (key) logic.setDeck(key, { index: result.batchIndex ?? 0, total: result.total ?? 1, exhausted: Boolean(result.exhausted) });
      showBatch(deck, sig, result.batch ?? [], notice);
      return;
    }
    if (result?.reason === 'cancelled') return;
    // Sin opciones (sin IA, modo guía o error): quedan "Escribir la mía" y, si lo hay, el modo guía. PIX lo explica fuera de aquí.
    guideData = result?.guide ? makeGuide(deck, result.guide) : null;
    showBatch(deck, sig, [], '');
  }

  function showBatch(deck, sig, batch, notice = '') {
    const floor = deck.level === 'sub' ? FLOOR.SUB : FLOOR.MICRO;
    const key = keys.get(sig);
    const own = ownAt.get(sig);
    const list = Array.isArray(batch) ? batch.filter(Boolean).slice(0, 3) : [];
    const arranged = own && own.key === key && own.index === (key ? logic.deck(key).index : 0) ? withOwnOption(list, own.text, ownTagOf(own), own.refined) : arrangeOptions(list);
    logic.setOptions(floor, arranged);
    syncVisuals();
    updateBar(notice);
    if (deck.level === 'sub') prefetchMicros();
    if (list.length) hintHere('niche.climb.options', onBase); // la pista de "otras opciones" se dice una vez por zona, tras ver las primeras
  }

  async function reviewAt(deck, sig, index, notice) {
    const key = keys.get(sig) ?? keyOf(deck);
    if (!key) return;
    let result;
    try { result = await ctx.nicheBatchAt(deck.stallId, key, index); } catch { result = { ok: false }; }
    if (destroyed || !result?.ok) { updateBar(); return; }
    const state = logic.deck(key);
    logic.setDeck(key, { index: result.batchIndex ?? index, total: result.total ?? state.total, exhausted: state.exhausted });
    showBatch(deck, sig, result.batch, notice);
  }

  function moreOptions() {
    const deck = logic.deckOf();
    if (!deck || busy || logic.state.stage !== 'tower') return;
    const sig = sigOf(deck);
    const key = keys.get(sig);
    if (!key) { loadDeck(deck); return; }
    const plan = logic.planMore(key);
    if (plan.kind === 'review') { if (plan.wrapped) hintHere('niche.climb.allSeen'); reviewAt(deck, sig, plan.index, plan.notice); } else loadDeck(deck, { fresh: true, notice: plan.notice });
  }

  function previousOptions() {
    const deck = logic.deckOf();
    if (!deck || busy) return;
    const key = keys.get(sigOf(deck));
    const plan = key ? logic.planPrevious(key) : null;
    if (plan) reviewAt(deck, sigOf(deck), plan.index, plan.notice);
  }

  const ownTagOf = (own) => (own?.refined ? (T.own.tagFromIdea ?? T.own.tag) : T.own.tag);

  /**
   * "Escribir la mía": la plataforma del centro es del jugador; las otras dos se quedan. Vive en el juego hasta aprobar.
   * D86: sale enseguida con lo que escribió; la IA lo convierte en un subnicho (o micro nicho) bien formado y, si llega a
   * tiempo y el jugador sigue en ese piso, la plataforma pasa a mostrar esa versión. Sin IA o si falla, se queda su texto.
   */
  function ownPlatform(level, text) {
    const deck = logic.deckOf();
    if (!deck || deck.level !== level) return { ok: false, reason: 'failed' };
    const checked = checkOwnText(text, level === 'micro' ? T.own.microMax : T.own.subMax, T.own.min);
    if (!checked.ok) return { ok: false, reason: checked.reason };
    const floor = level === 'sub' ? FLOOR.SUB : FLOOR.MICRO;
    const shownNow = [null, null, null];
    for (const lv of logic.levelsAt(floor)) shownNow[lv.slot] = lv.data;
    const sig = sigOf(deck);
    const key = keys.get(sig);
    const entry = { key, index: key ? logic.deck(key).index : 0, text: checked.text, refined: null };
    ownAt.set(sig, entry);
    logic.setOptions(floor, withOwnOption(shownNow, checked.text));
    syncVisuals();
    updateBar();
    speech.hint('niche.climb.own');
    refineOwn(deck, sig, entry, floor);
    return { ok: true };
  }

  async function refineOwn(deck, sig, entry, floor) {
    if (typeof ctx.refineOwnOption !== 'function') return;
    let result;
    try { result = await ctx.refineOwnOption(deck, entry.text); } catch { return; }
    if (destroyed || !result?.ok || !result.item) return;
    // Vale solo si el jugador sigue en el mismo piso, con ese mismo texto propio y sin haber cambiado de tanda.
    if (ownAt.get(sig) !== entry || sigOf(logic.deckOf() ?? {}) !== sig || logic.state.stage !== 'tower') return;
    entry.refined = result.item;
    const shownNow = [null, null, null];
    for (const lv of logic.levelsAt(floor)) shownNow[lv.slot] = lv.data;
    if (!shownNow[1]?.own) return; // la plataforma propia ya no está (otra tanda)
    logic.setOptions(floor, withOwnOption(shownNow, entry.text, ownTagOf(entry), entry.refined));
    syncVisuals();
    updateBar();
  }

  function makeGuide(deck, guide) {
    const bridge = ctx.guideBridge?.({ guide, deck });
    if (!bridge) return null;
    return {
      guideFlow: {
        getGuidePrompt: (id) => bridge.getGuidePrompt(id),
        async submitGuideAnswer(id, raw) {
          const result = await bridge.submitGuideAnswer(id, raw);
          if (result?.ok) lastGuide = { deck, result };
          return result;
        },
      },
    };
  }

  /** Lo pegado del modo guía ya se guardó en el mazo: se enseña la primera tanda nueva. */
  function applyGuide() {
    const pending = lastGuide; lastGuide = null;
    if (!pending) { updateBar(); return; }
    const sig = sigOf(pending.deck);
    if (sigOf(logic.deckOf()) !== sig) return;
    const r = pending.result;
    if (r.deckKey) keys.set(sig, r.deckKey);
    const key = keys.get(sig);
    if (key) logic.setDeck(key, { index: r.batchIndex ?? 0, total: r.total ?? 1, exhausted: Boolean(r.exhausted) });
    showBatch(pending.deck, sig, r.batch ?? r.options ?? [], '');
  }

  // --- "Otro" y "No sé, recomiéndame" ---
  function approveOther(draft) {
    if (!draft?.mainNiche || !draft.subNiche || !draft.microNiche) return;
    speech.hint('niche.publicLabel');
    ctx.requestApproval({ type: 'own', mainNiche: draft.mainNiche, subNiche: draft.subNiche, microNiche: draft.microNiche, ...(draft.publicLabel ? { publicLabel: draft.publicLabel } : {}) });
  }

  async function recommend(answerId) {
    let result;
    try { result = await ctx.recommendStall({ answer: answerId, visitedStallIds: [...visited] }); } catch { result = { ok: false, reason: 'failed' }; }
    if (destroyed) return { ok: false };
    if (!result?.ok) return { ok: false, reason: result?.reason ?? 'failed' };
    runtime.markRecommended(zoneId, result.stallId); // la estrella; no sube ni aprueba por el jugador
    const name = stallName(result.stallId);
    speech.hint('incomeSource.recommended');
    return { ok: true, name, reason: result.fromAi ? result.reason : '', stallId: result.stallId };
  }

  // --- Cuadro a cuadro ---
  let jumped = false;
  let shown;
  let idle = 0;
  const showAction = (label) => { if (label !== shown) { shown = label; ctx.setAction?.(label); } };

  function platformUnder(body) {
    for (const vis of visuals.values()) {
      const b = vis.box;
      if (Math.abs(body.y - vis.top) < 0.06 && body.x > b.minX - 0.3 && body.x < b.maxX + 0.3 && body.z > b.minZ - 0.3 && body.z < b.maxZ + 0.3) return vis;
    }
    return null;
  }

  /** Lo que pasó al pisar otra plataforma. */
  function arrived(result) {
    const floor = result.level.floor;
    idle = 0;
    if (floor === FLOOR.SUB) sayFloor('niche.climb.sub');
    else if (floor === FLOOR.MICRO) sayFloor('niche.climb.micro');
    else if (floor === FLOOR.SUMMIT) sayFloor('niche.climb.summit');
    afterMove();
  }

  function afterMove() {
    syncVisuals();
    ensureOptions();
    updateStatus();
    updateBar();
  }

  function onFrame({ dt, time, body, actionPressed }) {
    speech.tick(dt, { floorId: logic.state.stage === 'plaza' ? null : (approvedMode ? 'approved' : logic.current), grounded: body.onGround });
    if (logic.state.stage === 'plaza') return;
    status.style.visibility = ctx.isBusy?.() ? 'hidden' : ''; // con una tarjeta o presentación encima, no tapa
    ctx.setFullJump?.(CLIMB_TUNING.oneTapFullJump); // un toque da el salto completo en la torre (D81)
    updateMoving(dt); updateCrowd(dt, time, body); updateFlags(dt, time);
    kit.tick(time); updateGhosts(time);
    if (portal) mats.doorway.opacity = 0.6 + 0.2 * Math.sin(time * 3);
    if (!body.onGround && body.vy > 4) jumped = true;

    let under = null;
    if (body.onGround) {
      under = platformUnder(body);
      if (approvedMode) { if (under && under !== lastUnder) { lastUnder = under; refreshVisibility(); } }
      else if (under && under.level !== logic.current) {
        const result = logic.land(under.level.floor, under.level.slot);
        if (result.ok) arrived(result);
      }
      if (!under || under.level === (approvedMode ? lastUnder?.level : logic.current)) jumped = false;
    }

    // Caídas: las resuelve el juego antes del límite del mundo; sin chispas ni ayuda (D80).
    const here = approvedMode ? lastUnder : visuals.get(logic.current);
    if (here && fallDetected(body.y, here.top)) {
      if (approvedMode) placeOn(here);
      else {
        const fall = logic.fall({ jumped });
        if (fall) {
          const target = visuals.get(fall.level) ?? visuals.get(baseLevel);
          if (target) placeOn(target);
          if (fall.kind === 'below') sayFloor('niche.climb.down');
          afterMove();
        }
      }
      return;
    }

    // Botón de acción: portal, bandera o bajar un piso.
    const current = approvedMode ? lastUnder?.level : logic.current;
    const p = tower.portal;
    if (portalDoor.update(current?.floor === FLOOR.BASE && insideDoorway(body, p, tower.base.top))) { leaveToPlaza(); return; }
    const summit = !approvedMode && current?.floor === FLOOR.SUMMIT ? visuals.get(current) : null;
    const nearFlag = Boolean(summit) && Math.hypot(body.x - summit.x, body.z - (summit.z - 1)) < 2.2;
    let label = null;
    if (nearFlag) label = T.actions?.flag ?? 'Izar mi bandera';
    else if (current && current.floor > FLOOR.BASE) label = T.actions?.down ?? 'Bajar un piso';
    showAction(label);
    if (actionPressed && label) {
      if (approvedMode) {
        const parent = visuals.get(current.parent);
        if (parent) { placeOn(parent); lastUnder = parent; }
      } else {
        const result = logic.pressAction({ nearFlag });
        if (result.type === 'down' && result.level) {
          const vis = visuals.get(result.level);
          if (vis) placeOn(vis);
          sayFloor('niche.climb.down');
          afterMove();
        }
      }
    }

    // Un rato quieto en un piso de elegir sin pedir nada: PIX recuerda las otras opciones (una vez por zona).
    if (!approvedMode && body.onGround && barWanted()) { idle += dt; if (idle > IDLE_HINT_SECONDS) { idle = -1e9; hintHere('niche.climb.options', onBase); } }
  }

  return {
    onAction(info) {
      if (formOpen || !panel) return;
      if (info.kind === 'stall') {
        lastSpot = info.spec;
        climb(info.spec.stallId ?? info.id);
      } else if (info.kind === 'other') { lastSpot = info.spec; panel.root.style.display = ''; panel.showOther(); }
      else if (info.kind === 'recommend') { lastSpot = info.spec; panel.root.style.display = ''; panel.showRecommend(); }
    },
    onFocus({ id, kind }) {
      if (kind === 'stall') visited.add(id); // los puestos que se acercan cuentan como visitados (para recomendar)
    },
    onCommand(name, data) {
      if (name === 'setChosen' && data?.zoneId === zoneId && logic.state.stage !== 'plaza') rebuildApproved();
    },
    onFrame,
    onFall(body) {
      // Red de seguridad (el juego detecta la caída antes): se vuelve a la plataforma que se pisaba.
      const vis = approvedMode ? lastUnder : visuals.get(logic.current) ?? visuals.get(baseLevel);
      if (!vis || logic.state.stage === 'plaza') return null;
      return { x: vis.x, y: vis.top, z: vis.level.floor === FLOOR.BASE ? vis.z + vis.d / 2 - 2 : vis.z + vis.d / 2 - 0.9, yaw: 0 };
    },
    destroy() {
      destroyed = true;
      speech.clear();
      token++;
      clearTimeout(noticeTimer);
      observer?.disconnect();
      panel?.close();
      status.remove();
      clearTower();
      for (const m of edgeMats.values()) m.dispose();
      kit.dispose(); prefetch.clear(); disposeGhosts();
      for (const m of Object.values(mats)) m.dispose();
      personGeometry.dispose();
      root.removeFromParent();
      ctx.setFullJump?.(false);
    },
  };
}

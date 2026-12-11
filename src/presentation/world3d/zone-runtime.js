// Objetos con acción de las zonas del mundo 3D (T023, spec 006/US2, FR-014, FR-018; D47).
// Coloca los objetos de cada zona (máquinas, terminal "Otra", punto de recomendación), muestra el botón
// de acción con el nombre de lo que hace, deja que PIX explique al acercarse, pone la columna de luz
// en la zona en curso y ejecuta las órdenes del mundo (puentes, sectores, estrella, elección).
// No conoce la aplicación ni el dominio: avisa con callbacks y recibe órdenes con applyCommand().
// Nunca aprueba nada (006/FR-015): solo pide abrir la ficha.
// Generalizado en 007: los objetos de cada zona los declara el contenido (layout.zoneObjects): `kind`, `model` o
// `shape` (forma simple), posición, `reach` (radio de alcance), y `name`, `short` y `action` propios; `optional: true`
// si su modelo no debe retener la pantalla de carga. Se pueden añadir y quitar objetos en marcha (addObjects/removeObjects).

import { THREE } from './three.js';
import { placeModel, dropStrayParts } from './assets.js';
import { buildStall, buildModelSign, buildHologram, MODEL_STALL } from './stall-model.js';
import { buildBigSign, setSignTarget, fadeNearCamera } from './big-sign.js';
import { buildBalance } from './time-models.js';
import { buildGoalPedestal, buildDetector, fitGoalModel, buildGoalModelFx, GOAL_MODEL_FIT } from './goal-models.js';
import { stallVariantFromSearch, applyStallVariant } from './stall-variant.js';
import { zoneAt, annexAt, nearestObject, actionLabel, focusLine, solidBoxes, ringRadius } from './zone-math.js';

const GOLD = 0xd9b25a;
const CYAN = 0x19c6e6;
const BEAM = 0x6fe8ff;
const GREY = 0x9aa3c2;
const VIOLET = 0x7b5cff;

/** Giro que lleva el frente de cada modelo hacia +z. Se ajusta al ver cada modelo (como en decor.js). */
const FRONT = { maquina: -Math.PI / 2, terminal: 0, puesto: -Math.PI / 2 }; // puesto: su mostrador mira a +x en el modelo; maquina: su pantalla mira a +x en el modelo (revisado en pantalla); terminal: es redonda

const glow = (color, intensity = 1.2) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, metalness: 0.3, roughness: 0.35 });

/** Cartel con un texto, dibujado en un lienzo (texto plano, sin HTML). */
function labelSprite(text, { width = 2.6 } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 128;
  const g = canvas.getContext('2d');
  g.fillStyle = 'rgba(30,27,58,0.82)';
  g.beginPath(); g.roundRect?.(4, 4, 504, 120, 22); if (!g.roundRect) g.rect(4, 4, 504, 120); g.fill();
  g.strokeStyle = 'rgba(25,198,230,0.9)'; g.lineWidth = 4; g.stroke();
  g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  // Dos líneas como mucho: se parte el texto por palabras.
  g.font = '700 34px "Space Grotesk", "Segoe UI", sans-serif';
  const words = String(text).split(' '); const lines = [''];
  for (const word of words) {
    const test = `${lines.at(-1)} ${word}`.trim();
    if (g.measureText(test).width > 460 && lines.at(-1)) lines.push(word); else lines[lines.length - 1] = test;
  }
  const shown = lines.slice(0, 2);
  if (lines.length > 2) shown[1] = `${shown[1]}…`;
  shown.forEach((line, i) => g.fillText(line, 256, 64 + (i - (shown.length - 1) / 2) * 40));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
  sprite.scale.set(width, width / 4, 1);
  return fadeNearCamera(sprite, width);
}

/** Estrella de cinco puntas, para marcar la opción recomendada. */
function starMesh() {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 0.32 : 0.14; const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r); else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  shape.closePath();
  const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: false }), glow(GOLD, 1.6));
  mesh.visible = false;
  return mesh;
}

/**
 * @param {object} deps
 * @param {THREE.Scene} deps.scene
 * @param {ReturnType<import('./assets.js').createAssetLoader>} deps.loader
 * @param {typeof import('../../content/world-1/layout.js').WORLD_1_LAYOUT} deps.layout
 * @param {object[]} deps.boxes Cajas de choque del mundo: se añaden las de los objetos sólidos.
 * @param {{ setAction: (text: string | null) => void }} deps.controls
 * @param {{ openBridge: (zoneId: string) => void, lightZone: (zoneId: string) => void }} deps.world
 * @param {Record<string, object>} deps.content Contenido de cada zona por id (p. ej. INCOME_ZONE).
 * @param {object} deps.texts Textos comunes (content/es.js).
 * @param {(object: THREE.Object3D) => void} [deps.addFadeable] Lo que se aclara si tapa a la cámara.
 * @param {object} [deps.callbacks]
 * @param {(zoneId: string) => void} [deps.callbacks.onZoneEntered] El personaje entró en una zona.
 * @param {(info: { zoneId: string, id: string, kind: string, text: string }) => void} [deps.callbacks.onFocus] PIX explica el objeto que tiene a su alcance.
 * @param {(info: { zoneId: string, id: string, kind: string, spec: object }) => void} [deps.callbacks.onAction] Se pulsó el botón de acción.
 */
export function createZoneRuntime({ scene, loader, layout, boxes, controls, world, content, texts, addFadeable = () => {}, callbacks = {} }) {
  const root = new THREE.Group();
  scene.add(root);
  const stallVariant = stallVariantFromSearch(typeof location === 'undefined' ? '' : location.search);
  const mats = { off: glow(GREY, 0.25), on: glow(CYAN, 1.4), chosen: glow(GOLD, 1.6) };

  /** @type {{ zoneId: string, spec: object, top: number, holder: THREE.Group, ring: THREE.Mesh, star: THREE.Mesh, state: string, placeholder: THREE.Object3D | null }[]} */
  const objects = [];
  const zoneRects = new Map(layout.zones.map((z) => [z.id, z]));

  /** Cuerpo provisional (o definitivo, si no hay modelo) de un objeto declarado por el contenido. */
  function shapeOf(spec) {
    if (spec.kind === 'recommend' || spec.shape === 'pedestal') {
      // Sin modelo: un pedestal con una luz, que PIX marca con la estrella.
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.9, 24), new THREE.MeshStandardMaterial({ color: 0xf8fbff, metalness: 0.3, roughness: 0.35 }));
      base.position.y = 0.45; base.castShadow = true;
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 14), glow(VIOLET, 1.4));
      orb.position.y = 1.15;
      const group = new THREE.Group();
      group.add(base, orb);
      return group;
    }
    if (spec.shape === 'none') return new THREE.Group(); // lo dibuja otro (p. ej. los balcones de la zona 4)
    if (spec.shape === 'scale') return buildBalance(); // balanza de platos de la zona 4 (por código)
    if (spec.shape === 'goalPedestal' || spec.shape === 'goalPedestalGold') return buildGoalPedestal(spec); // pedestales de metas de la zona 5
    if (spec.shape === 'detector') return buildDetector(); // arco detector de la zona 5
    const color = typeof spec.color === 'number' ? spec.color : 0xd3daee;
    const round = spec.shape === 'sphere' || spec.shape === 'orb';
    const material = round ? glow(color, 1.2) : new THREE.MeshStandardMaterial({ color });
    const geometry = spec.shape === 'cylinder' ? new THREE.CylinderGeometry(0.5, 0.5, spec.height, 20)
      : round ? new THREE.SphereGeometry(spec.height / 2, 20, 14)
        : new THREE.BoxGeometry(spec.width ?? 1.1, spec.height, spec.depth ?? 0.8);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.y = spec.height / 2;
    return mesh;
  }

  /** Nombre del cartel: el que declara el objeto (zonas con juego propio) o el de la zona 1. */
  function nameOf(zoneId, spec) {
    if (typeof spec.label === 'string') return spec.label; // letrero corto (los puestos de la zona 2); el nombre oficial lo dice PIX al acercarse
    if (typeof spec.name === 'string') return spec.name;
    const zone = content[zoneId];
    if (spec.kind === 'option') return zone?.options?.find((o) => o.id === spec.id)?.name;
    if (spec.kind === 'other') return zone?.other?.name;
    if (spec.kind === 'recommend') return zone?.recommend?.name;
    return undefined;
  }

  /** Crea un objeto de la zona (007: los declara el contenido y, en el juego, también las propuestas). */
  function createObject(zoneId, rawSpec) {
    const spec = applyStallVariant(rawSpec, stallVariant); // ?puesto=codigo|modelo (solo cambia los puestos de nicho)
    const zone = zoneRects.get(zoneId);
    if (!zone) return null;
    if (typeof spec.name !== 'string' && !content[zoneId]) return null; // sin nombre ni contenido de zona: no se coloca
    const entry = { x: zone.x, z: zone.z + zone.d / 2 };
    const holder = new THREE.Group();
    holder.position.set(spec.x, zone.top, spec.z);
    // De cara a la entrada de la zona, donde llega el personaje, o a `faceTo` si el contenido lo declara (p. ej. el centro de un arco).
    const faceTo = spec.faceTo ?? entry;
    holder.rotation.y = Math.atan2(faceTo.x - spec.x, faceTo.z - spec.z);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(ringRadius(spec), 0.05, 8, 48), mats.off);
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.03 + (spec.ringY ?? 0); // `ringY`: aro sobre un balcón elevado
    if (!spec.decor && !spec.noRing) holder.add(ring); // `decor: true`: solo adorno (luces, torres): sin aro, sin cartel y sin foco
    // Reserva: se retira cuando el modelo carga (si no carga, se queda la forma).
    const placeholder = spec.kind === 'stall' ? buildStall({ color: spec.color, label: spec.label ?? spec.name, icon: spec.icon }) : shapeOf(spec);
    holder.add(placeholder);
    if ((!spec.decor || spec.sign?.lines) && spec.kind !== 'stall') { // los puestos llevan su propio letrero (código y modelo); un adorno solo lleva cartel si declara `sign`
      // `sign`: cartel grande (zona 4, D111: dos líneas, color y altura propios); si no, el cartel pequeño de siempre.
      const label = spec.sign?.lines ? buildBigSign(spec.sign.lines, { color: spec.sign.color, width: spec.sign.width }) : labelSprite(nameOf(zoneId, spec) ?? '', { width: spec.kind === 'option' ? 2.8 : 2.4 });
      label.position.y = spec.sign?.lines ? (spec.sign.y ?? spec.height + 0.7) : spec.height + 0.7;
      if (spec.signFront) label.position.z = spec.signFront; // el cartel delante de la pantalla de su modelo (el tablero de la zona 5)
      holder.add(label);
    }
    const star = starMesh();
    star.position.y = spec.height + 1.5;
    holder.add(star);
    root.add(holder);
    const solidList = solidBoxes(spec, zone.top);
    const box = solidList[0] ?? null;
    boxes.push(...solidList);
    const object = { zoneId, spec, top: zone.top, holder, ring, star, state: 'idle', placeholder, box, solidList, sway: spec.shape === 'scale' ? placeholder.userData.arm ?? null : null };
    objects.push(object);
    return object;
  }

  for (const [zoneId, specs] of Object.entries(layout.zoneObjects ?? {})) {
    for (const spec of specs) createObject(zoneId, spec);
  }

  // Guía de la zona en curso (D61): un haz de luz delgado con un brillo suave en el suelo. Se ve solo
  // desde lejos y se apaga con un fundido al entrar. Sin choques ni sombras.
  function gradientTexture(draw) {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 64; canvas.height = 128;
    draw(canvas.getContext('2d'), canvas.width, canvas.height);
    const texture = new THREE.CanvasTexture(canvas);
    return texture;
  }
  const beamMaterial = (map, opacity) => new THREE.MeshBasicMaterial({
    map, color: BEAM, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false,
  });
  // Más fuerte abajo, se disuelve hacia arriba.
  const rayMap = gradientTexture((ctx, w, hgt) => {
    const g = ctx.createLinearGradient(0, 0, 0, hgt);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.6, 'rgba(255,255,255,0.35)');
    g.addColorStop(1, 'rgba(255,255,255,1)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, hgt);
  });
  const glowMap = gradientTexture((ctx, w, hgt) => {
    const g = ctx.createRadialGradient(w / 2, hgt / 2, 0, w / 2, hgt / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.45, 'rgba(255,255,255,0.35)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, hgt);
  });
  const BEAM_HEIGHT = 14;
  const beam = new THREE.Group();
  const beamCore = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, BEAM_HEIGHT, 16, 1, true), beamMaterial(rayMap, 0.95));
  const beamHalo = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, BEAM_HEIGHT, 20, 1, true), beamMaterial(rayMap, 0.28));
  beamCore.position.y = beamHalo.position.y = BEAM_HEIGHT / 2;
  const beamBase = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), beamMaterial(glowMap, 0.9));
  beamBase.rotation.x = -Math.PI / 2;
  beamBase.position.y = 0.06;
  // Con anuncios en pantalla (D94) la columna alta no se ve (cruzaría las pantallas): queda un anillo, un brillo suave y una luz baja.
  const beamRing = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.06, 8, 48), new THREE.MeshBasicMaterial({ color: BEAM, transparent: true, opacity: 0.9, depthWrite: false, fog: false, toneMapped: false }));
  beamRing.rotation.x = Math.PI / 2; beamRing.position.y = 0.05;
  const beamLow = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 1.2, 24, 1, true), beamMaterial(rayMap, 0.22));
  beamLow.position.y = 0.6;
  let calmBeam = false;
  function setCalmBeam(on) {
    calmBeam = Boolean(on);
    beamCore.visible = !calmBeam; beamHalo.visible = !calmBeam; beamRing.visible = calmBeam; beamLow.visible = calmBeam;
    if (!calmBeam) { beamBase.scale.setScalar(1); beamLow.scale.set(1, 1, 1); beamLow.position.y = 0.6; }
  }
  beam.add(beamCore, beamHalo, beamBase, beamRing, beamLow);
  setCalmBeam(false);
  for (const part of beam.children) part.renderOrder = 5;
  beam.visible = false;
  root.add(beam);
  let beamFade = 0;
  let activeZone = null;

  /** Mezcla el color propio de un objeto con el de su modelo, sobre copias del material (el modelo original no cambia). */
  function tintModel(model, color) {
    const tint = new THREE.Color(color);
    model.traverse((node) => {
      if (!node.isMesh || !node.material) return;
      const paintOne = (material) => { const copy = material.clone(); copy.color?.lerp(tint, 0.55); return copy; };
      node.material = Array.isArray(node.material) ? node.material.map(paintOne) : paintOne(node.material);
    });
  }

  /** Pone el modelo en un objeto (cambia la forma provisional). */
  function attachModel(object, gltf) {
    if (GOAL_MODEL_FIT[object.spec.model]) { try { dropStrayParts(gltf.scene); } catch { /* si falla, el modelo se ve con sus fragmentos sueltos */ } } // los de la zona 5 traen restos de la generación
    const model = placeModel(gltf, object.spec.height);
    model.rotation.y = FRONT[object.spec.model] ?? 0;
    const goalFit = fitGoalModel(model, object.spec.model, object.spec.height); // modelos de la zona 5: giro propio y corrimiento
    if (typeof object.spec.tint === 'number') tintModel(model, object.spec.tint); // color propio (p. ej. cada persona de la plaza)
    if (object.placeholder) { object.holder.remove(object.placeholder); object.placeholder = null; }
    object.holder.add(model);
    if (goalFit) { // estados y luces del modelo (gris, brillo, halo, luces del arco)
      const fx = buildGoalModelFx(object.spec, model, object.spec.height);
      if (fx) { object.holder.add(fx); object.fx = fx; fx.userData.setLights?.(object.lights); }
    }
    if (object.spec.kind === 'stall') { // el modelo trae el panel vacío: se le pone el letrero del puesto, un poco por delante
      const sign = buildModelSign({ color: object.spec.color, label: object.spec.label ?? object.spec.name, icon: object.spec.icon });
      sign.position.set(0, MODEL_STALL.signY, MODEL_STALL.signFront); // medido sobre el modelo cargado (el frente ya mira a +z)
      object.holder.add(sign);
      const holo = buildHologram({ color: object.spec.color, icon: object.spec.icon });
      holo.position.set(0, MODEL_STALL.holoY, 0);
      object.holder.add(holo);
      object.holo = holo.userData.spin;
    }
    addFadeable(model);
  }

  /** Carga los modelos de los objetos y cambia las formas provisionales por ellos. Nunca lanza. */
  async function loadModels() {
    for (const name of new Set(objects.map((o) => o.spec.model).filter(Boolean))) {
      const gltf = await loader.load(name);
      if (!gltf) continue;
      for (const object of objects.filter((o) => o.spec.model === name && o.placeholder)) attachModel(object, gltf);
    }
  }

  /** Precarga en segundo plano los modelos de una zona (los de sus objetos y los que cargará después). Nunca lanza ni bloquea. */
  async function preload(zoneId, extra = []) {
    const names = new Set([...extra, ...objects.filter((o) => o.zoneId === zoneId).map((o) => o.spec.model)].filter(Boolean));
    for (const name of names) { try { await loader.load(name); } catch { /* sigue con formas simples */ } }
  }

  /**
   * Coloca objetos nuevos en una zona (p. ej. los caminos, personas o metas propuestos) y carga su modelo si lo tienen.
   * Devuelve los ids colocados. Nunca lanza.
   */
  function addObjects(zoneId, specs) {
    const added = [];
    for (const spec of specs) {
      const object = createObject(zoneId, spec);
      if (!object) continue;
      added.push(spec.id);
      if (object.spec.model) { // el del objeto ya con la variante (puesto nuevo), no el del contenido
        loader.load(object.spec.model)
          .then((gltf) => { if (gltf && objects.includes(object) && object.placeholder) attachModel(object, gltf); })
          .catch(() => {});
      }
    }
    return added;
  }

  /** Quita los objetos de una zona que cumplan el filtro (por defecto, todos los de la zona). */
  function removeObjects(zoneId, predicate = () => true) {
    for (const object of objects.filter((o) => o.zoneId === zoneId && predicate(o.spec))) {
      objects.splice(objects.indexOf(object), 1);
      root.remove(object.holder);
      for (const b of object.solidList ?? []) { const i = boxes.indexOf(b); if (i >= 0) boxes.splice(i, 1); }
      if (focused === object) setFocus(null);
    }
  }

  // --- Estado visible de cada objeto ---

  const byId = (zoneId, id) => objects.find((o) => o.zoneId === zoneId && o.spec.id === id);
  function paint(object) {
    object.ring.material = object.state === 'chosen' ? mats.chosen : object.state === 'lit' ? mats.on : mats.off;
  }

  /** Enciende la opción probada. */
  function setPlayed(zoneId, optionId) {
    const object = byId(zoneId, optionId);
    if (object && object.state !== 'chosen') { object.state = 'lit'; paint(object); }
  }

  /** Luces de criterio del arco detector de la zona (`rows`: `{ ok }` por criterio; null las apaga). */
  function setDetectorLights(zoneId, rows) {
    for (const object of objects.filter((o) => o.zoneId === zoneId && o.spec.shape === 'detector')) { object.lights = rows; (object.placeholder ?? object.fx)?.userData?.setLights?.(rows); }
  }

  /** Marca la opción recomendada con la estrella (o quita la estrella con null). */
  function markRecommended(zoneId, optionId) {
    for (const object of objects.filter((o) => o.zoneId === zoneId)) object.star.visible = object.spec.id === optionId;
  }

  /**
   * Marca la opción aprobada: se enciende y las demás de la zona se apagan. Tolera un id que no sea el de
   * una máquina (en las zonas con juego propio es el `choiceId` guardado): entonces solo se apagan las demás.
   */
  function setChosen(zoneId, optionId) {
    for (const object of objects.filter((o) => o.zoneId === zoneId && (o.spec.kind === 'option' || o.spec.choosable === true))) {
      object.state = object.spec.id === optionId ? 'chosen' : 'idle';
      paint(object);
    }
  }

  /** Columna de luz sobre la zona indicada; null la apaga. */
  /** Haz sobre un punto suelto (p. ej. la puerta de la torre); null lo quita y vuelve a valer la zona en curso. */
  let guidePoint = null;
  function setGuidePoint(point) {
    guidePoint = point && Number.isFinite(point.x) && Number.isFinite(point.z) ? { x: point.x, y: point.y ?? 0, z: point.z } : null;
    if (guidePoint) { beam.position.set(guidePoint.x, guidePoint.y, guidePoint.z); beam.visible = beamFade > 0.01; }
    else setActiveZone(activeZone);
  }

  function setActiveZone(zoneId) {
    activeZone = zoneId;
    if (guidePoint) return;
    const zone = zoneRects.get(zoneId);
    if (zone) beam.position.set(zone.x, zone.top, zone.z);
    else beamFade = 0;
    beam.visible = Boolean(zone) && beamFade > 0.01;
  }

  /** Órdenes de la aplicación al mundo (WORLD3D_COMMANDS). `say` y `showBoss` los atiende quien lo integra. */
  function applyCommand(name, data = {}) {
    switch (name) {
      case 'openBridge': world.openBridge(data.zoneId); return true;
      case 'lightZone': world.lightZone(data.zoneId); if (activeZone === data.zoneId) setActiveZone(null); return true;
      case 'markRecommended': markRecommended(data.zoneId, data.optionId); return true;
      case 'setChosen': setChosen(data.zoneId, data.optionId); return true;
      default: return false;
    }
  }

  // --- Cuadro a cuadro ---

  let paused = false;
  let inZone = null;
  let focused = null;

  function setFocus(object) {
    if (object === focused) return;
    focused = object;
    controls.setAction(object ? actionLabel(object.spec, content[object.zoneId], texts) : null);
    if (object) callbacks.onFocus?.({ zoneId: object.zoneId, id: object.spec.id, kind: object.spec.kind, text: focusLine(object.spec, content[object.zoneId]) });
  }

  /**
   * @param {number} time segundos desde el inicio
   * @param {{ x: number, y: number, z: number }} body posición del personaje
   * @param {boolean} actionPressed el jugador pulsó acción en este cuadro
   */
  let lastTime = 0;
  function update(time, body, actionPressed) {
    setSignTarget(body);
    const zone = zoneAt(layout.zones, body.x, body.z);
    // Un anexo (la torre de la zona 2, 007) cuenta como su zona: pasar de la plataforma a la torre y volver no es entrar otra vez.
    const countedZone = zone?.id ?? annexAt(layout.zoneAnnexes, body.x, body.z)?.zoneId ?? null;
    if (countedZone !== inZone) {
      inZone = countedZone;
      if (inZone) callbacks.onZoneEntered?.(inZone);
    }
    if (paused || !zone || body.y < zone.top - 0.6) setFocus(null);
    else setFocus(nearestObject(objects.filter((o) => o.zoneId === zone.id && !o.spec.decor).map((o) => ({ ...o.spec, object: o })), body.x, body.z)?.object ?? null);
    if (actionPressed && focused && !paused) callbacks.onAction?.({ zoneId: focused.zoneId, id: focused.spec.id, kind: focused.spec.kind, spec: focused.spec });

    for (const object of objects) {
      const near = object === focused;
      object.ring.scale.setScalar(near ? 1 + Math.sin(time * 5) * 0.05 : 1);
      if (object.holo) object.holo.rotation.y = time * 0.7; // holograma del puesto: gira despacio
      if (object.sway) object.sway.rotation.z = Math.sin(time * 0.8) * 0.12; // la balanza se balancea suave
      (object.placeholder ?? object.fx)?.userData?.animate?.(time); // pedestales y arco de la zona 5: brillo, giro y haz
      if (object.star.visible) { object.star.rotation.y = time * 1.6; object.star.position.y = object.spec.height + 1.5 + Math.sin(time * 2) * 0.08; }
    }
    // Guía: se ve solo si hay una zona en curso y el jugador está fuera de ella; se apaga con un fundido al entrar.
    const dt = Math.min(0.1, Math.max(0, time - lastTime));
    lastTime = time;
    const wanted = guidePoint || (activeZone && zoneRects.has(activeZone) && inZone !== activeZone) ? 1 : 0;
    beamFade += (wanted - beamFade) * Math.min(1, dt * 3.5);
    if (Math.abs(wanted - beamFade) < 0.01) beamFade = wanted;
    beam.visible = beamFade > 0;
    if (beam.visible) {
      const pulse = 0.88 + Math.sin(time * 2) * 0.12;
      if (calmBeam) {
        const slow = 0.925 + Math.sin(time * Math.PI) * 0.075; // 0,85 a 1 cada ~2 s
        beamBase.material.opacity = 0.5 * beamFade;
        beamBase.scale.setScalar(0.75 * (1 + Math.sin(time * 2) * 0.06));
        beamRing.material.opacity = 0.9 * beamFade;
        beamLow.material.opacity = 0.22 * beamFade * slow;
        beamLow.scale.set(slow, slow, slow);
        beamLow.position.y = 0.6 * slow;
      } else {
        beamCore.material.opacity = 0.95 * beamFade * pulse;
        beamHalo.material.opacity = 0.28 * beamFade * pulse;
        beamBase.material.opacity = 0.9 * beamFade;
        beamBase.scale.setScalar(1 + Math.sin(time * 2) * 0.06);
      }
    }
  }

  return {
    group: root,
    loadModels, preload, update, setCalmBeam, applyCommand, addObjects, removeObjects,
    setPlayed, markRecommended, setChosen, setActiveZone, setGuidePoint, setDetectorLights,
    /** Con una pantalla abierta no hay botón de acción ni acciones. */
    setPaused(value) { paused = value; if (value) setFocus(null); },
    get objects() { return objects.map((o) => o.spec); },
    destroy() { scene.remove(root); controls.setAction(null); },
  };
}

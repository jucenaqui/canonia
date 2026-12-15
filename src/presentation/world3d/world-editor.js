// Modo editor del mundo 3D (spec 009, D118, A017). Monta el MISMO mundo que se juega (sala, cinco zonas, puentes, sus modelos,
// sus objetos y sus cajas de choque), pero con el avatar y la misma cámara, niebla y regla de pantallas visibles, pero sin PIX hablando, marcador ni juegos. Así el panel muestra cada lugar exactamente como lo verá el jugador. Las pantallas de anuncio se colocan con
// la misma función que el juego (ad-place.js) y se dibujan con el mismo código (ad-screen.js, vía decor.js).

import { THREE } from './three.js';
import { createScene } from './scene.js';
import { createAssetLoader, MODELS_PATH } from './assets.js';
import { createHall, BACKGROUND_PATH } from './decor.js';
import { createBaseKit } from './round-base.js';
import { createZoneRuntime } from './zone-runtime.js';
import { mountFixedZones } from './zone-fixed.js';
import { boxesOfPlace, entryOf, placeShape, insidePlace } from './world-editor-math.js';
import { createHero } from './hero.js';
import { clampPitch } from './camera-math.js';
import { TURN } from './controls.js';
import { WORLD_1_LAYOUT, boxOf } from '../../content/world-1/layout.js';
import { WORLD_1_ZONE_SCREENS, WORLD_1_PLAYED_ZONES, toPlayedContent } from '../../content/world-1/zones.js';

const GOLD = 0xffd54a;

/** Anuncio de relleno para una pantalla que aún no tiene anuncios: así se ve dónde queda. */
const EMPTY_AD = Object.freeze({ id: '__vacio', marca: 'Pantalla sin anuncio', tipo: 'imagen', boton: '', enlace: '', archivo: '', portada: '' });

/**
 * @param {object} options
 * @param {HTMLCanvasElement} options.canvas
 * @param {typeof WORLD_1_LAYOUT} [options.layout]
 * @param {string} [options.modelsPath] Carpeta de los modelos empaquetados (por defecto la del juego).
 * @param {string} [options.backgroundPath] Imagen del paisaje de fondo (por defecto la del juego).
 * @param {(id: string) => void} [options.onSeleccionar] Se toca una pantalla de anuncio en el lienzo.
 */
export function createWorldEditor({ canvas, layout = WORLD_1_LAYOUT, modelsPath = MODELS_PATH, backgroundPath = BACKGROUND_PATH, onSeleccionar = () => {} }) {
  const view = createScene(canvas);
  const { scene, camera } = view;
  const loader = createAssetLoader({ basePath: modelsPath });
  const boxes = [];
  const ground = new Set(); // cajas del suelo: no cuentan como "objetos"

  const M = {
    top: new THREE.MeshStandardMaterial({ color: 0xf8fbff, metalness: 0.2, roughness: 0.35 }),
    side: new THREE.MeshStandardMaterial({ color: 0xd3daee, metalness: 0.4, roughness: 0.4 }),
    edgeOn: new THREE.MeshStandardMaterial({ color: 0x19c6e6, emissive: 0x19c6e6, emissiveIntensity: 1.2 }),
    edgeOff: new THREE.MeshStandardMaterial({ color: 0x9aa3c2, emissive: 0x3b3f63, emissiveIntensity: 0.2 }),
  };
  const platforms = [];

  /** Plataforma de suelo, como `addPlatform` del juego (world.js): la caja de choque y la losa con su borde de luz. */
  function addPlatform(rect, { edge = M.edgeOn, thickness = 0.8, dress = true, visible = true } = {}) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(rect.w, thickness, rect.d), [M.side, M.side, M.top, M.side, M.side, M.side]);
    mesh.position.set(rect.x, rect.top - thickness / 2, rect.z);
    mesh.receiveShadow = true; mesh.castShadow = true;
    const strip = new THREE.Mesh(new THREE.BoxGeometry(rect.w + 0.04, 0.06, rect.d + 0.04), edge);
    strip.position.set(rect.x, rect.top - 0.1, rect.z);
    mesh.visible = visible; strip.visible = visible;
    scene.add(mesh, strip);
    const box = boxOf(rect, thickness);
    boxes.push(box); ground.add(box);
    const platform = { rect, mesh, box, dress, dressed: null };
    platforms.push(platform);
    return platform;
  }
  function dressPlatform(platform) {
    const model = loader.get('plataforma');
    if (!model || platform.dressed) return;
    const copy = model.scene.clone(true);
    copy.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const bounds = new THREE.Box3().setFromObject(copy);
    const size = bounds.getSize(new THREE.Vector3());
    copy.position.sub(bounds.getCenter(new THREE.Vector3()));
    const holder = new THREE.Group();
    holder.add(copy);
    const b = platform.box;
    holder.scale.set((b.maxX - b.minX) / size.x, (b.maxY - b.minY) / size.y, (b.maxZ - b.minZ) / size.z);
    holder.position.set((b.minX + b.maxX) / 2, (b.minY + b.maxY) / 2, (b.minZ + b.maxZ) / 2);
    scene.add(holder);
    platform.mesh.visible = false;
    platform.dressed = holder;
  }

  // --- El mundo: igual que createWorld3d, sin lo que es de jugar ---
  for (const rect of layout.plazaBoxes) addPlatform(rect, { visible: false, dress: false });
  const hall = createHall({ scene, loader, layout, occluders: view.occluders, boxes, addFadeable: view.addFadeable, backgroundPath, onAdScene: (flags) => runtime.setCalmBeam(flags.calmBeam) });
  for (const zone of layout.zones) addPlatform(zone, { edge: M.edgeOff });
  const baseKit = createBaseKit();
  if (layout.nicheTower?.base) {
    const rect = layout.nicheTower.base;
    const built = baseKit.build({ x: rect.x, z: rect.z, top: rect.top, w: rect.w, d: rect.d, thickness: 0.8, color: 0x19c6e6 });
    scene.add(built.group);
    boxes.push(...built.solids);
    for (const solid of built.solids) ground.add(solid); // el piso base de la torre es suelo, no un objeto
    // Pisos de la torre (nicho, micronicho y cima) en su sitio y tamaño reales. En el juego aparecen al subir; aquí se
    // muestran siempre, como referencia para colocar las pantallas (D122). Mismas cuentas que slotSpec de climb-game.js.
    const t = layout.nicheTower; const h = t.floorHeight;
    const floors = [
      ...t.subs.xs.map((dx) => ({ x: rect.x + dx, z: rect.z + t.subs.z, top: rect.top + h, w: t.subs.w, d: t.subs.d, thickness: 0.7 })),
      ...t.micros.dx.map((dx) => ({ x: rect.x + dx, z: rect.z + t.micros.z, top: rect.top + 2 * h, w: t.micros.w, d: t.micros.d, thickness: 0.7 })),
      { x: rect.x, z: rect.z + t.summit.z, top: rect.top + 3 * h, w: t.summit.w, d: t.summit.d, thickness: 0.7, summit: true },
    ];
    for (const f of floors) {
      const piece = baseKit.build({ ...f, color: 0x19c6e6 });
      scene.add(piece.group);
      boxes.push(...piece.solids);
      for (const solid of piece.solids) ground.add(solid); // los pisos de la torre también son suelo
    }
  }
  for (const bridge of layout.bridges) { // todos los puentes abiertos
    addPlatform(bridge, { thickness: 0.5, dress: false });
    hall.addBridgeRails(bridge);
  }

  // Objetos de cada zona: los de zone-runtime y, de las zonas con juego, su parte fija (zone-fixed.js).
  const playedContent = Object.fromEntries(WORLD_1_PLAYED_ZONES.map((zone) => [zone.zoneId, toPlayedContent(zone)]));
  const runtime = createZoneRuntime({
    scene, loader, layout, boxes, controls: { setAction: () => {} },
    world: { openBridge: () => {}, lightZone: () => {} },
    content: { ...WORLD_1_ZONE_SCREENS, ...playedContent }, texts: {}, addFadeable: view.addFadeable, callbacks: {},
  });
  const fixed = mountFixedZones({ runtime, scene, boxes, layout, playedContent });

  // --- Avatar y cámara: los mismos que en el juego ---
  const hero = createHero({ scene, loader });
  const body = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, onGround: true, face: Math.PI };
  let yaw = 0;
  let pitch = 0;
  let place = null;
  let walkTo = null;
  const WALK_SPEED = 4.5;

  /** Va a un lugar ('hall' o el id de una zona): el avatar entra por su puente, mirando al centro. El 2.º argumento se ignora. */
  function irA(lugar) {
    const entry = entryOf(layout, lugar);
    place = placeShape(layout, lugar);
    if (!entry || !place) return false;
    body.x = entry.x; body.y = entry.y; body.z = entry.z; body.vx = 0; body.vz = 0; body.vy = 0; body.onGround = true;
    body.face = Math.atan2(entry.dirX, entry.dirZ);
    yaw = Math.atan2(-entry.dirX, -entry.dirZ); pitch = 0; walkTo = null;
    view.followPlayer(body, yaw, 0, pitch);
    view.snapCamera(); hero.snapPix();
    view.sun.position.set(place.cx - 6, place.top + 16, place.cz + 6);
    view.sun.target.position.set(place.cx, place.top, place.cz);
    return true;
  }

  // --- Pantallas de anuncio ---
  let selectedId = null;
  let frame = null;
  const screenById = (id) => hall.adScreens.find((s) => s.userData.id === id) ?? null;

  /** Marco dorado alrededor de la pantalla elegida. */
  function buildFrame(width, height = width * (576 / 1024)) {
    const t = 0.16; const hw = width / 2 + t * 1.5; const hh = height / 2 + t * 1.5;
    const mat = new THREE.MeshBasicMaterial({ color: GOLD, fog: false, toneMapped: false });
    const group = new THREE.Group();
    const bar = (w, h, x, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.08), mat); m.position.set(x, y, 0); group.add(m); };
    bar(hw * 2 + t, t, 0, hh); bar(hw * 2 + t, t, 0, -hh); bar(t, hh * 2, -hw, 0); bar(t, hh * 2, hw, 0);
    group.userData.material = mat;
    return group;
  }
  function applySelection() {
    if (frame) { frame.parent?.remove(frame); frame = null; }
    const screen = selectedId === null ? null : screenById(selectedId);
    if (!screen) return;
    frame = buildFrame(screen.userData.width ?? 6.4, screen.userData.height);
    screen.add(frame);
  }

  /**
   * Dibuja las pantallas (con la misma colocación y el mismo código que el juego).
   * @param {object[]} lista Pantallas: { id, lugar, pared, tramo, corrido, alto, ancho, segundos, anuncios: [id] }.
   * @param {Record<string, object> | object[]} anuncios Anuncios por id (o lista con `id`).
   */
  function ponerPantallas(lista, anuncios) {
    const byId = Array.isArray(anuncios) ? Object.fromEntries(anuncios.filter((a) => a?.id).map((a) => [a.id, a])) : { ...(anuncios ?? {}) };
    byId[EMPTY_AD.id] = EMPTY_AD;
    const pantallas = (Array.isArray(lista) ? lista : []).map((p) => {
      const known = (Array.isArray(p?.anuncios) ? p.anuncios : []).filter((id) => byId[id]);
      return { ...p, anuncios: known.length ? known : [EMPTY_AD.id] }; // sin anuncios válidos: se ve el relleno
    });
    hall.setAds({ pantallas, anuncios: byId });
    applySelection();
  }

  /** Resalta una pantalla por su id (null quita el resalte). */
  function seleccionar(id) { selectedId = id ?? null; applySelection(); }

  /** Cajas de choque reales de un lugar y su entrada (para avisar de una pantalla que tapa un objeto o la entrada). */
  function cajas(lugar) {
    const entry = entryOf(layout, lugar);
    if (!entry) return { cajas: [], entrada: null };
    return { cajas: boxesOfPlace(layout, lugar, boxes, ground), entrada: { x: entry.x, y: entry.y, z: entry.z, dirX: entry.dirX, dirZ: entry.dirZ } };
  }

  /** Dibuja en rojo semitransparente (con borde) las cajas dadas, o las quita con una lista vacía (aviso de choque del panel). */
  const resalte = new THREE.Group();
  scene.add(resalte);
  function resaltarCajas(lista) {
    for (const hijo of resalte.children.splice(0)) hijo.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
    for (const c of Array.isArray(lista) ? lista : []) {
      const w = c.maxX - c.minX; const h = c.maxY - c.minY; const d = c.maxZ - c.minZ;
      if (!(w > 0 && h > 0 && d > 0)) continue;
      const geometry = new THREE.BoxGeometry(w, h, d);
      const cuerpo = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: 0xff2d3d, transparent: true, opacity: 0.35, depthWrite: false, fog: false, toneMapped: false }));
      const borde = new THREE.LineSegments(new THREE.EdgesGeometry(geometry), new THREE.LineBasicMaterial({ color: 0xff2d3d, fog: false, toneMapped: false }));
      const grupo = new THREE.Group();
      grupo.add(cuerpo, borde);
      grupo.position.set((c.minX + c.maxX) / 2, (c.minY + c.maxY) / 2, (c.minZ + c.maxZ) / 2);
      resalte.add(grupo);
    }
  }

  // Arrastrar gira la cámara como en el juego; un toque corto elige una pantalla o camina hasta el punto tocado del suelo.
  const raycaster = new THREE.Raycaster();
  let drag = null;
  const onDown = (e) => { drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now() }; };
  const onMove = (e) => {
    if (!drag) return;
    yaw -= (e.clientX - drag.x) * TURN.perPixel;
    pitch = clampPitch(pitch + (e.clientY - drag.y) * TURN.pitchPerPixel);
    drag.x = e.clientX; drag.y = e.clientY;
  };
  const rayAt = (e) => {
    const rect = canvas.getBoundingClientRect();
    raycaster.setFromCamera(new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -(((e.clientY - rect.top) / rect.height) * 2 - 1)), camera);
  };
  const onUp = (e) => {
    const start = drag; drag = null;
    if (!start || Math.hypot(e.clientX - start.sx, e.clientY - start.sy) > 6 || performance.now() - start.t > 400) return;
    rayAt(e);
    for (const hit of raycaster.intersectObjects(hall.adScreens, true)) {
      let screen = hit.object; while (screen && !hall.adScreens.includes(screen)) screen = screen.parent;
      if (screen?.userData.id) { onSeleccionar(String(screen.userData.id)); return; }
    }
    if (!place) return;
    const p = new THREE.Vector3();
    if (raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -place.top), p) && insidePlace(layout, place.id, p.x, p.z, 0)) walkTo = { x: p.x, z: p.z };
  };
  const onCancel = () => { drag = null; };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onCancel);

  function walk(dt) {
    if (!walkTo) { body.vx = 0; body.vz = 0; return; }
    const dx = walkTo.x - body.x; const dz = walkTo.z - body.z; const dist = Math.hypot(dx, dz);
    const step = WALK_SPEED * dt;
    if (dist <= Math.max(step, 0.05)) { body.x = walkTo.x; body.z = walkTo.z; walkTo = null; body.vx = 0; body.vz = 0; return; }
    body.vx = (dx / dist) * WALK_SPEED; body.vz = (dz / dist) * WALK_SPEED;
    body.x += body.vx * dt; body.z += body.vz * dt;
    body.face = Math.atan2(dx, dz);
  }

  /** Carga los modelos (la plataforma, la sala, los objetos de las zonas y los portales). Nunca lanza. */
  async function loadModels() {
    try {
      await loader.load('plataforma');
      await hero.loadModels();
      for (const platform of platforms) if (platform.dress) dressPlatform(platform);
      await Promise.all([hall.loadModels(), runtime.loadModels()]);
      await hall.loadExtras();
    } catch (error) { console.warn('Editor del mundo: algunos modelos no cargaron.', error); }
    return true;
  }

  // --- Bucle ---
  let running = true;
  let last = performance.now();
  let time = 0;
  function loop(now) {
    if (!running) return;
    const dt = Math.min(0.1, (now - last) / 1000 || 0);
    last = now; time += dt;
    walk(dt);
    hall.update(time, dt, body);
    view.followPlayer(body, yaw, dt, pitch);
    hero.update(body, dt, time, boxes, view.camera);
    if (frame) frame.userData.material.color.setHex(Math.sin(time * 5) > 0 ? GOLD : 0xffffff);
    view.render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  irA('hall');

  function destruir() {
    running = false;
    canvas.removeEventListener('pointerdown', onDown);
    canvas.removeEventListener('pointermove', onMove);
    canvas.removeEventListener('pointerup', onUp);
    canvas.removeEventListener('pointercancel', onCancel);
    resaltarCajas([]);
    fixed.dispose();
    runtime.destroy();
    baseKit.dispose();
    for (const s of hall.adScreens) { try { s.userData.dispose?.(); } catch { /* nada */ } }
    try { document.body.classList.remove('con-anuncio'); } catch { /* sin DOM */ }
    view.renderer.dispose();
  }

  return { loadModels, irA, ponerPantallas, seleccionar, cajas, resaltarCajas, destruir, destroy: destruir, lugares: ['hall', ...layout.zones.map((z) => z.id), ...(layout.nicheTower ? ['nicheTower'] : [])], scene, camera, boxes };
}

// Ambientación de PIX Central (T048 y T051, D56): sala circular con cúpula de luz y reactor
// holográfico, cápsulas, jardineras, pantallas flotantes y, de fondo, la isla con montañas y cascadas.
// Referencia: docs-entrada/influence-foundry/mundo-y-escenas.webp. Solo decora: no decide nada.

import { THREE } from './three.js';
import { placeModel, dropStrayParts } from './assets.js';
import { createAdScreen } from './ad-screen.js';
import { createAdStrip } from './ad-strip.js';
import { planAds, adPlaceHasBody, adSceneFlags } from './ad-plan.js';
import { createRails } from './rails.js';
import { createWander, stepWander, steerAway, seedFrom } from './enemy-math.js';
import { plazaRailSegments, bridgeRailSegments, zoneRailSegments, railColliderBoxes, polar } from '../../content/world-1/layout.js';

/** Ruta del paisaje panorámico de fondo. */
export const BACKGROUND_PATH = 'assets/backgrounds/pix-central-isla.jpg';

/** Giro que lleva el frente de cada modelo de visitante hacia +z (cada uno se generó mirando a un lado distinto). */
const VISITOR_FRONT = { 'visitante-a': Math.PI, 'visitante-b': -Math.PI / 2 };

const GOLD = 0xd9b25a;
const CYAN = 0x19c6e6;
const VIOLET = 0x7b5cff;

function material(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, metalness: 0.3, roughness: 0.35, ...extra });
}
const glow = (color, intensity = 1.2) => material(color, { emissive: color, emissiveIntensity: intensity });

/** Ángulos repartidos en un círculo, saltando los que caen cerca de una salida. */
export function anglesAvoiding(count, exits, margin = 0.35) {
  const result = [];
  for (let i = 0; i < count * 4 && result.length < count; i++) {
    const a = (i / (count * 4)) * Math.PI * 2;
    if (exits.every((e) => Math.abs(Math.atan2(Math.sin(a - e), Math.cos(a - e))) > margin)) {
      if (result.every((b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) > (Math.PI * 2) / (count + 2))) result.push(a);
    }
  }
  return result;
}

/** Pantalla holográfica con un dibujo simple de ficha de influencer. */
function holoScreen(width = 1.6) {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 160;
  const g = canvas.getContext('2d');
  g.fillStyle = 'rgba(25,198,230,0.18)'; g.fillRect(0, 0, 256, 160);
  g.strokeStyle = 'rgba(160,240,255,0.9)'; g.lineWidth = 4; g.strokeRect(4, 4, 248, 152);
  g.fillStyle = 'rgba(200,250,255,0.95)';
  g.beginPath(); g.arc(52, 62, 24, 0, Math.PI * 2); g.fill();
  g.fillRect(28, 96, 48, 30);
  for (let i = 0; i < 4; i++) g.fillRect(100, 40 + i * 24, 120 - i * 18, 10);
  const texture = new THREE.CanvasTexture(canvas);
  texture.userData.floatingText = true; // se oculta durante el momento de luz nueva
  texture.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1), new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
  mesh.scale.setScalar(width / 1.6);
  return mesh;
}

/**
 * Construye la sala de PIX Central y el fondo.
 * @param {object} deps
 * @param {THREE.Scene} deps.scene
 * @param {ReturnType<import('./assets.js').createAssetLoader>} deps.loader
 * @param {typeof import('../../content/world-1/layout.js').WORLD_1_LAYOUT} deps.layout
 * @param {THREE.Object3D[]} deps.occluders
 * @param {{ minX: number, maxX: number, minY: number, maxY: number, minZ: number, maxZ: number }[]} deps.boxes
 * @param {string} [deps.backgroundPath]
 */
export function createHall({ scene, loader, layout, occluders, boxes, addFadeable = () => {}, onAdScene = () => {}, backgroundPath = BACKGROUND_PATH }) {
  const hall = new THREE.Group();
  const { radius, top } = layout.plaza;
  const exits = layout.plazaExits;
  // Salidas de los puentes y portales: ahí no se pone nada que estorbe.
  const blocked = [...exits, ...layout.plazaPortals.map((p) => p.angle)];

  // Suelo circular con anillos de luz
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 0.97, 0.8, 64), [material(0xd3daee), material(0xf8fbff), material(0xd3daee)]);
  floor.position.y = top - 0.4; floor.receiveShadow = true;
  hall.add(floor); occluders.push(floor);
  for (const [r, color] of [[radius - 0.05, CYAN], [radius * 0.62, GOLD], [radius * 0.35, CYAN]]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.05, 6, 96), glow(color, 1));
    ring.rotation.x = Math.PI / 2; ring.position.y = top + 0.01; hall.add(ring);
  }

  // Columnas con remate dorado, balcón y cúpula de anillos de luz
  for (const a of anglesAvoiding(10, blocked, 0.3)) {
    const x = Math.sin(a) * (radius + 1.6); const z = Math.cos(a) * (radius + 1.6);
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 7, 16), material(0xf5f7ff));
    pillar.position.set(x, top + 3.5, z); pillar.castShadow = true; hall.add(pillar);
    addFadeable(pillar);
    boxes.push({ minX: x - 0.45, maxX: x + 0.45, minZ: z - 0.45, maxZ: z + 0.45, minY: top - 1, maxY: top + 7, nombre: 'una columna' });
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.4, 0.4, 16), material(GOLD, { metalness: 0.7 }));
    cap.position.set(x, top + 7.1, z); hall.add(cap);
  }
  const balcony = new THREE.Mesh(new THREE.RingGeometry(radius + 0.8, radius + 2.6, 64), material(0xf8fbff, { side: THREE.DoubleSide }));
  balcony.rotation.x = -Math.PI / 2; balcony.position.y = top + 7.3; hall.add(balcony);
  const rail = new THREE.Mesh(new THREE.TorusGeometry(radius + 0.85, 0.06, 6, 96), glow(VIOLET, 1));
  rail.rotation.x = Math.PI / 2; rail.position.y = top + 8.1; hall.add(rail);
  const glass = new THREE.Mesh(new THREE.SphereGeometry(radius + 2.6, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.08, metalness: 0.1, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false }));
  glass.position.y = top + 7.3; hall.add(glass);
  for (let i = 0; i < 4; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry((radius + 2.4) * Math.cos(0.25 + i * 0.32), 0.07, 6, 96), glow(i % 2 ? VIOLET : CYAN, 0.9));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = top + 7.3 + (radius + 2.4) * Math.sin(0.25 + i * 0.32);
    hall.add(ring);
  }

  // Pantallas holográficas flotando alrededor
  const screens = [];
  const ringAngles = anglesAvoiding(6, blocked, 0.45);
  for (const a of ringAngles) {
    const s = holoScreen();
    s.position.set(Math.sin(a) * (radius - 1.2), top + 3.2, Math.cos(a) * (radius - 1.2));
    s.userData.baseY = s.position.y; s.userData.holo = 'ring';
    s.lookAt(0, top + 3.2, 0);
    hall.add(s); screens.push(s);
  }
  // Más pantallas sobre las zonas, en su borde exterior, mirando hacia ellas.
  for (const spec of layout.holoScreens) {
    const s = holoScreen(spec.width);
    s.position.set(spec.x, spec.y, spec.z);
    s.userData.baseY = spec.y; s.userData.holo = 'zone';
    s.lookAt(spec.look.x, spec.y, spec.look.z);
    hall.add(s); screens.push(s);
  }
  // Pantallas de anuncio (009): las pone el servidor (lugar, pared, tramo, altura y ancho) y llegan cuando llegan.
  const adScreens = [];
  /** Postes del pórtico o pie del tótem: cuelgan de la pantalla (se ocultan con ella) pero con la orientación del mundo. */
  function addAdSupport(screen, spec) {
    const root = new THREE.Group();
    screen.updateMatrixWorld(true);
    root.quaternion.copy(screen.quaternion).invert(); // anula el giro y la inclinación de la pantalla
    const solid = (geometry, color, x, y, z) => {
      const m = new THREE.Mesh(geometry, material(color, { metalness: 0.5 }));
      m.position.set(x - spec.x, y - spec.y, z - spec.z); root.add(m); // posición en el mundo, relativa al centro de la pantalla
      return m;
    };
    const h = screen.userData.height ?? spec.width * 9 / 16;
    if (spec.forma === 'portico') {
      const top = spec.y + h / 2 + 0.15;
      for (const p of spec.postes ?? []) {
        const hgt = top - spec.floorY;
        solid(new THREE.CylinderGeometry(0.12, 0.16, hgt, 14), 0xf5f7ff, p.x, spec.floorY + hgt / 2, p.z);
        solid(new THREE.CylinderGeometry(0.2, 0.16, 0.12, 14), GOLD, p.x, top, p.z);
      }
    } else { // tótem: pie sencillo de poste y base
      const bottom = spec.y - h / 2;
      const hgt = Math.max(0.05, bottom - spec.floorY);
      solid(new THREE.CylinderGeometry(0.07, 0.07, hgt, 12), 0xf5f7ff, spec.x, spec.floorY + hgt / 2, spec.z);
      solid(new THREE.CylinderGeometry(0.4, 0.46, 0.1, 24), 0xd3daee, spec.x, spec.floorY + 0.05, spec.z);
    }
    screen.add(root);
  }
  /** Pone (o reemplaza) las pantallas de anuncio. `list` = { pantallas, anuncios } del puerto de anuncios. */
  function setAds(list) {
    for (const old of adScreens.splice(0)) { try { old.userData.dispose?.(); } catch { /* nada */ } hall.remove(old); }
    for (const spec of planAds(layout, list)) {
      const s = spec.forma === 'cinta' ? createAdStrip(spec.width, { ads: spec.ads, arc: spec.arc, alto: spec.grosor, seconds: spec.seconds, offset: spec.offset })
        : createAdScreen(spec.width, { ads: spec.ads, seconds: spec.seconds, offset: spec.offset, forma: spec.forma });
      s.position.set(spec.x, spec.y, spec.z);
      s.rotation.order = 'YXZ'; s.rotation.y = spec.yaw + spec.giroY; s.rotation.x = spec.pitch; // positivo = la cara mira hacia abajo
      s.userData.forma = spec.forma;
      if (spec.forma === 'portico' || spec.forma === 'totem') addAdSupport(s, spec);
      s.userData.baseY = spec.y;
      s.userData.lugar = spec.lugar;
      s.userData.id = spec.id; s.userData.width = spec.width; s.userData.height = s.userData.height ?? spec.width * 9 / 16; // el editor del panel identifica y resalta la pantalla
      s.userData.alpha = 0; // entra y sale suave según el lugar (update)
      hall.add(s); addFadeable(s); adScreens.push(s);
    }
    const flags = adSceneFlags(planAds(layout, list));
    for (const h of screens) h.visible = !(h.userData.holo === 'ring' ? flags.hideRingHolos : flags.hideZoneHolos);
    smallReactor = flags.smallReactor; applyReactorSize();
    onAdScene(flags);
    try { document.body.classList.toggle('con-anuncio', adScreens.length > 0); } catch { /* sin DOM */ }
  }
  scene.add(hall);

  // Fondo: la isla con montañas y cascadas, en un cilindro lejano alrededor del mundo.
  // La imagen ya viene continua (la mitad derecha es la izquierda en espejo), así que no hay
  // unión al dar la vuelta. La altura del cilindro respeta la proporción de la imagen (4:1).
  new THREE.TextureLoader().load(backgroundPath, (texture) => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.repeat.x = -1; // visto desde dentro, se invierte para que no salga al revés
    const radius = 160;
    const height = (2 * Math.PI * radius) / 4;
    const sky = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 96, 1, true),
      new THREE.MeshBasicMaterial({ map: texture, side: THREE.BackSide, fog: false, depthWrite: false }));
    sky.position.y = 8; sky.renderOrder = -1;
    scene.add(sky);
  }, undefined, () => {});

  // Modelos: reactor en el centro, cápsulas y jardineras alrededor
  const colliders = [];
  const addCollider = (x, z, half, height, nombre = 'un objeto') => {
    const box = { minX: x - half, maxX: x + half, minZ: z - half, maxZ: z + half, minY: top, maxY: top + height, nombre }; // `nombre`: solo para el aviso del panel
    boxes.push(box); colliders.push(box);
    return box;
  };
  /** Ajusta la caja de choque a la huella real del modelo colocado (90 % de su ancho y fondo). */
  const fitCollider = (box, object) => {
    object.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(object);
    const shrinkX = (b.max.x - b.min.x) * 0.05;
    const shrinkZ = (b.max.z - b.min.z) * 0.05;
    Object.assign(box, { minX: b.min.x + shrinkX, maxX: b.max.x - shrinkX, minZ: b.min.z + shrinkZ, maxZ: b.max.z - shrinkZ, maxY: b.max.y });
  };
  const reactorBox = addCollider(layout.reactor.x, layout.reactor.z, layout.reactor.size / 2, 3.5, 'el reactor');
  let reactorModel = null;
  let smallReactor = false;
  /** Con pantallas en la sala el globo es más pequeño (D94): modelo y caja de choque. */
  function applyReactorSize() {
    const half = (smallReactor ? 2.2 : layout.reactor.size) / 2;
    Object.assign(reactorBox, { minX: layout.reactor.x - half, maxX: layout.reactor.x + half, minZ: layout.reactor.z - half, maxZ: layout.reactor.z + half });
    if (reactorModel) reactorModel.scale.copy(reactorModel.userData.fullScale).multiplyScalar(smallReactor ? 2.2 / 4.2 : 1);
  }
  const capsuleAngles = layout.plazaCapsules;
  const capsuleBoxes = capsuleAngles.map((a) => addCollider(Math.sin(a) * (radius - 1.6), Math.cos(a) * (radius - 1.6), 0.7, 2.6, 'una cápsula'));
  const planterAngles = layout.plazaPlanters;
  const planterBoxes = planterAngles.map((a) => addCollider(Math.sin(a) * (radius - 2.4), Math.cos(a) * (radius - 2.4), 1, 1, 'una jardinera'));

  // Cristales de borde (D58): sólidos en todas partes, sin poder atravesarlos ni saltarlos. En el borde de
  // la sala quedan huecos en las salidas y los portales; en cada zona, solo donde llega un puente.
  const railHeight = layout.rail.height;
  const plazaRails = plazaRailSegments(layout);
  hall.add(createRails(plazaRails, railHeight));
  boxes.push(...railColliderBoxes(plazaRails));
  for (const zone of layout.zones) {
    const segments = zoneRailSegments(zone, layout.bridges);
    hall.add(createRails(segments, railHeight));
    boxes.push(...railColliderBoxes(segments));
  }
  /** Cristales a los dos lados de un puente que se acaba de abrir (también sólidos). */
  function addBridgeRails(bridge) {
    const segments = bridgeRailSegments(bridge);
    const group = createRails(segments, railHeight);
    hall.add(group);
    boxes.push(...railColliderBoxes(segments));
    return group;
  }

  const portals = []; const visitors = [];
  /** Plano brillante que rellena el hueco del arco: degradado violeta y cyan con franjas que suben. */
  function portalGlow() {
    const canvas = document.createElement('canvas');
    canvas.width = 64; canvas.height = 256;
    const g = canvas.getContext('2d');
    const gradient = g.createLinearGradient(0, 0, 0, 256);
    gradient.addColorStop(0, 'rgba(123,92,255,0.85)'); gradient.addColorStop(0.5, 'rgba(25,198,230,0.55)'); gradient.addColorStop(1, 'rgba(123,92,255,0.85)');
    g.fillStyle = gradient; g.fillRect(0, 0, 64, 256);
    g.fillStyle = 'rgba(255,255,255,0.35)';
    for (let y = 0; y < 256; y += 64) g.fillRect(0, y, 64, 10);
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.colorSpace = THREE.SRGBColorSpace;
    // Hueco en forma de arco: rectángulo con la parte de arriba redondeada (medidas del modelo ya a escala).
    const shape = new THREE.Shape();
    shape.moveTo(-0.95, 0.3); shape.lineTo(0.95, 0.3); shape.lineTo(0.95, 1.65);
    shape.absarc(0, 1.65, 0.95, 0, Math.PI, false); shape.lineTo(-0.95, 0.3);
    const geometry = new THREE.ShapeGeometry(shape, 24);
    // Coordenadas de textura: de 0 a 1 en vertical.
    const p = geometry.attributes.position; const uv = geometry.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + 0.95) / 1.9, (p.getY(i) - 0.3) / 2.3);
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map: texture, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false, fog: false }));
    mesh.userData.texture = texture;
    return mesh;
  }

  /** Portales y gente de fondo: lo último en cargar, cuando el protagonista, el reactor y las cápsulas ya están. */
  async function loadExtras() {
    const portal = await loader.load('portal');
    if (portal) {
      try { dropStrayParts(portal.scene); } catch { /* si falla, el portal se ve con su fragmento suelto */ }
      for (const spec of layout.plazaPortals) {
        // Medidas reales: arco de 3,2 m, bastante más alto que el avatar (1,55 m) como una puerta grande.
        const model = placeModel(portal, 3.2);
        model.rotation.y = Math.PI / 2; // el arco mira hacia +z
        const holder = new THREE.Group();
        holder.add(model);
        const at = polar(spec.angle, spec.radius);
        holder.position.set(at.x, top, at.z);
        holder.rotation.y = spec.angle + Math.PI; // mirando al centro de la sala
        scene.add(holder);
        addFadeable(model);
        const box = addCollider(at.x, at.z, 1, 3.2, 'un arco');
        fitCollider(box, holder);
        const glowPlane = portalGlow();
        glowPlane.position.y = 0;
        holder.add(glowPlane);
        portals.push({ glow: glowPlane, texture: glowPlane.userData.texture });
      }
    }
    const models = new Map();
    for (const name of new Set(layout.plazaVisitors.map((v) => v.model))) models.set(name, await loader.load(name));
    layout.plazaVisitors.forEach((spec, i) => {
      const gltf = models.get(spec.model);
      if (!gltf) return;
      const person = placeModel(gltf, spec.height);
      person.rotation.y = VISITOR_FRONT[spec.model] ?? 0; // gira el modelo para que su frente quede en +z
      const at = polar(spec.angle, spec.radius);
      const holder = new THREE.Group();
      holder.add(person);
      holder.position.set(at.x, top, at.z);
      // De cara al punto de interés.
      const facing = Math.atan2(spec.look.x - at.x, spec.look.z - at.z);
      holder.rotation.y = facing;
      scene.add(holder);
      addFadeable(person);
      // Pasea al azar por toda la plaza (D83). Sin caja de choque: no bloquea ni empuja; se aparta del avatar.
      const walk = layout.plazaWalkArea ? createWander({ area: layout.plazaWalkArea, start: at, seed: seedFrom(`visitor-${i}`), pause: 2.5 }) : null;
      if (walk) walk.heading = facing;
      visitors.push({ holder, facing, phase: i * 1.7, walk, speed: 0.7 + (i % 3) * 0.15, last: { x: at.x, z: at.z } });
    });
  }

  async function loadModels() {
    const reactor = await loader.load('reactor');
    if (reactor) {
      const r = placeModel(reactor, 4.2);
      r.position.set(layout.reactor.x, top, layout.reactor.z); scene.add(r);
      r.userData.fullScale = r.scale.clone(); reactorModel = r; applyReactorSize();
      addFadeable(r);
    }
    const capsule = await loader.load('capsula');
    if (capsule) {
      for (const a of capsuleAngles) {
        // Una cápsula para una persona: algo más alta que el avatar.
        const c = placeModel(capsule, 2.1);
        c.position.set(Math.sin(a) * (radius - 1.6), top, Math.cos(a) * (radius - 1.6));
        c.rotation.y = a + Math.PI; scene.add(c);
        fitCollider(capsuleBoxes[capsuleAngles.indexOf(a)], c);
        addFadeable(c);
      }
    }
    const planter = await loader.load('jardinera');
    if (planter) {
      for (const a of planterAngles) {
        // Tamaño real junto al avatar (1,55 m): matera hasta la rodilla y palmera a la altura del pecho.
        const p = placeModel(planter, 1.2);
        p.position.set(Math.sin(a) * (radius - 2.4), top, Math.cos(a) * (radius - 2.4));
        p.rotation.y = a; scene.add(p);
        const box = planterBoxes[planterAngles.indexOf(a)];
        fitCollider(box, p);
        box.maxY = top + 0.55;
        addFadeable(p);
      }
    }
  }

  function update(time, dt = 0, body = null) {
    if (adScreens.length) {
      // Cada pantalla se ve solo en su lugar: la sala, dentro de ella; una zona, en su puente y dentro de la zona.
      const here = (lugar, forma) => adPlaceHasBody(layout, lugar, body, forma);
      const nearBy = new Map();
      for (const a of adScreens) {
        const lugar = a.userData.lugar; const key = `${lugar}|${a.userData.forma === 'portico' ? 'p' : ''}`;
        if (!nearBy.has(key)) nearBy.set(key, here(lugar, a.userData.forma));
        const goal = nearBy.get(key) ? 1 : 0; const cur = a.userData.alpha ?? 0;
        a.userData.alpha = Math.abs(goal - cur) < 0.01 ? goal : cur + Math.sign(goal - cur) * Math.min(1, dt / 0.5);
        a.userData.alpha = Math.min(1, Math.max(0, a.userData.alpha));
      }
    }
    for (const a of adScreens) a.update(dt);
    screens.forEach((s, i) => { s.position.y = s.userData.baseY + Math.sin(time * 1.2 + i) * 0.12; });
    // Brillo del portal: las franjas suben despacio y la luz respira un poco.
    for (const p of portals) { p.texture.offset.y = -time * 0.12; p.glow.material.opacity = 0.78 + Math.sin(time * 2.1) * 0.1; }
    // La gente de fondo se mece apenas y gira un poco la cabeza.
    for (const v of visitors) {
      if (v.walk) {
        if (body) steerAway(v.walk, body, 1.5);
        const p = stepWander(v.walk, dt, v.speed);
        v.holder.position.x = p.x; v.holder.position.z = p.z;
        v.facing = Math.atan2(p.dirX, p.dirZ);
      }
      v.holder.rotation.y = v.facing + Math.sin(time * 0.5 + v.phase) * 0.08;
      v.holder.rotation.z = Math.sin(time * 1.1 + v.phase) * 0.012;
      v.holder.position.y = top + Math.max(0, Math.sin(time * 1.6 + v.phase)) * 0.012;
    }
  }

  return { hall, loadModels, loadExtras, addBridgeRails, update, colliders, adScreens, setAds, resetAds: () => adScreens.forEach((a) => a.userData.reset?.()) };
}

// Maqueta jugable del jefe del Mundo 1, el Generalista (spec 010, D133 a D137). Solo se monta con ?jefe=1.
// Une la lógica de la pelea (boss-math.js), la figura provisional (boss-figure.js) y las pantallas de revisión y resumen.
// Es estado del motor: no emite eventos hacia la aplicación, no aprueba nada y no guarda nada. La partida que se juega aquí
// es de demostración (zone-view.js la siembra en memoria). Los textos viven en content/es.js, bloque `boss`.

import { THREE } from './three.js';
import { createBossFigure } from './boss-figure.js';
import {
  BOSS, BOSS_PHASES, createFight, tickFight, bossPosition, resolveContact, registerStomp, registerFail,
  isGlowing, impactOf, tickFire, stepProjectile, projectileHits, orbPosition, orbBursting, createImpulse, tickImpulse, LEDGE, exampleReview, REVIEW_PIECES,
} from './boss-math.js';
import { playDashSound, playHitSound, vibrateLight } from './light-moment-sound.js';
import { openBossReview, openBossSummary } from '../screens/boss-screens.js';
import { WORLD_1_LAYOUT } from '../../content/world-1/layout.js';

const CYAN = 0x19c6e6;
const VIOLET = 0x7b5cff;
const GOLD = 0xffd36e;
const ORB_COLORS = [CYAN, VIOLET, 0xff7be0, GOLD];
const SPAWN = { x: 0, y: 0, z: 6 };
const PORTAL = { x: 8.3, z: 0, near: 2.4 }; // portal este de la sala (layout.plazaPortals, districtEast)
const REWARD_SPARKS = 10; // [Abierto] valor de partida de la spec (FR-031)

const basic = (color, opacity, extra = {}) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, ...extra });

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text; // texto plano
  return node;
}

/**
 * @param {object} deps
 * @param {ReturnType<import('./world.js').createWorld3d>} deps.world
 * @param {{ inventory: any, world3d: any }} deps.session Solo se lee (y, en la maqueta, se suman chispas en memoria).
 * @param {Record<string, any>} deps.texts Textos comunes (content/es.js).
 * @param {HTMLElement} deps.container Capa de pantallas.
 * @param {HTMLElement} deps.overlay Capa del marcador.
 * @param {Record<string, string>} deps.pieceNames
 * @param {Promise<unknown>} [deps.whenReady] Se cumple al quitar la pantalla de carga.
 * @param {(onEnd: () => void) => void} deps.playFullLight Cierra el mundo en memoria y muestra la luz completa con su momento.
 * @param {(zoneId: string | null) => void} [deps.onFix] "Corregir" (en la maqueta solo avisa).
 */
export function startBossMockup({ world, session, texts, container, overlay, pieceNames, whenReady = Promise.resolve(), playFullLight, onFix = () => {} }) {
  const t = texts.boss;
  const scene = world.scene;
  const hud = world.hud;
  const figure = createBossFigure();
  scene.add(figure.group);
  // Modelo 3D del jefe; si no carga, queda la figura provisional.
  Promise.resolve(world.loader?.load('generalista-pantallas')).then((gltf) => { if (!destroyed && gltf) figure.setModel(gltf); }).catch(() => {});
  const extras = new THREE.Group();
  scene.add(extras);

  // --- Lo que se dibuja del jefe: marca en el suelo, fragmentos, ondas ---
  const floorMarker = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.3, 40), basic(GOLD, 0));
  floorMarker.rotation.x = -Math.PI / 2; floorMarker.position.y = 0.04;
  extras.add(floorMarker);
  /** @type {Map<object, THREE.Group>} */
  const visuals = new Map();
  const orbGeometry = new THREE.SphereGeometry(0.3, 14, 10);
  const markerGeometry = new THREE.RingGeometry(0.7, 1.05, 32);
  const diskGeometry = new THREE.CircleGeometry(BOSS.ORB_BURST_RADIUS, 28);

  function visualOf(p) {
    let group = visuals.get(p);
    if (group) return group;
    group = new THREE.Group();
    if (p.kind === 'orb') {
      const color = ORB_COLORS[Math.floor(Math.random() * ORB_COLORS.length)];
      const ball = new THREE.Mesh(orbGeometry, basic(color, 0.95));
      const halo = new THREE.Mesh(orbGeometry, basic(color, 0.25)); halo.scale.setScalar(1.8);
      const mark = new THREE.Mesh(markerGeometry, basic(0xff6a8a, 0.2)); mark.rotation.x = -Math.PI / 2; mark.position.set(p.tx, 0.05, p.tz);
      const disk = new THREE.Mesh(diskGeometry, basic(0xffffff, 0)); disk.rotation.x = -Math.PI / 2; disk.position.set(p.tx, 0.06, p.tz);
      group.add(ball, halo, mark, disk);
      group.userData = { ball, halo, mark, disk };
    } else {
      const wall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, BOSS.RING_HEIGHT, 56, 1, true), basic(CYAN, 0.4));
      wall.position.y = BOSS.RING_HEIGHT / 2;
      const band = new THREE.Mesh(new THREE.RingGeometry(0.5, 1, 56), basic(VIOLET, 0.6));
      band.rotation.x = -Math.PI / 2; band.position.y = 0.06;
      group.add(wall, band);
      group.userData = { wall, band };
    }
    extras.add(group);
    visuals.set(p, group);
    return group;
  }
  function paintProjectile(p, time) {
    const group = visualOf(p);
    const u = group.userData;
    if (p.kind === 'orb') {
      const falling = p.t < p.fall;
      const pos = orbPosition(p);
      u.ball.visible = u.halo.visible = falling;
      u.ball.position.set(pos.x, pos.y, pos.z); u.halo.position.copy(u.ball.position);
      const k = Math.min(1, p.t / p.fall);
      u.mark.material.opacity = falling ? 0.25 + 0.55 * k * (0.6 + 0.4 * Math.sin(time * 18)) : 0.2;
      u.mark.scale.setScalar(1.2 - 0.2 * k);
      u.disk.material.opacity = orbBursting(p) ? 0.85 * (1 - (p.t - p.fall) / p.burst) : 0;
    } else {
      const r = Math.max(0.05, p.r);
      const live = p.t > p.telegraph;
      group.visible = true;
      // Antes de abrirse avisa con un destello en el pie del reactor.
      const shown = live ? r : 2.5 + 0.1 * Math.sin(time * 30);
      u.wall.geometry.dispose(); u.wall.geometry = new THREE.CylinderGeometry(shown + 0.25, shown + 0.25, BOSS.RING_HEIGHT, 56, 1, true);
      u.band.geometry.dispose(); u.band.geometry = new THREE.RingGeometry(Math.max(0.05, shown - BOSS.RING_WIDTH / 2), shown + BOSS.RING_WIDTH / 2, 56);
      const fade = live ? Math.min(1, (BOSS.RING_MAX - p.r) / 1.5) : 0.5;
      u.wall.material.opacity = 0.35 * fade; u.band.material.opacity = 0.7 * fade;
    }
  }
  function disposeVisual(p) {
    const group = visuals.get(p);
    if (!group) return;
    extras.remove(group);
    group.traverse((o) => { if (o.material) o.material.dispose?.(); if (o.geometry && p.kind === 'ring') o.geometry.dispose?.(); });
    visuals.delete(p);
  }

  // --- Marcador de la pelea y globos de texto (el de PIX es el del marcador; el del Generalista es propio) ---
  const lifePips = [0, 1, 2].map(() => el('span', 'boss-pip'));
  const lifeHint = el('p', 'boss-hint', '');
  const lifeBar = el('div', 'boss-life', undefined);
  lifeBar.setAttribute('role', 'status');
  lifeBar.setAttribute('aria-label', t.lifeLabel);
  const barTrail = el('span', 'boss-bar-trail');
  const barFill = el('span', 'boss-bar-fill');
  const bar = el('span', 'boss-bar');
  bar.append(barTrail, barFill);
  lifeBar.append(el('span', 'boss-life-name', t.name), bar, el('span', 'boss-pips', undefined), lifeHint);
  lifeBar.querySelector('.boss-pips').append(...lifePips);
  lifeBar.hidden = true;
  const tag = el('div', 'boss-demo-tag', t.demoTag);
  const sayBox = el('div', 'boss-say');
  sayBox.hidden = true;
  const sayName = el('span', 'boss-say-name', 'GENERALISTA');
  const sayText = el('span', 'boss-say-text', '');
  sayBox.append(sayName, sayText);
  const flash = el('div', 'boss-flash');
  const hitFlash = el('div', 'boss-hit-flash'); // destello blanco y dorado del golpe
  const hitCount = el('div', 'boss-hit-count'); // "1/3", "2/3", "3/3" grande en el centro
  hitCount.setAttribute('aria-hidden', 'true');
  overlay.append(lifeBar, tag, sayBox, flash, hitFlash, hitCount);
  const restart = (node, cls) => { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); };

  let sayLeft = 0;
  function generalistSays(text, seconds = 4.5) { sayText.textContent = text; sayBox.hidden = false; sayLeft = seconds; }
  const pixSays = (text, ms = 6000) => hud.say(text, { ms });
  function paintLife(fight) {
    lifePips.forEach((pip, i) => pip.classList.toggle('lost', i < fight.hits));
    const left = `${Math.round(((BOSS.HITS_TO_WIN - fight.hits) / BOSS.HITS_TO_WIN) * 100)}%`;
    barFill.style.width = left;
    setTimeout(() => { barTrail.style.width = left; }, 450); // la estela dorada baja un instante después
    lifeHint.textContent = isGlowing(fight) ? t.now : fight.phase === BOSS_PHASES.DEFEATED ? '' : t.wait;
    lifeBar.classList.toggle('is-open', isGlowing(fight));
  }

  // --- Estado ---
  let stage = 'waiting'; // waiting → intro → fight → defeated → review → summary → closing → done
  let stageT = 0;
  let fight = createFight();
  const projectiles = [];
  let prevY = null;
  let invulnerable = 0;
  let respawn = null; // { t, moved }
  let appear = 0;
  let dissolve = 0;
  const spoke = { intro: false, pix: false, glow: false, low: false, portal: false };
  const impulse = createImpulse();
  let impulseUnlocked = false;
  let screenUi = null;
  let portal = null;
  let portalSaid = 0;
  const puffs = [];
  let time = 0;
  let destroyed = false;
  let hitStop = 0;     // pausa de impacto que queda (s)
  let hitHold = null;  // dónde se queda el avatar durante la pausa y con qué rebote sale
  const waves = [];    // ondas de luz del golpe

  whenReady.then(() => { if (!destroyed && stage === 'waiting') { stage = 'intro'; stageT = 0; } });

  function fail() {
    if (invulnerable > 0 || respawn) return;
    invulnerable = BOSS.INVULNERABLE_SECONDS;
    registerFail(fight);
    respawn = { t: 0, moved: false };
    for (const p of projectiles.splice(0)) disposeVisual(p);
    // Chispas como D48: la sesión descuenta el porcentaje y el marcador lo muestra.
    Promise.resolve(session.registerFailure?.('enemy')).then((r) => { if (r?.ok) { hud.setSparks(r.sparks); hud.flashLoss(r.lost); } }).catch(() => {});
    flash.classList.remove('on'); void flash.offsetWidth; flash.classList.add('on');
    pixSays(t.pix.fail, 4000);
  }

  // Drones de spam (D146): no se retiran al empezar la pelea; se suman dos y los de la plaza van a la velocidad de pelea.
  // Al vencer al jefe vuelven a como estaban en la sala.
  const fightDroneIds = WORLD_1_LAYOUT.bossFightDrones.map((d) => d.id);
  const plazaDroneIds = WORLD_1_LAYOUT.enemies.filter((d) => d.id.startsWith('spam-plaza')).map((d) => d.id);
  let dronesEngaged = false;
  function engageDrones() {
    if (dronesEngaged || !world.enemies) return;
    dronesEngaged = true;
    world.enemies.addEnemies(WORLD_1_LAYOUT.bossFightDrones);
    for (const id of plazaDroneIds) world.enemies.setSpeed(id, WORLD_1_LAYOUT.bossFightSpeed);
  }
  function releaseDrones() {
    if (!dronesEngaged || !world.enemies) return;
    dronesEngaged = false;
    world.enemies.removeEnemies(fightDroneIds);
    for (const id of plazaDroneIds) world.enemies.setSpeed(id);
  }

  function defeat() {
    releaseDrones();
    stage = 'defeated'; stageT = 0;
    for (const p of projectiles.splice(0)) disposeVisual(p);
    world.setTuning(null);
    floorMarker.material.opacity = 0;
    setTimeout(() => { lifeBar.hidden = true; }, 1800); // la barra se ve vaciarse antes de irse
    generalistSays(t.generalist.defeated, 5);
    pixSays(t.pix.won, 5000);
  }

  function openReview() {
    stage = 'review';
    world.setScreenOpen(true);
    sayBox.hidden = true;
    const review = exampleReview(t.review);
    pixSays(t.pix.reviewDone, 5000);
    const ui = openBossReview({
      container, texts, review, pieceNames,
      onFix: (pieceId) => onFix(pieceId),
      onContinue() { const decided = ui.decided(); ui.close(); openSummary(review, decided); },
    });
    screenUi = ui;
  }

  function openSummary(review, decided) {
    stage = 'summary';
    const pieces = REVIEW_PIECES.map((pieceId) => ({ pieceId, content: session.inventory.get(pieceId)?.content ?? t.summary.sample[pieceId] }));
    const accepted = review.filter((r) => r.status === 'warn' && decided.get(r.pieceId) === 'kept').map((r) => r.pieceId);
    screenUi = openBossSummary({
      container, texts, pieces, pieceNames, accepted,
      onApprove() { screenUi?.close(); screenUi = null; close(); },
    });
  }

  function close() {
    stage = 'closing'; stageT = 0;
    world.setScreenOpen(false);
    // Luz completa del avatar con su momento; al terminar caen las chispas y se enciende el portal.
    playFullLight(() => {
      session.world3d.sparks += REWARD_SPARKS;
      hud.setSparks(session.world3d.sparks); hud.pulseSparks();
      lightPortal();
      pixSays(t.pix.closed, 4000);
      stage = 'done'; stageT = 0;
      setTimeout(() => { if (!destroyed) showSkillCard(); }, 1800);
    });
  }

  // --- Impulso (D135): el momento de la habilidad, la isla de la primera vez y los efectos ---
  let skillCard = null;
  let ledge = null;
  let firstDash = false;
  const trail = [];
  const sparksOnLedge = [];

  function buildLedge() {
    if (ledge) return;
    const group = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(LEDGE.w, 0.8, LEDGE.d), [0xd3daee, 0xd3daee, 0xf8fbff, 0xd3daee, 0xd3daee, 0xd3daee].map((c) => new THREE.MeshStandardMaterial({ color: c, metalness: 0.3, roughness: 0.4 })));
    body.position.set(LEDGE.x, LEDGE.top - 0.4, LEDGE.z);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(LEDGE.w + 0.04, 0.06, LEDGE.d + 0.04), basic(GOLD, 0.9));
    edge.position.set(LEDGE.x, LEDGE.top - 0.08, LEDGE.z);
    const halo = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.6, 40), basic(CYAN, 0.35));
    halo.rotation.x = -Math.PI / 2; halo.position.set(LEDGE.x, LEDGE.top + 0.05, LEDGE.z);
    group.add(body, edge, halo);
    for (const [x, z] of LEDGE.sparks) {
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), basic(GOLD, 0.95));
      star.position.set(x, LEDGE.top + 0.9, z);
      group.add(star);
      sparksOnLedge.push({ star, x, z, taken: false });
    }
    scene.add(group);
    const box = { minX: LEDGE.x - LEDGE.w / 2, maxX: LEDGE.x + LEDGE.w / 2, minZ: LEDGE.z - LEDGE.d / 2, maxZ: LEDGE.z + LEDGE.d / 2, minY: LEDGE.top - 0.8, maxY: LEDGE.top };
    world.boxes.push(box);
    ledge = { group, box, halo };
  }

  function dismissSkillCard() {
    if (!skillCard) return;
    const card = skillCard; skillCard = null;
    window.removeEventListener('pointerdown', dismissSkillCard, true); window.removeEventListener('keydown', dismissSkillCard, true);
    card.style.opacity = '0'; setTimeout(() => card.remove(), 350);
    pixSays(t.pix.impulse, 9000);
  }

  function showSkillCard() {
    if (destroyed || skillCard) return;
    impulseUnlocked = true;
    buildLedge();
    const card = el('div', 'boss-skill');
    card.setAttribute('role', 'status');
    card.append(el('div', 'boss-skill-title', t.skill.title), el('div', 'boss-skill-hint', t.skill.hint), el('div', 'boss-skill-tap', t.skill.tap));
    overlay.append(card);
    requestAnimationFrame(() => { card.style.opacity = '1'; card.style.transform = 'translate(-50%, 0) scale(1)'; });
    skillCard = card;
    vibrateLight([40, 30, 60]);
    setTimeout(() => { if (skillCard === card) { window.addEventListener('pointerdown', dismissSkillCard, true); window.addEventListener('keydown', dismissSkillCard, true); } }, 500);
    setTimeout(() => { if (skillCard === card) dismissSkillCard(); }, 8000);
  }

  function dashEffects(body) {
    playDashSound(); vibrateLight(25);
    // Destello en los pies: dos anillos y un disco.
    puff(body.x, body.y, body.z);
    const disk = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24), basic(0xffffff, 0.9));
    disk.rotation.x = -Math.PI / 2; disk.position.set(body.x, body.y + 0.06, body.z);
    extras.add(disk); puffs.push({ mesh: disk, t: 0 });
    if (!firstDash) { firstDash = true; setTimeout(() => { if (!destroyed) pixSays(t.pix.impulseFirst, 5000); }, 500); }
  }

  function tickTrail(dt, body, dashing) {
    if (dashing) {
      const glow = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), basic(Math.random() < 0.5 ? 0x19c6e6 : 0xffc94a, 0.75));
      glow.position.set(body.x, body.y + 0.8, body.z);
      extras.add(glow); trail.push({ mesh: glow, t: 0 });
    }
    for (let i = trail.length - 1; i >= 0; i--) {
      const p = trail[i]; p.t += dt;
      p.mesh.scale.setScalar(Math.max(0.05, 1 - p.t * 2.2)); p.mesh.material.opacity = Math.max(0, 0.8 - p.t * 2);
      if (p.t > 0.45) { extras.remove(p.mesh); p.mesh.geometry.dispose(); p.mesh.material.dispose(); trail.splice(i, 1); }
    }
    for (const sp of sparksOnLedge) {
      if (sp.taken) continue;
      sp.star.rotation.y = time * 2; sp.star.position.y = LEDGE.top + 0.9 + Math.sin(time * 3 + sp.x) * 0.1;
      if (Math.hypot(body.x - sp.x, body.z - sp.z) < 0.9 && Math.abs(body.y - LEDGE.top) < 1.6) {
        sp.taken = true; extras.remove(sp.star); sp.star.visible = false;
        session.world3d.sparks += 1; hud.setSparks(session.world3d.sparks); hud.pulseSparks();
      }
    }
  }

  function lightPortal() {
    const group = new THREE.Group();
    group.position.set(PORTAL.x, 0, PORTAL.z);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.07, 10, 48), basic(GOLD, 0.95));
    ring.rotation.y = Math.PI / 2; ring.position.y = 1.65;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 3.8, 24, 1, true), basic(0x7be8ff, 0.16));
    beam.position.y = 1.9;
    const light = new THREE.PointLight(0x7be8ff, 3, 8); light.position.set(-0.8, 1.8, 0);
    group.add(ring, beam, light);
    scene.add(group);
    portal = { group, ring, beam, light };
  }

  function puff(x, y, z) {
    const mesh = new THREE.Mesh(new THREE.RingGeometry(0.25, 0.4, 24), basic(0xbff6ff, 0.9));
    mesh.rotation.x = -Math.PI / 2; mesh.position.set(x, y + 0.05, z);
    extras.add(mesh);
    puffs.push({ mesh, t: 0 });
  }

  // --- El golpe al pisarlo: pausa, destello, onda, holograma roto, sonido, vibración, marcador grande y rebote alto ---
  function stompEffects(impact, pos, body) {
    hitStop = impact.hitStop;
    hitHold = { x: body.x, y: body.y, z: body.z, bounce: impact.bounce };
    Object.assign(body, { vx: 0, vy: 0, vz: 0, onGround: false, dash: null });
    figure.hurt(impact.strength);
    // Ondas de luz: un anillo plano en el suelo del jefe y otro que mira a la cámara, más grandes en el último golpe.
    for (const [flat, color, size] of [[true, GOLD, 1], [false, 0xffffff, 0.8], [false, CYAN, 1.15]]) {
      const mesh = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.0, 64), basic(color, 0.95));
      mesh.position.set(pos.x, pos.y, pos.z);
      if (flat) { mesh.rotation.x = -Math.PI / 2; mesh.position.y = pos.y + 0.9; }
      extras.add(mesh);
      waves.push({ mesh, t: 0, flat, reach: (impact.final ? 11 : 7) * size * (0.8 + 0.2 * impact.strength) });
    }
    puff(body.x, body.y, body.z);
    playHitSound({ strength: impact.strength, final: impact.final });
    vibrateLight(impact.vibrate);
    hitFlash.classList.toggle('is-final', impact.final);
    restart(hitFlash, 'on');
    hitCount.textContent = impact.label;
    hitCount.classList.toggle('is-final', impact.final);
    restart(hitCount, 'on');
  }

  function tickWaves(dt) {
    const camera = world.view?.camera;
    for (let i = waves.length - 1; i >= 0; i--) {
      const w = waves[i]; w.t += dt;
      const k = Math.min(1, w.t / 0.7);
      w.mesh.scale.setScalar(0.3 + (1 - (1 - k) * (1 - k)) * w.reach);
      w.mesh.material.opacity = 0.95 * (1 - k);
      if (!w.flat && camera) w.mesh.quaternion.copy(camera.quaternion);
      if (k >= 1) { extras.remove(w.mesh); w.mesh.geometry.dispose(); w.mesh.material.dispose(); waves.splice(i, 1); }
    }
  }

  // --- Cada cuadro (lo llama el bucle del mundo, a paso variable; la física del personaje ya avanzó a paso fijo) ---
  function frame(dt, info) {
    if (destroyed) return;
    time += dt; stageT += dt;
    const body = world.body;
    if (prevY === null) prevY = body.y;

    if (sayLeft > 0) { sayLeft -= dt; if (sayLeft <= 0) sayBox.hidden = true; }
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i]; p.t += dt;
      p.mesh.scale.setScalar(1 + p.t * 6); p.mesh.material.opacity = Math.max(0, 0.9 - p.t * 2.4);
      if (p.t > 0.4) { extras.remove(p.mesh); p.mesh.geometry.dispose(); p.mesh.material.dispose(); puffs.splice(i, 1); }
    }
    if (portal) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 3);
      portal.ring.material.opacity = 0.7 + 0.3 * pulse; portal.ring.scale.setScalar(1 + 0.04 * pulse);
      portal.beam.material.opacity = 0.1 + 0.1 * pulse; portal.light.intensity = 2.4 + 1.6 * pulse;
    }

    tickWaves(dt);
    // Pausa de impacto: el avatar y la pelea se quedan quietos un instante; al acabar sale el rebote alto.
    if (hitStop > 0 && hitHold) {
      hitStop -= dt;
      Object.assign(body, { x: hitHold.x, y: hitHold.y, z: hitHold.z, vx: 0, vy: 0, vz: 0, onGround: false, dash: null });
      if (stage === 'fight' || stage === 'defeated') paintFigure(bossPosition(fight), body, dt);
      if (hitStop <= 0) { Object.assign(body, { vy: hitHold.bounce, forcedLift: true, onGround: false, coyote: 0 }); hitHold = null; }
      prevY = body.y;
      return;
    }
    // Impulso (D135): tras vencerlo, otro toque de "Saltar" en el aire da un pequeño avance.
    const push = tickImpulse(impulse, body, { dt, jumpPressed: Boolean(info?.jumpPressed), unlocked: impulseUnlocked });
    if (push) {
      // Un impulso de verdad: unos instantes de velocidad alta y un empuje hacia arriba; la física lo sostiene (physics3d: body.dash).
      body.dash = { vx: push.vx, vz: push.vz, t: push.t };
      body.vy = Math.max(body.vy, push.lift); body.forcedLift = true;
      dashEffects(body);
    }
    tickTrail(dt, body, Boolean(body.dash));

    const aim = { x: body.x, z: body.z };
    if (stage === 'intro') {
      appear = Math.min(1, stageT / 1.4);
      if (stageT < 4) hud.say(''); // el saludo de siempre de PIX no tapa al jefe en su aparición
      figure.group.position.set(0, BOSS.HIGH_Y, 0);
      if (!spoke.intro && stageT > 0.8) { spoke.intro = true; generalistSays(t.generalist.appear, 5); }
      if (!spoke.pix && stageT > 4.2) { spoke.pix = true; pixSays(t.pix.intro, 6500); }
      if (stageT > 6.5) { stage = 'fight'; stageT = 0; fight = createFight(); lifeBar.hidden = false; paintLife(fight); engageDrones(); }
    } else if (stage === 'fight' && screenUi) {
      // Con la ayuda abierta la pelea espera: no suelta nada ni cuenta fallos.
      paintFigure(bossPosition(fight), body, 0);
    } else if (stage === 'fight') {
      const changes = tickFight(fight, dt, aim);
      if (changes.includes(BOSS_PHASES.OPEN)) { paintLife(fight); if (!spoke.glow) { spoke.glow = true; pixSays(t.pix.glow, 4500); } }
      if (changes.length > 0) paintLife(fight);
      const pos = bossPosition(fight);
      invulnerable = Math.max(0, invulnerable - dt);

      for (const shot of tickFire(fight, dt, aim, pos)) projectiles.push(shot);
      for (let i = projectiles.length - 1; i >= 0; i--) {
        const p = projectiles[i];
        stepProjectile(p, dt);
        if (p.done) { disposeVisual(p); projectiles.splice(i, 1); continue; }
        paintProjectile(p, time);
        if (!respawn && projectileHits(p, body)) fail();
      }

      if (!respawn) {
        const contact = resolveContact({ fight, body, prevY, pos, invulnerable: invulnerable > 0 });
        if (contact === 'stomp') {
          const result = registerStomp(fight);
          const impact = impactOf(result.hits);
          stompEffects(impact, pos, body);
          paintLife(fight);
          for (const p of projectiles.splice(0)) disposeVisual(p);
          if (result.won) defeat();
          else generalistSays(result.hits === 1 ? t.generalist.hit1 : t.generalist.hit2, 3.5);
        } else if (contact === 'bounce') {
          Object.assign(body, { vy: 8, forcedLift: true, onGround: false, coyote: 0 });
        } else if (contact === 'side') {
          const away = Math.atan2(body.x - pos.x, body.z - pos.z);
          body.vx = Math.sin(away) * 6; body.vz = Math.cos(away) * 6; body.vy = 5; body.onGround = false;
          fail();
        }
      }
      // Marca en el suelo donde va a bajar y, después, donde se le cae encima.
      const low = fight.phase === BOSS_PHASES.DESCEND || fight.phase === BOSS_PHASES.OPEN || fight.phase === BOSS_PHASES.RISE;
      floorMarker.position.x = pos.x; floorMarker.position.z = pos.z;
      floorMarker.material.opacity = low ? (isGlowing(fight) ? 0.55 + 0.25 * Math.sin(time * 9) : 0.3) : 0;
      floorMarker.material.color.setHex(isGlowing(fight) ? GOLD : VIOLET);

      if (respawn) {
        respawn.t += dt;
        if (!respawn.moved && respawn.t > 0.4) { respawn.moved = true; world.placeAt(SPAWN, { yaw: 0 }); }
        if (respawn.t >= BOSS.RESPAWN_SECONDS) respawn = null;
      }
      if (fight.hits === 2 && !spoke.low) { spoke.low = true; setTimeout(() => { if (!destroyed && stage === 'fight') generalistSays(t.generalist.lowLife, 3.5); }, 900); }
      paintFigure(pos, body, dt);
    } else if (stage === 'defeated') {
      dissolve = Math.min(1, stageT / 2.2);
      paintFigure(bossPosition(fight), body, dt);
      if (stageT > 3) { figure.group.visible = false; openReview(); }
    } else if (stage === 'done') {
      // Portal: al acercarse, PIX dice que el Mundo 2 está en construcción (D136).
      const near = Math.hypot(body.x - PORTAL.x, body.z - PORTAL.z) < PORTAL.near;
      portalSaid = Math.max(0, portalSaid - dt);
      if (near && portalSaid === 0) { pixSays(spoke.portal ? t.pix.portalAgain : t.pix.portal, 6000); spoke.portal = true; portalSaid = 14; }
    }
    if (stage === 'intro') figure.update(time, dt, { glow: 0, damage: 0, dissolve: 0, appear });
    prevY = body.y;
  }

  function paintFigure(pos, body, dt) {
    figure.group.position.set(pos.x, pos.y + Math.sin(time * 1.6) * 0.08, pos.z);
    figure.group.rotation.y = Math.atan2(body.x - pos.x, body.z - pos.z);
    figure.update(time, dt, { glow: isGlowing(fight) ? 1 : 0, damage: fight.hits, dissolve, appear: 1 });
  }

  return {
    frame,
    /** Estado para pruebas en el navegador. */
    /** Atajo de depuración: da por vencido al jefe sin jugar la pelea. */
    debugWin: () => { if (stage === 'fight' || stage === 'intro') { stage = 'fight'; for (let i = 0; i < BOSS.HITS_TO_WIN; i += 1) registerStomp(fight); defeat(); } },
    debugSkill: () => showSkillCard(),
    /** Atajo de depuración: provoca un golpe como si lo pisaran (n = golpes acumulados tras este, 1 a 3). */
    debugStomp: (n = 1) => {
      if (stage === 'intro') { stage = 'fight'; stageT = 0; fight = createFight(); lifeBar.hidden = false; engageDrones(); }
      if (stage !== 'fight') return;
      fight.hits = Math.max(0, n - 1);
      const result = registerStomp(fight);
      stompEffects(impactOf(result.hits), bossPosition(fight), world.body);
      paintLife(fight);
      if (result.won) defeat(); else generalistSays(result.hits === 1 ? t.generalist.hit1 : t.generalist.hit2, 3.5);
    },
    debug: () => ({ firstDash, ledge: Boolean(ledge), stage, fight: { ...fight }, projectiles: projectiles.length, impulseUnlocked, invulnerable, respawn: Boolean(respawn) }),
    destroy() {
      destroyed = true;
      releaseDrones();
      for (const p of projectiles.splice(0)) disposeVisual(p);
      scene.remove(figure.group, extras);
      figure.dispose();
      skillCard?.remove(); window.removeEventListener('pointerdown', dismissSkillCard, true); window.removeEventListener('keydown', dismissSkillCard, true);
      if (ledge) { scene.remove(ledge.group); const i = world.boxes.indexOf(ledge.box); if (i >= 0) world.boxes.splice(i, 1); }
      lifeBar.remove(); tag.remove(); sayBox.remove(); flash.remove(); hitFlash.remove(); hitCount.remove(); screenUi?.close?.();
      if (portal) scene.remove(portal.group);
    },
  };
}

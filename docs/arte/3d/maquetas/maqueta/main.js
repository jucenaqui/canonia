// Arranque de la maqueta jugable (D77): carga, bucle, cámara, controles y cambio de modo.
// Reutiliza la escena, la física, los controles, el protagonista y los modelos del juego.

import { THREE } from '../../../../../src/presentation/world3d/three.js';
import { createScene } from '../../../../../src/presentation/world3d/scene.js';
import { createAssetLoader } from '../../../../../src/presentation/world3d/assets.js';
import { createControls, TURN } from '../../../../../src/presentation/world3d/controls.js';
import { createHero } from '../../../../../src/presentation/world3d/hero.js';
import { createBody, advance, moveFromStick } from '../../../../../src/presentation/world3d/physics3d.js';
import { clampPitch } from '../../../../../src/presentation/world3d/camera-math.js';
import { createUi, createVoice } from './ui.js';
import { createConfetti } from './comun.js';
import { createClimb } from './escalada.js';
import { createHood } from './barrio.js';

const MODELS = [
  'heroe-correr', 'heroe-quieto', 'heroe-saltar', 'pix', 'visitante-a', 'visitante-b', 'plataforma', 'jardinera',
  'portal', 'spam', 'maquina-recomendar', 'maquina-digitales', 'maquina-ugc',
];
const BACKGROUND = 'assets/backgrounds/pix-central-isla.jpg';
// En la maqueta un toque corto ya da el salto completo (en el juego, soltar pronto lo recorta).
const TAP_JUMP_SECONDS = 0.3;
const BASE_PITCH = 0.1;

const $ = (id) => document.getElementById(id);
const canvas = $('stage3d');
const view = createScene(canvas);
const loader = createAssetLoader({
  onSettled: () => {
    settled++;
    const ratio = Math.min(1, settled / MODELS.length);
    $('loadingBar').style.transform = `scaleX(${ratio})`;
    $('loadingText').textContent = `Cargando los modelos… ${Math.round(ratio * 100)} %`;
  },
});
let settled = 0;

function fitCamera() {
  view.camera.fov = canvas.clientWidth < canvas.clientHeight ? 66 : 55;
  view.camera.updateProjectionMatrix();
}
fitCamera();
new ResizeObserver(fitCamera).observe(canvas);

new THREE.TextureLoader().load(BACKGROUND, (texture) => {
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.repeat.x = -1;
  const radius = 130;
  const sky = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, (2 * Math.PI * radius) / 4, 96, 1, true),
    new THREE.MeshBasicMaterial({ map: texture, side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.position.y = 6; sky.renderOrder = -1;
  view.scene.add(sky);
}, undefined, () => {});

const body = createBody({ x: 0, y: 0, z: 4 });
const hero = createHero({ scene: view.scene, loader });
const controls = createControls({ container: $('overlay3d'), dragSurface: canvas, labels: { jump: 'Saltar', action: '', stick: 'Moverse' } });
const voice = createVoice($('voiceButton'));
const ui = createUi({ camera: view.camera, canvas, controls, voice });
const confetti = createConfetti(view.scene);

let yaw = 0;
let pitch = BASE_PITCH;
let turning = 0;
let jumpTimer = 0;
let actionText = null;
let focus = null;
let focusAmount = 0;
let focusLast = null;
let generation = 0;
const timers = [];
let time = 0;

const ctx = {
  scene: view.scene, loader, boxes: [], body, ui, confetti,
  teleport(x, y, z) {
    Object.assign(body, { x, y, z, vx: 0, vy: 0, vz: 0, face: Math.PI, onGround: true, coyote: 0, jumpBuffer: 0, accumulator: 0, safe: { x, y, z } });
    body.tune = { coyote: 0.16, jump: 12 };
    jumpTimer = 0;
    yaw = 0; pitch = BASE_PITCH;
    view.snapCamera(); hero.snapPix();
  },
  setAction(text) { if (text !== actionText) { actionText = text; controls.setAction(text); } },
  /** Vista fija temporal de la cámara (o null para volver detrás del personaje). */
  focus(pose) { focus = pose; },
  /** Ejecuta algo más tarde, salvo que antes se cambie de modo. */
  later(ms, run) { timers.push({ left: ms / 1000, run, generation }); },
  setMode,
};

const modes = { climb: createClimb(ctx), hood: createHood(ctx) };
let mode = null;

function setMode(name) {
  generation++;
  voice.stop();
  mode?.stop();
  actionText = null; controls.setAction(null);
  focus = null; focusAmount = 0;
  mode = modes[name];
  $('modeClimb').setAttribute('aria-selected', String(name === 'climb'));
  $('modeHood').setAttribute('aria-selected', String(name === 'hood'));
  mode.start();
}
$('modeClimb').addEventListener('click', (e) => { setMode('climb'); e.currentTarget.blur(); });
$('modeHood').addEventListener('click', (e) => { setMode('hood'); e.currentTarget.blur(); });

for (const [id, direction] of [['turnLeft', 1], ['turnRight', -1]]) {
  const button = $(id);
  button.addEventListener('pointerdown', (event) => { event.preventDefault(); turning = direction; button.setPointerCapture?.(event.pointerId); });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(type, () => { turning = 0; });
  button.addEventListener('contextmenu', (event) => event.preventDefault());
  button.addEventListener('click', (event) => { if (event.detail === 0) yaw += direction * 0.5; }); // teclado
}

const look = new THREE.Vector3();
const direction = new THREE.Vector3();
function applyFocus(dt) {
  if (focus) focusLast = focus;
  focusAmount += ((focus ? 1 : 0) - focusAmount) * Math.min(1, dt * 4);
  const { camera } = view;
  const w = canvas.clientWidth; const h = canvas.clientHeight;
  if (focusAmount < 0.01 || !focusLast) { if (camera.view?.enabled) camera.clearViewOffset(); return; }
  look.copy(camera.position).add(camera.getWorldDirection(direction).multiplyScalar(10));
  camera.position.lerp(new THREE.Vector3().copy(focusLast.position), focusAmount);
  look.lerp(new THREE.Vector3().copy(focusLast.lookAt), focusAmount);
  camera.lookAt(look);
  // Sube la imagen para que la escena quede por encima de la tarjeta.
  camera.setViewOffset(w, h, 0, h * (focusLast.shift ?? 0) * focusAmount, w, h);
}

let last = performance.now();
function frame(now) {
  // En teléfonos lentos el juego no se ralentiza: hasta 0,1 s por cuadro (la física va a paso fijo).
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  tick(dt);
  view.render();
  ui.updateTags();
  requestAnimationFrame(frame);
}

/** Avanza el juego un cuadro (sin dibujar). */
function tick(dt) {
  time += dt;
  const input = controls.snapshot(dt);
  yaw += input.yawDelta + turning * TURN.perSecond * dt;
  pitch = clampPitch(pitch + input.pitchDelta);
  if (input.jumpPressed) jumpTimer = TAP_JUMP_SECONDS;
  jumpTimer = Math.max(0, jumpTimer - dt);
  const move = moveFromStick(input.stick, yaw);
  // Con una tarjeta abierta el personaje queda quieto, aunque estuviera en el aire.
  if (!ui.cardOpen) {
    const { fell } = advance(body, { ...move, jumpHeld: input.jumpHeld || jumpTimer > 0, jumpPressed: input.jumpPressed }, ctx.boxes, dt);
    if (fell) body.y = -20; // cada modo decide dónde reaparecer
  }
  mode.update(dt, time, { actionPressed: input.actionPressed });
  for (let i = timers.length - 1; i >= 0; i--) {
    const timer = timers[i];
    timer.left -= dt;
    if (timer.left > 0) continue;
    timers.splice(i, 1);
    if (timer.generation === generation) timer.run();
  }
  confetti.update(dt);
  view.followPlayer(body, yaw, dt, pitch);
  applyFocus(dt);
  hero.update(body, dt, time, ctx.boxes);
}

async function boot() {
  await Promise.all([hero.loadModels(), ...MODELS.filter((n) => !n.startsWith('heroe') && n !== 'pix').map((n) => loader.load(n))]);
  $('loadingTrack').hidden = true;
  $('loadingText').textContent = 'Listo. Palanca para moverte, botón para saltar, desliza la pantalla para mirar.';
  const enter = $('enterButton');
  enter.hidden = false;
  enter.addEventListener('click', () => {
    const splash = $('loading3d');
    splash.dataset.ready = '1';
    splash.classList.add('is-done');
    setTimeout(() => { splash.hidden = true; }, 600);
    setMode('climb');
    last = performance.now();
    requestAnimationFrame(frame);
  }, { once: true });
}
boot();

// Silueta de luz del protagonista (D88, D90, D92). Diseño aprobado: docs/arte/3d/maquetas/evolucion-avatar.html.
// Cambia el material del modelo (gris algo translúcido; contorno de luz y luz que sube por el cuerpo con un
// shader) y dibuja los rasgos con formas simples sobre los huesos: núcleo dorado, anillo de audiencia,
// brazaletes y tobilleras que laten, y la estrella de la meta. Sin luces nuevas: todo es emisivo.
// Qué rasgos hay encendidos lo decide hero-light-math.js (puro, con pruebas); aquí solo se dibuja.

import { THREE } from './three.js';
import {
  TRAIT_KEYS, BEAT_OF_FLOOR, DEFAULT_FLOW_COLOR, DEFAULT_FLOOR,
  popScale, flashAmount, reviewBlink, CELEBRATION_SECONDS,
} from './hero-light-math.js';
import { MOMENT, sweepProgress, momentFlash, momentPopScale, spiralSpark } from './light-moment-math.js';
import { trailPoints } from './light-jump-math.js';

const SPARK_COUNT = 150;
const FLOW_HEIGHT = 1.7; // hasta dónde sube la luz del nicho, en metros desde los pies (el avatar mide 1,55)
const BAND_BONES = ['LeftHand', 'RightHand', 'LeftFoot', 'RightFoot'];

function prefersReducedMotion() {
  try { return Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches); } catch { return false; }
}

function haloTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const g = canvas.getContext('2d');
  const gradient = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255,214,120,0.9)');
  gradient.addColorStop(0.4, 'rgba(255,192,77,0.35)');
  gradient.addColorStop(1, 'rgba(255,192,77,0)');
  g.fillStyle = gradient; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

/**
 * @param {{ scene: THREE.Scene, group: THREE.Group }} deps `group` es el grupo del protagonista (se mueve con el cuerpo).
 */
export function createHeroLight({ scene, group }) {
  const reduced = prefersReducedMotion();
  const U = {
    uRimColorA: { value: new THREE.Color(0x19c6e6) }, uRimColorB: { value: new THREE.Color(0x7b5cff) }, uRim: { value: 0 },
    uFlowColor: { value: new THREE.Color(DEFAULT_FLOW_COLOR) }, uFlow: { value: 0 }, uFlowH: { value: 0 }, uTime: { value: 0 },
    uFull: { value: 0 }, uBaseY: { value: 0 }, uBurst: { value: 0 }, uSweepY: { value: -10 },
  };
  let heroMat = null;
  function makeMaterial(map) {
    const mat = new THREE.MeshStandardMaterial({ color: 0x8f97aa, roughness: 0.55, metalness: 0.05, transparent: true, opacity: 0.6, side: THREE.FrontSide });
    if (map) mat.map = map;
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vWorldY;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvWorldY = (modelMatrix * vec4(transformed, 1.0)).y;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying float vWorldY; uniform vec3 uRimColorA; uniform vec3 uRimColorB; uniform float uRim;
uniform vec3 uFlowColor; uniform float uFlow; uniform float uFlowH; uniform float uTime; uniform float uFull; uniform float uBaseY; uniform float uBurst; uniform float uSweepY;`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
float wy = vWorldY - uBaseY;
float fres = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.2);
float hy = clamp(wy / 1.6, 0.0, 1.0);
totalEmissiveRadiance += mix(uRimColorB, uRimColorA, hy) * fres * uRim + vec3(0.22, 0.26, 0.42) * uFull;
float under = step(wy, uFlowH);
float wave = 0.55 + 0.45 * sin(wy * 14.0 - uTime * 3.0);
float band = exp(-pow((wy - uSweepY) / 0.14, 2.0));
totalEmissiveRadiance += mix(vec3(0.1, 0.9, 1.0), vec3(1.0, 0.82, 0.4), clamp(wy / 1.6, 0.0, 1.0)) * band * 2.2 * step(-5.0, uSweepY);
totalEmissiveRadiance += vec3(1.0, 0.9, 0.62) * uBurst * 1.5;
totalEmissiveRadiance += uFlowColor * uFlow * under * (0.25 + 0.3 * wave) * (1.0 - 0.6 * uFull);`);
    };
    return mat;
  }

  // --- Rasgos, con formas simples y materiales emisivos propios (para poder dar brillo a cada uno) ---
  const fx = new THREE.Group();
  fx.visible = false;
  fx.userData.keepFloating = true; // el halo es un Sprite, pero no es un texto: no se oculta en el momento de luz nueva
  scene.add(fx);
  const noShadow = (mesh) => { mesh.castShadow = false; mesh.receiveShadow = false; mesh.frustumCulled = false; return mesh; };

  const coreMat = new THREE.MeshStandardMaterial({ color: 0xffd36e, emissive: 0xffb932, emissiveIntensity: 2.2, roughness: 0.3 });
  const core = new THREE.Group();
  core.add(noShadow(new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), coreMat)));
  const coreRing = noShadow(new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.009, 8, 36), coreMat));
  core.add(coreRing);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTexture(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.8 }));
  halo.scale.set(0.42, 0.42, 1);
  core.add(halo);
  fx.add(core);

  const audience = new THREE.Group();
  const audRingMat = new THREE.MeshBasicMaterial({ color: 0x19c6e6, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const audRing = noShadow(new THREE.Mesh(new THREE.RingGeometry(0.42, 0.47, 48), audRingMat));
  audRing.rotation.x = -Math.PI / 2;
  audience.add(audRing);
  const dots = [];
  for (let i = 0; i < 9; i++) {
    const dot = noShadow(new THREE.Mesh(new THREE.SphereGeometry(i % 3 === 0 ? 0.035 : 0.025, 8, 6), new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? 0xffffff : 0x8fe6f6 })));
    audience.add(dot); dots.push(dot);
  }
  fx.add(audience);

  const bandMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x19c6e6, emissiveIntensity: 2.5 });
  const bands = BAND_BONES.map((bone) => {
    const mesh = noShadow(new THREE.Mesh(new THREE.TorusGeometry(bone.includes('Foot') ? 0.085 : 0.07, 0.018, 8, 28), bandMat));
    mesh.userData.bone = bone; mesh.rotation.x = Math.PI / 2; fx.add(mesh); return mesh;
  });

  const star = new THREE.Group();
  const starMat = new THREE.MeshStandardMaterial({ color: 0xffd36e, emissive: 0xffb932, emissiveIntensity: 2.2, roughness: 0.3 });
  const starMesh = noShadow(new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), starMat));
  starMesh.scale.set(1, 1.5, 1);
  star.add(starMesh);
  fx.add(star);

  // Ráfaga de chispas doradas de la celebración (una sola, reutilizada)
  const sparkGeo = new THREE.BufferGeometry();
  const sparkPositions = new Float32Array(SPARK_COUNT * 3);
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPositions, 3));
  // Puntos redondos y suaves (textura circular con degradado); dorado cálido, algunos cian.
  const sparkColors = new Float32Array(SPARK_COUNT * 3);
  const gold = new THREE.Color(0xffc24d); const cyan = new THREE.Color(0x6ff0ff);
  for (let i = 0; i < SPARK_COUNT; i++) (i % 4 === 3 ? cyan : gold).toArray(sparkColors, i * 3);
  sparkGeo.setAttribute('color', new THREE.BufferAttribute(sparkColors, 3));
  const sparkTex = (() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const g = canvas.getContext('2d');
    const gradient = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.35, 'rgba(255,255,255,0.7)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gradient; g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(canvas);
  })();
  const sparkMat = new THREE.PointsMaterial({ map: sparkTex, vertexColors: true, size: 0.11, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const sparks = noShadow(new THREE.Points(sparkGeo, sparkMat));
  sparks.visible = false;
  fx.add(sparks);

  // Barrido de luz del momento de luz nueva: dos anillos (cian y dorado) y una columna translúcida que suben de los pies a la cabeza
  const sweepGroup = new THREE.Group();
  sweepGroup.visible = false;
  const ringMat = (color) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const sweepCyan = noShadow(new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.035, 8, 48), ringMat(0x6ff0ff)));
  const sweepGold = noShadow(new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.025, 8, 48), ringMat(0xffd36e)));
  sweepCyan.rotation.x = sweepGold.rotation.x = Math.PI / 2;
  const columnMat = new THREE.MeshBasicMaterial({ color: 0xbff7ff, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const column = noShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 1, 32, 1, true), columnMat));
  sweepGroup.add(sweepCyan, sweepGold, column);
  fx.add(sweepGroup);

  // Estela del salto de luz: puntos redondos aditivos que siguen un arco (cian en la cola, dorado en la cabeza)
  const TRAIL_COUNT = 28;
  const trailGeo = new THREE.BufferGeometry();
  const trailPositions = new Float32Array(TRAIL_COUNT * 3);
  const trailColors = new Float32Array(TRAIL_COUNT * 3);
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
  trailGeo.setAttribute('color', new THREE.BufferAttribute(trailColors, 3));
  const trailMat = new THREE.PointsMaterial({ map: sparkTex, vertexColors: true, size: 0.4, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending });
  const trailPoints3 = noShadow(new THREE.Points(trailGeo, trailMat));
  trailPoints3.visible = false;
  scene.add(trailPoints3); // aparte de `fx`: se ve aunque aún no haya rasgos encendidos

  // --- Estado ---
  let root = null; // el modelo cargado (de ahí salen los huesos)
  const bones = {};
  let state = { on: {}, review: {}, nicheColor: DEFAULT_FLOW_COLOR, beat: BEAT_OF_FLOOR[DEFAULT_FLOOR], full: false };
  const born = {}; // rasgo → instante (segundos) en que empezó su aparición con rebote y destello; ausente = ya está del todo
  const pending = new Set(); // celebraciones pedidas que aún no tienen instante (esperan a que el modelo se vea)
  let pendingMoment = null;
  const jump = { alpha: 1, flash: 0, trail: null, active: false }; // salto de luz: avatar que se desvanece y estela (light-jump-math.js)
  const pendingFlash = new Set();
  let momentAt = null; // instante (segundos) en que empezó el momento de luz nueva; null = no hay
  let momentKey = null; // rasgo del momento
  const flashed = {}; // rasgo → instante de un destello sin aparición (cambio de color del nicho, mundo cerrado)
  const cur = { gray: 1, rim: 0, flow: 0, flowH: 0 };

  const tmp = new THREE.Vector3(); const tmp2 = new THREE.Vector3(); const fwd = new THREE.Vector3(0, 0, 1);
  const bonePos = (name, out) => { const bone = bones[name]; return bone ? bone.getWorldPosition(out) : out.set(group.position.x, group.position.y + 1, group.position.z); };

  function attach(model) {
    root = model;
    model.traverse((o) => {
      if (o.isBone) bones[o.name] = o;
      if (o.isMesh && o.material && !heroMat) heroMat = makeMaterial(o.material.map ?? null);
    });
    if (!heroMat) return;
    model.traverse((o) => { if (o.isMesh) o.material = heroMat; }); // las sombras (castShadow) siguen en la malla
    cur.gray = 1;
  }

  /**
   * Fija qué rasgos están encendidos. Los que ya estaban salen del todo.
   * `moment`: el rasgo que arranca el momento de luz nueva (barrido, destello, aparición grande y chispas en espiral).
   * `celebrate`: otros rasgos nuevos, que crecen desde 0 con rebote. `flash`: rasgos que solo destellan (sin aparición).
   * @param {ReturnType<import('./hero-light-math.js').lightStateOf>} next
   * @param {{ moment?: string | null, celebrate?: string[], flash?: string[] }} [options]
   */
  function setState(next, { moment = null, celebrate = [], flash = [] } = {}) {
    state = next;
    for (const key of celebrate) pending.add(key);
    if (moment) { pending.add(moment); pendingMoment = moment; }
    for (const key of flash) pendingFlash.add(key);
    for (const key of TRAIT_KEYS) if (!next.on[key]) { delete born[key]; pending.delete(key); if (momentKey === key) endMoment(); }
    if (pendingMoment && !pending.has(pendingMoment)) pendingMoment = null;
    U.uFlowColor.value.set(next.nicheColor);
  }

  /** Termina el momento de golpe (se saltó): el rasgo queda del todo encendido, sin barrido ni chispas. */
  function endMoment() {
    if (momentKey && state.on[momentKey]) delete born[momentKey];
    if (pendingMoment) pending.delete(pendingMoment);
    momentAt = null; momentKey = null; pendingMoment = null;
    sweepGroup.visible = false; sparks.visible = false; sparkMat.opacity = 0;
    U.uSweepY.value = -10; U.uBurst.value = 0;
  }

  function amountOf(key, time) {
    if (!state.on[key]) return 0;
    if (born[key] === undefined) return 1;
    if (key === momentKey && momentAt !== null) return momentPopScale(time - momentAt, { reduced });
    return popScale(time - born[key], { reduced });
  }
  const glowOf = (key, time) => (state.review[key] ? reviewBlink(time) : 1);

  /** Se llama cada cuadro, después de mover el grupo del protagonista y su animación. */
  function update(dt, time) {
    U.uTime.value = time;
    U.uBaseY.value = group.position.y;
    const anyTrait = TRAIT_KEYS.some((key) => state.on[key]) || state.full;
    const visible = Boolean(root) && anyTrait && group.visible;
    // Las celebraciones pedidas empiezan cuando el avatar se ve. El momento de luz nueva lleva su propio reloj.
    if (visible && pending.size > 0) {
      for (const key of pending) born[key] = time;
      if (pendingMoment) { momentAt = time; momentKey = pendingMoment; pendingMoment = null; }
      pending.clear();
    }
    if (visible && pendingFlash.size > 0) { for (const key of pendingFlash) flashed[key] = time; pendingFlash.clear(); }
    for (const key of Object.keys(born)) if (key !== momentKey && time - born[key] > CELEBRATION_SECONDS) delete born[key];
    for (const key of Object.keys(flashed)) if (time - flashed[key] > CELEBRATION_SECONDS) delete flashed[key];
    const mt = momentAt === null ? null : time - momentAt;
    if (mt !== null && mt > MOMENT.total) endMoment();
    // Material: gris casi transparente al inicio; con la luz completa pasa a blanco y opaco (con textura, la maqueta
    // usa color 0,62 y opacidad 0,82 para que se siga viendo bien sobre el suelo blanco).
    const k = 1 - Math.pow(0.02, Math.min(dt, 0.05));
    cur.gray += ((state.full ? 0 : 1) - cur.gray) * k;
    cur.rim += (((state.full ? 3.2 : (state.on.core ? 0.5 : 0))) - cur.rim) * k;
    cur.flow += ((state.on.flow ? 1 : 0) - cur.flow) * k;
    cur.flowH += ((state.on.flow ? FLOW_HEIGHT : 0) - cur.flowH) * (1 - Math.pow(0.25, Math.min(dt, 0.05)));
    if (heroMat) {
      const lit = 1 - cur.gray;
      if (heroMat.map) { const g = 0.62 + 0.38 * lit; heroMat.color.setRGB(g, g, g * 1.04); heroMat.opacity = 0.82 + 0.18 * lit; }
      else { heroMat.color.setRGB(0.56 + 0.3 * lit, 0.59 + 0.3 * lit, 0.67 + 0.33 * lit); heroMat.opacity = 0.6 + 0.38 * lit; }
      const tex = heroMat.map ? 0.45 : 1;
      U.uRim.value = (cur.rim + 2 * flashOf('full', time) + (mt === null ? 0 : 2.5 * momentFlash(mt, { reduced }))) * (heroMat.map ? 0.7 : 1);
      U.uFull.value = lit * tex;
      U.uFlow.value = cur.flow * (heroMat.map ? 0.55 : 1) * glowOf('flow', time) * (1 + 1.6 * flashOf('flow', time));
      U.uFlowH.value = cur.flowH;
      U.uBurst.value = ((mt === null ? 0 : 0.55 * momentFlash(mt, { reduced })) + 0.9 * jump.flash) * (heroMat.map ? 0.55 : 1);
      if (jump.active) heroMat.opacity *= jump.alpha;
      const sweep = mt === null ? null : sweepProgress(mt, { reduced });
      U.uSweepY.value = sweep === null ? -10 : group.position.y + sweep * 1.75;
    }
    // Salto de luz: el avatar se desvanece (y su sombra, con la escala) y una estela de puntos sigue un arco hasta el punto
    group.scale.setScalar(jump.active && jump.alpha < 0.02 ? 0.001 : 1);
    if (jump.trail) {
      const pts = trailPoints(jump.trail.from, jump.trail.to, jump.trail.head, TRAIL_COUNT);
      pts.forEach((p, i) => {
        trailPositions[i * 3] = p.x; trailPositions[i * 3 + 1] = p.y; trailPositions[i * 3 + 2] = p.z;
        const k = i / (TRAIL_COUNT - 1); // 0 = cabeza (dorada), 1 = cola (cian)
        trailColors[i * 3] = (1.0 * (1 - k) + 0.25 * k) * p.fade; trailColors[i * 3 + 1] = (0.78 * (1 - k) + 0.9 * k) * p.fade; trailColors[i * 3 + 2] = (0.3 * (1 - k) + 1.0 * k) * p.fade;
      });
      trailGeo.attributes.position.needsUpdate = true; trailGeo.attributes.color.needsUpdate = true;
      trailPoints3.visible = true;
    } else trailPoints3.visible = false;
    fx.visible = visible && (!jump.active || jump.alpha > 0.05);
    if (!visible) return;

    group.updateMatrixWorld(true);
    if (bones.headfront && bones.Head) {
      bonePos('headfront', tmp); bonePos('Head', tmp2);
      fwd.subVectors(tmp, tmp2).setY(0);
      if (fwd.lengthSq() > 1e-6) fwd.normalize(); else fwd.set(0, 0, 1);
    }
    // Núcleo dorado en el pecho
    const coreAmount = amountOf('core', time);
    core.visible = coreAmount > 0.001;
    if (core.visible) {
      bonePos('Spine02', tmp);
      core.position.copy(tmp).addScaledVector(fwd, 0.13); core.position.y += 0.1;
      core.lookAt(tmp2.copy(core.position).add(fwd));
      core.scale.setScalar(coreAmount);
      coreRing.rotation.z = time * 1.5;
      const glow = glowOf('core', time);
      coreMat.emissiveIntensity = 2.2 * glow * (1 + 1.2 * flashOf('core', time));
      halo.material.opacity = 0.8 * glow * (0.85 + 0.15 * Math.sin(time * 3));
    }
    // Anillo de audiencia a los pies, con puntos que giran
    const audAmount = amountOf('audience', time);
    audience.visible = audAmount > 0.001;
    if (audience.visible) {
      audience.position.set(group.position.x, group.position.y + 0.02, group.position.z);
      audience.scale.setScalar(audAmount);
      audRingMat.opacity = 0.9 * glowOf('audience', time);
      dots.forEach((dot, i) => {
        const angle = time * (0.5 + (i % 3) * 0.12) + (i / dots.length) * Math.PI * 2;
        dot.position.set(Math.cos(angle) * 0.445, 0.03 + 0.02 * Math.sin(time * 2 + i), Math.sin(angle) * 0.445);
      });
    }
    // Brazaletes y tobilleras que laten
    const bandsAmount = amountOf('bands', time);
    const pulse = Math.max(0, Math.sin(time * state.beat));
    const bandGlow = glowOf('bands', time);
    bandMat.emissiveIntensity = (2 + 2.5 * pulse) * bandGlow * (1 + 1.2 * flashOf('bands', time));
    for (const band of bands) {
      band.visible = bandsAmount > 0.001;
      if (!band.visible) continue;
      bonePos(band.userData.bone, band.position);
      band.scale.setScalar(bandsAmount * (1 + 0.25 * pulse));
    }
    // Estrella que orbita sobre la cabeza
    const starAmount = amountOf('star', time);
    star.visible = starAmount > 0.001;
    if (star.visible) {
      bonePos('Head', tmp);
      star.position.set(tmp.x + Math.cos(time * 1.1) * 0.34, tmp.y + 0.16 + Math.sin(time * 2.2) * 0.04, tmp.z + Math.sin(time * 1.1) * 0.32);
      star.scale.setScalar(starAmount);
      starMesh.rotation.y = time * 2;
      starMat.emissiveIntensity = 2.2 * glowOf('star', time) * (1 + 1.2 * flashOf('star', time));
    }
    // Barrido de luz (anillos y columna que suben de los pies a la cabeza)
    const sweep = mt === null ? null : sweepProgress(mt, { reduced });
    sweepGroup.visible = sweep !== null;
    if (sweep !== null) {
      sweepGroup.position.set(group.position.x, group.position.y, group.position.z);
      const rise = sweep * 1.75;
      const fade = 1 - Math.max(0, (sweep - 0.8) / 0.2) * 0.8;
      sweepCyan.position.y = rise; sweepGold.position.y = Math.max(0, rise - 0.12);
      sweepCyan.material.opacity = 0.95 * fade; sweepGold.material.opacity = 0.9 * fade;
      column.scale.y = Math.max(0.01, rise); column.position.y = rise / 2;
      columnMat.opacity = 0.16 * fade;
    }
    // Chispas en espiral alrededor del avatar (con movimiento reducido no hay)
    if (mt !== null && !reduced && mt >= MOMENT.sparkAt && mt <= MOMENT.sparkAt + MOMENT.sparkSeconds) {
      sparks.visible = true;
      sparks.position.set(group.position.x, group.position.y, group.position.z);
      let fadeSum = 0;
      for (let i = 0; i < SPARK_COUNT; i++) {
        const spark = spiralSpark(i / SPARK_COUNT, mt);
        sparkPositions[i * 3] = spark.x; sparkPositions[i * 3 + 1] = spark.y; sparkPositions[i * 3 + 2] = spark.z;
        fadeSum += spark.fade;
      }
      sparkGeo.attributes.position.needsUpdate = true;
      sparkMat.opacity = Math.min(1, (fadeSum / SPARK_COUNT) * 1.6);
    } else sparks.visible = false;
  }

  // Destello de brillo de un rasgo recién encendido: se lleva desde su instante de aparición.
  function flashOf(key, time) {
    if (reduced) return 0;
    if (key === momentKey && momentAt !== null) return momentFlash(time - momentAt);
    const at = flashed[key] ?? born[key];
    return at === undefined ? 0 : flashAmount(time - at);
  }

  return {
    attach, setState, update,
    /**
     * Salto de luz: `alpha` 1 a 0 hace desaparecer al avatar, `flash` lo baña de luz y `trail` ({ from, to, head }) dibuja la estela.
     * `null` termina el salto y deja todo normal.
     */
    setJump(next) {
      if (!next) { Object.assign(jump, { alpha: 1, flash: 0, trail: null, active: false }); return; }
      Object.assign(jump, { alpha: next.alpha ?? 1, flash: next.flash ?? 0, trail: next.trail ?? null, active: true });
    },
    /** Salta el momento de luz nueva: el rasgo queda encendido del todo. */
    skipMoment: endMoment,
    get momentActive() { return momentAt !== null || pendingMoment !== null; },
    /** Solo para pruebas y diagnóstico. */
    get state() { return state; },
    destroy() { scene.remove(fx); sparkGeo.dispose(); },
  };
}

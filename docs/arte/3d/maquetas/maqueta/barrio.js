// Modo Barrio de la maqueta (D77): vecinos que cuentan su problema; se elige a quiénes ayudar
// (máximo tres), se les lleva a la propia esquina y ahí aparece el resultado.

import { THREE } from '../../../../../src/presentation/world3d/three.js';
import { NEIGHBORS, COMBOS, RIVALS, MAIN_NICHE } from './datos.js';
import { createPlatform, createPerson, createProp, faceTo, mat, glow, COLORS } from './comun.js';
import { el } from './ui.js';

const MAX = 3;
const CORNER = { x: 0, z: -11.5, radius: 2.4 };
const BOUNDS = { w: 17, d: 29, z: -5.5 };
const RIVAL_SPOTS = [[-3.9, -11.6], [3.9, -11.6], [-3, -15.2], [3, -15.2], [0, -18]];
const FOLLOW_GAP = 1.35;

export function createHood(ctx) {
  const { ui, body } = ctx;
  const root = new THREE.Group();
  ctx.scene.add(root);

  let people = [];
  let followers = [];
  let trail = [];
  let rivals = [];
  let cornerTag = null;
  let corner = null;
  let stage = 'walk'; // walk | result | done
  let spoken = null;

  function banner(text, { x, y, z, width = 4.2, color = '#6A4DF5' }) {
    const canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 128;
    const g = canvas.getContext('2d');
    g.fillStyle = color; g.fillRect(0, 0, 512, 128);
    g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(8, 8, 496, 112);
    g.fillStyle = '#fff'; g.font = '700 56px "Space Grotesk", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 256, 66, 470);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const group = new THREE.Group();
    const board = new THREE.Mesh(new THREE.PlaneGeometry(width, width / 4), new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide }));
    board.position.y = y;
    group.add(board);
    for (const side of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, y, 10), mat(COLORS.gold, { metalness: 0.7 }));
      post.position.set(side * width * 0.46, y / 2, -0.06);
      group.add(post);
    }
    group.position.set(x, 0, z);
    root.add(group);
    return group;
  }

  /** Un local rival: quiosco de colores con toldo y cartel. */
  function kiosk(name, [x, z]) {
    const group = new THREE.Group();
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1, 1.5, 6), mat(COLORS.red));
    wall.position.y = 0.75;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.35, 0.9, 6), mat(0xffd9a0));
    roof.position.y = 1.95;
    const door = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.9), glow(COLORS.gold, 0.8));
    door.position.set(0, 0.47, 0.92);
    const stripe = new THREE.Mesh(new THREE.TorusGeometry(1, 0.08, 8, 6), glow(COLORS.red, 0.6));
    stripe.rotation.x = Math.PI / 2; stripe.position.y = 1.5;
    group.add(wall, roof, door, stripe);
    group.position.set(x, -3, z);
    group.scale.setScalar(0.01);
    group.visible = false;
    root.add(group);
    const tag = ui.addTag({ position: new THREE.Vector3(x, 2.7, z), className: 'rival', clamp: true });
    tag.set(el('small', '', 'Rival'), el('strong', '', name));
    tag.visible = false;
    return { group, tag, shown: false, t: 0, solid: { minX: x - 0.9, maxX: x + 0.9, minZ: z - 0.9, maxZ: z + 0.9, minY: 0, maxY: 2 } };
  }

  function setRivals(count) {
    rivals.forEach((r, i) => {
      r.shown = i < count;
      r.tag.visible = r.shown;
      const index = ctx.boxes.indexOf(r.solid);
      if (r.shown && index < 0) ctx.boxes.push(r.solid);
      if (!r.shown && index >= 0) ctx.boxes.splice(index, 1);
    });
  }

  function build() {
    ui.reset();
    root.clear();
    ctx.boxes.length = 0;
    ctx.focus(null);
    people = []; followers = []; trail = []; rivals = []; stage = 'walk'; spoken = null;
    createPlatform(ctx, root, { x: 0, z: BOUNDS.z, top: 0, w: BOUNDS.w, d: BOUNDS.d });
    // Borde de cristal: del barrio no se cae.
    const glass = mat(0x9fe6f5, { transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false });
    const [hw, hd] = [BOUNDS.w / 2, BOUNDS.d / 2];
    for (const [w, d, x, z] of [[BOUNDS.w, 0.15, 0, BOUNDS.z - hd], [BOUNDS.w, 0.15, 0, BOUNDS.z + hd], [0.15, BOUNDS.d, -hw, BOUNDS.z], [0.15, BOUNDS.d, hw, BOUNDS.z]]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.8, d), glass);
      rail.position.set(x, 0.4, z);
      root.add(rail);
      ctx.boxes.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, minY: 0, maxY: 6 });
    }
    for (const [x, z, r] of [[-7.3, 6.8, 0], [7.3, 6.8, 2], [-7.3, 1.2, 1], [7.3, 0.6, 3], [-7.3, -6, 4], [7.3, -6.4, 5]]) createProp(ctx, root, 'jardinera', 1.2, { x, z, rotation: r, solid: 0.65 });
    createProp(ctx, root, 'portal', 3.2, { x: -6.4, z: -10.4, rotation: 0.7, solid: 0.9 });
    const portalTag = ui.addTag({ position: new THREE.Vector3(-6.4, 3.7, -10.4), className: 'small', priority: -3 });
    portalTag.set(el('small', '', 'Portal a PIX Central (adorno)'));
    banner('Barrio Fitness', { x: 5.6, y: 2.6, z: 8.2, width: 3.4, color: '#0E8FB0' });

    // Mi esquina
    const disc = new THREE.Mesh(new THREE.CircleGeometry(CORNER.radius, 48), mat(0xffe7a8, { transparent: true, opacity: 0.85 }));
    disc.rotation.x = -Math.PI / 2; disc.position.set(CORNER.x, 0.03, CORNER.z); disc.receiveShadow = true;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(CORNER.radius, 0.1, 8, 64), glow(COLORS.gold, 1));
    ring.rotation.x = Math.PI / 2; ring.position.set(CORNER.x, 0.08, CORNER.z);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(CORNER.radius, CORNER.radius, 3, 40, 1, true),
      new THREE.MeshBasicMaterial({ color: COLORS.gold, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false }));
    beam.position.set(CORNER.x, 1.5, CORNER.z);
    root.add(disc, ring, beam);
    corner = { ring, beam };
    cornerTag = ui.addTag({ position: new THREE.Vector3(CORNER.x, 3.3, CORNER.z), className: 'mine wide', clamp: true, priority: 5 });
    cornerTag.set(el('strong', '', 'Tu esquina'), el('small', '', 'Trae aquí a tus vecinos'));

    NEIGHBORS.forEach((data, i) => {
      const holder = createPerson(ctx, root, { model: data.model, height: 1.55, tint: data.color, x: data.x, z: data.z });
      holder.rotation.y = i * 1.9;
      const tag = ui.addTag({ position: new THREE.Vector3(data.x, 2.05, data.z), className: 'small' });
      tag.set(el('strong', '', data.name));
      people.push({ data, holder, tag, home: { x: data.x, z: data.z, rot: i * 1.9 }, state: 'home', mode: 'name', phase: i * 1.4 });
    });
    rivals = RIVALS.map((name, i) => kiosk(name, RIVAL_SPOTS[i]));
    ctx.teleport(0, 0, 7);
    trail = [{ x: 0, z: 7 }];
    refreshHud();
  }

  function refreshHud() {
    ui.status(`Barrio · te siguen ${followers.length} de ${MAX}`,
      followers.length ? 'Lleva a tus vecinos al círculo dorado "Tu esquina" (al fondo). Toca un nombre para devolverlo.'
        : 'Acércate a los vecinos, escucha su problema y pulsa "Ayudar" (máximo 3).');
    ui.chips(followers.map((p) => ({ text: `Devolver a ${p.data.name}`, onClick: () => release(p) })));
  }

  function setMode(person, mode) {
    if (person.mode === mode) return;
    person.mode = mode;
    person.tag.el.className = mode === 'speech' ? 'tag speech' : 'tag small';
    person.tag.priority = mode === 'speech' ? 8 : 0;
    person.tag.clamp = mode === 'speech';
    if (mode === 'speech') person.tag.set(el('strong', '', person.data.name), el('span', '', person.data.problem));
    else if (mode === 'follow') person.tag.set(el('strong', '', `${person.data.name} ✓`));
    else person.tag.set(el('strong', '', person.data.name));
  }

  function help(person) {
    if (followers.length >= MAX) { ui.flash('Ya te siguen 3. Devuelve a uno primero', { warn: true }); return; }
    person.state = 'follow';
    followers.push(person);
    setMode(person, 'follow');
    ui.flash(`¡${person.data.name} te sigue!`);
    ui.say(`${person.data.name} dice: ¡Gracias! Voy contigo.`);
    ctx.confetti.burst(person.holder.position.x, 1.8, person.holder.position.z, 24);
    setRivals(0);
    refreshHud();
  }

  function release(person) {
    followers = followers.filter((p) => p !== person);
    person.state = 'back';
    setMode(person, 'name');
    ui.flash(`${person.data.name} vuelve a su sitio`, { warn: true });
    setRivals(0);
    refreshHud();
  }

  function combo() {
    const key = NEIGHBORS.filter((n) => followers.some((f) => f.data.id === n.id)).map((n) => n.id).join('');
    const [sub, micro, count] = COMBOS[key];
    return { sub, micro, count };
  }

  function showResult() {
    stage = 'result';
    const { sub, micro, count } = combo();
    setRivals(count);
    ctx.teleport(CORNER.x, 0, CORNER.z + 1.2);
    body.face = Math.PI;
    followers.forEach((p, i) => {
      p.holder.position.set(CORNER.x + (i - (followers.length - 1) / 2) * 1.2, 0, CORNER.z - 0.4);
      p.holder.rotation.y = 0;
      p.state = 'posed';
    });
    // La cámara mira la esquina y los rivales desde arriba, por encima de la tarjeta.
    ctx.focus({ position: { x: 0, y: 17, z: 2.5 }, lookAt: { x: 0, y: 0, z: -14 }, shift: 0.25 });
    cornerTag.visible = false;
    for (const p of followers) p.tag.visible = false;
    const reading = count <= 1 ? 'Esquina tranquila: poca competencia, y también un público más pequeño.'
      : count <= 3 ? 'Competencia intermedia: hay público y necesitas un toque propio.'
        : 'Mezcla muy amplia: aparecen muchos rivales. Prueba a juntar problemas más parecidos.';
    ui.openCard({
      title: 'Tu esquina quedó así',
      lines: [
        { label: 'Ayudas a', value: followers.map((p) => p.data.name).join(', ') },
        { label: 'Subnicho', value: sub },
        { label: 'Micro nicho', value: micro },
        { label: `Locales rivales: ${count}`, value: reading, bar: count <= 1 ? 'low' : count <= 3 ? 'medium' : 'high' },
      ],
      buttons: [
        { text: 'Aprobar', primary: true, onClick: approve },
        { text: 'Seguir probando', onClick: leaveResult },
      ],
      small: `Dentro de ${MAIN_NICHE.name}. Datos de ejemplo; nada se guarda.`,
    });
  }

  function leaveResult() {
    ui.closeCard();
    ctx.focus(null);
    stage = 'walk';
    cornerTag.visible = true;
    for (const p of followers) p.tag.visible = true;
    ctx.teleport(CORNER.x, 0, CORNER.z + CORNER.radius + 1);
    trail = [{ x: body.x, z: body.z }];
    followers.forEach((p) => { p.state = 'follow'; });
    cornerTag.set(el('strong', '', 'Tu esquina'), el('small', '', 'Vuelve a entrar para ver otra mezcla'));
    refreshHud();
    ui.flash('Cambia la mezcla y vuelve', { warn: true });
  }

  function approve() {
    stage = 'done';
    const { sub, micro, count } = combo();
    ctx.confetti.burst(CORNER.x, 3, CORNER.z, 120);
    ui.chips([]);
    ui.openCard({
      title: '¡Audiencia aprobada!',
      lines: [
        { label: 'Tus vecinos', value: followers.map((p) => `${p.data.name}: ${p.data.problem}`).join(' ') },
        { label: 'Subnicho', value: sub },
        { label: 'Micro nicho', value: micro },
        { label: 'Competencia en la esquina', value: `${count} ${count === 1 ? 'local rival' : 'locales rivales'}` },
      ],
      buttons: [
        { text: 'Probar otra mezcla', primary: true, onClick: () => build() },
        { text: 'Ir a la Escalada', onClick: () => ctx.setMode('climb') },
      ],
      small: 'Es una maqueta: esto no se guarda.',
    });
  }

  function walk(holder, x, z, speed, dt, time, phase) {
    const dx = x - holder.position.x; const dz = z - holder.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.12) { holder.position.y = 0; return true; }
    const step = Math.min(dist, speed * dt);
    holder.position.x += (dx / dist) * step; holder.position.z += (dz / dist) * step;
    faceTo(holder, x, z, dt * 8);
    holder.position.y = Math.abs(Math.sin(time * 10 + phase)) * 0.08;
    return false;
  }

  /** Punto del rastro del personaje a cierta distancia por detrás. */
  function behind(distance) {
    let left = distance;
    let prev = { x: body.x, z: body.z };
    for (let i = trail.length - 1; i >= 0; i--) {
      const p = trail[i];
      const d = Math.hypot(p.x - prev.x, p.z - prev.z);
      if (d >= left) return { x: prev.x + ((p.x - prev.x) / d) * left, z: prev.z + ((p.z - prev.z) / d) * left };
      left -= d; prev = p;
    }
    return prev;
  }

  function update(dt, time, { actionPressed }) {
    corner.ring.scale.setScalar(1 + Math.sin(time * 3) * 0.025);
    corner.beam.material.opacity = followers.length && stage === 'walk' ? 0.16 + Math.sin(time * 3) * 0.08 : 0.07;
    for (const r of rivals) {
      r.t = Math.min(1, Math.max(0, r.t + (r.shown ? dt * 1.8 : -dt * 2.5)));
      r.group.visible = r.t > 0;
      r.group.scale.setScalar(Math.max(0.01, r.t));
      r.group.position.y = -(1 - r.t) * 1.5;
    }
    const lastPoint = trail[trail.length - 1];
    if (lastPoint && Math.hypot(body.x - lastPoint.x, body.z - lastPoint.z) > 0.25) { trail.push({ x: body.x, z: body.z }); if (trail.length > 60) trail.shift(); }
    if (body.y < -4) ctx.teleport(0, 0, 7);

    let near = null; let nearD = 2.8;
    for (const p of people) {
      const d = Math.hypot(body.x - p.holder.position.x, body.z - p.holder.position.z);
      if (p.state === 'home' && d < nearD) { near = p; nearD = d; }
    }
    for (const p of people) {
      const h = p.holder;
      if (p.state === 'follow') {
        const target = behind(FOLLOW_GAP * (followers.indexOf(p) + 1));
        if (Math.hypot(body.x - h.position.x, body.z - h.position.z) > 1.1) walk(h, target.x, target.z, 7, dt, time, p.phase);
        else h.position.y = 0;
      } else if (p.state === 'back') {
        if (walk(h, p.home.x, p.home.z, 4.5, dt, time, p.phase)) p.state = 'home';
      } else if (p.state === 'home') {
        if (Math.hypot(body.x - h.position.x, body.z - h.position.z) < 4.2) faceTo(h, body.x, body.z, dt * 5);
        h.position.y = Math.max(0, Math.sin(time * 1.6 + p.phase)) * 0.02;
        setMode(p, p === near ? 'speech' : 'name');
      }
      p.tag.position.set(h.position.x, h.position.y + (p.mode === 'speech' ? 2.1 : 2.0), h.position.z);
    }
    if (stage !== 'walk') { ctx.setAction(null); return; }

    const inCorner = Math.hypot(body.x - CORNER.x, body.z - CORNER.z) < CORNER.radius;
    if (near && near !== spoken) ui.say(`${near.data.name} dice: ${near.data.problem}`);
    spoken = near;
    if (near) {
      ui.pix(followers.length >= MAX ? 'Ya te siguen 3. Devuelve a uno (botones de arriba) si quieres cambiarlo.' : `${near.data.name} tiene un problema. Si quieres que tu influencer le ayude, pulsa "Ayudar".`);
      ctx.setAction(`Ayudar a ${near.data.name}`);
      if (actionPressed) help(near);
    } else if (inCorner) {
      ui.pix(followers.length ? 'Esta es tu esquina. Mira qué especialidad sale de esta mezcla.' : 'Esta es tu esquina, pero llegaste sin nadie. Ve por al menos un vecino.');
      ctx.setAction(followers.length ? 'Ver mi esquina' : null);
      if (actionPressed && followers.length) showResult();
    } else {
      ui.pix(followers.length === 0 ? 'Cada vecino cuenta un problema. Acércate para escucharlo.'
        : followers.length < MAX ? 'Puedes sumar más vecinos o ir ya a tu esquina dorada.' : 'Ya son 3. ¡A tu esquina dorada!');
      ctx.setAction(null);
    }
  }

  return {
    start() { root.visible = true; build(); },
    stop() { ui.reset(); root.clear(); ctx.boxes.length = 0; root.visible = false; },
    update,
  };
}

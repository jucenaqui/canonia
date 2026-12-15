import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adPlace, AD_LIMITS } from '../../src/presentation/world3d/ad-place.js';
import { WORLD_1_LAYOUT as L } from '../../src/content/world-1/layout.js';

const near = (a, b, e = 0.06) => assert.ok(Math.abs(a - b) <= e, `${a} != ${b}`);
const front = (yaw) => ({ x: Math.sin(yaw), z: Math.cos(yaw) }); // +Z local con rotation.y = yaw
const WALLS = ['N', 'S', 'E', 'O'];
const SIDES = ['izq', 'cen', 'der'];
const zone = (id) => L.zones.find((z) => z.id === id);

test('zonas rectangulares: fuera del borde y mirando al centro, 4 paredes x 3 tramos', () => {
  for (const id of ['incomeSource', 'audience']) {
    const z = zone(id);
    for (const pared of WALLS) for (const tramo of SIDES) {
      const p = adPlace(L, { lugar: id, pared, tramo, corrido: 0, alto: 4 });
      const dx = p.x - z.x, dz = p.z - z.z;
      assert.ok(Math.abs(dx) >= z.w / 2 + 0.9 || Math.abs(dz) >= z.d / 2 + 0.9, `${id} ${pared} ${tramo} fuera del borde`);
      const f = front(p.yaw);
      const len = Math.hypot(dx, dz);
      // el frente apunta hacia dentro: componente hacia el centro positiva y, en tramo central, exacta
      assert.ok(f.x * -dx + f.z * -dz > 0, `${id} ${pared} ${tramo} no mira dentro`);
      if (tramo === 'cen') { near(f.x, -dx / len, 1e-6); near(f.z, -dz / len, 1e-6); }
      near(p.y, z.top + 4);
    }
  }
});

test('sala redonda: radio + 0,6 y mira al centro, 4 paredes x 3 tramos', () => {
  for (const pared of WALLS) for (const tramo of SIDES) {
    const p = adPlace(L, { lugar: 'hall', pared, tramo, corrido: 0, alto: 3 });
    near(Math.hypot(p.x - L.plaza.x, p.z - L.plaza.z), L.plaza.radius + 0.6);
    const f = front(p.yaw), len = Math.hypot(p.x, p.z);
    near(f.x, -p.x / len, 0.01); near(f.z, -p.z / len, 0.01);
    near(p.y, L.plaza.top + 3);
  }
});

test('pared norte en la sala y en una zona', () => {
  const h = adPlace(L, { lugar: 'hall', pared: 'N', tramo: 'cen', corrido: 0, alto: 2 });
  near(h.x, 0); near(h.z, -(L.plaza.radius + 0.6)); near(front(h.yaw).z, 1, 1e-6);
  const z = zone('niche');
  const n = adPlace(L, { lugar: 'niche', pared: 'N', tramo: 'cen', corrido: 0, alto: 2 });
  near(n.x, z.x); near(n.z, z.z - z.d / 2 - 1);
});

test('izq y der quedan a lados opuestos mirando la pared desde dentro', () => {
  const get = (lugar, pared, tramo) => adPlace(L, { lugar, pared, tramo, corrido: 0, alto: 2 });
  for (const lugar of ['incomeSource', 'goal90Days']) {
    // Norte: se mira hacia -z, la derecha es +x
    assert.ok(get(lugar, 'N', 'der').x > get(lugar, 'N', 'izq').x);
    // Sur: se mira hacia +z, la derecha es -x
    assert.ok(get(lugar, 'S', 'der').x < get(lugar, 'S', 'izq').x);
    // Este: se mira hacia +x, la derecha es +z
    assert.ok(get(lugar, 'E', 'der').z > get(lugar, 'E', 'izq').z);
    // Oeste: se mira hacia -x, la derecha es -z
    assert.ok(get(lugar, 'O', 'der').z < get(lugar, 'O', 'izq').z);
  }
  // Sala: norte, derecha = +x
  assert.ok(get('hall', 'N', 'der').x > get('hall', 'N', 'izq').x);
});

test('el corrido se recorta a +-14 y mueve hacia la derecha', () => {
  const base = { lugar: 'timeAvailable', pared: 'N', tramo: 'cen', alto: 2 };
  const a = adPlace(L, { ...base, corrido: 14 }), b = adPlace(L, { ...base, corrido: 99 });
  assert.deepEqual(a, b);
  const c = adPlace(L, { ...base, corrido: -14 }), d = adPlace(L, { ...base, corrido: -99 });
  assert.deepEqual(c, d);
  near(a.x - c.x, 28);
  assert.deepEqual(adPlace(L, { ...base, corrido: undefined }), adPlace(L, { ...base, corrido: 0 }));
});

test('torre del nicho: rectángulo del anexo, suelo del piso base, mirando adentro', () => {
  const a = L.zoneAnnexes.find((x) => x.zoneId === 'niche');
  for (const pared of WALLS) for (const tramo of SIDES) {
    const p = adPlace(L, { lugar: 'nicheTower', pared, tramo, corrido: 0, alto: 3 });
    const dx = p.x - a.x, dz = p.z - a.z;
    assert.ok(Math.abs(dx) >= a.w / 2 + 0.9 || Math.abs(dz) >= a.d / 2 + 0.9, `${pared} ${tramo} fuera del borde`);
    const f = front(p.yaw);
    assert.ok(f.x * -dx + f.z * -dz > 0, `${pared} ${tramo} no mira dentro`);
    near(p.y, L.nicheTower.base.top + 3);
  }
  const n = adPlace(L, { lugar: 'nicheTower', pared: 'N', tramo: 'cen', corrido: 0, alto: 3 });
  near(n.z, a.z - a.d / 2 - 1);
});

test('lugar o pared desconocidos devuelven null; límites exportados', () => {
  assert.equal(adPlace(L, { lugar: 'nada', pared: 'N', tramo: 'cen', alto: 2 }), null);
  assert.equal(adPlace(L, { lugar: 'hall', pared: 'X', tramo: 'cen', alto: 2 }), null);
  assert.deepEqual([AD_LIMITS.ALTO.min, AD_LIMITS.ALTO.max, AD_LIMITS.ANCHO.min, AD_LIMITS.ANCHO.max, AD_LIMITS.ANCHO.porDefecto, AD_LIMITS.SEGUNDOS.min, AD_LIMITS.SEGUNDOS.max, AD_LIMITS.CORRIDO.max], [1.5, 12, 2, 10, 6.4, 4, 20, 14]);
});

// ---- Formas (D124) ----
import { FORMAS, anchoDe, altoDePantalla } from '../../src/presentation/world3d/ad-place.js';
import { stripAdIndex } from '../../src/presentation/world3d/ad-math.js';
import { planAds, adPlaceHasBody } from '../../src/presentation/world3d/ad-plan.js';

test('formas: lista exportada y pantallas viejas (sin forma) idénticas a pared', () => {
  assert.deepEqual([...FORMAS], ['pared', 'portico', 'cinta', 'totem']);
  for (const lugar of ['hall', 'goal90Days', 'nicheTower']) {
    const vieja = { lugar, pared: 'E', tramo: 'der', corrido: 2, alto: 3 };
    const a = adPlace(L, vieja), b = adPlace(L, { ...vieja, forma: 'pared', distancia: 0, giroY: 0, giroX: 0 });
    assert.deepEqual(a, b);
    assert.equal(a.pitch, 0); assert.equal(a.giroY, 0); assert.equal(a.forma, 'pared');
  }
  assert.deepEqual([AD_LIMITS.DISTANCIA.max, AD_LIMITS.GIRO_Y.min, AD_LIMITS.GIRO_Y.max, AD_LIMITS.GIRO_X.min, AD_LIMITS.GIRO_X.max], [8, -45, 45, -30, 30]);
});

test('formas: distancia aleja la pared hacia fuera; giros y límites', () => {
  const z = zone('goal90Days');
  const base = { lugar: 'goal90Days', pared: 'N', tramo: 'cen', alto: 3 };
  const a = adPlace(L, base), b = adPlace(L, { ...base, distancia: 3 });
  near(a.z - b.z, 3); // el norte es -z
  near(adPlace(L, { ...base, distancia: 99 }).z, a.z - 8);
  const g = adPlace(L, { ...base, giroY: 30, giroX: 10 });
  near(g.giroY, Math.PI / 6); near(g.pitch, 10 * Math.PI / 180); near(g.yaw, a.yaw);
  near(adPlace(L, { ...base, giroY: 99, giroX: -99 }).giroY, 45 * Math.PI / 180);
  near(adPlace(L, { ...base, giroX: -99 }).pitch, -30 * Math.PI / 180);
  const hall = adPlace(L, { lugar: 'hall', pared: 'S', tramo: 'cen', alto: 3, distancia: 2 });
  near(Math.hypot(hall.x - L.plaza.x, hall.z - L.plaza.z), L.plaza.radius + 0.6 + 2);
  assert.ok(z);
});

test('formas: pórtico sobre el puente de salida del lugar, mirando hacia dentro, con dos postes', () => {
  // Zona 5: su salida es el puente que se abre al terminarla (de vuelta a la plaza).
  const z = zone('goal90Days'); const b = L.bridges.find((q) => q.opensAfter === 'goal90Days');
  const alongZ = b.d >= b.w;
  const p = adPlace(L, { lugar: 'goal90Days', forma: 'portico', alto: 4.5, ancho: 6.4, pared: 'S', tramo: 'izq', corrido: 9 });
  near(alongZ ? p.x : p.z, alongZ ? b.x : b.z); // sobre el eje del puente
  near(p.y, b.top + 4.5);
  assert.equal(p.floorY, b.top);
  const out = alongZ ? { x: 0, z: Math.sign(b.z - z.z) } : { x: Math.sign(b.x - z.x), z: 0 };
  const f = front(p.yaw); near(f.x, -out.x); near(f.z, -out.z); // mira hacia dentro: lo ve quien sale
  near(alongZ ? Math.abs(p.z - z.z) : Math.abs(p.x - z.x), (alongZ ? z.d : z.w) / 2); // distancia 0 = el borde del lugar
  assert.equal(p.postes.length, 2);
  const d3 = adPlace(L, { lugar: 'goal90Days', forma: 'portico', alto: 4.5, distancia: 3 });
  near(d3.x, p.x + out.x * 3); near(d3.z, p.z + out.z * 3);
  // Ignora pared, tramo y corrido.
  assert.deepEqual(adPlace(L, { lugar: 'goal90Days', forma: 'portico', alto: 4.5 }), adPlace(L, { lugar: 'goal90Days', forma: 'portico', alto: 4.5, pared: 'O', tramo: 'der', corrido: -7 }));
  // Zona 1: en su salida (el puente a la zona 2), no en la entrada.
  const z1 = adPlace(L, { lugar: 'incomeSource', forma: 'portico', alto: 4.5 });
  const salida1 = L.bridges.find((q) => q.opensAfter === 'incomeSource');
  const entrada1 = L.bridges.find((q) => q.to === 'incomeSource');
  assert.ok(Math.hypot(z1.x - salida1.x, z1.z - salida1.z) < Math.hypot(z1.x - entrada1.x, z1.z - entrada1.z));
  // Sala: el puente que sale hacia la zona 1 (al norte), mirando hacia dentro.
  const h = adPlace(L, { lugar: 'hall', forma: 'portico', alto: 4 });
  near(h.x, 0); near(h.z, L.plaza.z - L.plaza.radius); near(front(h.yaw).z, 1);
  // Torre del nicho: sobre el punto de entrada.
  const t = adPlace(L, { lugar: 'nicheTower', forma: 'portico', alto: 4 });
  near(t.x, L.nicheTower.entry.x); near(t.z, L.nicheTower.entry.z);
});

test('formas: cinta a ras de la baranda, 0,7 m de alto, en arco en la sala', () => {
  const z = zone('goal90Days');
  const c = adPlace(L, { lugar: 'goal90Days', forma: 'cinta', pared: 'N', tramo: 'cen', alto: 1.4, ancho: 24 });
  near(c.z, z.z - z.d / 2 - 0.3); near(c.y, (z.top ?? 0) + 1.4);
  assert.equal(c.ancho, 24); assert.equal(altoDePantalla({ forma: 'cinta', ancho: 24 }), 0.7);
  assert.equal(c.arc, undefined);
  assert.equal(anchoDe({ forma: 'cinta', ancho: 99 }), 24);
  assert.equal(anchoDe({ forma: 'cinta' }), 12);
  const h = adPlace(L, { lugar: 'hall', forma: 'cinta', pared: 'S', tramo: 'cen', alto: 1.4, ancho: 12 });
  near(h.arc.radius, L.plaza.radius + 0.3);
  near(Math.hypot(h.x - L.plaza.x, h.z - L.plaza.z), h.arc.radius);
});

test('formas: tótem de pie en el suelo, hacia dentro (mínimo 1 m) y mirando al centro', () => {
  const z = zone('goal90Days');
  const base = { lugar: 'goal90Days', forma: 'totem', pared: 'N', tramo: 'cen', alto: 0.4 };
  const t = adPlace(L, base);
  near(t.z, z.z - z.d / 2 + 1); // 1 m dentro del borde norte
  near(t.y, (z.top ?? 0) + 0.4 + 1.4 * 16 / 9 / 2); // centro del panel vertical
  assert.equal(t.floorY, z.top ?? 0);
  const f = front(t.yaw); assert.ok(f.z > 0.99); // el norte mira al sur: hacia el centro
  near(adPlace(L, { ...base, distancia: 3 }).z, z.z - z.d / 2 + 3);
  near(adPlace(L, { ...base, distancia: 0.2 }).z, t.z); // nunca menos de 1 m
  assert.equal(anchoDe({ forma: 'totem', ancho: 9 }), 3);
  assert.equal(anchoDe({ forma: 'totem', ancho: 0.1 }), 1);
  near(altoDePantalla({ forma: 'totem', ancho: 1.8 }), 3.2);
  const h = adPlace(L, { lugar: 'hall', forma: 'totem', pared: 'S', tramo: 'cen', alto: 0.4, distancia: 1 });
  near(Math.hypot(h.x - L.plaza.x, h.z - L.plaza.z), L.plaza.radius - 1);
  const sinCentro = adPlace(L, { ...base, tramo: 'der', corrido: 5 });
  const towards = Math.atan2(z.x - sinCentro.x, z.z - sinCentro.z);
  near(sinCentro.yaw, towards);
});

test('formas: el plan lleva forma, giros y soportes; las pantallas del pórtico se ven también desde su puente de salida', () => {
  const ads = { a1: { marca: 'A', tipo: 'imagen', boton: 'x', archivo: '/a', portada: '/a' } };
  const list = { pantallas: [{ id: 'q', lugar: 'goal90Days', forma: 'portico', alto: 4.5, ancho: 6.4, segundos: 7, anuncios: ['a1'], giroY: 10, giroX: 5 }, { id: 'v', lugar: 'hall', pared: 'S', tramo: 'cen', alto: 4, ancho: 6.4, segundos: 7, anuncios: ['a1'] }], anuncios: ads };
  const plan = planAds(L, list);
  assert.deepEqual(plan.map((p) => p.forma), ['portico', 'pared']);
  assert.equal(plan[0].postes.length, 2);
  near(plan[0].pitch, 5 * Math.PI / 180);
  const b = L.bridges.find((q) => q.opensAfter === null); // salida de la sala, hacia la zona 1
  const enPuente = { x: b.x, z: b.z };
  assert.equal(adPlaceHasBody(L, 'hall', enPuente), false); // una pared de la sala no se ve desde el puente
  assert.equal(adPlaceHasBody(L, 'hall', enPuente, 'portico'), true);
});

test('formas: la cinta amplía el anuncio bajo el punto tocado (o el primero)', () => {
  assert.equal(stripAdIndex(-6, 12, 0, 3), 0);
  const tile = 0.7 * 16 / 9;
  assert.equal(stripAdIndex(-6 + tile * 1.5, 12, 0, 3), 1);
  assert.equal(stripAdIndex(-6 + tile * 2.5, 12, 0, 3), 2);
  assert.equal(stripAdIndex(-6 + tile * 3.5, 12, 0, 3), 0); // se repite
  assert.equal(stripAdIndex(-6 + tile * 0.5, 12, tile, 3), 2); // al avanzar la franja, delante entra el último
  assert.equal(stripAdIndex(0, 12, 0, 0), -1);
});

import { grosorDe } from '../../src/presentation/world3d/ad-place.js';
test('grosor de la cinta: por defecto 0,7, se acota a 0,5-3 y fija el alto', () => {
  assert.deepEqual([AD_LIMITS.GROSOR.min, AD_LIMITS.GROSOR.max, AD_LIMITS.GROSOR.porDefecto], [0.5, 3, 0.7]);
  assert.equal(grosorDe({ forma: 'cinta' }), 0.7);
  assert.equal(grosorDe({ forma: 'cinta', grosor: 9 }), 3);
  assert.equal(grosorDe({ forma: 'cinta', grosor: 0.1 }), 0.5);
  assert.equal(altoDePantalla({ forma: 'cinta', ancho: 12 }), 0.7); // sin el campo: igual que antes
  assert.equal(altoDePantalla({ forma: 'cinta', ancho: 12, grosor: 2 }), 2);
  assert.equal(altoDePantalla({ forma: 'pared', ancho: 6.4, grosor: 2 }), 6.4 * 9 / 16); // solo la cinta lo usa
  const a = adPlace(L, { lugar: 'hall', forma: 'cinta', pared: 'S', tramo: 'cen', alto: 1.4, ancho: 12 });
  const b = adPlace(L, { lugar: 'hall', forma: 'cinta', pared: 'S', tramo: 'cen', alto: 1.4, ancho: 12, grosor: 2 });
  assert.deepEqual(a, b); // el centro y la posición no cambian con el grosor
  const plan = planAds(L, { pantallas: [{ id: 'c1', lugar: 'hall', forma: 'cinta', pared: 'S', tramo: 'cen', alto: 1.4, ancho: 12, segundos: 7, anuncios: ['x'], encendida: true }, { id: 'c2', lugar: 'hall', forma: 'cinta', pared: 'S', tramo: 'izq', alto: 1.4, ancho: 12, grosor: 2.5, segundos: 7, anuncios: ['x'], encendida: true }], anuncios: { x: { marca: 'X', portada: 'p' } } });
  assert.deepEqual(plan.map((s) => s.grosor), [0.7, 2.5]);
});

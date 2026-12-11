// "Tus 90 días en directo" (zona 5, D113): guion del contenido, avance, constancia y tres finales. Lógica pura, sin pantalla.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createNinety, ninetyGoal } from '../../src/presentation/world3d/games/goal-ninety-logic.js';
import { GOAL_ZONE, GOAL_INDICATORS } from '../../src/content/world-1/zone-goal.js';

const DATA = GOAL_ZONE.rulesData.ninety;
const make = (target = 50, unit = 'personas interesadas') => { const n = createNinety(DATA); n.start({ target, unit }); n.begin(); return n; };
/** Juega las seis paradas con la opción `pick(i)` de cada una. */
function play(n, pick = () => 0) {
  for (let i = 0; i < DATA.steps.length; i += 1) { assert.equal(n.choose(pick(i)).ok, true); n.next(); }
  return n.view();
}

test('el guion tiene seis paradas (semanas 1, 3, 5, 7, 9 y 12) con dos opciones cada una y la constancia empieza en 50', () => {
  assert.deepEqual(DATA.steps.map((s) => s.week), ['Semana 1', 'Semana 3', 'Semana 5', 'Semana 7', 'Semana 9', 'Semana 12']);
  assert.ok(DATA.steps.every((s) => s.options.length === 2 && s.options.every((o) => Number.isFinite(o.a) && Number.isFinite(o.c) && o.pix)));
  const n = createNinety(DATA);
  assert.equal(n.start({ target: 0, unit: 'x' }), false);
  assert.equal(n.start({ target: 10, unit: '' }), false);
  assert.equal(n.start({ target: 10, unit: 'ventas' }), true);
  const view = n.view();
  assert.deepEqual([view.phase, view.progress, view.count, view.constancy, view.step], ['intro', 0, 0, 50, null]);
  assert.equal(n.choose(0).ok, false, 'en la portada no se elige');
  assert.equal(n.begin(), true);
  assert.equal(n.view().step.week, 'Semana 1');
  assert.equal(n.view().stops.filter((s) => s.current).length, 1);
});

test('elegir suma avance y constancia, marca la parada y muestra la respuesta de PIX antes de seguir', () => {
  const n = make(50);
  assert.deepEqual(n.choose(0), { ok: true, constancy: 12 });
  const view = n.view();
  assert.deepEqual([view.phase, view.progress, view.count, view.constancy], ['answer', 10, 5, 62]);
  assert.match(view.chosen.pix, /nadie te conoce/);
  assert.equal(view.stops[0].state, 'ok');
  assert.equal(n.choose(1).ok, false, 'no se elige dos veces');
  n.next();
  assert.equal(n.view().step.week, 'Semana 3');
  n.choose(1); n.next(); // sigo igual: +8
  n.choose(1); n.next(); // paro dos semanas: constancia -20
  assert.equal(n.view().stops[2].state, 'bad');
  assert.equal(n.view().constancy, 62 + 4 - 20);
});

test('tres finales: todo lo mejor llega a la meta, lo malo se queda corto, y el número sale de la meta', () => {
  const best = play(make(50), (i) => DATA.steps[i].options.reduce((b, o, k) => (o.a > DATA.steps[i].options[b].a ? k : b), 0));
  assert.equal(best.phase, 'end');
  assert.equal(best.canApprove, true);
  assert.deepEqual(best.ending, { kind: 'reached', count: 50 }); // 10+20+10+25+15+20 = 100
  const middle = play(make(50), (i) => (i % 2 ? 0 : 1)); // 0+20+0+25+3+20 = 68
  assert.equal(middle.ending.kind, 'close');
  assert.equal(middle.ending.count, 34);
  const worst = play(make(250, 'seguidores nuevos'), () => 1); // 0+8+0+5+3+0 = 16
  assert.deepEqual(worst.ending, { kind: 'short', count: 40 });
  assert.ok(worst.constancy >= 0 && worst.constancy <= 100);
});

test('la meta de 90 días llega a 100 como mucho y la constancia queda entre 0 y 100', () => {
  const view = play(make(10, 'ventas'), (i) => DATA.steps[i].options.reduce((b, o, k) => (o.a > DATA.steps[i].options[b].a ? k : b), 0));
  assert.equal(view.progress, 100);
  assert.equal(view.count, 10);
  const low = play(make(10, 'ventas'), () => 1);
  assert.ok(low.constancy >= 0);
});

test('"Jugar otra vez" vuelve a la portada de la misma meta con todo en cero', () => {
  const n = make(10, 'ventas');
  play(n);
  assert.equal(n.restart(), true);
  const view = n.view();
  assert.deepEqual([view.phase, view.progress, view.constancy, view.goal.target, view.stops.every((s) => s.state === null), view.ending], ['intro', 0, 50, 10, true, null]);
});

test('el número y la unidad de la meta salen del indicador; sin número entero no hay minijuego', () => {
  assert.deepEqual(ninetyGoal(DATA, { indicator: 'followers', target: 250 }), { target: 250, unit: 'seguidores nuevos', indicator: 'followers' });
  assert.deepEqual(ninetyGoal(DATA, { indicator: 'sales', target: 1 }), { target: 1, unit: 'venta', indicator: 'sales' });
  assert.equal(ninetyGoal(DATA, { indicator: 'sales', target: null }), null);
  assert.equal(ninetyGoal(DATA, { indicator: 'sales', target: 2.5 }), null);
  for (const indicator of GOAL_INDICATORS) assert.ok(DATA.units[indicator.id], `falta la unidad de ${indicator.id}`);
});

test('ningún texto del minijuego promete resultados ni habla de dinero', () => {
  const all = JSON.stringify([DATA.steps, GOAL_ZONE.screen.ninety]);
  assert.doesNotMatch(all, /garantiz|asegurad|seguro que|ganar|dinero|\$|€|euros|dólares/i);
});

test('cada indicador tiene sus propias paradas 3, 7 y 12; las demás son las del guion; avance y constancia no cambian', () => {
  const stops = (indicator) => { const n = createNinety(DATA); n.start({ target: 10, unit: 'x', indicator }); n.begin(); const out = []; for (let i = 0; i < 6; i += 1) { out.push(n.view().step); n.choose(0); n.next(); } return out; };
  const ids = Object.keys(DATA.variants);
  assert.deepEqual([...ids].sort(), ['brandPitches', 'deals', 'followers', 'linkClicks', 'portfolioPieces', 'sales', 'subscribers', 'waitlist']);
  const generic = stops('posts');
  for (const id of ids) {
    const own = stops(id);
    for (const i of [0, 2, 4]) assert.equal(own[i].title, generic[i].title, `${id}: la parada ${i + 1} es la del guion`);
    for (const i of [1, 3, 5]) {
      assert.notEqual(`${own[i].title}|${own[i].text}`, `${generic[i].title}|${generic[i].text}`, `${id}: parada ${i + 1}`);
      own[i].options.forEach((o, k) => { assert.equal(o.a, generic[i].options[k].a); assert.equal(o.c, generic[i].options[k].c); assert.ok(o.label && o.pix); });
    }
  }
  const titles = ids.map((id) => stops(id)[1].title);
  assert.equal(new Set(titles).size, ids.length, 'dos indicadores comparten la parada de la semana 3');
  assert.notDeepEqual(stops('followers')[3], stops('sales')[3]);
});

test('la portada y las barras usan la meta tocada; dos metas distintas dan simulaciones distintas', () => {
  const a = ninetyGoal(DATA, { indicator: 'followers', target: 250 });
  const b = ninetyGoal(DATA, { indicator: 'sales', target: 10 });
  const na = createNinety(DATA); na.start(a); na.begin();
  const nb = createNinety(DATA); nb.start(b); nb.begin();
  assert.deepEqual([na.view().goal.target, na.view().goal.unit], [250, 'seguidores nuevos']);
  assert.deepEqual([nb.view().goal.target, nb.view().goal.unit], [10, 'ventas']);
  na.choose(0); na.next(); nb.choose(0); nb.next();
  assert.notEqual(na.view().step.title, nb.view().step.title);
});

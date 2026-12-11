// "Tu semana en directo" (zona 4, D112): guion del contenido, energía, constancia, deuda del lunes, domingo y finales. Lógica pura, sin pantalla.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWeek } from '../../src/presentation/world3d/games/time-week-logic.js';
import { TIME_ZONE } from '../../src/content/world-1/zone-time.js';

const DATA = TIME_ZONE.rulesData.week;
const make = (floor) => { const week = createWeek(DATA); week.start(floor); week.begin(); return week; };
/** Juega la semana eligiendo la opción `pick(i)` de cada día; para si termina antes (te quemas). */
function play(week, pick = () => 0) {
  for (let i = 0; i < DATA.steps.length && week.view().phase === 'day'; i += 1) {
    week.choose(pick(i));
    if (week.view().phase === 'answer') week.next();
  }
  return week.view();
}

test('el guion y los números vienen del contenido: seis días, costes 6/13/27 y barras en 50 y 100', () => {
  assert.deepEqual(DATA.steps.map((s) => s.day), [0, 1, 3, 4, 5, 6]);
  assert.deepEqual(DATA.cost, { 2: 6, 5: 13, 10: 27 });
  const week = createWeek(DATA);
  assert.equal(week.start(7), false);
  assert.equal(week.start(5), true);
  const view = week.view();
  assert.deepEqual([view.phase, view.floor, view.constancy, view.energy, view.step], ['intro', 5, 50, 100, null]);
  assert.deepEqual(view.days.map((d) => d.state), Array(7).fill(null));
  assert.equal(week.choose(0).ok, false, 'en la portada no se elige');
  assert.equal(week.begin(), true);
  assert.equal(week.view().step.day, 0);
  assert.equal(week.view().days[0].current, true);
});

test('2 h y 5 h aguantan eligiendo siempre la primera opción; 10 h se quema el viernes', () => {
  for (const floor of [2, 5]) {
    const view = play(make(floor));
    assert.equal(view.phase, 'end');
    assert.equal(view.ending.kind, 'held', `piso ${floor}`);
    assert.ok(view.energy > 0 && view.constancy >= DATA.holdsConstancy);
    assert.equal(view.chooseAnyway, false);
  }
  const burnt = play(make(10));
  assert.equal(burnt.phase, 'end');
  assert.deepEqual(burnt.ending, { kind: 'burnt', day: 4 }); // viernes
  assert.equal(burnt.energy, 0);
  assert.equal(burnt.chooseAnyway, true);
});

test('la energía gasta veces el coste del piso, y descansar la recupera', () => {
  const week = make(5);
  week.choose(0); // lunes: 1 x 13
  assert.equal(week.view().energy, 87);
  assert.deepEqual(week.choose(0), { ok: false }, 'en la respuesta de PIX no se elige otra vez');
  week.next(); week.choose(0); week.next(); // martes 13 -> 74
  week.choose(0); week.next(); // jueves 1,5 x 13 = 19,5 -> 54,5 = 55 redondeado
  assert.equal(week.view().energy, 55);
  week.choose(0); week.next(); // viernes 0,6 x 13 = 7,8 -> 46,7
  week.choose(0); // sábado: recupera 18 -> 64,7
  assert.equal(week.view().energy, 65);
});

test('lo del lunes que se deja se paga el martes (y avisa), y lo del jueves pasado se paga el domingo', () => {
  const week = make(5);
  const res = week.choose(1); // lunes: lo dejo para mañana
  assert.equal(res.constancy, -10);
  const afterMonday = week.view();
  assert.deepEqual([afterMonday.energy, afterMonday.constancy, afterMonday.days[0].state], [100, 40, 'bad']);
  week.next();
  assert.equal(week.view().step.debtNote, 'Además, lo del lunes sigue pendiente.');
  week.choose(0); // martes: 13 + 13 de la deuda
  assert.equal(week.view().energy, 74);
  week.next();
  assert.equal(week.view().step.debtNote, null, 'la deuda ya se pagó');

  // pasar el jueves al domingo: jueves 13 en vez de 19,5 y el domingo 3,9 + 13 (queda 54 de energía; sin pasarlo, 61)
  assert.equal(play(make(5)).energy, 61);
  assert.equal(play(make(5), (i) => (i === 2 ? 1 : 0)).energy, 54);
  const toSunday = make(5);
  for (let i = 0; i < 5; i += 1) { toSunday.choose(i === 2 ? 1 : 0); toSunday.next(); }
  toSunday.choose(0);
  assert.equal(toSunday.view().answerNote, 'Y el domingo también grabaste lo del jueves.');
  const normal = make(5);
  for (let i = 0; i < 5; i += 1) { normal.choose(0); normal.next(); }
  normal.choose(0);
  assert.equal(normal.view().answerNote, '');
});

test('cada día queda en verde o rojo según lo elegido', () => {
  const week = make(2);
  week.choose(1); week.next(); // lunes: dejarlo, -10
  week.choose(0); week.next(); // martes: bien
  assert.deepEqual(week.view().days.map((d) => d.state), ['bad', 'ok', null, null, null, null, null]);
  assert.equal(week.view().days[3].current, true);
  assert.equal(week.view().isLastDay, false);
});

test('con la constancia baja termina "a medias" y se puede elegir igual', () => {
  const view = play(make(5), (i) => [1, 1, 2, 2, 0, 1][i]);
  assert.equal(view.ending.kind, 'half');
  assert.ok(view.energy > 0 && view.constancy < DATA.holdsConstancy);
  assert.equal(view.chooseAnyway, true);
  assert.equal(view.canChoose, true);
});

test('el último día lo marca; "Jugar otra vez" vuelve a la portada y limpia todo', () => {
  const week = make(2);
  play(week);
  assert.equal(week.view().ending.kind, 'held');
  assert.equal(week.restart(), true);
  const view = week.view();
  assert.deepEqual([view.phase, view.floor, view.constancy, view.energy, view.ending], ['intro', 2, 50, 100, null]);
  assert.ok(view.days.every((d) => d.state === null));
  week.begin();
  for (let i = 0; i < 5; i += 1) { week.choose(0); week.next(); }
  assert.equal(week.view().isLastDay, true);
});

test('la constancia y la energía de la vista nunca pasan de 0 a 100', () => {
  const week = make(2);
  play(week, () => 0);
  const v = week.view();
  assert.ok(v.constancy <= 100 && v.energy <= 100 && v.constancy >= 0 && v.energy >= 0);
});

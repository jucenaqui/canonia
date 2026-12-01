// Máquina de estados pura de la escalada de la zona 2 (007, T059/T061). Sin three.js ni DOM: pisos y transiciones,
// caídas (D80), barra de tandas, plataforma propia, cima que solo pide abrir la tarjeta, competidores por nivel
// y la torre aprobada rehecha desde `extras`.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createClimbLogic, CLIMB_TUNING, FLOOR, competitorsFor, fallDetected, slotsFor, arrangeOptions, withOwnOption, towerFromExtras, checkOwnText, deriveLabel, createPrefetchCache,
} from '../../src/presentation/world3d/games/climb-logic.js';
import { NICHE_STALLS, NICHE_COMPETITORS, NICHE_ZONE } from '../../src/content/world-1/zone-niche.js';

const TEXTS = NICHE_ZONE.screen.climb;
const opt = (id, name, competition = 'medium') => ({ id, name, competition, advantage: 'a', risk: 'r', recommended: false, source: 'ai' });
const BATCH = [opt('s1', 'Uno'), opt('s2', 'Dos', 'high'), opt('s3', 'Tres', 'low')];
const MICROS = [opt('s1m1', 'Micro uno'), opt('s1m2', 'Micro dos', 'unknown'), opt('s1m3', 'Micro tres', 'high')];

function make(extra = {}) {
  const calls = { cards: [] };
  const logic = createClimbLogic({
    stalls: NICHE_STALLS, competitors: NICHE_COMPETITORS, texts: TEXTS,
    onOpenCard: (choice) => calls.cards.push(choice),
    ...extra,
  });
  return { logic, calls };
}

/** Sube hasta la cima por el primer subnicho y el primer micro nicho. */
function climbToSummit(logic) {
  logic.enterTower({ stallId: 'fitnessWellness' });
  logic.setOptions(FLOOR.SUB, BATCH);
  logic.land(FLOOR.SUB, 0);
  logic.setOptions(FLOOR.MICRO, MICROS);
  logic.land(FLOOR.MICRO, 0);
  logic.land(FLOOR.SUMMIT, 0);
}

test('el salto de la torre es una constante fácil de cambiar: por defecto un toque da el salto completo (como en la maqueta)', () => {
  assert.equal(CLIMB_TUNING.oneTapFullJump, true);
  assert.equal(CLIMB_TUNING.fallDepth, 4);
  assert.equal(CLIMB_TUNING.freshBatchLimit, 5);
});

test('los pisos son cuatro y se sube de uno en uno: base, subnicho, micro nicho y cima', () => {
  const { logic } = make();
  assert.equal(logic.state.stage, 'plaza');
  const base = logic.enterTower({ stallId: 'tech' });
  assert.equal(logic.state.stage, 'tower');
  assert.equal(base.floor, FLOOR.BASE);
  assert.equal(base.data.name, 'Inteligencia artificial y tecnología');
  assert.equal(logic.land(FLOOR.SUB, 0).ok, false, 'sin plataformas de subnicho aún no se puede pisar una');
  logic.setOptions(FLOOR.SUB, BATCH);
  const sub = logic.land(FLOOR.SUB, 1);
  assert.equal(sub.ok, true);
  assert.equal(sub.first, true);
  assert.equal(logic.state.floor, FLOOR.SUB);
  assert.equal(logic.land(FLOOR.SUB, 1).first, false, 'volver a pisarla no es la primera vez');
  assert.equal(logic.land(FLOOR.SUMMIT, 0).ok, false, 'no se salta de un subnicho a la cima');
  logic.setOptions(FLOOR.MICRO, MICROS);
  assert.equal(logic.land(FLOOR.MICRO, 2).ok, true);
  assert.equal(logic.state.floor, FLOOR.MICRO);
  assert.equal(logic.land(FLOOR.SUMMIT, 0).ok, true);
  assert.equal(logic.state.floor, FLOOR.SUMMIT);
});

test('el estado de cada piso lo da el texto del contenido, con nombre y competidores', () => {
  const { logic } = make();
  logic.enterTower({ stallId: 'travel' });
  assert.equal(logic.status().title, 'Piso 1 · Viajes · 6 competidores');
  logic.setOptions(FLOOR.SUB, BATCH);
  logic.land(FLOOR.SUB, 0);
  assert.match(logic.status().title, /^Piso 2 · Subnicho · /);
  logic.setOptions(FLOOR.MICRO, MICROS);
  logic.land(FLOOR.MICRO, 1);
  assert.match(logic.status().title, /^Piso 3 · Micro nicho · /);
  assert.match(logic.status().title, /sin medir/i);
  logic.land(FLOOR.SUMMIT, 0);
  assert.equal(logic.status().title, 'Cima');
});

test('caída: dejarse caer baja un piso; un salto fallido repite el piso; desde el piso base se vuelve al piso base', () => {
  const { logic } = make();
  climbToSummit(logic);
  // Cima, sin saltar → micro nicho.
  let r = logic.fall({ jumped: false });
  assert.equal(r.kind, 'below');
  assert.equal(logic.state.floor, FLOOR.MICRO);
  // Micro nicho, saltó y falló → mismo piso.
  r = logic.fall({ jumped: true });
  assert.equal(r.kind, 'same');
  assert.equal(logic.state.floor, FLOOR.MICRO);
  // Micro nicho, sin saltar → su subnicho.
  r = logic.fall({ jumped: false });
  assert.equal(logic.state.floor, FLOOR.SUB);
  assert.equal(logic.current.data.name, 'Uno');
  // Subnicho, sin saltar → piso base.
  logic.fall({ jumped: false });
  assert.equal(logic.state.floor, FLOOR.BASE);
  // Piso base, con o sin salto → piso base.
  assert.equal(logic.fall({ jumped: false }).kind, 'same');
  assert.equal(logic.fall({ jumped: true }).kind, 'same');
  assert.equal(logic.state.floor, FLOOR.BASE);
});

test('caer en la torre no quita chispas ni cuenta para la ayuda (D80)', () => {
  const { logic } = make();
  climbToSummit(logic);
  const r = logic.fall({ jumped: false });
  assert.equal(r.loseSparks, false);
  assert.equal(r.countsForHelp, false);
  assert.equal(r.registerFailure, undefined, 'la lógica ni siquiera conoce registerFailure');
  assert.equal(typeof logic.registerFailure, 'undefined');
  assert.equal(r.level.floor, FLOOR.MICRO);
});

test('"Bajar un piso" lleva al piso de abajo y en el piso base no hace nada', () => {
  const { logic } = make();
  climbToSummit(logic);
  assert.equal(logic.stepDown().floor, FLOOR.MICRO);
  assert.equal(logic.stepDown().floor, FLOOR.SUB);
  assert.equal(logic.stepDown().floor, FLOOR.BASE);
  assert.equal(logic.stepDown(), null);
  assert.equal(logic.state.floor, FLOOR.BASE);
});

test('la caída se detecta a 4 m por debajo del piso, no antes', () => {
  assert.equal(fallDetected(1 - 3.9, 1), false);
  assert.equal(fallDetected(1 - 4.01, 1), true);
  assert.equal(fallDetected(0.9, 1), false);
  assert.equal(fallDetected(4.4, 5.5, 4), false);
  assert.equal(fallDetected(1.4, 5.5, 4), true);
});

test('la barra dice "tanda n de total", marca si hay más sin ver y "Anteriores" está apagado en la primera', () => {
  const { logic } = make();
  logic.enterTower({ stallId: 'gaming' });
  logic.setDeck('sub', { index: 0, total: 1 });
  let bar = logic.bar('sub');
  assert.equal(bar.label, 'Subnichos: tanda 1 de 1 · hay más sin ver');
  assert.equal(bar.canPrevious, false);
  assert.equal(bar.canMore, true);
  logic.setDeck('sub', { index: 1, total: 2 });
  bar = logic.bar('sub');
  assert.equal(bar.label, 'Subnichos: tanda 2 de 2 · hay más sin ver');
  assert.equal(bar.canPrevious, true);
  logic.setDeck('micro:s1', { index: 2, total: 5 });
  bar = logic.bar('micro:s1');
  assert.equal(bar.label, 'Micro nichos: tanda 3 de 5 · ya viste todas');
  assert.equal(bar.canMore, true, 'con las 5 tandas vistas todavía se puede repasar');
  logic.setDeck('sub', { index: 0, total: 3, exhausted: true });
  assert.match(logic.bar('sub').label, /ya viste todas$/);
});

test('"Ver otras opciones": pide una tanda nueva hasta tener 5; después repasa desde la primera y vuelve a empezar', () => {
  const { logic } = make();
  logic.enterTower({ stallId: 'gaming' });
  logic.setDeck('sub', { index: 0, total: 1 });
  assert.deepEqual(logic.planMore('sub'), { kind: 'fresh', notice: 'Tres opciones nuevas' });
  logic.setDeck('sub', { index: 3, total: 4 });
  assert.equal(logic.planMore('sub').kind, 'fresh');
  logic.setDeck('sub', { index: 4, total: 5 });
  const wrap = logic.planMore('sub');
  assert.deepEqual(wrap, { kind: 'review', index: 0, wrapped: true, notice: 'Ya viste todas: volvemos a empezar' });
  logic.setDeck('sub', { index: 0, total: 5, exhausted: true });
  assert.deepEqual(logic.planMore('sub'), { kind: 'review', index: 1, wrapped: false, notice: 'Repasando las que ya viste' });
  // La aplicación dijo "agotadas" con menos de 5: también se repasa.
  logic.setDeck('sub', { index: 1, total: 2, exhausted: true });
  assert.equal(logic.planMore('sub').kind, 'review');
  // Si se volvió atrás en tandas ya vistas, lo siguiente es la tanda ya vista, no una nueva.
  logic.setDeck('sub', { index: 1, total: 3 });
  assert.deepEqual(logic.planMore('sub'), { kind: 'review', index: 2, wrapped: false, notice: 'Repasando las que ya viste' });
});

test('"Anteriores" retrocede una tanda y no hace nada en la primera', () => {
  const { logic } = make();
  logic.enterTower({ stallId: 'gaming' });
  logic.setDeck('sub', { index: 0, total: 3 });
  assert.equal(logic.planPrevious('sub'), null);
  logic.setDeck('sub', { index: 2, total: 3 });
  assert.deepEqual(logic.planPrevious('sub'), { kind: 'review', index: 1, notice: 'Tanda anterior' });
});

test('una tanda de 1 o 2 opciones se acomoda en las plataformas y las demás quedan libres', () => {
  assert.deepEqual(slotsFor(3), [0, 1, 2]);
  assert.deepEqual(slotsFor(2), [0, 2]);
  assert.deepEqual(slotsFor(1), [1]);
  assert.deepEqual(slotsFor(0), []);
  assert.deepEqual(slotsFor(7), [0, 1, 2], 'como mucho tres plataformas');
  const two = arrangeOptions([BATCH[0], BATCH[1]]);
  assert.deepEqual(two, [BATCH[0], null, BATCH[1]]);
  assert.deepEqual(arrangeOptions([BATCH[0]]), [null, BATCH[0], null]);
  assert.equal(arrangeOptions(BATCH).length, 3);
  const { logic } = make();
  logic.enterTower({ stallId: 'tech' });
  const placed = logic.setOptions(FLOOR.SUB, [BATCH[0]]);
  assert.deepEqual(placed.map((p) => p.slot), [1]);
  assert.equal(logic.land(FLOOR.SUB, 0).ok, false, 'la plataforma izquierda no existe');
  assert.equal(logic.land(FLOOR.SUB, 1).ok, true);
});

test('la plataforma propia va en el centro y las otras dos quedan intactas', () => {
  const slots = withOwnOption(BATCH, 'Mi subnicho');
  assert.equal(slots.length, 3);
  assert.equal(slots[0], BATCH[0]);
  assert.equal(slots[2], BATCH[2]);
  assert.equal(slots[1].own, true);
  assert.equal(slots[1].name, 'Mi subnicho');
  assert.equal(slots[1].competition, 'unknown');
  assert.equal(slots[1].id, null);
  assert.equal(slots[1].tag, 'Tu idea');
  // Con menos de tres, nadie se pierde.
  const two = withOwnOption([BATCH[0], BATCH[1]], 'Otra');
  assert.equal(two[1].own, true);
  assert.deepEqual([two[0], two[2]], [BATCH[0], BATCH[1]]);
  const one = withOwnOption([BATCH[0]], 'Otra');
  assert.ok(one.includes(BATCH[0]));
  assert.equal(one[1].own, true);
  // Se reconoce al pisarla como un piso más.
  const { logic } = make();
  logic.enterTower({ stallId: 'tech' });
  logic.setOptions(FLOOR.SUB, slots);
  assert.equal(logic.land(FLOOR.SUB, 1).ok, true);
  assert.equal(logic.current.data.own, true);
});

test('la cima pide abrir la tarjeta por callback y nunca aprueba', () => {
  const { logic, calls } = make();
  climbToSummit(logic);
  assert.equal(typeof logic.approve, 'undefined');
  assert.equal(logic.pressAction({ nearFlag: false }).type, 'down', 'lejos de la bandera, el botón baja un piso');
  climbToSummit(logic);
  const r = logic.pressAction({ nearFlag: true });
  assert.equal(r.type, 'openCard');
  assert.equal(calls.cards.length, 1);
  assert.deepEqual(calls.cards[0], { type: 'climb', stallId: 'fitnessWellness', sub: { id: 's1' }, micro: { id: 's1m1' } });
  assert.equal(logic.state.stage, 'tower', 'abrir la tarjeta no aprueba: la torre sigue sin bandera');
});

test('D87: la elección de una plataforma "A partir de tu idea" lleva la competencia estimada en "refined"', () => {
  const { logic, calls } = make();
  const refined = { name: 'Esmaltes para novatos', competition: 'low', advantage: 'Es fácil de mostrar.', risk: 'Hay mucha oferta.' };
  logic.enterTower({ stallId: 'other', ownMain: 'Cerámica' });
  logic.setOptions(FLOOR.SUB, withOwnOption([], 'Esmaltes'));
  logic.land(FLOOR.SUB, 1);
  logic.setOptions(FLOOR.MICRO, withOwnOption([], 'esmaltes novatos', 'A partir de tu idea', refined));
  logic.land(FLOOR.MICRO, 1);
  logic.land(FLOOR.SUMMIT, 0);
  logic.pressAction({ nearFlag: true });
  assert.deepEqual(calls.cards[0].sub, { own: 'Esmaltes' });
  assert.deepEqual(calls.cards[0].micro, { own: 'Esmaltes para novatos', refined: { competition: 'low', advantage: 'Es fácil de mostrar.', risk: 'Hay mucha oferta.' } });
});

test('la elección lleva "own" para lo escrito y ownMain para el puesto "Otro"', () => {
  const { logic, calls } = make();
  logic.enterTower({ stallId: 'other', ownMain: 'Cerámica' });
  logic.setOptions(FLOOR.SUB, withOwnOption([], 'Esmaltes'));
  logic.land(FLOOR.SUB, 1);
  logic.setOptions(FLOOR.MICRO, withOwnOption([], 'Esmaltes para novatos'));
  logic.land(FLOOR.MICRO, 1);
  logic.land(FLOOR.SUMMIT, 0);
  logic.pressAction({ nearFlag: true });
  assert.deepEqual(calls.cards[0], { type: 'climb', stallId: 'other', ownMain: 'Cerámica', sub: { own: 'Esmaltes' }, micro: { own: 'Esmaltes para novatos' } });
  assert.equal(logic.baseOf().competition, 'unknown');
  assert.equal(logic.baseOf().competitors, 3);
});

test('el mazo que se pide lo describe el piso: puesto, nivel y subnicho pisado', () => {
  const { logic } = make();
  logic.enterTower({ stallId: 'travel' });
  assert.deepEqual(logic.deckOf(), { stallId: 'travel', level: 'sub' });
  logic.setOptions(FLOOR.SUB, BATCH);
  logic.land(FLOOR.SUB, 0);
  assert.deepEqual(logic.deckOf(), { stallId: 'travel', level: 'micro', parentId: 's1' });
  logic.land(FLOOR.BASE, 0);
  logic.setOptions(FLOOR.SUB, withOwnOption(BATCH, 'Mía'));
  logic.land(FLOOR.SUB, 1);
  assert.deepEqual(logic.deckOf(), { stallId: 'travel', level: 'micro', parentOwn: 'Mía' });
  const other = make().logic;
  other.enterTower({ stallId: 'other', ownMain: 'Cerámica' });
  assert.deepEqual(other.deckOf(), { stallId: 'other', ownMain: 'Cerámica', level: 'sub' });
});

test('competidores por nivel, de la tabla del contenido y nunca de la IA', () => {
  assert.equal(competitorsFor(FLOOR.BASE, 'high'), 6);
  assert.equal(competitorsFor(FLOOR.BASE, 'medium'), 4);
  assert.equal(competitorsFor(FLOOR.BASE, 'unknown'), 3);
  assert.equal(competitorsFor(FLOOR.BASE, 'low'), 0);
  assert.equal(competitorsFor(FLOOR.SUB, 'high'), 3);
  assert.equal(competitorsFor(FLOOR.SUB, 'medium'), 2);
  assert.equal(competitorsFor(FLOOR.MICRO, 'low'), 1);
  assert.equal(competitorsFor(FLOOR.MICRO, 'unknown'), 0);
  assert.equal(competitorsFor(FLOOR.SUMMIT, 'low'), 0);
  assert.equal(competitorsFor(FLOOR.SUB, 'raro'), 0, 'un nivel desconocido no inventa gente');
  // Como mucho 24 a la vez: 6 en el piso base + 3 plataformas de 3 + 3 de 3.
  assert.ok(6 + 3 * 3 + 3 * 3 <= 24);
  const { logic } = make();
  logic.enterTower({ stallId: 'lifestyle' });
  const placed = logic.setOptions(FLOOR.SUB, [{ ...BATCH[0], competition: 'high', competitors: 99 }]);
  assert.equal(placed[0].competitors, 3, 'el número sale de la tabla aunque la IA mande otro');
});

test('la torre aprobada se rehace desde extras, sin depender de las opciones guardadas', () => {
  const extras = {
    mainNiche: 'Viajes', subNiche: 'Escapadas de fin de semana', microNiche: 'Escapadas en tren con mochila', publicLabel: 'Escapadas en tren',
    pathAdvantage: 'Pocas cuentas lo tratan.', pathRisk: 'El público es más pequeño.', stallId: 'travel',
    subCompetition: 'medium', microCompetition: 'unknown', choiceId: 'travel/s2/s2m1',
  };
  const tower = towerFromExtras(extras, NICHE_STALLS, NICHE_COMPETITORS);
  assert.equal(tower.base.name, 'Viajes');
  assert.equal(tower.base.competition, 'high');
  assert.equal(tower.base.competitors, 6);
  assert.equal(tower.sub.name, 'Escapadas de fin de semana');
  assert.equal(tower.sub.competitors, 2);
  assert.equal(tower.micro.competition, 'unknown');
  assert.equal(tower.micro.competitors, 0);
  assert.equal(tower.flag, 'Escapadas en tren');
  assert.equal(tower.advantage, 'Pocas cuentas lo tratan.');
  // "Otro" (puesto propio): piso base sin medir.
  const own = towerFromExtras({ ...extras, stallId: 'other', mainNiche: 'Cerámica', choiceId: 'own', subCompetition: 'unknown' }, NICHE_STALLS, NICHE_COMPETITORS);
  assert.equal(own.base.competition, 'unknown');
  assert.equal(own.base.competitors, 3);
  // Forma inválida: no lanza y no dibuja nada.
  assert.equal(towerFromExtras(null, NICHE_STALLS, NICHE_COMPETITORS), null);
  assert.equal(towerFromExtras({ mainNiche: 'x' }, NICHE_STALLS, NICHE_COMPETITORS), null);

  const { logic } = make();
  const base = logic.restoreApproved(extras);
  assert.equal(logic.state.stage, 'approved');
  assert.equal(base.floor, FLOOR.BASE);
  assert.equal(logic.current.data.name, 'Viajes');
  assert.equal(logic.tower.flag, 'Escapadas en tren');
  // Aprobada: cualquier caída lleva al piso base y la bandera se queda.
  logic.land(FLOOR.SUB, 1);
  assert.equal(logic.fall({ jumped: false }).level.floor, FLOOR.BASE);
  assert.equal(logic.state.stage, 'approved');
});

test('volver a los puestos deja la torre y se puede subir a otro puesto', () => {
  const { logic } = make();
  logic.enterTower({ stallId: 'tech' });
  logic.setOptions(FLOOR.SUB, BATCH);
  logic.land(FLOOR.SUB, 0);
  logic.leaveTower();
  assert.equal(logic.state.stage, 'plaza');
  assert.equal(logic.current, null);
  logic.enterTower({ stallId: 'gaming' });
  assert.equal(logic.land(FLOOR.SUB, 0).ok, false, 'las plataformas del puesto anterior ya no existen');
  assert.equal(logic.current.data.name, 'Gaming');
});

test('un puesto desconocido no sube a la torre', () => {
  const { logic } = make();
  assert.equal(logic.enterTower({ stallId: 'nada' }), null);
  assert.equal(logic.enterTower({ stallId: 'other' }), null, '"Otro" pide el nicho principal escrito');
  assert.equal(logic.enterTower({ stallId: 'other', ownMain: 'x' }), null, 'de 2 a 80 letras');
  assert.ok(logic.enterTower({ stallId: 'other', ownMain: 'Cerámica' }));
});

test('lo que escribe el jugador: mínimo 3 letras, máximo por piso, y la etiqueta se recorta a 40 por palabras', () => {
  assert.deepEqual(checkOwnText('  Esmaltes   para novatos ', 80), { ok: true, text: 'Esmaltes para novatos' });
  assert.deepEqual(checkOwnText('ab', 80), { ok: false, reason: 'tooShort' });
  assert.deepEqual(checkOwnText('1234', 80), { ok: false, reason: 'tooShort' }, 'las letras cuentan, no los números');
  assert.deepEqual(checkOwnText('x'.repeat(81), 80), { ok: false, reason: 'tooLong' });
  assert.equal(checkOwnText('x'.repeat(120), 120).ok, true);
  assert.equal(deriveLabel('Escapadas de fin de semana'), 'Escapadas de fin de semana');
  const long = deriveLabel('Escapadas de fin de semana en tren con mochila y poco presupuesto');
  assert.ok(long.length <= 40 && !long.endsWith(' '));
  assert.equal(long, 'Escapadas de fin de semana en tren con');
});

test('el caché de pedidos adelantados pide una sola vez por mazo y no rechaza nunca', async () => {
  const cache = createPrefetchCache();
  let calls = 0;
  const fetcher = async () => { calls += 1; return { ok: true, batch: [1, 2, 3] }; };
  const a = cache.ensure('micro:s1', fetcher);
  const b = cache.ensure('micro:s1', fetcher); // volver al mismo subnicho: no se pide otra vez
  assert.equal(a, b);
  assert.equal(calls, 1);
  assert.equal(cache.has('micro:s1'), true);
  assert.deepEqual(await cache.take('micro:s1'), { ok: true, batch: [1, 2, 3] });
  assert.equal(cache.has('micro:s1'), false);
  assert.equal(cache.take('micro:s1'), null);
  assert.deepEqual(await cache.ensure('x', async () => { throw new Error('boom'); }), { ok: false, reason: 'failed' });
});

test('desde la torre aprobada se puede volver a escalar el mismo puesto y elegir otro subnicho (FR-011, FR-020d)', () => {
  const extras = {
    mainNiche: 'Viajes', subNiche: 'Escapadas de fin de semana', microNiche: 'Escapadas en tren con mochila', publicLabel: 'Escapadas en tren',
    stallId: 'travel', subCompetition: 'medium', microCompetition: 'unknown', choiceId: 'travel/s2/s2m1',
  };
  const { logic } = make();
  logic.restoreApproved(extras);
  assert.equal(logic.state.stage, 'approved');
  // En aprobada, pisar un subnicho no abre nada: la torre está fija. Por eso existe "Probar otro camino".
  assert.equal(logic.land(FLOOR.SUB, 0).ok, false, 'otro slot de subnicho no existe en la torre aprobada');
  // Volver a escalar el mismo puesto, con el nombre y el puesto de la torre aprobada.
  const t = logic.tower;
  const base = logic.enterTower({ stallId: t.stallId });
  assert.equal(logic.state.stage, 'tower');
  assert.equal(base.data.name, 'Viajes');
  logic.setOptions(FLOOR.SUB, BATCH);
  logic.land(FLOOR.SUB, 2);
  assert.equal(logic.current.floor, FLOOR.SUB);
  assert.equal(logic.deckOf().level, 'micro', 'al elegir otro subnicho se abre el siguiente nivel');
  // Con "Otro" el nombre del puesto sale del piso base de la torre aprobada.
  const own = { ...extras, stallId: 'other', mainNiche: 'Cerámica', choiceId: 'own' };
  logic.restoreApproved(own);
  assert.equal(logic.enterTower({ stallId: logic.tower.stallId, ownMain: logic.tower.base.name }).data.name, 'Cerámica');
});

test('los competidores empujan suave y nunca sacan al personaje de la plataforma', async () => {
  const { crowdPush, CROWD_PUSH } = await import('../../src/presentation/world3d/games/climb-logic.js');
  const box = { minX: 0, maxX: 10, minZ: 0, maxZ: 10 };
  // Lejos: no empuja. Saltando por encima: tampoco.
  assert.deepEqual(crowdPush({ x: 5, y: 1, z: 5 }, { x: 8, z: 5 }, box, 1, 1 / 60), { dx: 0, dz: 0 });
  assert.deepEqual(crowdPush({ x: 5, y: 3, z: 5 }, { x: 5.2, z: 5 }, box, 1, 1 / 60), { dx: 0, dz: 0 });
  // Tocando: lo aparta en dirección contraria, poco a poco.
  const a = crowdPush({ x: 5, y: 1, z: 5 }, { x: 4.6, z: 5 }, box, 1, 1 / 60);
  assert.ok(a.dx > 0 && a.dx < 0.1 && a.dz === 0);
  // Pegado al borde: se queda; nunca lo lleva más allá del margen.
  const edge = crowdPush({ x: 9.7, y: 1, z: 5 }, { x: 9.3, z: 5 }, box, 1, 0.5);
  assert.equal(edge.dx, 0);
  let x = 9; for (let i = 0; i < 600; i++) x += crowdPush({ x, y: 1, z: 5 }, { x: x - 0.3, z: 5 }, box, 1, 1 / 60).dx;
  assert.ok(x <= box.maxX - CROWD_PUSH.EDGE + 1e-9, 'quedó fuera del margen del borde');
});

test('la puerta se cruza caminando y no se activa al reaparecer dentro del hueco (D84)', async () => {
  const { createDoorway, insideDoorway } = await import('../../src/presentation/world3d/games/climb-logic.js');
  const door = { x: 20.5, z: -43.5 };
  assert.equal(insideDoorway({ x: 20.5, y: 1, z: -43.5 }, door, 1), true);
  assert.equal(insideDoorway({ x: 22.5, y: 1, z: -43.5 }, door, 1), false);
  assert.equal(insideDoorway({ x: 20.5, y: 3, z: -43.5 }, door, 1), false, 'saltando por encima no cruza');
  const gate = createDoorway();
  // Aparece dentro del hueco: no se activa, ni quedándose ahí.
  assert.equal(gate.update(true), false);
  assert.equal(gate.update(true), false);
  // Sale y vuelve a entrar: ahora sí, una sola vez.
  assert.equal(gate.update(false), false);
  assert.equal(gate.update(true), true);
  assert.equal(gate.update(true), false);
  // Al colocar de nuevo al personaje queda sin armar.
  gate.update(false); gate.reset();
  assert.equal(gate.update(true), false);
});

test('D86: la plataforma propia muestra la versión de la IA (nombre, competencia estimada y "a partir de tu idea") y sin ella queda el texto', () => {
  const refined = { name: 'Recetas rápidas para estudiantes', competition: 'low', advantage: 'Es fácil de mostrar.', risk: 'Hay mucha oferta.' };
  const slots = withOwnOption(BATCH, 'recetas rapidas', 'A partir de tu idea', refined);
  assert.equal(slots[1].own, true);
  assert.equal(slots[1].name, 'Recetas rápidas para estudiantes');
  assert.equal(slots[1].competition, 'low');
  assert.equal(slots[1].tag, 'A partir de tu idea');
  assert.equal(slots[1].source, 'ai');
  assert.equal(slots[1].advantage, 'Es fácil de mostrar.');
  assert.equal(slots[0], BATCH[0]);
  const plain = withOwnOption(BATCH, 'recetas rapidas', 'Tu idea', null);
  assert.equal(plain[1].name, 'recetas rapidas');
  assert.equal(plain[1].competition, 'unknown');
  assert.equal(plain[1].source, 'own');
  const withLabel = withOwnOption(BATCH, 'x y z', 'Tu idea', { ...refined, publicLabel: 'Recetas rápidas' });
  assert.equal(withLabel[1].publicLabel, 'Recetas rápidas');
});

test('la torre aprobada puede conservar los huecos del camino recorrido (la cima no cambia de sitio)', () => {
  const extras = { stallId: 'travel', mainNiche: 'Viajes', choiceId: 'c', subNiche: 'Sub', microNiche: 'Micro', flag: 'Escapadas en tren', mainCompetition: 'medium', subCompetition: 'low', microCompetition: 'high' };
  const { logic } = make();
  logic.restoreApproved(extras, { sub: 0, micro: 2 });
  assert.equal(logic.levelsAt(FLOOR.SUB)[0].slot, 0);
  assert.equal(logic.levelsAt(FLOOR.MICRO)[0].slot, 2);
  assert.equal(logic.levelsAt(FLOOR.SUMMIT).length, 1);
  logic.restoreApproved(extras);
  assert.equal(logic.levelsAt(FLOOR.SUB)[0].slot, 1);
});

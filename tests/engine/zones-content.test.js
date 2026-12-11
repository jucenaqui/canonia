// Forma del contenido de las zonas 2 a 5 del Mundo 1 (007, T013): nichos oficiales, lecturas, trampas, pisos,
// plantillas de respaldo y frases de PIX. Sin DOM ni three.js. Fuente: specs/007-mundo-1-zonas/contenido.md.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  NICHE_ZONE, NICHE_STALLS, NICHE_FALLBACK_ANGLES, NICHE_LEVEL_TEXTS, NICHE_COMPETITORS, NICHE_COMPETITION_STYLE,
} from '../../src/content/world-1/zone-niche.js';
import { AUDIENCE_ZONE } from '../../src/content/world-1/zone-audience.js';
import { TIME_ZONE } from '../../src/content/world-1/zone-time.js';
import { GOAL_ZONE, GOAL_INDICATORS, GOAL_TRAPS, GOAL_EXAMPLES, GOAL_FALLBACKS, OWN_SOURCE } from '../../src/content/world-1/zone-goal.js';
import { INCOME_ZONE } from '../../src/content/world-1/zone-income.js';
import { containsPromiseLanguage } from '../../src/adapters/ai/validate.js';
import { WORLD_1_LAYOUT } from '../../src/content/world-1/layout.js';
import { PIX_LINES } from '../../src/content/world-1/pix-lines.js';
import {
  WORLD_1_ZONE_CONTENT, WORLD_1_PLAYED_ZONES, WORLD_1_PIECES, zoneText,
} from '../../src/content/world-1/zones.js';

const OFFICIAL_NICHES = [
  'Inteligencia artificial y tecnología', 'Lifestyle', 'Moda y belleza', 'Fitness y wellness', 'Viajes', 'Gaming',
  'Finanzas y negocios', 'Entretenimiento', 'Arte, fotografía y estética visual',
];
const SOURCES = [...INCOME_ZONE.options.map((o) => o.id), OWN_SOURCE];
const FLOORS = [2, 5, 10];

// Lenguaje de promesa (F11, sección 33; D66) y dinero. La nota "no un resultado garantizado" es la que lo niega y se permite.
const PROMISE = /garantiz|vas a ganar|seguro que|dinero (fácil|rápido)|ingresos? asegurad|[$€£]/i;
const DISCLAIMER = 'Es una meta para medir tu avance, no un resultado garantizado.';

function strings(value, out = []) {
  if (typeof value === 'string') out.push(value);
  else if (value && typeof value === 'object') for (const v of Object.values(value)) strings(v, out);
  return out;
}

// --- Zona 2 · nicho ---

// --- Zona 2 · escalada de la especialidad (D77 a D80, contenido.md sección 2) ---

const SHORT_NAMES = ['IA y tecnología', 'Lifestyle', 'Moda y belleza', 'Fitness y wellness', 'Viajes', 'Gaming', 'Finanzas y negocios', 'Entretenimiento', 'Arte y fotografía'];
const STALL_LEVELS = {
  tech: ['high', 'medium'], lifestyle: ['high', 'high'], fashionBeauty: ['high', 'high'], fitnessWellness: ['high', 'high'], travel: ['medium', 'high'],
  gaming: ['high', 'high'], financeBusiness: ['medium', 'medium'], entertainment: ['high', 'high'], artPhoto: ['medium', 'medium'],
};

test('escalada: nueve puestos con el nombre oficial exacto, el nombre corto del letrero y sus lecturas', () => {
  assert.equal(NICHE_STALLS.length, 9);
  assert.deepEqual(NICHE_STALLS.map((s) => s.name), OFFICIAL_NICHES);
  assert.deepEqual(NICHE_STALLS.map((s) => s.short), SHORT_NAMES);
  assert.equal(new Set(NICHE_STALLS.map((s) => s.id)).size, 9);
  assert.equal(new Set(NICHE_STALLS.map((s) => s.color)).size, 9, 'cada letrero tiene su color');
  for (const s of NICHE_STALLS) {
    assert.deepEqual([s.interest, s.competition], STALL_LEVELS[s.id], `${s.id}: lecturas`);
    assert.ok(s.icon, `${s.id}: ícono del letrero`);
    assert.ok(s.short.length <= 20, `${s.id}: el nombre corto cabe en el letrero`);
  }
  assert.ok(NICHE_STALLS.every((s) => s.competition !== 'low'), 'ningún tema amplio tiene competencia baja');
});

test('escalada: las etiquetas de nivel, los rótulos y la leyenda fija del puesto', () => {
  const { levelLabels, interestLabel, competitionLabel, radarLegend } = NICHE_ZONE.screen;
  assert.deepEqual(levelLabels, { low: 'Bajo', medium: 'Medio', high: 'Alto' });
  assert.equal(interestLabel, 'Interés');
  assert.equal(competitionLabel, 'Competencia');
  assert.equal(radarLegend, 'Orientación general, no es un dato medido.');
});

test('escalada: once objetos, nueve puestos en el orden de la tabla 2.1 con su nombre oficial al acercarse, "Otro" y "Recomiéndame"', () => {
  const objects = WORLD_1_LAYOUT.nicheStalls;
  assert.equal(objects.length, 11);
  assert.deepEqual(objects.filter((o) => o.kind === 'stall').map((o) => o.stallId), NICHE_STALLS.map((s) => s.id));
  assert.equal(objects.filter((o) => o.kind === 'other').length, 1);
  assert.equal(objects.filter((o) => o.kind === 'recommend').length, 1);
  for (const o of objects.filter((x) => x.kind === 'stall')) {
    const stall = NICHE_STALLS.find((s) => s.id === o.stallId);
    assert.equal(o.name, stall.name, `${o.id}: el nombre oficial se ve al acercarse`);
    assert.equal(o.label, stall.short, `${o.id}: el nombre corto es el del letrero`);
    assert.equal(o.action, 'Subir');
    assert.equal(o.choosable, true, `${o.id}: se enciende al aprobar (setChosen)`);
    assert.equal(o.id, stall.id, 'el id del objeto es el del puesto (setChosen recibe el stallId)');
  }
});

test('escalada: seis subnichos de respaldo por puesto en dos tandas de tres, sin repetirse, y nueve ángulos en tres tandas', () => {
  for (const s of NICHE_STALLS) {
    assert.equal(s.fallbackSubs.length, 2, `${s.id}: dos tandas`);
    assert.ok(s.fallbackSubs.every((batch) => batch.length === 3), `${s.id}: tandas de tres`);
    const all = s.fallbackSubs.flat();
    assert.equal(new Set(all.map((n) => n.toLowerCase())).size, 6, `${s.id}: seis distintos`);
    assert.ok(all.every((n) => n.length >= 3 && n.length <= 80));
  }
  assert.equal(NICHE_FALLBACK_ANGLES.length, 3);
  assert.ok(NICHE_FALLBACK_ANGLES.every((batch) => batch.length === 3));
  assert.equal(new Set(NICHE_FALLBACK_ANGLES.flat()).size, 9, 'nueve ángulos distintos');
  assert.deepEqual([...NICHE_FALLBACK_ANGLES[0]], ['para empezar de cero', 'en pocos minutos al día', 'desde casa']);
  assert.deepEqual([...NICHE_FALLBACK_ANGLES[2]], ['con poco presupuesto', 'en compañía', 'paso a paso']);
  // "Otro" no tiene subnichos de respaldo (E14): no es uno de los nueve puestos.
  assert.equal(NICHE_STALLS.find((s) => s.id === 'other'), undefined);
});

test('escalada: ventaja y riesgo tipo por nivel, con los cinco casos', () => {
  assert.deepEqual(Object.keys(NICHE_LEVEL_TEXTS).sort(), ['high', 'low', 'medium', 'unknownMicro', 'unknownOwn']);
  assert.equal(NICHE_LEVEL_TEXTS.high.advantage, 'Es un tema que mucha gente reconoce.');
  assert.equal(NICHE_LEVEL_TEXTS.high.risk, 'Hay muchas cuentas parecidas.');
  assert.equal(NICHE_LEVEL_TEXTS.low.risk, 'El público es más pequeño.');
  assert.equal(NICHE_LEVEL_TEXTS.unknownOwn.advantage, 'Es tu idea: suena a ti.');
  assert.match(NICHE_LEVEL_TEXTS.unknownMicro.risk, /compruébala antes de decidir/);
  for (const v of Object.values(NICHE_LEVEL_TEXTS)) assert.ok(v.advantage.length <= 140 && v.risk.length <= 140);
});

test('escalada: competidores por nivel de la tabla (6 y 3, 4 y 2, sin y 1, 3 y 0) y colores de borde', () => {
  assert.deepEqual({ ...NICHE_COMPETITORS.base }, { high: 6, medium: 4, low: 0, unknown: 3 });
  assert.deepEqual({ ...NICHE_COMPETITORS.tier }, { high: 3, medium: 2, low: 1, unknown: 0 });
  assert.equal(NICHE_COMPETITION_STYLE.high.color, 0xd9534f);
  assert.equal(NICHE_COMPETITION_STYLE.medium.color, 0xd9b25a);
  assert.equal(NICHE_COMPETITION_STYLE.low.color, 0x2f9e68);
  assert.equal(NICHE_COMPETITION_STYLE.unknown.color, 0x7b5cff);
  assert.deepEqual(['high', 'medium', 'low', 'unknown'].map((k) => NICHE_COMPETITION_STYLE[k].label), ['Competencia alta', 'Competencia media', 'Competencia baja', 'Competencia sin medir']);
  assert.ok(6 + 3 * 3 + 3 * 3 <= 24, 'como mucho 24 a la vez');
});

test('escalada: la aplicación recibe los puestos en rulesData y el tipo de propuesta es nicheBatch', () => {
  const content = WORLD_1_ZONE_CONTENT.niche;
  assert.equal(content.proposalKind, 'nicheBatch');
  assert.equal(content.rulesData.stalls.length, 9);
  assert.deepEqual(content.rulesData.stalls.map((s) => s.id), NICHE_STALLS.map((s) => s.id));
  for (const s of content.rulesData.stalls) {
    assert.deepEqual(Object.keys(s).sort(), ['competition', 'fallbackSubs', 'id', 'interest', 'name', 'short']);
  }
  assert.deepEqual(content.rulesData.fallback.microAngles, NICHE_FALLBACK_ANGLES.map((b) => [...b]));
  assert.deepEqual(Object.keys(content.rulesData.fallback.levelTexts).sort(), Object.keys(NICHE_LEVEL_TEXTS).sort());
  assert.deepEqual(content.rulesData.niches.map((n) => n.id), NICHE_STALLS.map((s) => s.id));
});

test('escalada: los textos de pantalla de la torre no prometen nada y llevan los rótulos del contenido', () => {
  const climb = NICHE_ZONE.screen.climb;
  const texts = strings(climb);
  assert.ok(texts.length > 30);
  for (const text of texts) assert.doesNotMatch(text, PROMISE, text);
  assert.equal(NICHE_ZONE.screen.recommend.question, 'Para recomendarte bien me falta un dato: ¿qué pesa más para ti al empezar?');
  assert.equal(climb.recommendFooter, 'Es una recomendación, no una decisión: puedes elegir cualquier otro puesto.');
  assert.equal(climb.bar.more, 'Ver otras opciones');
  assert.equal(climb.bar.previous, 'Anteriores');
  assert.equal(climb.bar.own, 'Escribir la mía');
  assert.equal(climb.actions.climb, 'Subir');
  assert.equal(climb.actions.down, 'Bajar un piso');
  assert.equal(climb.actions.flag, 'Izar mi bandera');
  assert.equal(climb.actions.portal, 'Volver a los puestos');
  assert.equal(climb.own.tag, 'Tu idea');
  assert.equal(climb.own.tooShort, 'Escribe al menos 3 letras');
  assert.equal(climb.waiting, 'Preparando opciones…');
  assert.equal(climb.status.base, 'Piso 1 · {name} · {count} competidores');
  assert.equal(climb.card.title, 'Iza tu bandera');
});

// --- Zona 3 · audiencia ---

test('la audiencia pide principal y como mucho una secundaria, y la persona propia pide nombre y problema o deseo', () => {
  const { capsuleMax, pieceFields, ownFields } = AUDIENCE_ZONE.rulesData;
  assert.equal(capsuleMax, 2);
  assert.deepEqual(pieceFields, ['age', 'sex', 'countries', 'interests', 'problems', 'desires', 'spending']);
  assert.equal(ownFields.name.required, true);
  assert.equal(ownFields.problems.oneOf, ownFields.desires.oneOf);
  assert.equal(AUDIENCE_ZONE.screen.sheetLabels.length, 4);
});

// --- Zona 4 · tiempo ---

test('la torre tiene los pisos 2, 5 y 10 con su rutina y sus publicaciones por semana; la balanza parte de 112 horas', () => {
  const { floors, awakeHoursPerWeek, blocks, ownHours } = TIME_ZONE.rulesData;
  assert.deepEqual(floors.map((f) => f.floor), FLOORS);
  assert.deepEqual(floors.map((f) => f.weeklyPosts), [2, 3, 5]);
  for (const { floor, weeklyPosts } of floors) {
    const info = TIME_ZONE.screen.floors[floor];
    assert.ok(info.label.startsWith(`${floor} horas`) && info.routine.startsWith(`${weeklyPosts} publicaciones`), `piso ${floor}`);
  }
  assert.equal(awakeHoursPerWeek, 112);
  assert.deepEqual(blocks.map((b) => b.id), ['work', 'family', 'rest', 'study', 'other']);
  assert.deepEqual(Object.keys(TIME_ZONE.screen.blocks), blocks.map((b) => b.id));
  assert.deepEqual([ownHours.min, ownHours.max], [1, 40]);
});

// --- Zona 5 · meta ---

test('los indicadores son únicos y la fuente propia admite followers, sales, waitlist y custom', () => {
  assert.equal(new Set(GOAL_INDICATORS.map((i) => i.id)).size, GOAL_INDICATORS.length);
  const own = GOAL_INDICATORS.filter((i) => i.linkedTo.includes(OWN_SOURCE)).map((i) => i.id).sort();
  assert.deepEqual(own, ['custom', 'followers', 'sales', 'waitlist']);
  assert.deepEqual(GOAL_INDICATORS.find((i) => i.id === 'posts').linkedTo, []);
  for (const i of GOAL_INDICATORS) for (const source of i.linkedTo) assert.ok(SOURCES.includes(source), `${i.id}: fuente ${source}`);
  // Toda fuente tiene al menos un indicador propio.
  for (const source of SOURCES) assert.ok(GOAL_INDICATORS.some((i) => i.linkedTo.includes(source)), source);
});

/** Detector de las cuatro criterios (contenido.md, sección 5.1), para comprobar la coherencia del contenido. */
function firstFailure(goal, source, floor) {
  const maxPosts = TIME_ZONE.rulesData.floors.find((f) => f.floor === floor).weeklyPosts;
  if (!(typeof goal.target === 'number' && goal.target > 0)) return 'number';
  if (goal.deadlineDays !== 90) return 'date';
  if (!(typeof goal.weeklyPosts === 'number' && goal.weeklyPosts <= maxPosts)) return 'fitsTime';
  const indicator = GOAL_INDICATORS.find((i) => i.id === goal.indicator);
  if (!indicator || !indicator.linkedTo.includes(source)) return 'tiedToIncome';
  return null;
}

test('hay al menos dos metas trampa, no aprobables, que se rompen siempre y cubren los cuatro criterios', () => {
  assert.ok(GOAL_TRAPS.length >= 2);
  const covered = new Set();
  for (const trap of GOAL_TRAPS) {
    assert.equal(trap.trap, true, trap.id);
    assert.ok(trap.explanation, trap.id);
    for (const source of SOURCES) for (const floor of FLOORS) {
      const failed = firstFailure(trap, source, floor);
      assert.equal(failed, trap.fails, `${trap.id} con ${source} y piso ${floor}`);
    }
    covered.add(trap.fails);
  }
  assert.deepEqual([...covered].sort(), ['date', 'fitsTime', 'number', 'tiedToIncome']);
  assert.deepEqual(GOAL_ZONE.screen.brokenKeys, {
    number: 'goal90Days.broken.number', date: 'goal90Days.broken.date', fitsTime: 'goal90Days.broken.time', tiedToIncome: 'goal90Days.broken.income',
  });
});

test('hay dos metas buenas de ejemplo por fuente de ingreso y pasan el detector con cualquier piso', () => {
  for (const source of SOURCES) {
    const examples = GOAL_EXAMPLES.filter((e) => e.incomeLink === source);
    assert.equal(examples.length, 2, source);
    for (const e of examples) for (const floor of FLOORS) assert.equal(firstFailure(e, source, floor), null, `${e.id} con piso ${floor}`);
  }
});

test('hay tres plantillas de respaldo por fuente de ingreso, una recomendada, que pasan el detector en cada piso', () => {
  assert.deepEqual([...new Set(GOAL_FALLBACKS.map((f) => f.incomeLink))].sort(), [...SOURCES].sort());
  assert.equal(new Set(GOAL_FALLBACKS.map((f) => f.id)).size, GOAL_FALLBACKS.length);
  for (const source of SOURCES) {
    const set = GOAL_FALLBACKS.filter((f) => f.incomeLink === source);
    assert.equal(set.length, 3, source);
    assert.equal(set.filter((f) => f.recommended).length, 1, `${source}: una recomendada`);
    assert.equal(new Set(set.map((f) => f.indicator)).size, 3, `${source}: indicadores distintos`);
    for (const f of set) {
      assert.ok(f.verb && f.singular && f.plural, f.id);
      assert.deepEqual(Object.keys(f.targets).map(Number), FLOORS, `${f.id}: un objetivo por piso`);
      assert.ok(f.targets[2] <= f.targets[5] && f.targets[5] <= f.targets[10] && f.targets[2] > 0, `${f.id}: los objetivos no bajan con el piso`);
      for (const floor of FLOORS) {
        const goal = { indicator: f.indicator, target: f.targets[floor], deadlineDays: 90, weeklyPosts: TIME_ZONE.rulesData.floors.find((x) => x.floor === floor).weeklyPosts };
        assert.equal(firstFailure(goal, source, floor), null, `${f.id} con piso ${floor}`);
      }
    }
  }
});

// --- Registro de las cuatro zonas ---

test('las cuatro zonas están registradas como "played", con su siguiente zona y la zona 5 de vuelta a la plaza', () => {
  assert.deepEqual(WORLD_1_PLAYED_ZONES.map((z) => z.zoneId), ['niche', 'audience', 'timeAvailable', 'goal90Days']);
  const next = { niche: 'audience', audience: 'timeAvailable', timeAvailable: 'goal90Days', goal90Days: 'plaza' };
  const pieceIds = WORLD_1_PIECES.map((p) => p.id);
  for (const [id, nextZoneId] of Object.entries(next)) {
    const content = WORLD_1_ZONE_CONTENT[id];
    assert.equal(content.zoneKind, 'played', id);
    assert.equal(content.nextZoneId, nextZoneId, id);
    assert.equal(content.introTextId, `${id}.intro`);
    assert.ok(pieceIds.includes(id), `${id} es una pieza del Mundo 1`);
    assert.ok(WORLD_1_LAYOUT.zones.some((z) => z.id === id));
    assert.ok(content.rulesData && content.question && content.rules, id);
    if (nextZoneId !== 'plaza') assert.ok(WORLD_1_LAYOUT.bridges.some((b) => b.to === nextZoneId && b.opensAfter === id), `puente de ${id}`);
  }
  assert.deepEqual([WORLD_1_ZONE_CONTENT.niche.rules, WORLD_1_ZONE_CONTENT.audience.rules, WORLD_1_ZONE_CONTENT.timeAvailable.rules, WORLD_1_ZONE_CONTENT.goal90Days.rules], ['niche', 'audience', 'time', 'goal']);
  assert.deepEqual([WORLD_1_ZONE_CONTENT.niche.proposalKind, WORLD_1_ZONE_CONTENT.audience.proposalKind, WORLD_1_ZONE_CONTENT.timeAvailable.proposalKind, WORLD_1_ZONE_CONTENT.goal90Days.proposalKind], ['nicheBatch', 'personas', null, 'goals']);
});

test('la zona 1 sigue siendo de catálogo y el contenido de la meta lleva el id y el nombre de las cinco fuentes', () => {
  assert.notEqual(WORLD_1_ZONE_CONTENT.incomeSource.zoneKind, 'played');
  assert.ok(WORLD_1_ZONE_CONTENT.incomeSource.options.length === 5);
  assert.deepEqual(WORLD_1_ZONE_CONTENT.goal90Days.rulesData.incomeSources, INCOME_ZONE.options.map((o) => ({ id: o.id, name: o.name })));
});

test('los datos de las reglas llegan a la aplicación como copia: cambiarlos no toca el contenido', () => {
  const copy = WORLD_1_ZONE_CONTENT.niche.rulesData;
  assert.notEqual(copy, NICHE_ZONE.rulesData);
  assert.deepEqual(copy.stalls.map((s) => s.id), NICHE_STALLS.map((s) => s.id));
});

// --- Sin promesas ---

test('ningún texto fijo de las zonas 2 a 5 promete resultados ni habla de dinero', () => {
  const zones = [NICHE_ZONE, AUDIENCE_ZONE, TIME_ZONE, GOAL_ZONE];
  for (const text of zones.flatMap((z) => strings(z))) {
    if (text === DISCLAIMER) continue;
    assert.doesNotMatch(text, PROMISE, text);
  }
  for (const o of ['niche', 'audience', 'timeAvailable', 'goal90Days'].flatMap((id) => WORLD_1_LAYOUT.zoneObjects[id])) {
    for (const text of [o.name, o.short, o.action]) assert.doesNotMatch(text, PROMISE, `${o.id}: ${text}`);
  }
});

// --- Frases de PIX ---

const NEW_KEYS = [
  'audience.intro', 'audience.waiting', 'audience.litNote', 'audience.focus.capsule', 'audience.noPrimary', 'audience.mismatch', 'audience.focus.other',
  'timeAvailable.intro', 'timeAvailable.focus.balance', 'timeAvailable.balanceResult', 'timeAvailable.balanceZero',
  'timeAvailable.floor.2', 'timeAvailable.floor.5', 'timeAvailable.floor.10', 'timeAvailable.focus.other', 'timeAvailable.changeWarn',
  'goal90Days.intro', 'goal90Days.focus.detector', 'goal90Days.broken.number', 'goal90Days.broken.date', 'goal90Days.broken.time',
  'goal90Days.broken.income', 'goal90Days.passed', 'goal90Days.waiting', 'goal90Days.ready', 'goal90Days.focus.own', 'goal90Days.ownBroken',
  'world.proposalsFailed', 'world.bossAnnounce',
];

const AUDIENCE_LATER = ['taken', 'takenPrimary', 'takenSecondary', 'full', 'released', 'swapped', 'ownLimit', 'ownCreated', 'waitingSlow', 'chosen'].map((k) => `audience.${k}`);

test('las frases de la cápsula y el cierre de la audiencia tienen clave y audio grabado', async () => {
  const { existsSync } = await import('node:fs');
  for (const key of AUDIENCE_LATER) {
    assert.ok(PIX_LINES[key], `falta ${key}`);
    assert.ok(existsSync(new URL(`../../assets/audio/pix/${key}.mp3`, import.meta.url)), `falta el audio de ${key}`);
  }
});

test('están las 29 frases nuevas de PIX con sus claves exactas, y la ya grabada se reutiliza', () => {
  assert.equal(NEW_KEYS.length, 29);
  for (const key of NEW_KEYS) assert.ok(PIX_LINES[key], `falta ${key}`);
  // Las 23 de la escalada (niche.climb.* y niche.stall.*, T060) las comprueba su propia prueba en pix-voice.test.js.
  const played = Object.keys(PIX_LINES).filter((k) => /^(niche|audience|timeAvailable|goal90Days)\./.test(k) || /^world\.(proposalsFailed|bossAnnounce)$/.test(k))
    .filter((k) => !/^niche\./.test(k) && !AUDIENCE_LATER.includes(k)) // grabadas después (2026-12-07): avisos de la cápsula y cierre
    .filter((k) => !/^goal90Days\.(msg|practice|trap)\./.test(k)) // práctica de la zona 5 (D113), grabadas el 2026-12-11; las comprueba goal-logic.test.js
    // las de la zona 2 son de la escalada y las comprueba pix-voice.test.js
  assert.deepEqual([...played].sort(), [...NEW_KEYS].sort(), 'hay claves de más');
  assert.ok(PIX_LINES['incomeSource.recommended'], 'incomeSource.recommended ya existía y se reutiliza');
});

test('las frases nuevas son cortas, sin cifras, sin promesas y con clave apta como nombre de archivo', () => {
  for (const key of NEW_KEYS) {
    const text = PIX_LINES[key];
    assert.ok(text.length >= 60 && text.length <= 330, `${key}: ${text.length} caracteres`);
    assert.doesNotMatch(text, /\d/, `${key}: lleva cifras`);
    assert.doesNotMatch(text, PROMISE, `${key}: promete resultados o habla de dinero`);
    assert.doesNotMatch(text, /vas a ganar|seguro que ganas|ganar[áa]s/i, key);
    assert.match(key, /^[A-Za-z0-9.-]+$/, `${key}: clave no apta como nombre de archivo`);
  }
  for (const key of NEW_KEYS.filter((k) => k.endsWith('.intro'))) {
    const words = PIX_LINES[key].split(/\s+/).length;
    assert.ok(words >= 26 && words <= 45, `${key}: ${words} palabras (presentación de 10 a 15 s)`);
  }
});

test('cada objeto con voz de las zonas 2 a 5 tiene su frase de acercarse, y las demás zonas piden frases que existen', () => {
  const focusIds = { audience: ['capsule', 'other'], timeAvailable: ['balance', 'other'], goal90Days: ['detector', 'own'] };
  for (const [zoneId, ids] of Object.entries(focusIds)) {
    for (const id of ids) {
      assert.ok(WORLD_1_LAYOUT.zoneObjects[zoneId].some((o) => o.id === id), `${zoneId}: falta el objeto ${id}`);
      assert.ok(PIX_LINES[`${zoneId}.focus.${id}`] || (id === 'own' && PIX_LINES['goal90Days.focus.own']), `${zoneId}.focus.${id}`);
    }
    assert.equal(zoneText(`${zoneId}.intro`), PIX_LINES[`${zoneId}.intro`], `${zoneId}.intro la puede pedir la aplicación`);
  }
});

test('los puestos llegan a la aplicación como rulesData.niches y la meta declara las piezas que la alimentan', () => {
  assert.deepEqual(WORLD_1_ZONE_CONTENT.niche.rulesData.niches, OFFICIAL_NICHES.map((name, i) => ({ id: NICHE_STALLS[i].id, name })));
  assert.deepEqual(WORLD_1_ZONE_CONTENT.goal90Days.proposalPieces, ['incomeSource', 'niche', 'audience', 'timeAvailable']);
});

test('los textos de las metas (trampas, ejemplos y plantillas rellenadas) no pasan por lenguaje de promesa', () => {
  const texts = [
    ...GOAL_TRAPS.map((t) => t.text), ...GOAL_EXAMPLES.map((e) => e.text),
    ...GOAL_FALLBACKS.flatMap((f) => [f.singular, f.plural].map((u) => `${f.verb} ${f.targets[10]} ${u} en 90 días, con 5 publicaciones a la semana.`)),
  ];
  for (const text of texts) assert.equal(containsPromiseLanguage(text), false, text);
});

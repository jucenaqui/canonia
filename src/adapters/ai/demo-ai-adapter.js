// IA de demostración (T021): respuestas preparadas para desarrollo, pruebas y modo de demostración.
// Cumple AiPort (contracts/puertos.md, sección 1). Nunca lanza.
// Puede simular una IA no disponible, ocupada, fallida o lenta, y el modo guía.

import { AI_MODES, AI_REASONS } from '../../application/ports.js';
import { guidePrompt, readGuideAnswer } from './guide.js';
import { normalizeName, seedOf } from './validate.js';

/** Banco de ejemplo. Son textos de demostración, no el contenido del Mundo 1 (T067). */
const BANK = [
  { text: 'Cocina casera rápida para gente que vive en la ciudad', pros: 'Es un tema cotidiano y fácil de mostrar.', risks: 'Hay muchos creadores de cocina; hará falta un estilo propio.', label: 'Cocina rápida' },
  { text: 'Plantas y mini huertos en balcones pequeños', pros: 'Es visual y tranquilo, bueno para principiantes.', risks: 'Las plantas crecen despacio; cuesta tener novedades seguidas.', label: 'Plantas en casa' },
  { text: 'Escapadas de un día cerca de la ciudad', pros: 'Da mucho material variado.', risks: 'Necesita moverse y puede costar dinero.', label: 'Escapadas' },
  { text: 'Música para estudiar y concentrarse', pros: 'Mucha gente busca este tipo de contenido.', risks: 'Es difícil diferenciarse sin una voz propia.', label: 'Música para estudiar' },
  { text: 'Deporte en casa sin material', pros: 'Útil y fácil de seguir.', risks: 'Hay que cuidar no dar consejos de salud sin base.', label: 'Deporte en casa' },
  { text: 'Tecnología explicada para principiantes', pros: 'Resuelve dudas reales.', risks: 'Cambia rápido; exige estar al día.', label: 'Tecnología fácil' },
];

const DEFAULT_REASON = 'Encaja con tus intereses y con lo que ya decidiste.';

function failure(reason) {
  return { ok: false, reason };
}

function wait(ms, signal) {
  return new Promise((resolve) => {
    if (signal?.aborted) return resolve(false);
    const timer = setTimeout(() => resolve(true), ms);
    signal?.addEventListener('abort', () => { clearTimeout(timer); resolve(false); }, { once: true });
  });
}

function pickOptions(request) {
  const exclude = new Set(request.exclude ?? []);
  const wanted = request.extrasWanted ?? [];
  const source = request.fixedChoices?.values?.length
    ? request.fixedChoices.values.map((value) => ({ text: value, pros: `Ventaja de ejemplo de «${value}».`, risks: `Riesgo de ejemplo de «${value}».`, label: value }))
    : BANK;
  let available = source.filter((option) => !exclude.has(option.text));
  if (available.length === 0 && !request.fixedChoices) {
    // El banco se agotó: se numeran variantes para poder seguir pidiendo (002, caso límite).
    const round = Math.floor(exclude.size / BANK.length) + 1;
    available = BANK.map((option) => ({ ...option, text: `${option.text} (variante ${round})` }))
      .filter((option) => !exclude.has(option.text));
  }
  return available.slice(0, 3).map((option, index) => ({
    text: option.text,
    pros: option.pros,
    risks: option.risks,
    recommended: index === 0,
    ...(wanted.includes('publicLabel') ? { extras: { publicLabel: option.label } } : {}),
  }));
}

const DEMO_SUBS = ['Para principiantes', 'Con poco presupuesto', 'Para gente con poco tiempo', 'Para familias', 'Para estudiantes', 'Para quien trabaja desde casa', 'Para mayores de 50', 'Para quien vive solo', 'Con ideas de temporada', 'Para quien no tiene experiencia'];
const DEMO_ANGLES = ['Primeros pasos', 'Errores comunes', 'Rutinas de diez minutos', 'Antes y después de un cambio', 'Preguntas de la audiencia', 'Herramientas sencillas', 'Mitos y verdades', 'Un reto de siete días', 'Casos de personas inventadas'];
const DEMO_COMPETITION = ['medium', 'low', 'high'];

function trimTo(text, max) {
  return text.length <= max ? text : text.slice(0, max).replace(/\s+\S*$/, '');
}

/** Tanda de demostración de la escalada: nombres que no están en `exclude`, con variantes numeradas si se agotan. */
function demoNicheBatch(request) {
  const input = request.input ?? {};
  const micro = input.level === 'micro';
  const seed = seedOf(request);
  if (seed === undefined) return null; // texto propio con promesas o fuera de rango: no se convierte
  if (seed !== null) {
    // D86: el texto del jugador, bien escrito (espacios, mayúscula inicial, sin punto final), con una competencia estable.
    const name = trimTo(seed.replace(/\s+/g, ' ').replace(/[.,;:\s]+$/u, '').replace(/^./u, (c) => c.toLocaleUpperCase('es')), micro ? 120 : 80);
    let hash = 0;
    for (const ch of normalizeName(name)) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
    return [{
      name,
      competition: DEMO_COMPETITION[hash % 3],
      advantage: 'Parte de tu idea y es fácil de explicar.',
      risk: 'Hace falta un estilo propio para destacar.',
      ...(micro ? { publicLabel: trimTo(name, 40) } : {}),
      recommended: false,
    }];
  }
  const seen = new Set((input.exclude ?? []).map(normalizeName));
  const count = Math.min(9, Math.max(1, Number.isInteger(input.count) ? input.count : 3));
  const base = micro ? String(input.subNiche ?? input.mainNiche ?? 'Tema') : String(input.mainNiche ?? 'Tema');
  const pool = micro ? DEMO_ANGLES.map((angle) => `${base}: ${angle}`) : DEMO_SUBS.map((sub) => `${base} ${sub.charAt(0).toLowerCase()}${sub.slice(1)}`);
  const items = [];
  for (let round = 0; items.length < count && round < 20; round += 1) {
    for (const name of pool) {
      const candidate = trimTo(round === 0 ? name : `${name} (variante ${round + 1})`, micro ? 120 : 80);
      const key = normalizeName(candidate);
      if (seen.has(key)) continue;
      seen.add(key);
      const index = items.length;
      items.push({
        name: candidate,
        competition: micro ? DEMO_COMPETITION[index % 3] : DEMO_COMPETITION[(index + 1) % 3],
        advantage: 'Es fácil de mostrar y de entender.',
        risk: 'Hace falta un estilo propio para destacar.',
        ...(micro ? { publicLabel: trimTo(base, 40) || 'Mi tema' } : {}),
        recommended: index % 3 === 0,
      });
      if (items.length >= count) break;
    }
  }
  return items;
}

/** Respuestas de demostración de las zonas con juego propio (007). Textos de ejemplo, sin cifras de dinero. */
function demoZoneItems(request) {
  if (request?.kind === 'nicheBatch') return demoNicheBatch(request);
  if (request?.kind === 'stallRecommend') {
    const stallId = (request.input?.stallIds ?? [])[0];
    return typeof stallId === 'string' ? [{ stallId, reason: 'En la demostración, este puesto encaja con lo que contaste.' }] : null;
  }
  const theme = String(request?.input?.theme ?? '').trim().slice(0, 40);
  switch (request?.kind) {
    case 'personas':
      return [
        { name: 'Lucía', balloon: 'Quiero empezar, pero no sé por dónde.', age: '25 a 34', sex: 'mujer', countries: 'México', interests: 'aprender cosas nuevas', problems: 'poco tiempo', desires: 'resultados simples', spending: 'medio', seeks: 'guías cortas', fit: true, fitReason: 'Busca justo lo que el nicho ofrece.' },
        { name: 'Marcos', balloon: 'Me gustaría ver ejemplos reales.', age: '35 a 44', sex: 'hombre', countries: 'Colombia', interests: 'ahorrar tiempo', problems: 'se distrae con facilidad', desires: 'orden', spending: 'medio', seeks: 'ejemplos', fit: true, fitReason: 'Le sirven los ejemplos paso a paso.' },
        { name: 'Sofía', balloon: 'Solo miro por curiosidad.', age: '18 a 24', sex: 'mujer', countries: null, interests: 'tendencias', problems: null, desires: null, spending: 'poco', seeks: 'entretenimiento', fit: false, fitReason: 'Mira por curiosidad y compra poco.' },
        { name: 'Andrés', balloon: 'Ya sé mucho del tema.', age: '45 a 54', sex: 'hombre', countries: 'Chile', interests: 'temas avanzados', problems: null, desires: null, spending: 'alto', seeks: 'contenido experto', fit: false, fitReason: 'Busca algo más avanzado que un principiante.' },
        { name: 'Valentina', balloon: 'Quiero algo útil y claro.', age: '25 a 34', sex: 'mujer', countries: 'Argentina', interests: 'organización', problems: 'mucha información suelta', desires: 'claridad', spending: 'medio', seeks: 'resúmenes', fit: true, fitReason: 'Valora el contenido claro y ordenado.' },
      ];
    case 'goals':
      return [
        { text: 'Sumar seguidores interesados en tu tema.', indicator: 'followers', target: 100, deadlineDays: 90, weeklyPosts: 2, incomeLink: 'La audiencia es la base de tu fuente de ingreso.', recommended: true },
        { text: 'Reunir personas interesadas en lo que ofreces.', indicator: 'waitlist', target: 15, deadlineDays: 90, weeklyPosts: 2, incomeLink: 'Una lista de espera prueba que hay interés.', recommended: false },
        { text: 'Conseguir tus primeras ventas o encargos.', indicator: 'sales', target: 2, deadlineDays: 90, weeklyPosts: 2, incomeLink: 'Las primeras ventas confirman que la idea funciona.', recommended: false },
      ];
    default:
      return null;
  }
}

/**
 * @param {object} [options]
 * @param {'ok'|'unavailable'|'busy'|'failed'|'slow'} [options.behavior]
 * @param {'demo'|'guide'} [options.mode] `guide` simula una cuenta sin IA en la página (005/FR-006).
 * @param {number} [options.delayMs] Espera simulada; con `slow` vale 3000 ms si no se indica.
 * @returns {import('../../application/ports.js').AiPort}
 */
export function createDemoAiAdapter({ behavior = 'ok', mode = AI_MODES.DEMO, delayMs } = {}) {
  const delay = delayMs ?? (behavior === 'slow' ? 3000 : 0);

  /** Ejecuta una operación con el comportamiento simulado; convierte cualquier fallo en un motivo. */
  async function run(signal, produce) {
    try {
      if (behavior === 'unavailable' || behavior === 'busy' || behavior === 'failed') return failure(behavior);
      if (delay > 0 && !(await wait(delay, signal))) return failure(AI_REASONS.CANCELLED);
      if (signal?.aborted) return failure(AI_REASONS.CANCELLED);
      return produce();
    } catch {
      return failure(AI_REASONS.FAILED);
    }
  }

  return {
    mode,

    proposeOptions(request, { signal } = {}) {
      return run(signal, () => {
        const options = pickOptions(request);
        return options.length > 0 ? { ok: true, options } : failure(AI_REASONS.FAILED);
      });
    },

    commentOnAnswer(request, { signal } = {}) {
      return run(signal, () => {
        const answer = String(request?.answer ?? '');
        const comment = answer.trim().length < 15
          ? 'Es un buen comienzo. Si añades a quién va dirigido, será más fácil decidir lo siguiente.'
          : null;
        return { ok: true, comment };
      });
    },

    recommend(request, { signal } = {}) {
      return run(signal, () => {
        const options = request?.options ?? [];
        if (options.length === 0) return failure(AI_REASONS.FAILED);
        const index = Math.max(0, options.findIndex((option) => option.recommended));
        return { ok: true, index, reason: DEFAULT_REASON };
      });
    },

    /** Demostración de T022: devuelve el borrador del porqué que armó el juego con sus criterios. */
    explainRecommendation(request, { signal } = {}) {
      return run(signal, () => {
        const reason = typeof request?.draftReason === 'string' ? request.draftReason.trim() : '';
        return reason ? { ok: true, reason } : failure(AI_REASONS.FAILED);
      });
    },

    /** Demostración de T022: ficha de ejemplo con todos los campos que pide la fase. */
    explainOther(request, { signal } = {}) {
      return run(signal, () => {
        const fields = Object.fromEntries((request?.sheetFields ?? []).map(({ id, label }) => [id, `Ejemplo de «${label}» para «${String(request?.text ?? '')}».`]));
        return Object.keys(fields).length > 0
          ? { ok: true, sheet: { fields, examples: ['Ejemplo uno de demostración.', 'Ejemplo dos de demostración.'] } }
          : failure(AI_REASONS.FAILED);
      });
    },

    /** Demostración de 007: propuestas válidas de las tres formas, sin promesas. */
    proposeZoneItems(request, { signal } = {}) {
      return run(signal, () => {
        const items = demoZoneItems(request);
        return items ? { ok: true, items } : failure(AI_REASONS.FAILED);
      });
    },

    /** Demostración de 010: forma nueva (lo sólido por pieza, un aviso de ejemplo y listas deducidas). */
    reviewWorld(request, { signal } = {}) {
      return run(signal, () => {
        const pieceIds = Object.keys(request?.pieces ?? {});
        const criterionIds = (request?.criteria ?? []).map((c) => c.id);
        const warnedPiece = pieceIds.includes('niche') ? 'niche' : pieceIds[0];
        const warnedCriterion = criterionIds.includes('differentiation') ? 'differentiation' : criterionIds[0];
        const warned = warnedPiece !== undefined && warnedCriterion !== undefined;
        return {
          ok: true,
          solid: pieceIds.filter((id) => !warned || id !== warnedPiece).map((pieceId) => ({ pieceId, explanation: 'En la demostración, esta decisión se da por sólida.' })),
          observations: warned ? [{ criterionId: warnedCriterion, pieceIds: [warnedPiece], explanation: 'Aviso de demostración: así se vería una observación de la revisión.' }] : [],
          deduced: { markets: ['Mercado de ejemplo'], platforms: ['Plataforma de ejemplo'] },
        };
      });
    },

    // El modo guía es el mismo en todos los adaptadores: arma la pregunta y lee lo pegado (T085).
    guidePrompt,
    readGuideAnswer,
  };
}

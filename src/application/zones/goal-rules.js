// Reglas de la zona 5, meta a 90 días (007, T033): detector de cuatro criterios, metas trampa, plantillas de respaldo,
// qué tres metas se proponen (contenido.md, 5.5.1) y pieza meta. Código puro: no importa nada, no conoce pantalla ni IA.
//
// Elección (`choice`), según contracts/zonas-jugables.md:
//   { type: 'proposal', proposalId }                              una meta propuesta (ids p1… de la aplicación)
//   { type: 'fallback', templateId }                              una plantilla de respaldo de la fuente aprobada
//   { type: 'own', indicator, target, deadlineDays, weeklyPosts, text? }   "Mi meta"
//   edits: ninguna.
//
// Las metas trampa no se aprueban nunca (`trapGoal`), venga como venga la elección (FR-040). Los ejemplos tampoco.
// Una meta propia que el detector rompe SÍ se puede aprobar (D72): sale con `extras.failedCriteria` y un aviso.
//
// El texto de la meta (`content`) lo arma el juego a partir de sus campos, nunca del texto libre de la IA:
//   plantilla  "{verbo} {n} {unidad} en 90 días, con {w} publicaciones a la semana."
//   otras      "{indicador}: {n} en 90 días, con {w} publicaciones a la semana."  (propia: delante, el texto del jugador)
// extras (texto plano): indicatorId, indicator, target, deadlineDays, deadline, weeklyPosts, incomeLinkId, incomeLink,
//   incomeSource, failedCriteria, choiceId y, en una meta propia con descripción, ownText.

const CRITERIA = Object.freeze(['number', 'date', 'fitsTime', 'tiedToIncome']);
const DEFAULT_DEADLINE = 90;
const SHOWN = 3;
const CONTENT_MAX = 500;
const MAX_DEADLINE = 365;

const fail = (reason, field) => (field ? { ok: false, reason, field } : { ok: false, reason });
const isPlain = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const clean = (value) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '');
const norm = (value) => clean(value).toLocaleLowerCase('es');
const listOf = (value) => (Array.isArray(value) ? value.filter(isPlain) : []);
const isNumber = (value) => typeof value === 'number' && Number.isFinite(value);

const deadlineOf = (rulesData) => rulesData?.deadlineDays ?? DEFAULT_DEADLINE;
const indicatorOf = (rulesData, id) => listOf(rulesData?.indicators).find((i) => i.id === id) ?? null;
const trapOf = (rulesData, id) => listOf(rulesData?.traps).find((t) => t.id === id) ?? null;

// --- Lo aprobado ---------------------------------------------------------------------------------

/** Id de la fuente de ingreso aprobada: el de la opción cuyo nombre coincide, o la clave de fuente propia. null si no hay. */
export function sourceKeyOf(ctx) {
  const content = norm(ctx?.pieces?.incomeSource?.content);
  if (!content) return null;
  const found = listOf(ctx.rulesData?.incomeSources).find((s) => norm(s.name) === content);
  return found?.id ?? ctx.rulesData?.ownSourceKey ?? 'ownSource';
}

/** Máximo de publicaciones a la semana del tiempo aprobado (lo deja la zona 4), o null. */
function maxPostsOf(ctx) {
  const raw = ctx?.pieces?.timeAvailable?.extras?.weeklyPosts;
  const n = typeof raw === 'string' && raw.trim() ? Number(raw) : raw;
  return Number.isInteger(n) && n >= 0 ? n : null;
}

function floorOf(ctx) {
  const n = Number(ctx?.pieces?.timeAvailable?.extras?.floor);
  return Number.isInteger(n) && n > 0 ? n : null;
}

/** Fuente y tiempo aprobados, para la vista (ejemplos de la fuente y publicaciones ya puestas en "Mi meta"). */
function context(ctx) {
  return { ok: true, sourceKey: sourceKeyOf(ctx), floor: floorOf(ctx), weeklyPosts: maxPostsOf(ctx) };
}

// --- Detector ------------------------------------------------------------------------------------

/**
 * Los cuatro criterios, con datos y no leyendo texto (contenido.md, 5.1). `missing` va en el orden del contenido.
 * @returns {{ passed: boolean, trap: boolean, criteria: Record<string, boolean>, missing: string[] }}
 */
export function detectGoal(ctx, goal) {
  const rulesData = ctx?.rulesData ?? {};
  const source = sourceKeyOf(ctx);
  const max = maxPostsOf(ctx);
  const indicator = indicatorOf(rulesData, goal?.indicator);
  const criteria = {
    number: isNumber(goal?.target) && goal.target > 0,
    date: goal?.deadlineDays === deadlineOf(rulesData),
    fitsTime: max !== null && isNumber(goal?.weeklyPosts) && goal.weeklyPosts >= 0 && goal.weeklyPosts <= max,
    tiedToIncome: source !== null && Boolean(indicator?.linkedTo?.includes(source)),
  };
  const missing = CRITERIA.filter((id) => !criteria[id]);
  return { passed: missing.length === 0, trap: false, criteria, missing };
}

const asTrap = (result) => ({ ...result, passed: false, trap: true });

/** Detector para `checkGoal`: `{ goalId }` (trampa, ejemplo o plantilla), `{ proposalId }` o `{ own }`. */
function detect(ctx, goalRef) {
  const rulesData = ctx?.rulesData ?? {};
  if (typeof goalRef?.goalId === 'string') {
    const trap = trapOf(rulesData, goalRef.goalId);
    if (trap) return asTrap(detectGoal(ctx, trap));
    const goal = listOf(rulesData.examples).find((e) => e.id === goalRef.goalId)
      ?? fillFallbacks(ctx).find((f) => f.templateId === goalRef.goalId);
    return goal ? detectGoal(ctx, goal) : null;
  }
  if (typeof goalRef?.proposalId === 'string') {
    const item = listOf(ctx?.proposals).find((p) => p.id === goalRef.proposalId);
    if (!item) return null;
    return trapOf(rulesData, item.templateId) ? asTrap(detectGoal(ctx, item)) : detectGoal(ctx, item);
  }
  if (isPlain(goalRef?.own)) {
    return indicatorOf(rulesData, goalRef.own.indicator) ? detectGoal(ctx, goalRef.own) : null;
  }
  return null;
}

// --- Texto de la meta ----------------------------------------------------------------------------

function weeklyPhrase(rulesData, weeklyPosts) {
  if (!isNumber(weeklyPosts)) return '';
  return `, con ${weeklyPosts} ${weeklyPosts === 1 ? 'publicación' : 'publicaciones'} a la semana`;
}

function datePhrase(days) {
  if (!isNumber(days)) return 'sin fecha';
  return `en ${days} ${days === 1 ? 'día' : 'días'}`;
}

/** "{indicador}: {n} en 90 días, con {w} publicaciones a la semana." */
function sentenceOf(rulesData, goal) {
  const indicator = indicatorOf(rulesData, goal.indicator);
  const name = indicator?.shortLabel ?? indicator?.label ?? '';
  const number = isNumber(goal.target) ? String(goal.target) : 'sin número';
  const date = isNumber(goal.deadlineDays) ? ` ${datePhrase(goal.deadlineDays)}` : `, ${datePhrase(goal.deadlineDays)}`;
  return `${name}: ${number}${date}${weeklyPhrase(rulesData, goal.weeklyPosts)}.`;
}

// --- Plantillas de respaldo ------------------------------------------------------------------------

/**
 * Las plantillas de la fuente aprobada rellenadas con el piso y la etiqueta del nicho, la ★ primero (contenido.md, 5.5).
 * Sin fuente o sin tiempo aprobados no hay ninguna.
 */
export function fillFallbacks(ctx) {
  const rulesData = ctx?.rulesData ?? {};
  const source = sourceKeyOf(ctx);
  const floor = floorOf(ctx);
  const weeklyPosts = maxPostsOf(ctx);
  if (source === null || floor === null || weeklyPosts === null) return [];
  const label = clean(ctx?.pieces?.niche?.extras?.publicLabel) || 'tu nicho';
  const deadlineDays = deadlineOf(rulesData);
  return listOf(rulesData.fallbacks)
    .filter((t) => t.incomeLink === source && isNumber(t.targets?.[floor]))
    .sort((a, b) => Number(Boolean(b.recommended)) - Number(Boolean(a.recommended)))
    .map((t) => {
      const target = t.targets[floor];
      const unit = String(target === 1 ? t.singular : t.plural).replace('{label}', () => label);
      return {
        templateId: t.id,
        source: 'fallback',
        summary: `${t.verb} ${target} ${unit} ${datePhrase(deadlineDays)}${weeklyPhrase(rulesData, weeklyPosts)}.`,
        text: null,
        indicator: t.indicator,
        target,
        deadlineDays,
        weeklyPosts,
        incomeLink: source,
        recommended: Boolean(t.recommended),
      };
    });
}

/** Sin IA: las tres plantillas de la fuente, con la ★ recomendada. */
function fallbackItems(ctx) {
  return fillFallbacks(ctx).slice(0, SHOWN).map((item, index) => ({ ...item, recommended: index === 0 }));
}

/**
 * Las tres metas que se muestran a partir de las de la IA (contenido.md, 5.5.1; contrato, A10): solo las que pasan el
 * detector; siempre tres y exactamente una recomendada, que va primero.
 */
export function refineGoals(ctx, items) {
  const templates = fillFallbacks(ctx);
  if (templates.length === 0) return [];
  const valid = listOf(items)
    .filter((item) => detectGoal(ctx, item).passed)
    .map(({ templateId, ...item }) => ({ ...item, source: 'ai', summary: sentenceOf(ctx.rulesData, item) }));
  const plain = (item) => ({ ...item, recommended: false });
  const best = valid.find((item) => item.recommended === true);
  const shown = best
    ? [{ ...best }, ...valid.filter((item) => item !== best).slice(0, SHOWN - 1).map(plain)]
    : [{ ...templates[0], recommended: true }, ...valid.slice(0, SHOWN - 1).map(plain)];
  for (const template of templates) {
    if (shown.length >= SHOWN) break;
    if (shown.some((item) => item.templateId === template.templateId || item.indicator === template.indicator)) continue;
    shown.push(plain(template));
  }
  return shown;
}

// --- Pieza meta ----------------------------------------------------------------------------------

function readOwnGoal(rulesData, choice) {
  if (!indicatorOf(rulesData, choice.indicator)) return fail('invalidChoice', 'indicator');
  const limits = rulesData.ownFields ?? {};
  const integer = (raw, min, max) => {
    if (raw === null || raw === undefined) return { ok: true, value: null };
    return Number.isInteger(raw) && raw >= min && raw <= max ? { ok: true, value: raw } : { ok: false };
  };
  const target = integer(choice.target, limits.target?.min ?? 1, limits.target?.max ?? 100000);
  if (!target.ok) return fail('invalidChoice', 'target');
  const deadlineDays = integer(choice.deadlineDays, 1, MAX_DEADLINE);
  if (!deadlineDays.ok) return fail('invalidChoice', 'deadlineDays');
  const weeklyPosts = integer(choice.weeklyPosts, limits.weeklyPosts?.min ?? 0, limits.weeklyPosts?.max ?? 30);
  if (!weeklyPosts.ok) return fail('invalidChoice', 'weeklyPosts');
  if (choice.text !== undefined && choice.text !== null && typeof choice.text !== 'string') return fail('invalidChoice', 'text');
  const text = clean(choice.text);
  if (text.length > (limits.text?.max ?? 140)) return fail('invalidChoice', 'text');
  return { ok: true, goal: { indicator: choice.indicator, target: target.value, deadlineDays: deadlineDays.value, weeklyPosts: weeklyPosts.value }, text };
}

function draftOf(ctx, goal, { content, origin, choiceId, ownText = '' }) {
  const rulesData = ctx.rulesData ?? {};
  const result = detectGoal(ctx, goal);
  const sourceKey = sourceKeyOf(ctx);
  const sourceText = clean(ctx.pieces.incomeSource.content);
  const tied = result.criteria.tiedToIncome;
  const number = (value) => (isNumber(value) ? String(value) : '');
  const indicator = indicatorOf(rulesData, goal.indicator);
  const extras = {
    indicatorId: goal.indicator,
    indicator: indicator?.shortLabel ?? indicator?.label ?? goal.indicator,
    target: number(goal.target),
    deadlineDays: number(goal.deadlineDays),
    deadline: isNumber(goal.deadlineDays) ? `${goal.deadlineDays} días` : 'Sin fecha',
    weeklyPosts: number(goal.weeklyPosts),
    incomeLinkId: tied ? sourceKey : '',
    incomeLink: tied ? sourceText : (rulesData.notTiedLabel ?? 'No va ligada'),
    incomeSource: sourceText,
    failedCriteria: result.missing.join(','),
    choiceId,
    ...(ownText ? { ownText } : {}),
  };
  const warnings = [];
  if (!result.passed) {
    const names = result.missing.map((id) => rulesData.criteriaLabels?.[id] ?? id).join(', ');
    const note = rulesData.brokenNote ?? 'No cumple: {criterios}.';
    warnings.push({ id: 'brokenGoal', text: note.replace('{criterios}', () => names) });
  }
  return { ok: true, draft: { content: content.slice(0, CONTENT_MAX), extras, origin, warnings, editable: [] } };
}

/**
 * Arma el borrador de la pieza meta. No escribe nada.
 * @returns {{ ok: true, draft: object } | { ok: false, reason: string, field?: string }}
 */
function prepare(ctx, choice, edits) {
  const rulesData = ctx?.rulesData ?? {};
  if (!isPlain(choice)) return fail('invalidChoice');
  const proposal = choice.type === 'proposal' ? listOf(ctx?.proposals).find((p) => p.id === choice.proposalId) : null;
  if ([choice.goalId, choice.templateId, choice.proposalId, proposal?.templateId].some((id) => trapOf(rulesData, id))) return fail('trapGoal');
  if (edits !== undefined && edits !== null && (!isPlain(edits) || Object.keys(edits).length > 0)) return fail('invalidEdit');
  if (!['proposal', 'fallback', 'own'].includes(choice.type)) return fail('invalidChoice');
  if (sourceKeyOf(ctx) === null || maxPostsOf(ctx) === null) return fail('missingPieces');

  if (choice.type === 'own') {
    const read = readOwnGoal(rulesData, choice);
    if (!read.ok) return read;
    const sentence = sentenceOf(rulesData, read.goal);
    return draftOf(ctx, read.goal, {
      content: read.text ? `${read.text} (${sentence})` : sentence, origin: 'player', choiceId: 'own', ownText: read.text,
    });
  }

  if (choice.type === 'proposal' && !proposal) return fail('unknownProposal');
  const templateId = choice.type === 'fallback' ? choice.templateId : proposal.templateId;
  if (templateId) {
    // Una plantilla se vuelve a rellenar con lo aprobado: no se confía en lo guardado.
    const template = fillFallbacks(ctx).find((t) => t.templateId === templateId);
    if (!template) return fail('invalidChoice');
    return draftOf(ctx, template, {
      content: template.summary, origin: 'catalog', choiceId: choice.type === 'proposal' ? proposal.id : templateId,
    });
  }
  if (!proposal) return fail('invalidChoice');
  if (!detectGoal(ctx, proposal).passed) return fail('goalNotPassing');
  return draftOf(ctx, proposal, { content: sentenceOf(rulesData, proposal), origin: 'ai', choiceId: proposal.id });
}

/** Reglas de la zona 5. */
export const GOAL_RULES = Object.freeze({
  prepare,
  detect,
  refineProposals: (ctx, items) => refineGoals(ctx, items),
  fallbackItems,
  context,
});

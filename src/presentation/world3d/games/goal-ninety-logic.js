// "Tus 90 días en directo" (zona 5, D113): los 90 días pasan en seis paradas y en cada una se elige qué hacer. Lógica pura, sin pantalla ni DOM.
// El guion, los avances y los umbrales viven en el contenido (`GOAL_ZONE.rulesData.ninety`); aquí solo se aplican.
// Estado: meta, parada, avance (en puntos de cada 100 de la meta) y constancia. Nada se aprueba aquí.

const clamp = (n, max = 100) => Math.max(0, Math.min(max, n));

/**
 * La meta del minijuego: número y unidad ("50 personas interesadas"), o null si la propuesta no trae un número entero positivo.
 * @param {object} data `GOAL_ZONE.rulesData.ninety`
 * @param {{ indicator?: string, target?: number }} item
 */
export function ninetyGoal(data, item) {
  const target = item?.target;
  if (!Number.isInteger(target) || target < 1) return null;
  const unit = data.units?.[item.indicator] ?? data.units?.custom;
  if (!unit) return null;
  return { target, unit: target === 1 ? unit.one : unit.many, indicator: item.indicator };
}

/**
 * @param {object} data `GOAL_ZONE.rulesData.ninety`
 */
export function createNinety(data) {
  let goal = null;
  let phase = 'idle'; // idle | intro | stop | answer | end
  let index = 0;
  let progress = 0;
  let constancy = 0;
  let states = [];
  let last = null;
  let steps = data.steps;

  /** Las seis paradas de una meta: las del guion, con las de la semana 3, 7 y 12 propias de su indicador si las hay. */
  function stopsFor(indicator) {
    const own = data.variants?.[indicator];
    return data.steps.map((step) => {
      const variant = own?.[step.short];
      if (!variant) return step;
      return { ...step, title: variant.title, text: variant.text, options: step.options.map((o, i) => ({ ...o, label: variant.options[i].label, sub: undefined, pix: variant.options[i].pix })) };
    });
  }

  const count = () => (goal ? Math.round((goal.target * clamp(progress)) / 100) : 0);
  const reset = () => { phase = 'intro'; index = 0; progress = 0; constancy = data.startConstancy; states = Array(steps.length).fill(null); last = null; };
  const kindOf = () => (progress >= data.reachAt ? 'reached' : progress >= data.closeAt ? 'close' : 'short');

  return {
    /** Prepara los 90 días de una meta `{ target, unit }` en la portada. `false` si la meta no vale. */
    start(next) {
      if (!next || !Number.isInteger(next.target) || next.target < 1 || !next.unit) return false;
      goal = { target: next.target, unit: next.unit, indicator: next.indicator ?? null };
      steps = stopsFor(goal.indicator);
      reset();
      return true;
    },
    /** De la portada a la primera parada. */
    begin() { if (phase !== 'intro') return false; phase = 'stop'; return true; },
    /** Vuelve a la portada de la misma meta. */
    restart() { if (!goal) return false; reset(); return true; },

    /** Elige la opción `i` de la parada. Devuelve `{ ok, constancy }` (el cambio, para un aviso) o `{ ok: false }`. */
    choose(i) {
      if (phase !== 'stop') return { ok: false };
      const option = steps[index].options[i];
      if (!option) return { ok: false };
      progress += option.a;
      constancy += option.c;
      states[index] = option.c >= 0 ? 'ok' : 'bad';
      last = option;
      phase = 'answer';
      return { ok: true, constancy: option.c };
    },

    /** Tras la respuesta de PIX: la siguiente parada o el final. */
    next() {
      if (phase !== 'answer') return false;
      index += 1;
      if (index < steps.length) phase = 'stop'; else { index = steps.length - 1; phase = 'end'; }
      return true;
    },

    /** Lo que la pantalla dibuja ahora. */
    view() {
      const showStep = phase === 'stop' || phase === 'answer';
      return {
        phase, goal,
        step: showStep ? steps[index] : null,
        isLastStop: index === steps.length - 1,
        chosen: phase === 'answer' ? last : null,
        progress: Math.round(clamp(progress)),
        count: count(),
        constancy: Math.round(clamp(constancy)),
        stops: steps.map((step, i) => ({ label: step.short, state: states[i], current: showStep && i === index })),
        ending: phase === 'end' ? { kind: kindOf(), count: count() } : null,
        canApprove: phase === 'end',
      };
    },
  };
}

// "Tu semana en directo" (zona 4, D112): la semana pasa día a día y en cada día se elige qué hacer. Lógica pura, sin pantalla ni DOM.
// El guion, los costes y los umbrales viven en el contenido (`TIME_ZONE.rulesData.week`); aquí solo se aplican.
// Estado: piso, paso, constancia, energía, días ok/mal, deuda del lunes y trabajo pasado al domingo. Nada se aprueba aquí.

const clamp = (n) => Math.max(0, Math.min(100, n));

/**
 * @param {object} data `TIME_ZONE.rulesData.week`
 */
export function createWeek(data) {
  let floor = 0;
  let phase = 'idle'; // idle | intro | day | answer | end
  let index = 0;
  let constancy = 0;
  let energy = 0;
  let days = [];
  let debt = false;
  let sunday = false;
  let last = null; // { stepIndex, option, note }
  let ending = null; // { kind: 'burnt' | 'held' | 'half', day }

  const steps = data.steps;
  const stepNow = () => steps[index];
  const isFloor = (f) => Boolean(data.cost?.[f] && data.routines?.[f]);

  function reset() {
    phase = 'intro'; index = 0; constancy = data.start.constancy; energy = data.start.energy;
    days = Array(7).fill(null); debt = false; sunday = false; last = null; ending = null;
  }

  function finish(kind) {
    ending = { kind: kind ?? (constancy >= data.holdsConstancy ? 'held' : 'half'), day: stepNow()?.day ?? 6 };
    phase = 'end';
  }

  return {
    /** Prepara la semana de un piso (2, 5 o 10) en la portada. `false` si el piso no existe. */
    start(f) {
      if (!isFloor(f)) return false;
      floor = f; reset();
      return true;
    },
    get floor() { return floor; },
    /** De la portada al primer día. */
    begin() { if (phase !== 'intro') return false; phase = 'day'; return true; },
    /** Vuelve a la portada del mismo piso. */
    restart() { if (!floor) return false; reset(); return true; },

    /**
     * Elige la opción `i` del día. Devuelve `{ ok, constancy }` (el cambio de constancia, para el texto flotante) o `{ ok: false }`.
     * Si la energía llega a cero, la semana termina "quemado" sin respuesta de PIX.
     */
    choose(i) {
      if (phase !== 'day') return { ok: false };
      const step = stepNow();
      const option = step.options[i];
      if (!option) return { ok: false };
      const cost = data.cost[floor];
      let spent = option.restore !== undefined ? -option.restore : (option.energy ?? 0) * cost;
      if (debt && step.paysDebt && option.energy) { spent += cost; debt = false; } // lo del lunes se paga el martes
      if (step.paysSunday && sunday) spent += cost; // lo que se pasó al domingo
      energy -= spent;
      constancy += option.constancy;
      if (option.debt) debt = true;
      if (option.sunday) sunday = true;
      days[step.day] = option.constancy >= 0 ? 'ok' : 'bad';
      const note = step.paysSunday && sunday ? step.sundayNote ?? '' : '';
      last = { stepIndex: index, option, note };
      if (energy <= 0) finish('burnt'); else phase = 'answer';
      return { ok: true, constancy: option.constancy };
    },

    /** Tras la respuesta de PIX: el siguiente día o el final. */
    next() {
      if (phase !== 'answer') return false;
      index += 1;
      if (index < steps.length) phase = 'day'; else { index = steps.length - 1; finish(); }
      return true;
    },

    /** Lo que la pantalla dibuja ahora. */
    view() {
      const step = phase === 'idle' ? null : stepNow();
      const showStep = phase === 'day' || phase === 'answer';
      return {
        phase, floor,
        routine: floor ? data.routines[floor] : null,
        step: showStep ? { ...step, debtNote: debt && step.paysDebt ? step.debtNote : null } : null,
        isLastDay: index === steps.length - 1,
        chosen: phase === 'answer' ? last.option : null,
        answerNote: phase === 'answer' ? last.note : '',
        constancy: Math.round(clamp(constancy)),
        energy: Math.round(clamp(energy)),
        days: days.map((state, day) => ({ day, state, current: showStep && step.day === day })),
        ending,
        canChoose: phase === 'end',
        chooseAnyway: phase === 'end' && ending.kind !== 'held',
      };
    },
  };
}

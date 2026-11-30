// Montaje común para las pruebas de las zonas con juego propio (007, T007).
// Usa reglas de mentira (`FAKE_RULES`) con la misma interfaz que tendrán `application/zones/*-rules.js`
// (T015, T021, T027, T033): así T007 y T008 se prueban sin depender de esas reglas.

import { GameSession } from '../../src/application/game-session.js';
import { createEventBus, WORLD3D_COMMANDS } from '../../src/application/events.js';
import { createZoneFlow } from '../../src/application/zone-flow.js';
import { createZoneProposals } from '../../src/application/zone-proposals.js';
import { MemoryProgressStore } from '../../src/adapters/storage/memory-progress-store.js';
import { createDemoAiAdapter } from '../../src/adapters/ai/demo-ai-adapter.js';
import { CONTENT, NOW } from './world-fixture.js';
import { INCOME_ZONE } from './zone-fixture.js';

export const NICHE_ZONE = {
  zoneId: 'niche',
  zoneKind: 'played',
  rules: 'niche',
  proposalKind: 'personas', // genérico: el flujo se prueba con reglas de mentira; la escalada real tiene su propio tipo (nicheBatch)
  question: '¿En qué nicho se va a mover?',
  instruction: 'Propón caminos de nicho.',
  nextZoneId: 'audience',
  introTextId: 'zone.niche.intro',
  rulesData: { niches: [{ id: 'cooking', name: 'Cocina' }, { id: 'travel', name: 'Viajes' }] },
};

export const AUDIENCE_ZONE = {
  zoneId: 'audience', zoneKind: 'played', rules: 'audience', proposalKind: 'personas',
  question: '¿Quién es la audiencia?', instruction: 'Propón personas.', nextZoneId: 'timeAvailable', introTextId: 'zone.audience.intro',
};

export const TIME_ZONE = {
  zoneId: 'timeAvailable', zoneKind: 'played', rules: 'time', proposalKind: null,
  question: '¿Cuánto tiempo tienes?', instruction: 'Elige tu piso.', nextZoneId: 'goal90Days',
};

export const GOAL_ZONE = {
  zoneId: 'goal90Days', zoneKind: 'played', rules: 'goal', proposalKind: 'goals',
  proposalPieces: ['incomeSource', 'niche', 'audience', 'timeAvailable'],
  question: '¿Qué meta a 90 días?', instruction: 'Propón metas.', nextZoneId: 'plaza', introTextId: 'zone.goal.intro',
};

export const PLAYED_CONTENT = {
  incomeSource: INCOME_ZONE,
  niche: NICHE_ZONE,
  audience: AUDIENCE_ZONE,
  timeAvailable: TIME_ZONE,
  goal90Days: GOAL_ZONE,
};

const fail = (reason) => ({ ok: false, reason });
const isLabel = (v) => typeof v === 'string' && v.trim().length >= 2 && v.trim().length <= 40;

/** Reglas de mentira con la interfaz de `application/zones/*-rules.js`. */
export const FAKE_RULES = {
  niche: {
    prepare(ctx, choice, edits = {}) {
      let base;
      if (choice.type === 'path') {
        const item = ctx.proposals.find((p) => p.id === choice.proposalId);
        if (!item) return fail('unknownProposal');
        base = { mainNiche: item.mainNiche, subNiche: item.subNiche, microNiche: item.microNiche, publicLabel: item.publicLabel };
      } else if (choice.type === 'own') {
        if (!choice.mainNiche) return fail('invalidChoice');
        base = { mainNiche: choice.mainNiche, subNiche: choice.subNiche ?? '', microNiche: choice.microNiche ?? '', publicLabel: choice.publicLabel ?? choice.mainNiche };
      } else return fail('invalidChoice');
      const edited = { ...base };
      for (const [key, value] of Object.entries(edits)) {
        if (!['publicLabel', 'mainNiche', 'subNiche', 'microNiche'].includes(key)) return fail('invalidEdit');
        if (key === 'publicLabel' && !isLabel(value)) return fail('invalidEdit');
        edited[key] = value;
      }
      const changed = JSON.stringify(edited) !== JSON.stringify(base);
      const { publicLabel, ...levels } = edited;
      return {
        ok: true,
        draft: {
          content: `${levels.mainNiche} > ${levels.subNiche} > ${levels.microNiche}`,
          extras: { ...levels, publicLabel },
          origin: choice.type === 'own' ? 'player' : changed ? 'aiEdited' : 'ai',
          warnings: [],
          editable: ['publicLabel', 'mainNiche', 'subNiche', 'microNiche'],
        },
      };
    },
  },
  audience: {
    prepare(ctx, choice) {
      if (choice.type !== 'capsule') return fail('invalidChoice');
      if (!choice.primaryId) return fail('noPrimary');
      const find = (id) => ctx.proposals.find((p) => p.id === id);
      const primary = find(choice.primaryId);
      if (!primary) return fail('unknownProposal');
      const secondary = choice.secondaryId ? find(choice.secondaryId) : null;
      if (choice.secondaryId && !secondary) return fail('unknownProposal');
      return {
        ok: true,
        draft: {
          content: `Principal: ${primary.name}${secondary ? `; secundaria: ${secondary.name}` : ''}`,
          extras: { primaryId: primary.id },
          origin: 'ai',
          warnings: [],
          editable: [],
        },
      };
    },
  },
  time: {
    prepare(ctx, choice) {
      if (choice.type !== 'floor' || ![2, 5, 10].includes(choice.floor)) return fail('invalidChoice');
      return { ok: true, draft: { content: `${choice.floor} horas a la semana`, extras: { floor: String(choice.floor) }, origin: 'player', warnings: [], editable: [] } };
    },
  },
  goal: {
    resolve(ctx, ref) {
      if (ref?.goalId) return { id: ref.goalId, trap: ref.goalId.startsWith('trap'), text: `Meta ${ref.goalId}` };
      if (ref?.proposalId) {
        const item = ctx.proposals.find((p) => p.id === ref.proposalId);
        return item ? { id: item.id, trap: false, text: item.text } : null;
      }
      return null;
    },
    detect(ctx, ref) {
      const goal = this.resolve(ctx, ref);
      if (!goal) return null;
      return goal.trap
        ? { passed: false, trap: true, criteria: { number: false, date: false, fitsTime: false, tiedToIncome: false }, missing: ['number'] }
        : { passed: true, trap: false, criteria: { number: true, date: true, fitsTime: true, tiedToIncome: true }, missing: [] };
    },
    prepare(ctx, choice) {
      if (choice.type !== 'proposal') return fail('invalidChoice');
      const goal = this.resolve(ctx, { proposalId: choice.proposalId });
      if (!goal) return fail('unknownProposal');
      return { ok: true, draft: { content: goal.text, extras: { target: '100' }, origin: 'ai', warnings: [], editable: [] } };
    },
    // Hook de la aplicación: filtra lo que no pasa el detector (ajuste A10).
    refineProposals(ctx, items) {
      return items.filter((item) => item.indicator !== 'posts');
    },
    fallbackItems() {
      return [{ text: 'Meta de respaldo', indicator: 'followers', target: 100, deadlineDays: 90, weeklyPosts: 2, incomeLink: null, recommended: true }];
    },
  },
};

export const PATH_ITEMS = [
  { mainNiche: 'Cocina', subNiche: 'Rápida', microNiche: 'Para estudiantes', publicLabel: 'Cocina de estudiante', advantage: 'Fácil.', risk: 'Mucha oferta.', recommended: true },
  { mainNiche: 'Cocina', subNiche: 'Sana', microNiche: 'Para oficinistas', publicLabel: 'Cocina de oficina', advantage: 'Útil.', risk: 'Requiere cuidado.', recommended: false },
];

/** Contenido de piezas para dejar la partida en un punto dado. */
export const APPROVED = {
  incomeSource: 'UGC AI para marcas',
  niche: 'Cocina > Rápida > Para estudiantes',
};

/** Aprueba piezas directamente en el inventario, para preparar una partida. */
export function approveDirect(session, ids) {
  for (const id of ids) {
    session.inventory.approve(id, { content: APPROVED[id] ?? `Contenido de ${id}`, origin: 'catalog', now: NOW });
  }
}

/** Envuelve una IA para contar las llamadas y recordar las peticiones. */
export function spyAi(ai = createDemoAiAdapter()) {
  const calls = [];
  const wrapped = { ...ai };
  for (const name of ['proposeZoneItems']) {
    wrapped[name] = (...args) => { calls.push({ name, args }); return ai[name](...args); };
  }
  return { ai: wrapped, calls };
}

export function setupPlayed({ ai = createDemoAiAdapter(), store = new MemoryProgressStore(), zoneContent = PLAYED_CONTENT, rules = FAKE_RULES, autoBind = true } = {}) {
  const events = createEventBus();
  const commands = [];
  for (const name of Object.values(WORLD3D_COMMANDS)) events.on(name, (data) => commands.push({ name, data }));
  const session = new GameSession({ content: CONTENT, store, ai, clock: () => NOW });
  const zoneFlow = createZoneFlow({ session, zoneContent, events, autoBind, rules });
  const proposals = createZoneProposals({ session, zoneContent, events, rules });
  return { session, zoneFlow, proposals, events, commands, store };
}

export const commandsNamed = (commands, name) => commands.filter((c) => c.name === name).map((c) => c.data);

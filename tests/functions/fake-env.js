// Montaje común de las pruebas del servidor: base D1 falsa y OpenRouter simulado. Sin internet.
import { NICHE_OPTIONS } from '../fixtures/gate-fixture.js';

export const GOOD_TEXT = JSON.stringify(NICHE_OPTIONS);
export const OPTIONS_DATA = {
  gateId: 'niche', instruction: 'Propón nichos', approvedPieces: {}, playerContext: { interests: [] },
  exclude: [], fixedChoices: null, extrasWanted: ['publicLabel'],
};
export const PLAYER = 'jugador-de-prueba-01';

/** D1 falsa con las tres sentencias de functions/_lib/uso.js. `rows` queda a la vista para revisarla. */
export function fakeDb() {
  const rows = new Map();
  const settings = new Map();
  const keyOf = (a) => a.slice(0, 3).join('|');
  return {
    rows,
    prepare(sql) {
      return {
        bind(...args) {
          return {
            async first() {
              if (sql.includes('FROM ajustes')) return settings.has(args[0]) ? { valor: settings.get(args[0]) } : null;
              return sql.startsWith('SELECT') ? (rows.has(keyOf(args)) ? { cantidad: rows.get(keyOf(args)) } : null) : null; },
            async run() {
              if (sql.includes('INTO ajustes')) settings.set(args[0], args[1]);
              else if (sql.startsWith('INSERT')) rows.set(keyOf(args), (rows.get(keyOf(args)) ?? 0) + 1);
              else if (sql.startsWith('DELETE')) for (const k of [...rows.keys()]) if (k.split('|')[0] < args[0]) rows.delete(k);
              return { success: true };
            },
          };
        },
      };
    },
  };
}

/** OpenRouter simulado: `replies` es una lista de respuestas por llamada (texto, o { status }). */
export function fakeOpenRouter(replies) {
  const calls = [];
  const fetchFn = async (url, init) => {
    const body = JSON.parse(init.body);
    calls.push({ url, headers: init.headers, body });
    const reply = replies[Math.min(calls.length - 1, replies.length - 1)];
    if (typeof reply === 'object') return { ok: false, status: reply.status, json: async () => ({}) };
    return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: reply } }] }) };
  };
  return { fetchFn, calls };
}

export function makeEnv(extra = {}) {
  return { OPENROUTER_API_KEY: 'clave-de-prueba', MODELOS: 'modelo/a:free, modelo/b:free', SAL: 'sal', DB: fakeDb(), ...extra };
}

export function makeRequest(body, { origin = 'https://canonia.pages.dev', method = 'POST', raw } = {}) {
  const headers = { 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.7' };
  if (origin) headers.origin = origin;
  return new Request('https://canonia.pages.dev/api/ia', { method, headers, body: method === 'POST' ? (raw ?? JSON.stringify(body)) : undefined });
}

export const validBody = (extra = {}) => ({ operacion: 'proposeOptions', datos: OPTIONS_DATA, nueva: false, jugador: PLAYER, ...extra });

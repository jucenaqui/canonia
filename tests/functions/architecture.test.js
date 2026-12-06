// 008 (S003): functions/ solo puede importar de src/adapters/ai/ (prompts, validate y operations),
// nunca de presentación, dominio, aplicación ni del navegador; y no usa paquetes externos.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { importsOf } from '../architecture.test.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const FUNCTIONS = path.join(ROOT, 'functions');
const ALLOWED_SRC = ['adapters/ai/prompts.js', 'adapters/ai/validate.js', 'adapters/ai/operations.js', 'content/ai-instructions.js'];

async function listJs(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(entries.map((e) => (e.isDirectory() ? listJs(path.join(dir, e.name)) : e.name.endsWith('.js') ? [path.join(dir, e.name)] : [])));
  return nested.flat();
}

export function violationsOf(file, source) {
  const found = [];
  for (const spec of importsOf(source)) {
    if (!spec.startsWith('.')) { found.push(`${file}: paquete externo ${spec}`); continue; }
    const target = path.resolve(path.dirname(file), spec);
    if (target.startsWith(FUNCTIONS + path.sep)) continue;
    const rel = path.relative(path.join(ROOT, 'src'), target).replaceAll('\\', '/');
    if (!ALLOWED_SRC.includes(rel)) found.push(`${file}: importa ${spec}`);
  }
  return found;
}

test('functions/ solo importa instrucciones, validación, operaciones y el índice de instrucciones de la IA', async () => {
  const files = await listJs(FUNCTIONS);
  assert.ok(files.length >= 6);
  const all = [];
  for (const file of files) all.push(...violationsOf(file, await readFile(file, 'utf8')));
  assert.deepEqual(all, []);
});

test('el comprobador detecta importaciones prohibidas', () => {
  const f = path.join(FUNCTIONS, 'api', 'x.js');
  assert.equal(violationsOf(f, "import a from '../../src/presentation/x.js';").length, 1);
  assert.equal(violationsOf(f, "import a from '../../src/application/ports.js';").length, 1);
  assert.equal(violationsOf(f, "import a from 'paquete';").length, 1);
  assert.equal(violationsOf(f, "import a from '../../src/adapters/ai/prompts.js';").length, 0);
});

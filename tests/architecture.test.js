// Prueba de arquitectura (T012).
// Recorre las importaciones de src/ y falla si una capa importa lo que no debe.
// Reglas (plan.md, "Reglas de dependencia"):
//   domain → nada · content → nada · application → domain
//   adapters → application, domain · presentation → application, content
//   main.js → todo
// Cada capa puede importar sus propios archivos. Nada de src/ importa paquetes externos, salvo
// three.js (D50): solo desde presentation/world3d/ (T003, T007).
// Los minijuegos (presentation/world3d/minigames/) no importan la aplicación: no pueden aprobar (plan 006).
// Los juegos de zona (presentation/world3d/games/) no importan application/ ni domain/ (007, A3).
// Las reglas de zona (application/zones/) no importan presentación ni three.js (007).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src');

const ALLOWED = {
  domain: [],
  content: [],
  application: ['domain'],
  adapters: ['application', 'domain'],
  presentation: ['application', 'content'],
  main: ['domain', 'content', 'application', 'adapters', 'presentation'],
};

// Jefe del Mundo 1 (010, T011): matemáticas puras, sin aplicación, dominio ni three.js.
const MATH_ONLY = ['presentation/world3d/boss-math.js', 'presentation/world3d/impulse-math.js'];

/** Capa de un archivo, a partir de su ruta relativa a src/. */
export function layerOf(relativePath) {
  const parts = relativePath.split(/[\\/]/);
  if (parts.length === 1) return parts[0] === 'main.js' ? 'main' : 'unknown';
  return parts[0] in ALLOWED ? parts[0] : 'unknown';
}

const IMPORT_PATTERN = /\bimport\s+(?:[^'"`;]*?\s+from\s+)?['"]([^'"]+)['"]|\bexport\s+[^'"`;]*?\s+from\s+['"]([^'"]+)['"]|\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g;

/** Especificadores importados por un código fuente. */
export function importsOf(source) {
  const withoutComments = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  return [...withoutComments.matchAll(IMPORT_PATTERN)].map((m) => m[1] ?? m[2] ?? m[3]);
}

/**
 * Infracciones de un conjunto de archivos.
 * @param {{ file: string, source: string }[]} files Rutas relativas a src/.
 */
export function findViolations(files) {
  const violations = [];
  for (const { file, source } of files) {
    const from = layerOf(file);
    if (from === 'unknown') {
      violations.push(`${file}: está fuera de las capas conocidas`);
      continue;
    }
    const posixFile = file.replaceAll('\\', '/');
    for (const specifier of importsOf(source)) {
      if (!specifier.startsWith('.')) {
        const isThree = specifier === 'three' || specifier.startsWith('three/addons/');
        if (isThree && MATH_ONLY.includes(posixFile)) {
          violations.push(`${file}: las matemáticas del jefe no pueden importar three.js (${specifier})`);
        } else if (!(isThree && posixFile.startsWith('presentation/world3d/'))) {
          violations.push(`${file}: importa un paquete externo (${specifier})`);
        }
        continue;
      }
      const target = path.posix.normalize(path.posix.join(path.posix.dirname(file.replaceAll('\\', '/')), specifier));
      if (target.startsWith('..')) {
        violations.push(`${file}: importa fuera de src/ (${specifier})`);
        continue;
      }
      const to = layerOf(target);
      if (to !== from && !ALLOWED[from].includes(to)) {
        violations.push(`${file}: la capa ${from} no puede importar de ${to} (${specifier})`);
      } else if (posixFile.startsWith('presentation/world3d/minigames/') && to === 'application') {
        violations.push(`${file}: un minijuego no puede importar la aplicación (${specifier})`);
      } else if (posixFile.startsWith('presentation/world3d/games/') && (to === 'application' || to === 'domain')) {
        violations.push(`${file}: un juego de zona no puede importar ${to} (${specifier})`);
      } else if (posixFile.startsWith('application/zones/') && to === 'presentation') {
        violations.push(`${file}: las reglas de zona no pueden importar la presentación (${specifier})`);
      } else if (MATH_ONLY.includes(posixFile) && (to === 'application' || to === 'domain')) {
        violations.push(`${file}: las matemáticas del jefe no pueden importar ${to} (${specifier})`);
      } else if (posixFile === 'presentation/world3d/boss-encounter.js' && (to === 'application' || to === 'domain')) {
        violations.push(`${file}: el encuentro del jefe habla por callbacks y no importa ${to} (${specifier})`);
      } else if (posixFile === 'application/boss-flow.js' && (to === 'presentation' || to === 'adapters' || to === 'content')) {
        violations.push(`${file}: el flujo del jefe no puede importar ${to} (${specifier})`);
      }
    }
  }
  return violations;
}

async function listJsFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = await Promise.all(entries.map(async (entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return listJsFiles(full);
    return entry.name.endsWith('.js') ? [full] : [];
  }));
  return files.flat();
}

test('ninguna capa de src/ importa lo que no debe', async () => {
  const paths = await listJsFiles(SRC);
  const files = await Promise.all(paths.map(async (full) => ({
    file: path.relative(SRC, full),
    source: await readFile(full, 'utf8'),
  })));
  assert.deepEqual(findViolations(files), []);
});

test('el comprobador detecta infracciones (no pasa en vacío)', () => {
  const violations = findViolations([
    { file: 'domain/piece.js', source: "import { x } from '../application/ports.js';" },
    { file: 'application/flow.js', source: "import { y } from '../adapters/ai/demo.js';" },
    { file: 'presentation/screens/a.js', source: "import { z } from '../../domain/piece.js';" },
    { file: 'adapters/ai/a.js', source: "import { w } from 'some-package';" },
    { file: 'content/es.js', source: "export { v } from '../presentation/x.js';" },
    { file: 'presentation/screens/b.js', source: "import * as T from 'three';" },
    { file: 'presentation/world3d/minigames/ugc.js', source: "import { a } from '../../../application/zone-flow.js';" },
  ]);
  assert.equal(violations.length, 7);
});

test('los juegos de zona no importan application ni domain, y las reglas de zona no importan presentación ni three', () => {
  const violations = findViolations([
    { file: 'presentation/world3d/games/niche-game.js', source: "import { a } from '../../../application/zone-flow.js';" },
    { file: 'presentation/world3d/games/niche-logic.js', source: "import { b } from '../../../domain/piece.js';" },
    { file: 'application/zones/niche-rules.js', source: "import { c } from '../../presentation/world3d/zone-math.js';" },
    { file: 'application/zones/goal-rules.js', source: "import * as T from 'three';" },
  ]);
  assert.equal(violations.length, 4);
  assert.deepEqual(findViolations([
    { file: 'presentation/world3d/games/niche-game.js', source: "import { a } from './niche-logic.js';\nimport { b } from '../zone-math.js';\nimport { c } from '../../../content/es.js';" },
    { file: 'application/zones/niche-rules.js', source: "import { d } from '../../domain/piece.js';\nimport { e } from '../ports.js';" },
  ]), []);
});

test('el comprobador acepta las importaciones permitidas', () => {
  const violations = findViolations([
    { file: 'application/flow.js', source: "import { a } from '../domain/piece.js';\nimport { b } from './ports.js';" },
    { file: 'adapters/storage/s.js', source: "import { c } from '../../application/ports.js';" },
    { file: 'presentation/screens/g.js', source: "import { d } from '../../content/es.js';\nimport { e } from '../world3d/zone-math.js';" },
    { file: 'main.js', source: "import { f } from './adapters/ai/demo.js';" },
    { file: 'domain/x.js', source: "// import { g } from '../application/ports.js';\nconst s = 'no es import';" },
    { file: 'presentation/world3d/scene.js', source: "import * as T from 'three';\nimport { L } from 'three/addons/loaders/GLTFLoader.js';" },
  ]);
  assert.deepEqual(violations, []);
});

test('la escalada (games/climb-*) no importa application ni domain, y sí puede usar el contenido y las matemáticas del mundo', () => {
  const violations = findViolations([
    { file: 'presentation/world3d/games/climb-logic.js', source: "import { a } from '../../../application/zone-flow.js';" },
    { file: 'presentation/world3d/games/climb-game.js', source: "import { b } from '../../../domain/piece.js';" },
    { file: 'presentation/world3d/games/climb-game.js', source: "import { c } from '../../../application/zone-proposals.js';" },
  ]);
  assert.equal(violations.length, 3);
  assert.deepEqual(findViolations([
    { file: 'presentation/world3d/games/climb-logic.js', source: "import { a } from '../../../content/world-1/zone-niche.js';" },
    { file: 'presentation/world3d/games/climb-game.js', source: "import { b } from './climb-logic.js';\nimport { c } from '../zone-math.js';\nimport * as T from 'three';" },
  ]), []);
});

// --- Jefe del Mundo 1 (010, T011) ---

test('el jefe respeta sus capas: matemáticas puras, encuentro por callbacks y flujo sin presentación ni adaptadores', () => {
  const violations = findViolations([
    { file: 'presentation/world3d/boss-math.js', source: "import { a } from '../../domain/world.js';" },
    { file: 'presentation/world3d/boss-math.js', source: "import { a } from '../../application/boss-flow.js';" },
    { file: 'presentation/world3d/impulse-math.js', source: "import * as T from 'three';" },
    { file: 'presentation/world3d/boss-encounter.js', source: "import { a } from '../../application/boss-flow.js';" },
    { file: 'presentation/world3d/boss-encounter.js', source: "import { a } from '../../domain/world.js';" },
    { file: 'application/boss-flow.js', source: "import { a } from '../presentation/world3d/boss-math.js';" },
    { file: 'application/boss-flow.js', source: "import { a } from '../adapters/ai/validate.js';" },
    { file: 'application/boss-flow.js', source: "import { a } from '../content/world-1/layout.js';" },
  ]);
  assert.equal(violations.length, 8);
  assert.deepEqual(findViolations([
    { file: 'presentation/world3d/boss-math.js', source: "import { a } from './spark-math.js';" },
    { file: 'presentation/world3d/boss-encounter.js', source: "import * as T from 'three';\nimport { a } from './boss-math.js';\nimport { c } from '../../content/es.js';" },
    { file: 'application/boss-flow.js', source: "import { a } from '../domain/world.js';\nimport { b } from './ports.js';\nimport { c } from './events.js';" },
    { file: 'main.js', source: "import { f } from './application/boss-flow.js';\nimport { g } from './adapters/ai/validate.js';" },
  ]), []);
});

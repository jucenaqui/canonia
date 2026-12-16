// Pruebas del armado de la versión publicada (S016, S017; plan 008).
// Usa un proyecto y un paquete three de mentira en una carpeta temporal: no descarga nada.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildWeb, readImportMap, rewriteImportMap } from '../../scripts/build-web.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const CDN_MAP = '{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/"}}';
const HTML = `<!doctype html><html><head></head><body>\n<script type="importmap">\n${CDN_MAP}\n</script>\n<script type="module" src="src/main.js"></script></body></html>`;

async function exists(p) {
  try { await stat(p); return true; } catch { return false; }
}

async function put(file, text = '') {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, text);
}

async function fixture({ threeVersion = '0.160.0' } = {}) {
  const base = await mkdtemp(path.join(tmpdir(), 'canonia-build-'));
  const root = path.join(base, 'proyecto');
  await put(path.join(root, 'index.html'), HTML);
  await put(path.join(root, 'src', 'main.js'), "import './presentation/world3d/three.js';\n");
  await put(path.join(root, 'src', 'presentation', 'world3d', 'three.js'),
    "export * as THREE from 'three';\nexport { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';\n");
  await put(path.join(root, 'assets', 'models', 'packed', 'pix.js'), '// modelo');
  await put(path.join(root, 'admin', 'index.html'), '<html></html>');
  for (const hidden of ['specs/008/plan.md', 'docs/servidor/publicar.md', 'factoria-aiif/x.md', 'spike/a.js',
    'tests/a.test.js', 'functions/api/ia.js', 'ESTADO.md', 'package.json', '.env']) {
    await put(path.join(root, hidden), 'no se publica');
  }
  await put(path.join(root, 'package.json'), '{"type":"module"}'); // esbuild lo lee: debe ser JSON válido
  const three = path.join(base, 'three');
  await put(path.join(three, 'package.json'), JSON.stringify({ name: 'three', version: threeVersion }));
  await put(path.join(three, 'LICENSE'), 'MIT');
  await put(path.join(three, 'build', 'three.module.js'), 'export const REVISION = "160";');
  await put(path.join(three, 'examples', 'jsm', 'loaders', 'GLTFLoader.js'),
    "import { X } from 'three';\nimport { toTrianglesDrawMode } from '../utils/BufferGeometryUtils.js';\n");
  await put(path.join(three, 'examples', 'jsm', 'utils', 'BufferGeometryUtils.js'), "import { Y } from 'three';\n");
  await put(path.join(three, 'examples', 'jsm', 'utils', 'Unused.js'), '// no se usa');
  return { base, root, three, out: path.join(root, 'dist') };
}

test('reescribe el import map de las páginas de admin/ con ruta ../vendor', async () => {
  const f = await fixture();
  try {
    await put(path.join(f.root, 'admin', 'anuncios.html'), HTML);
    await buildWeb({ root: f.root, threeDir: f.three });
    const page = await readFile(path.join(f.out, 'admin', 'anuncios.html'), 'utf8');
    assert.doesNotMatch(page, /cdn\.jsdelivr\.net/);
    assert.match(page, /"\.\.\/vendor\/three\/build\/three\.module\.js"/);
    assert.equal(await readFile(path.join(f.out, 'admin', 'index.html'), 'utf8'), '<html></html>');
  } finally { await rm(f.base, { recursive: true, force: true }); }
});

test('copia solo index.html, src/, assets/ y three.js local', async () => {
  const f = await fixture();
  try {
    await buildWeb({ root: f.root, threeDir: f.three });
    for (const kept of ['index.html', 'src/main.js', 'assets/models/packed/pix.js', 'admin/index.html',
      'vendor/three/build/three.module.js', 'vendor/three/examples/jsm/loaders/GLTFLoader.js',
      'vendor/three/examples/jsm/utils/BufferGeometryUtils.js', 'vendor/three/LICENSE']) {
      assert.ok(await exists(path.join(f.out, kept)), `debe copiar ${kept}`);
    }
    for (const left of ['specs', 'docs', 'factoria-aiif', 'spike', 'tests', 'functions', 'ESTADO.md', 'package.json', '.env',
      'vendor/three/examples/jsm/utils/Unused.js', 'vendor/three/package.json']) {
      assert.equal(await exists(path.join(f.out, left)), false, `no debe copiar ${left}`);
    }
  } finally {
    await rm(f.base, { recursive: true, force: true });
  }
});

test('el index.html de dist/ carga three.js desde la propia dirección (D65)', async () => {
  const f = await fixture();
  try {
    await buildWeb({ root: f.root, threeDir: f.three });
    const html = await readFile(path.join(f.out, 'index.html'), 'utf8');
    assert.doesNotMatch(html, /cdn\.jsdelivr\.net|https?:\/\//);
    const map = JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]);
    assert.deepEqual(map.imports, {
      three: './vendor/three/build/three.module.js',
      'three/addons/': './vendor/three/examples/jsm/',
    });
    // El index.html del proyecto (el que usa Claude) no cambia.
    assert.equal(await readFile(path.join(f.root, 'index.html'), 'utf8'), HTML);
  } finally {
    await rm(f.base, { recursive: true, force: true });
  }
});

test('junta el JavaScript en un solo archivo src/game.js (D125)', async () => {
  const f = await fixture();
  try {
    await buildWeb({ root: f.root, threeDir: f.three });
    const html = await readFile(path.join(f.out, 'index.html'), 'utf8');
    assert.ok(html.includes('type="module" src="src/game.js"'));
    assert.doesNotMatch(html, /src\/main\.js/);
    const game = await readFile(path.join(f.out, 'src', 'game.js'), 'utf8');
    assert.doesNotMatch(game, /from\s*["']\.{1,2}\//);
    assert.doesNotMatch(game, /import\s*\(?\s*["']\.{1,2}\//);
    assert.match(game, /three\/addons\/loaders\/GLTFLoader\.js/);
    // Con bundle:false se conserva el módulo suelto.
    await buildWeb({ root: f.root, threeDir: f.three, bundle: false });
    assert.equal(await exists(path.join(f.out, 'src', 'game.js')), false);
    assert.match(await readFile(path.join(f.out, 'index.html'), 'utf8'), /src\/main\.js/);
  } finally {
    await rm(f.base, { recursive: true, force: true });
  }
});

test('falla si three.js no está o no es la versión del import map', async () => {
  const f = await fixture({ threeVersion: '0.170.0' });
  try {
    await assert.rejects(buildWeb({ root: f.root, threeDir: f.three }), /0\.160\.0/);
    await assert.rejects(buildWeb({ root: f.root, threeDir: path.join(f.base, 'no-existe') }), /three/);
    assert.equal(await exists(f.out), false, 'no deja un dist/ a medias');
  } finally {
    await rm(f.base, { recursive: true, force: true });
  }
});

test('no acepta una salida que sea el proyecto o lo contenga', async () => {
  const f = await fixture();
  try {
    await assert.rejects(buildWeb({ root: f.root, outDir: f.root, threeDir: f.three }), /salida/);
    await assert.rejects(buildWeb({ root: f.root, outDir: f.base, threeDir: f.three }), /salida/);
  } finally {
    await rm(f.base, { recursive: true, force: true });
  }
});

test('el index.html real fija three@0.160.0 y se puede reescribir', async () => {
  const html = await readFile(path.join(ROOT, 'index.html'), 'utf8');
  assert.equal(readImportMap(html).version, '0.160.0');
  assert.doesNotMatch(rewriteImportMap(html), /cdn\.jsdelivr\.net/);
});

test('package.json tiene build:web y .gitignore ignora dist/', async () => {
  const pkg = JSON.parse(await readFile(path.join(ROOT, 'package.json'), 'utf8'));
  assert.equal(pkg.scripts['build:web'], 'node scripts/build-web.js');
  const ignore = await readFile(path.join(ROOT, '.gitignore'), 'utf8');
  assert.match(ignore, /^dist\/$/m);
});

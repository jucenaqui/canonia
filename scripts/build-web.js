// Arma la versión que se publica en Cloudflare Pages (S016, S017; plan 008). Sin dependencias.
//
// Copia a dist/ solo lo que el juego necesita en el navegador:
//   index.html, src/, assets/, admin/ (panel de administración, S026) y three.js local (vendor/three/).
// No copia specs/, docs/, factoria-aiif/, spike/, tests/, functions/ ni nada más.
// functions/ no va en dist/: Cloudflare Pages la lee desde la raíz del proyecto al publicar.
//
// three.js (D65): dentro de Claude el juego sigue cargando three.js desde el import map de index.html.
// En dist/ ese import map se reescribe para apuntar a ./vendor/three/, y se copian solo los archivos
// de three.js que el juego usa (el módulo principal y los complementos que importa, con sus
// dependencias). La versión sale del propio import map (three@0.160.0) y se comprueba contra el
// package.json del paquete copiado: si no coinciden, el build falla.
//
// De dónde sale three.js (paquete oficial de npm `three`, sin descargar nada aquí):
//   node scripts/build-web.js --three=<carpeta del paquete three>
//   o la variable THREE_DIR, o por defecto node_modules/three.
// Una forma de obtenerlo fuera del repo:  npm pack three@0.160.0  y descomprimir el .tgz
// (la carpeta que sirve es la "package" que queda dentro).
//
// Un solo archivo de JavaScript (D125): en Colombia Chrome corta la conexión HTTP/2 (ERR_HTTP2_PROTOCOL_ERROR)
// cuando el juego pide ~100 módulos a la vez. Por eso, al publicar, esbuild junta src/main.js en
// dist/src/game.js (three y three/addons quedan fuera: los resuelve el import map) y dist/index.html
// apunta a ese archivo. src/ y el index.html del repo no cambian: dentro de Claude el juego carga
// los módulos sueltos, sin armado. dist/src/ sigue incluyendo los módulos sueltos (admin/ y pruebas).
//
// Uso:  npm run build:web   (o node scripts/build-web.js [--three=<ruta>] [--out=<ruta>])

import { cp, mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const PUBLISHED = Object.freeze(['index.html', 'src', 'assets']);
export const VENDOR_DIR = 'vendor/three';

const IMPORTMAP_RE = /(<script type="importmap">)([\s\S]*?)(<\/script>)/;
const RELATIVE_IMPORT_RE = /(?:\bfrom\s*|\bimport\s*\(?\s*)['"](\.{1,2}\/[^'"]+)['"]/g;

async function exists(p) {
  try { await stat(p); return true; } catch { return false; }
}

/** Lee el import map de index.html y devuelve { imports, version }. */
export function readImportMap(html) {
  const match = html.match(IMPORTMAP_RE);
  if (!match) throw new Error('index.html no tiene <script type="importmap">.');
  const map = JSON.parse(match[2]);
  const imports = map.imports ?? {};
  const version = String(imports.three ?? '').match(/three@([\d.]+)\//)?.[1];
  if (!version) throw new Error('El import map no fija la versión de three (three@x.y.z).');
  return { imports, version };
}

/** Devuelve index.html con el import map apuntando a la copia local de three.js. */
export function rewriteImportMap(html, prefix = './') {
  const map = {
    imports: {
      three: `${prefix}${VENDOR_DIR}/build/three.module.js`,
      'three/addons/': `${prefix}${VENDOR_DIR}/examples/jsm/`,
    },
  };
  return html.replace(IMPORTMAP_RE, (_, open, __, close) => `${open}\n${JSON.stringify(map)}\n${close}`);
}

/** Complementos de three.js que el juego importa (`three/addons/...`), leídos de src/. */
export async function addonsUsed(srcDir) {
  const found = new Set();
  const walk = async (dir) => {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) await walk(full);
      else if (entry.name.endsWith('.js')) {
        const text = await readFile(full, 'utf8');
        for (const m of text.matchAll(/['"]three\/addons\/([^'"]+)['"]/g)) found.add(m[1]);
      }
    }
  };
  await walk(srcDir);
  return [...found].sort();
}

/** Copia del paquete three solo los archivos necesarios, siguiendo sus imports relativos. */
async function copyThree(threeDir, outDir, addons) {
  const queue = ['build/three.module.js', 'LICENSE', ...addons.map((a) => `examples/jsm/${a}`)];
  const copied = new Set();
  while (queue.length) {
    const rel = path.posix.normalize(queue.shift());
    if (copied.has(rel)) continue;
    const from = path.join(threeDir, rel);
    if (!(await exists(from))) throw new Error(`Falta ${rel} en el paquete three (${threeDir}).`);
    const to = path.join(outDir, VENDOR_DIR, rel);
    await mkdir(path.dirname(to), { recursive: true });
    await cp(from, to);
    copied.add(rel);
    if (rel.endsWith('.js')) {
      const text = await readFile(from, 'utf8');
      for (const m of text.matchAll(RELATIVE_IMPORT_RE)) queue.push(path.posix.join(path.posix.dirname(rel), m[1]));
    }
  }
  return [...copied].sort();
}

/**
 * Arma la carpeta de publicación.
 * @param {{ root: string, outDir?: string, threeDir?: string, bundle?: boolean, log?: (msg: string) => void }} options
 */
export async function buildWeb({ root, outDir = path.join(root, 'dist'), threeDir = path.join(root, 'node_modules', 'three'), bundle = true, log = () => {} }) {
  const rootAbs = path.resolve(root);
  const outAbs = path.resolve(outDir);
  if (outAbs === rootAbs || rootAbs.startsWith(outAbs + path.sep)) {
    throw new Error('La carpeta de salida no puede ser el proyecto ni contenerlo.');
  }
  for (const name of PUBLISHED) {
    if (!(await exists(path.join(rootAbs, name)))) throw new Error(`Falta ${name} en el proyecto.`);
  }

  const html = await readFile(path.join(rootAbs, 'index.html'), 'utf8');
  const { version } = readImportMap(html);
  const pkgFile = path.join(threeDir, 'package.json');
  if (!(await exists(pkgFile))) {
    throw new Error(`No encuentro three.js en ${threeDir}. Usa --three=<carpeta del paquete three@${version}> o THREE_DIR.`);
  }
  const pkg = JSON.parse(await readFile(pkgFile, 'utf8'));
  if (pkg.name !== 'three' || pkg.version !== version) {
    throw new Error(`El paquete en ${threeDir} es ${pkg.name}@${pkg.version}; el juego usa three@${version}.`);
  }

  await rm(outAbs, { recursive: true, force: true });
  await mkdir(outAbs, { recursive: true });
  await cp(path.join(rootAbs, 'src'), path.join(outAbs, 'src'), { recursive: true });
  await cp(path.join(rootAbs, 'assets'), path.join(outAbs, 'assets'), { recursive: true });
  if (await exists(path.join(rootAbs, 'admin'))) await cp(path.join(rootAbs, 'admin'), path.join(outAbs, 'admin'), { recursive: true });
  // Páginas de admin/ con import map (p. ej. anuncios.html): mismo tratamiento, con ruta relativa a dist/admin/.
  const adminDir = path.join(outAbs, 'admin');
  if (await exists(adminDir)) {
    for (const entry of await readdir(adminDir, { withFileTypes: true })) {
      if (!entry.isFile() || !entry.name.endsWith('.html')) continue;
      const file = path.join(adminDir, entry.name);
      const page = await readFile(file, 'utf8');
      if (!IMPORTMAP_RE.test(page)) continue;
      const fixed = rewriteImportMap(page, '../');
      if (/cdn\.jsdelivr\.net/.test(fixed)) throw new Error(`admin/${entry.name} de dist/ todavía apunta a un CDN.`);
      await writeFile(file, fixed);
    }
  }
  const finalHtml = rewriteImportMap(html);
  if (/cdn\.jsdelivr\.net/.test(finalHtml)) throw new Error('index.html de dist/ todavía apunta a un CDN.');
  let outHtml = finalHtml;
  if (bundle) {
    let esbuild;
    try {
      esbuild = await import('esbuild');
    } catch {
      throw new Error('Falta esbuild: ejecuta npm install');
    }
    await esbuild.build({
      entryPoints: [path.join(rootAbs, 'src', 'main.js')],
      bundle: true,
      format: 'esm',
      external: ['three', 'three/addons/*'],
      minify: true,
      sourcemap: false,
      target: 'es2022',
      outfile: path.join(outAbs, 'src', 'game.js'),
      logLevel: 'warning',
    });
    const entry = 'type="module" src="src/main.js"';
    if (!outHtml.includes(entry)) throw new Error('index.html no carga src/main.js como módulo.');
    outHtml = outHtml.replace(entry, 'type="module" src="src/game.js"');
  }
  await writeFile(path.join(outAbs, 'index.html'), outHtml);

  const addons = [...new Set([
    ...(await addonsUsed(path.join(rootAbs, 'src'))),
    ...((await exists(path.join(rootAbs, 'admin'))) ? await addonsUsed(path.join(rootAbs, 'admin')) : []),
  ])].sort();
  const vendorFiles = await copyThree(threeDir, outAbs, addons);

  if (!(await exists(path.join(rootAbs, 'assets', 'models', 'packed')))) {
    log('Aviso: falta assets/models/packed/. Ejecuta antes node scripts/pack-models.js.');
  }
  log(`dist/ listo: ${PUBLISHED.join(', ')} y three@${version} local (${vendorFiles.length} archivos).`);
  return { outDir: outAbs, version, vendorFiles };
}

function argValue(name) {
  const arg = process.argv.find((a) => a.startsWith(`--${name}=`));
  return arg ? arg.slice(name.length + 3) : undefined;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const threeDir = argValue('three') ?? process.env.THREE_DIR;
  const outDir = argValue('out');
  buildWeb({
    root,
    ...(threeDir ? { threeDir: path.resolve(threeDir) } : {}),
    ...(outDir ? { outDir: path.resolve(outDir) } : {}),
    log: (msg) => console.log(msg),
  }).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

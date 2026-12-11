import { test } from 'node:test';
import assert from 'node:assert/strict';
import { revisarArchivo, revisarDuracion, revisarEnlace, revisarCampos, estadoDe } from '../../admin/anuncios-logic.js';

test('archivos: tipo y peso se rechazan antes de subir', () => {
  assert.equal(revisarArchivo({ type: 'image/png', size: 500 }, 'imagen'), null);
  assert.match(revisarArchivo({ type: 'image/gif', size: 500 }, 'imagen'), /JPG, PNG o WebP/);
  assert.match(revisarArchivo({ type: 'image/png', size: 1024 * 1024 + 1 }, 'imagen'), /1 MB/);
  assert.equal(revisarArchivo({ type: 'video/mp4', size: 8 * 1024 * 1024 }, 'video'), null);
  assert.match(revisarArchivo({ type: 'video/mp4', size: 8 * 1024 * 1024 + 1 }, 'video'), /8 MB/);
  assert.match(revisarArchivo({ type: 'video/quicktime', size: 5 }, 'video'), /MP4 o WebM/);
  assert.match(revisarArchivo(null, 'video'), /Falta el video/);
});

test('video: máximo 15 segundos', () => {
  assert.equal(revisarDuracion(15), null);
  assert.match(revisarDuracion(15.5), /15 segundos/);
  assert.ok(revisarDuracion(NaN));
});

test('enlace: vacío vale, solo https y sin usuario', () => {
  assert.equal(revisarEnlace(''), null);
  assert.equal(revisarEnlace('https://marca.com/a'), null);
  assert.match(revisarEnlace('http://marca.com'), /https/);
  assert.ok(revisarEnlace('no es un enlace'));
  assert.ok(revisarEnlace('https://u:p@marca.com'));
});

test('campos y fechas', () => {
  const ok = { marca: 'Nubo', boton: '', enlace: '', desde: '2026-12-01', hasta: '2026-12-31' };
  assert.deepEqual(revisarCampos(ok), []);
  assert.ok(revisarCampos({ ...ok, marca: ' ' }).length);
  assert.ok(revisarCampos({ ...ok, marca: 'x'.repeat(61) }).length);
  assert.ok(revisarCampos({ ...ok, hasta: '2026-11-01' }).some((e) => /después/.test(e)));
  assert.ok(revisarCampos({ ...ok, desde: '' }).length);
});

test('estado frente a hoy', () => {
  const ad = { encendido: true, desde: '2026-12-01', hasta: '2026-12-31' };
  assert.equal(estadoDe(ad, '2026-12-10'), 'vigente');
  assert.equal(estadoDe(ad, '2027-01-01'), 'vencido');
  assert.equal(estadoDe(ad, '2026-11-01'), 'futuro');
  assert.equal(estadoDe({ ...ad, encendido: false }, '2026-12-10'), 'apagado');
});

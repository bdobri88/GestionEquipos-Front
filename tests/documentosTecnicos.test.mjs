import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import ts from 'typescript';

function load(path, imports = {}) {
  const { outputText } = ts.transpileModule(readFileSync(path, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  const module = { exports: {} };
  new Function('module', 'exports', 'require', outputText)(module, module.exports, name => { if (name in imports) return imports[name]; throw new Error('Import inesperado: ' + name); });
  return module.exports;
}
const calls = [];
const apiClient = Object.fromEntries(['get', 'post', 'delete'].map(m => [m, async (...args) => { calls.push([m, ...args]); return { data: { success: true, data: 7 } }; }]));
const archivos = load('src/services/archivos.ts', { './apiClient': { apiClient } });
const { textoTamano } = archivos;
const { documentosTecnicosService, problemaArchivo, nombreTipo } = load('src/features/documentosTecnicos/documentosTecnicosService.ts', {
  '../../services/apiClient': { apiClient }, '../../services/apiResponse': load('src/services/apiResponse.ts'), '../../services/archivos': archivos,
});

test('documentos técnicos: se envía como formulario, no como JSON', async () => {
  const archivo = new File(['%PDF-'], 'Manual.pdf');
  assert.equal(await documentosTecnicosService.cargar(3, 'PROCEDIMIENTO', 'Cambio de batería', archivo), 7);
  const [metodo, ruta, datos, opciones] = calls[0];
  assert.deepEqual([metodo, ruta, opciones.headers['Content-Type']], ['post', '/documentostecnicos', 'multipart/form-data']);
  assert.deepEqual([datos.get('idModelo'), datos.get('tipo'), datos.get('titulo'), datos.get('archivo').name], ['3', 'PROCEDIMIENTO', 'Cambio de batería', 'Manual.pdf']);
});
test('documentos técnicos: si falla la descarga, conserva el mensaje de la API', async () => {
  const original = apiClient.get;
  apiClient.get = async () => { throw { response: { data: new Blob(['{"message":"No se encontró el documento técnico."}']) } }; };
  await assert.rejects(documentosTecnicosService.archivo(9), err => err.response.data.message === 'No se encontró el documento técnico.');
  apiClient.get = original;
});
test('documentos técnicos: avisa antes de enviar un archivo que no sirve', () => {
  const mb = 1024 * 1024;
  assert.equal(problemaArchivo({ name: 'a.PDF', size: 20 * mb }), null);
  assert.match(problemaArchivo(null), /Elegí/);
  assert.match(problemaArchivo({ name: 'a.docx', size: 5 }), /PDF/);
  assert.match(problemaArchivo({ name: 'a.pdf', size: 0 }), /vacío/);
  assert.match(problemaArchivo({ name: 'a.pdf', size: 25 * mb }), /25 MB.*20 MB/);
});
test('documentos técnicos: tamaño y tipo legibles', () => {
  assert.deepEqual([100, 300 * 1024, 1.5 * 1024 * 1024].map(textoTamano), ['1 KB', '300 KB', '1,5 MB']);
  assert.deepEqual([nombreTipo('FICHA_TECNICA'), nombreTipo('OTRO')], ['Ficha técnica', 'OTRO']);
});

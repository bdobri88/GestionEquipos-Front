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
const apiClient = Object.fromEntries(['get', 'post'].map(m => [m, async (...args) => { calls.push([m, ...args]); return { data: { success: true, data: { aplicada: true } } }; }]));
const { cargaExcelService, conclusion, problemaPlanilla, recorte } = load('src/features/cargaExcel/cargaExcelService.ts', {
  '../../services/apiClient': { apiClient }, '../../services/apiResponse': load('src/services/apiResponse.ts'), '../../services/archivos': load('src/services/archivos.ts', { './apiClient': { apiClient } }),
});
const resultado = (nuevas, extra = {}) => ({ aplicada: false, hojas: [{ hoja: 'Equipos', filas: 9, nuevas, yaEstaban: 0, cambian: 0 }], catalogos: [], totalErrores: 0, errores: [], totalAvisos: 0, avisos: [], ...extra });

test('carga desde Excel: revisar y guardar envían el archivo como formulario', async () => {
  const archivo = new File(['PK'], 'centro.xlsx');
  assert.equal((await cargaExcelService.enviar(archivo, false)).aplicada, true);
  await cargaExcelService.enviar(archivo, true);
  assert.deepEqual(calls.map(([metodo, ruta, datos, opciones]) => [metodo, ruta, datos.get('archivo').name, datos.get('confirmar'), opciones.headers['Content-Type'], opciones.timeout >= 60_000]),
    [['post', '/cargaexcel', 'centro.xlsx', 'false', 'multipart/form-data', true], ['post', '/cargaexcel', 'centro.xlsx', 'true', 'multipart/form-data', true]]);
});
test('carga desde Excel: avisa antes de enviar un archivo que no sirve', () => {
  assert.equal(problemaPlanilla({ name: 'a.XLSX', size: 5 * 1024 * 1024 }), null);
  assert.match(problemaPlanilla(null), /Elegí/);
  assert.match(problemaPlanilla({ name: 'a.xls', size: 5 }), /guardalo como \.xlsx/);
  assert.match(problemaPlanilla({ name: 'a.xlsx', size: 0 }), /vacío/);
  assert.match(problemaPlanilla({ name: 'a.xlsx', size: 6 * 1024 * 1024 }), /6 MB.*5 MB/);
});
test('carga desde Excel: la conclusión dice si se guardó', () => {
  assert.match(conclusion(resultado(1200)), /Todavía no se guardó nada.*se guardan 1\.200 filas/);
  assert.match(conclusion(resultado(3, { totalErrores: 1 })), /Hay 1 error: así no se puede guardar nada/);
  assert.match(conclusion(resultado(1, { aplicada: true })), /Listo: se guardó 1 fila/);
  assert.match(conclusion(resultado(0)), /no hay nada para guardar/);
  assert.match(conclusion(resultado(0, { aplicada: true })), /ya estaba cargado/);
  assert.equal(recorte(300, 300), '');
  assert.equal(recorte(300, 1200), 'Se muestran los primeros 300 de 1.200.');
});

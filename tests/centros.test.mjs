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
const apiClient = Object.fromEntries(['get', 'post', 'put', 'delete'].map(m => [m, async (...args) => { calls.push([m, ...args]); return { data: { success: true, data: [] } }; }]));
const { centrosService, dependenciasAsignables, resumenCentro, textoEnUso, SIN_CENTRO } = load('src/features/centros/centrosService.ts', {
  '../../services/apiClient': { apiClient }, '../../services/apiResponse': load('src/services/apiResponse.ts'),
});

test('centros: pedidos a la API', async () => {
  await centrosService.list();
  await centrosService.enUso([3]);
  await centrosService.enUso([3, 4], 2);
  await centrosService.crear(3);
  await centrosService.asignar(2, [3, 4]);
  await centrosService.quitar(2);
  assert.deepEqual(calls, [['get', '/centros'], ['post', '/centros/en-uso', { idsDependencias: [3] }], ['post', '/centros/en-uso', { idsDependencias: [3, 4], idCentro: 2 }],
    ['post', '/centros', { idDependencia: 3, confirmado: true }], ['put', '/centros/2/dependencias', { idsDependencias: [3, 4], confirmado: true }], ['delete', '/centros/2']]);
});
test('centros: sólo se asignan dependencias activas que no son centros', () => {
  const lista = [
    { idDependencia: 1, nombre: 'Centro', esCentroDespacho: true, activo: true }, { idDependencia: 2, nombre: 'Comisaría 10', idCentro: 1, activo: true, localidad: 'Batán' },
    { idDependencia: 3, nombre: 'Comisaría 9', idCentro: null, activo: true }, { idDependencia: 4, nombre: 'Vieja', idCentro: 1, activo: false },
  ];
  const ids = (busqueda, centro) => dependenciasAsignables(lista, busqueda, centro).map(d => d.idDependencia);
  assert.deepEqual(ids('', ''), [3, 2]);
  assert.deepEqual(ids('comisaria batan', ''), [2]);
  assert.deepEqual(ids('', '1'), [2]);
  assert.deepEqual(ids('', SIN_CENTRO), [3]);
});
test('centros: textos', () => {
  assert.equal(textoEnUso({ equipos: 1, accesorios: 0 }), '1 equipo');
  assert.equal(textoEnUso({ equipos: 2, accesorios: 1 }), '2 equipos y 1 accesorio');
  assert.equal(resumenCentro({ dependencias: 1, equipos: 3, usuarios: 0 }), '1 dependencia · 3 equipos · 0 usuarios');
});

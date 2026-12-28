import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

function load(file, imports = {}) {
  const exports = {};
  const source = fs.readFileSync(new URL('../' + file, import.meta.url), 'utf8');
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  vm.runInNewContext(code, { exports, require: name => {
    if (!(name in imports)) throw new Error('Import no preparado: ' + name);
    return imports[name];
  } });
  return exports;
}

test('ABM envía sólo catálogo y conserva cadenas vacías para limpiar campos', async () => {
 const calls = [];
 const apiClient = Object.fromEntries(['get','post','put','delete'].map(method => [method, async (...args) => { calls.push([method,...args]); return { data: { success: true, data: 7 } }; }]));
 const { unwrapResponse } = load('src/services/apiResponse.ts');
 const { accesoriosService: service } = load('src/features/accesorios/accesoriosService.ts', {
 '../../services/apiClient': { apiClient }, '../../services/apiResponse': { unwrapResponse }, '../../services/errorHandler': {}
 });
 await service.list(); await service.tipos();
 const data = { tipo: 1, marca: ' Motorola ', modelo: '', detalle: ' ', cantidadTotal: 100, activo: false };
 assert.equal(await service.create(data), 7);
 await service.update(7, data); await service.deactivate(7);
 assert.deepEqual(JSON.parse(JSON.stringify(calls)), [
 ['get','/accesorios'], ['get','/accesorios/tipos'],
 ['post','/accesorios',{tipo:1,marca:'Motorola',modelo:'',detalle:''}],
 ['put','/accesorios/7',{tipo:1,marca:'Motorola',modelo:'',detalle:''}], ['delete','/accesorios/7']
 ]);
 await assert.rejects(service.create({ ...data, tipo: 0 }));
 assert.equal(calls.length, 5);
});

test('stock por centro: pide el elegido y sólo lo envía si hay uno', async () => {
 const calls = [];
 let fallo = null;
 const responder = method => async (...args) => { calls.push([method, ...args]); if (fallo) throw fallo; return { data: { success: true, data: [] } }; };
 const { unwrapResponse } = load('src/services/apiResponse.ts');
 const { accesoriosService: service } = load('src/features/accesorios/accesoriosService.ts', {
  '../../services/apiClient': { apiClient: { get: responder('get'), post: responder('post') } }, '../../services/apiResponse': { unwrapResponse },
  '../../services/errorHandler': { parseApiError: error => error }
 });
 await service.list(2); await service.resolverQrt(7, 'baja', 1, 42, 2); await service.resolverQrt(7, 'baja', 1, 42);
 assert.deepEqual(JSON.parse(JSON.stringify(calls)), [
  ['get', '/accesorios', { params: { idCentro: 2 } }],
  ['post', '/accesorios/7/qrt/resoluciones', { destino: 'baja', cantidad: 1, idDocumento: 42, idCentro: 2 }],
  ['post', '/accesorios/7/qrt/resoluciones', { destino: 'baja', cantidad: 1, idDocumento: 42 }]
 ]);
 // Con la API anterior no hay centros para elegir; cualquier otro error se informa.
 fallo = { status: 404 }; assert.equal((await service.centros()).length, 0);
 fallo = { status: 500 }; await assert.rejects(service.centros(), e => e.status === 500);
});

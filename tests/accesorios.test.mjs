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
 '../../services/apiClient': { apiClient }, '../../services/apiResponse': { unwrapResponse }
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

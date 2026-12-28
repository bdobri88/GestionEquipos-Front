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

test('ingreso, entrega y devolución: qué se ofrece, topes y datos que faltan', () => {
  const s = load('src/features/accesorios/stockAccesorio.ts');
  const a = { activo: true, cantidadDisponible: 4, cantidadOperativa: 2 };
  const datos = { cantidad: '3', documento: '7', dependencia: '2' };
  assert.deepEqual([...s.operacionesPosibles(a)], ['ingresar', 'asignar', 'devolver']);
  assert.deepEqual([...s.operacionesPosibles({ ...a, cantidadDisponible: 0, cantidadOperativa: 0 })], ['ingresar']);
  assert.deepEqual([...s.operacionesPosibles({ ...a, activo: false })], []);
  assert.equal(s.revisar('asignar', a, datos), null);
  assert.match(s.revisar('asignar', a, { ...datos, cantidad: '5' }), /4 disponibles/);
  assert.match(s.revisar('asignar', a, { ...datos, dependencia: '' }), /dependencia/);
  assert.match(s.revisar('ingresar', a, { ...datos, documento: '' }), /documento/);
  assert.match(s.revisar('ingresar', a, { ...datos, cantidad: '1.5' }), /entero/);
  assert.match(s.revisar('devolver', a, datos, { cantidadLibre: 0 }), /instaladas en móviles/);
  assert.match(s.revisar('devolver', a, datos, { cantidadLibre: 2 }), /hasta 2/);
  assert.equal(s.disponibleFinal('asignar', a, 3), 1);
  assert.equal(s.disponibleFinal('devolver', a, 2), 6);
});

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

test('ingreso, entrega y devolución envían lo que espera la API', async () => {
 const calls = [];
 const responder = method => async (...args) => { calls.push([method, ...args]); return { data: { success: true, data: 9 } }; };
 const { unwrapResponse } = load('src/services/apiResponse.ts');
 const { accesoriosService: service } = load('src/features/accesorios/accesoriosService.ts', {
  '../../services/apiClient': { apiClient: { get: responder('get'), post: responder('post') } }, '../../services/apiResponse': { unwrapResponse }, '../../services/errorHandler': {}
 });
 await service.ingresar(7, 5, 42); await service.ingresar(7, 5, 42, 2);
 await service.asignar(7, 3, 2, 42, false); await service.asignar(7, 3, 2, 42, true, 2);
 await service.devolver(7, 3, 1, 42); await service.dependencias(7, 2);
 assert.deepEqual(JSON.parse(JSON.stringify(calls)), [
  ['post', '/accesorios/7/ingresos', { cantidad: 5, idDocumento: 42 }],
  ['post', '/accesorios/7/ingresos', { cantidad: 5, idDocumento: 42, idCentro: 2 }],
  ['post', '/dependencias/3/accesorios/asignaciones', { idAccesorio: 7, cantidad: 2, idDocumento: 42, codigoTipoMovimiento: '03' }],
  ['post', '/dependencias/3/accesorios/asignaciones', { idAccesorio: 7, cantidad: 2, idDocumento: 42, codigoTipoMovimiento: '04', idCentro: 2 }],
  ['post', '/dependencias/3/accesorios/devoluciones', { idAccesorio: 7, cantidad: 1, idDocumento: 42 }],
  ['get', '/accesorios/7/dependencias', { params: { idCentro: 2 } }]
 ]);
});

test('stock: operaciones posibles, topes y datos obligatorios', () => {
 const { operacionesPosibles, maximo, revisar, disponibleFinal } = load('src/features/accesorios/stockAccesorio.ts');
 const a = { activo: true, cantidadDisponible: 4, cantidadOperativa: 3 };
 const ops = x => [...operacionesPosibles(x)];
 assert.deepEqual(ops(a), ['ingresar', 'asignar', 'devolver']);
 assert.deepEqual(ops({ ...a, cantidadDisponible: 0, cantidadOperativa: 0 }), ['ingresar']);
 assert.deepEqual(ops({ ...a, activo: false }), []);
 const tiene = { idDependencia: 3, cantidadOperativa: 3, cantidadLibre: 1 };
 assert.equal(maximo('ingresar', a), undefined); assert.equal(maximo('asignar', a), 4); assert.equal(maximo('devolver', a, tiene), 1);
 const datos = { cantidad: '1', documento: '42', dependencia: '3' };
 assert.equal(revisar('ingresar', a, { ...datos, dependencia: '' }), null);
 assert.equal(revisar('asignar', a, datos), null); assert.equal(revisar('devolver', a, datos, tiene), null);
 for (const cantidad of ['', '0', '-1', '1.5', 'x']) assert.match(revisar('ingresar', a, { ...datos, cantidad }), /entero/);
 assert.match(revisar('asignar', a, { ...datos, cantidad: '5' }), /4 disponibles/);
 assert.match(revisar('asignar', a, { ...datos, dependencia: '' }), /recibe/);
 assert.match(revisar('devolver', a, { ...datos, cantidad: '2' }, tiene), /hasta 1/);
 assert.match(revisar('devolver', a, datos, { ...tiene, cantidadLibre: 0 }), /móviles/);
 assert.match(revisar('ingresar', a, { ...datos, documento: '' }), /documento/);
 assert.equal(disponibleFinal('asignar', a, 3), 1); assert.equal(disponibleFinal('devolver', a, 1), 5); assert.equal(disponibleFinal('ingresar', a, 2), 6);
});

test('historial: textos, signos y límites del día', () => {
  const historial = load('src/features/accesorios/historialAccesoriosService.ts', { '../../services/apiClient': { apiClient: {} }, '../../services/apiResponse': load('src/services/apiResponse.ts') });
  assert.equal(historial.nombreOperacion({ codigoTipo: '09', tipoMovimiento: 'Descargo' }), 'Devolución al centro');
  assert.equal(historial.nombreOperacion({ codigoTipo: '99', tipoMovimiento: 'Otro' }), 'Otro');
  assert.deepEqual(['12', '03', '24', '99'].map(codigoTipo => historial.cambioDisponible({ codigoTipo, cantidad: 3 })), ['+3', '−3', '3', '3']);
  assert.deepEqual({ ...historial.limitesDelDia('', '') }, {});
  const { fechaDesde, fechaHasta } = historial.limitesDelDia('2026-12-28', '2026-12-28');
  assert.equal(new Date(fechaHasta) - new Date(fechaDesde), 86399999);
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

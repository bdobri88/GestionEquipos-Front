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
const rules = load('src/features/recibos/reciboRules.ts');
const valid = { idTipoRecibo: 1, numeroExterno: null, idDependenciaOrigen: 1, idDependenciaDestino: 2, idEfectivoEntrega: null, equiposIds: [101, 102] };

test('estados editables y bloqueo de completado o desconocido', () => {
  assert.equal(rules.puedeEditarRecibo('Pendiente'), true);
  assert.equal(rules.puedeEditarRecibo('EnProceso'), true);
  assert.equal(rules.puedeEditarRecibo('Completado'), false);
  assert.equal(rules.puedeEditarRecibo('Desconocido'), false);
});
test('alta válida con efectivos y número externo opcionales', () => {
  assert.equal(rules.validarRecibo(valid), null);
  assert.equal(rules.validarRecibo({ ...valid, idEfectivoEntrega: 4, numeroExterno: 'MAN-001' }), null);
});
for (const [name, patch] of [
  ['sin equipos', { equiposIds: [] }], ['equipos duplicados', { equiposIds: [1, 1] }],
  ['origen igual a destino', { idDependenciaDestino: 1 }], ['tipo inválido', { idTipoRecibo: 0 }],
  ['ID fraccionario', { equiposIds: [1.5] }], ['efectivo inválido', { idEfectivoEntrega: -1 }],
  ['número externo extenso', { numeroExterno: 'X'.repeat(51) }],
]) test('rechaza ' + name, () => assert.ok(rules.validarRecibo({ ...valid, ...patch })));

function serviceFixture(responder) {
  const calls = [];
  let response = { success: true, data: 17 };
  const apiClient = Object.fromEntries(['get', 'post', 'put', 'delete'].map(method => [method, async (...args) => { calls.push([method, ...args]); return { data: responder ? responder(method, ...args) : response }; }]));
  const { unwrapResponse } = load('src/services/apiResponse.ts');
  const { recibosService } = load('src/features/recibos/services/recibosService.ts', {
    '../../../services/apiClient': { apiClient }, '../../../services/apiResponse': { unwrapResponse },
    '../../../config/api.config': { API_CONFIG: { ENDPOINTS: { RECIBOS: { BASE: '/recibos' }, EQUIPOS: { BY_ID: id => '/equipos/' + id } } } },
  });
  return { service: recibosService, calls, setResponse: value => { response = value; } };
}
test('contratos HTTP de creación, consulta, líneas y estados', async () => {
  const { service, calls, setResponse } = serviceFixture();
  assert.equal(await service.create(valid), 17);
  assert.equal('numeroSistema' in calls[0][2], false);
  setResponse({ success: true, data: [{ idTipoRecibo: 1, codigo: '03' }, { idTipoRecibo: 7, codigo: '07' }, { idTipoRecibo: 8, codigo: '08' }] });
  assert.deepEqual((await service.tipos()).map(t => t.codigo), ['03']); // 07 y 08 sin transiciones: se ocultan
  await service.get(17); await service.addEquipo(17, 101);
  await service.removeEquipo(17, 101); await service.enProceso(17, 4); await service.completar(17, 8);
  assert.deepEqual(JSON.parse(JSON.stringify(calls)), [
    ['post', '/recibos', valid], ['get', '/recibos/tipos'], ['get', '/recibos/17'],
    ['post', '/recibos/17/equipos', { idEquipo: 101 }], ['delete', '/recibos/17/equipos/101'],
    ['post', '/recibos/17/en-proceso', { idEfectivoEntrega: 4 }], ['post', '/recibos/17/completar', { idEfectivoRecibe: 8, estadosDestino: [] }],
  ]);
});
test('consulta marca, modelo y movimiento desde el recibo sin pedir cada equipo', async () => {
  const { service, calls, setResponse } = serviceFixture();
  const recibo = { idRecibo: 17, equipos: [{
    idEquipo: 101, serie: 'ABC123', alias: 'Handy 1', marca: 'Motorola', modelo: 'APX',
    idMovimiento: 55, codigoMovimiento: '03', descripcionMovimiento: 'Cargo permanente',
    fechaMovimiento: '2026-09-26T12:00:00',
  }] };
  setResponse({ success: true, data: recibo });
  assert.deepEqual(await service.get(17), recibo);
  assert.deepEqual(calls, [['get', '/recibos/17']]);
});

test('propaga rechazos de la API sin tratar la operación como exitosa', async () => {
  const { service, setResponse } = serviceFixture();
  setResponse({ success: false, message: 'El recibo ya está completado.' });
  await assert.rejects(service.addEquipo(17, 101), /ya está completado/);
  await assert.rejects(service.completar(17, 8), /ya está completado/);
});

test('no envía transiciones sin un efectivo válido', async () => {
  const { service, calls } = serviceFixture();
  for (const value of [undefined, null, 0, -1, 1.5]) {
    await assert.rejects(service.enProceso(17, value));
    await assert.rejects(service.completar(17, value));
  }
  assert.equal(calls.length, 0);
});

 test('completa el ID lógico y los datos faltantes desde equipo sin reemplazar los del recibo', async () => {
 const { service, calls } = serviceFixture((method, url) => ({ success: true, data: url === '/recibos/17'
 ? { equipos: [{ idEquipo: 101, marca: 'Marca del recibo', modelo: null }] }
 : { idEquipo: 101, identiLogico: 9876, marcaModelo: 'Marca actual', modelo: 'APX' } }));
 const result = await service.getParaMostrar(17);
 assert.equal(result.equipos[0].identiLogico, 9876);
 assert.equal(result.equipos[0].marca, 'Marca del recibo');
 assert.equal(result.equipos[0].modelo, 'APX');
 assert.equal(calls.length, 2);
 });
 test('no consulta equipos cuando el recibo incluye los datos, incluso ID lógico nulo', async () => {
 const { service, calls, setResponse } = serviceFixture();
 setResponse({ success: true, data: { equipos: [{ idEquipo: 101, identiLogico: null, marca: 'Motorola', modelo: 'APX' }] } });
 const result = await service.getParaMostrar(17);
 assert.equal(result.equipos[0].identiLogico, null);
 assert.equal(calls.length, 1);
 });
 test('conserva el recibo e informa si falla la consulta complementaria', async () => {
 const { service } = serviceFixture((method, url) => {
 if (url !== '/recibos/17') throw new Error('Sin conexión');
 return { success: true, data: { equipos: [{ idEquipo: 101, serie: 'ABC' }] } };
 });
 const result = await service.getParaMostrar(17);
 assert.equal(result.equipos[0].serie, 'ABC');
 assert.equal(result.equipos[0].identiLogico, undefined);
 assert.equal(result.equipos[0].datosNoDisponibles, true);
 });

test('recibos temporales (02 y 04) exigen evento; el evento sin fechas exige período', () => {
  assert.equal(rules.esTipoTemporal('02'), true);
  assert.equal(rules.esTipoTemporal('04'), true);
  assert.equal(rules.esTipoTemporal('03'), false);
  assert.equal(rules.validarRecibo({ ...valid, idEvento: 5, vigenciaDesde: '2026-12-10', vigenciaHasta: '2026-12-01' }), 'El fin de la vigencia no puede ser anterior al inicio.');
  assert.equal(rules.validarRecibo({ ...valid, idEvento: 5, vigenciaDesde: '2026-12-01', vigenciaHasta: '2026-12-10' }), null);
});

test('propone como origen a la dependencia que tiene todos los equipos', () => {
  const deps = [{ idDependencia: 1, nombre: 'Centro', activo: true }, { idDependencia: 2, nombre: 'Primera', activo: true },
    { idDependencia: 3, nombre: 'Repetida', activo: true }, { idDependencia: 4, nombre: 'Repetida', activo: true }, { idDependencia: 5, nombre: 'Cerrada', activo: false }];
  const equipo = (cargo, custodia) => ({ cargo, custodia });
  assert.equal(rules.origenSugerido([equipo('Primera', 'Centro'), equipo('Centro', 'Centro')], deps), '1');
  assert.equal(rules.origenSugerido([equipo('Primera', null)], deps), '2');
  assert.equal(rules.origenSugerido([equipo('Primera', 'Primera'), equipo('Centro', 'Centro')], deps), '');
  assert.equal(rules.origenSugerido([equipo('Primera', 'Primera'), equipo(null, null)], deps), '');
  assert.equal(rules.origenSugerido([equipo('Repetida', 'Repetida')], deps), '');
  assert.equal(rules.origenSugerido([equipo('Cerrada', 'Cerrada')], deps), '');
  assert.equal(rules.origenSugerido([], deps), '');
});

test('el panel clasifica los estados por descripción, incluidos los nuevos 17 a 20', () => {
  const { grupoDeEstado } = load('src/features/dashboard/estadosEquipo.ts');
  const casos = { 'OPERATIVO': 'operativo', 'Operativo': 'operativo', 'QRT PARA REPARAR EN CDMDP': 'reparacion', 'QRT PARA REPARAR EN TECNICA': 'reparacion', 'QRT PARA REPARAR EN RADIOMOVIL': 'reparacion',
    'QRT PARA REPARAR EN LABORATORIO LP': 'laboratorio', 'QRT DE TECNICA MDP': 'reparacion', 'QRT DE TECNICA': 'reparacion', 'REPARADO DE TECNICA': 'reparacion', 'REPARADO DE RADIOMOVIL': 'reparacion', 'QRT PARA BAJA': 'baja',
    'BAJA REZAGO': 'baja', 'DISPONIBLE': 'otro', 'SUMARIO': 'otro' };
  for (const [estado, grupo] of Object.entries(casos)) assert.equal(grupoDeEstado(estado), grupo, estado);
  assert.equal(grupoDeEstado(null), 'otro');
});
test('el origen sugerido no es la dependencia que recibe', () => {
  const deps = [{ idDependencia: 1, nombre: 'Centro', activo: true }, { idDependencia: 2, nombre: 'Primera', activo: true }];
  const enTecnica = [{ custodia: 'Centro', cargo: 'Primera' }];
  assert.equal(rules.origenSugerido(enTecnica, deps), '1');
  assert.equal(rules.origenSugerido(enTecnica, deps, '1'), '2');
  assert.equal(rules.origenSugerido([{ custodia: 'Centro', cargo: 'Centro' }], deps, '1'), '');
});
test('explica por qué no hay recibo para los equipos elegidos', () => {
  const e = (idEquipo, estado, tipos) => ({ idEquipo, serie: 'S' + idEquipo, estado, tipos });
  assert.match(rules.motivoSinTipos([e(1, 'NO APLICA', [])]), /S1 \(NO APLICA\)/);
  assert.match(rules.motivoSinTipos([e(1, 'OPERATIVO', ['05']), e(2, 'DISPONIBLE', ['03'])]), /OPERATIVO, DISPONIBLE/);
});
test('pide los tipos disponibles para los equipos elegidos', async () => {
  const { service, calls } = serviceFixture();
  await service.tiposDisponibles([101, 102]);
  assert.deepEqual(JSON.parse(JSON.stringify(calls)), [['post', '/recibos/tipos-disponibles', { equiposIds: [101, 102] }]]);
});

test('transferencia entre centros: accesorios, permisos y contenido', async () => {
  assert.equal(rules.validarRecibo({ ...valid, equiposIds: [], accesorios: [{ idAccesorio: 1, cantidad: 2 }] }), null);
  assert.match(rules.validarRecibo({ ...valid, equiposIds: [], accesorios: [] }), /al menos un equipo/);
  const permisos = r => ({ ...rules.permisosRecibo(r) });
  assert.deepEqual(permisos({ estado: 'EnProceso' }), { modificar: true, completar: true }); // API anterior
  assert.deepEqual(permisos({ estado: 'EnProceso', puedeModificar: true, puedeCompletar: false }), { modificar: true, completar: false });
  assert.deepEqual(permisos({ estado: 'EnProceso', puedeModificar: false, puedeCompletar: true }), { modificar: false, completar: true });
  assert.deepEqual(permisos({ estado: 'Completado', puedeModificar: true, puedeCompletar: true }), { modificar: false, completar: false });
  assert.equal(rules.contenidoRecibo(1), '1 equipo'); assert.equal(rules.contenidoRecibo(0), '0 equipos');
  assert.equal(rules.contenidoRecibo(0, 1), '1 accesorio'); assert.equal(rules.contenidoRecibo(2, 5), '2 equipos y 5 accesorios');
  const { service, calls } = serviceFixture();
  await service.cambiarAccesorio(17, 3, 4);
  assert.deepEqual(JSON.parse(JSON.stringify(calls)), [['put', '/recibos/17/accesorios/3', { cantidad: 4 }]]);
});

test('un recibo anulado no se edita y se distingue de los demás', () => {
  assert.equal(rules.puedeEditarRecibo('Anulado'), false);
  assert.equal(rules.estadosRecibo.Anulado, 'Anulado');
  assert.equal(new Set(['Pendiente', 'Completado', 'Anulado'].map(rules.claseEstadoRecibo)).size, 3);
});

test('el estado de Asset distingue pendiente, en parte y cargado', () => {
  assert.equal(rules.textoAsset(0, 4), 'Pendiente');
  assert.equal(rules.textoAsset(3, 4), 'Cargado en parte (3 de 4)');
  assert.equal(rules.textoAsset(4, 4), 'Cargado');
  assert.notEqual(rules.claseAsset(3, 4), rules.claseAsset(4, 4));
});

test('el número de Asset lleva solo dígitos', () => {
  for (const malo of ['', '0', '-1', '1.5', '1e5', 'A12', '12-3', '9007199254740992']) assert.equal(rules.numeroAssetValido(malo), false, malo);
  for (const bueno of ['1', '9007199254740991']) assert.equal(rules.numeroAssetValido(bueno), true, bueno);
});

test('el recibo dice si el equipo se instala, dónde, y avisa si no coincide con su tipo', () => {
  assert.equal(rules.textoInstalacion({ instalacion: 'MOVIL', ro: 100, vehiculo: 'Ford Ranger' }), 'En un móvil · RO 100 · Ford Ranger');
  assert.equal(rules.textoInstalacion({ instalacion: 'MOVIL', ro: null, vehiculo: null }), 'En un móvil');
  assert.equal(rules.textoInstalacion({ instalacion: 'NO' }), 'No se instala');
  assert.equal(rules.textoInstalacion({}), '');
  assert.match(rules.avisoInstalacion('Móvil', 'FIJA'), /fuente de alimentación/);
  assert.match(rules.avisoInstalacion('Fija', 'MOVIL'), /equipo fijo/);
  for (const [tipo, donde] of [['Móvil', 'MOVIL'], ['Fija', 'FIJA'], ['Móvil', 'NO'], [null, 'FIJA']]) assert.equal(rules.avisoInstalacion(tipo, donde), null);
  assert.equal(rules.esInstalable({ tipoInstalacion: 'Portatil' }), false);
  assert.equal(rules.esInstalable({ tipoInstalacion: null }), true);
  assert.equal(rules.nombreAccesorio({ tipo: 'ANTENA', marca: null, modelo: 'X' }), 'ANTENA X');
});

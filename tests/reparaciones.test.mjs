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
const apiClient = Object.fromEntries(['get', 'post', 'put'].map(m => [m, async (...args) => { calls.push([m, ...args]); return { data: { success: true, data: 7 } }; }]));
const { reparacionesService, diasEnTaller, textoDias, situacionFicha, repuestosParaEnviar } = load('src/features/reparaciones/reparacionesService.ts', {
  '../../services/apiClient': { apiClient }, '../../services/apiResponse': load('src/services/apiResponse.ts'),
});
const datos = { fallaInformada: 'a', diagnostico: '', trabajoRealizado: '', idTecnico: null, repuestos: [] };

test('reparaciones: guardar no cierra la ficha salvo que se indique el resultado', async () => {
  assert.equal(await reparacionesService.abrir(3, 'No enciende', null), 7);
  await reparacionesService.guardar(7, datos);
  await reparacionesService.guardar(7, datos, 'REPARADO');
  await reparacionesService.reabrir(7);
  assert.deepEqual(calls, [['post', '/reparaciones', { idEquipo: 3, fallaInformada: 'No enciende', idTecnico: null }], ['put', '/reparaciones/7', datos],
    ['put', '/reparaciones/7', { ...datos, resultado: 'REPARADO' }], ['post', '/reparaciones/7/reapertura']]);
});
test('reparaciones: días en el área', () => {
  const ahora = new Date('2026-12-28T12:00:00Z');
  assert.deepEqual([null, '2026-12-28T10:00:00Z', '2026-12-27T10:00:00Z', '2026-12-01T10:00:00Z'].map(d => textoDias(diasEnTaller(d, ahora))), ['Sin fecha', 'Hoy', '1 día', '27 días']);
});
test('reparaciones: una ficha de otra área queda por cerrar', () => {
  const equipo = { idReparacion: 1, codigoIngreso: '05', codigoIngresoFicha: '05' };
  assert.equal(situacionFicha(equipo), 'abierta');
  assert.equal(situacionFicha({ ...equipo, codigoIngreso: '06' }), 'por-cerrar');
  assert.equal(situacionFicha({ ...equipo, codigoIngreso: null }), 'por-cerrar');
  assert.equal(situacionFicha({ ...equipo, idReparacion: null }), 'sin-ficha');
});
test('reparaciones: la bandeja separa lo que falta recibir, lo que espera ficha y lo terminado', () => {
  const equipo = { idReparacion: null, codigoIngreso: '05', codigoIngresoFicha: null, conIngreso: true, recepcion: null, idReparacionCerrada: null };
  assert.equal(situacionFicha(equipo), 'por-recibir');
  assert.equal(situacionFicha({ ...equipo, conIngreso: false }), 'sin-ficha');
  assert.equal(situacionFicha({ ...equipo, recepcion: { fecha: '2026-12-29', recibidoPor: 'A' } }), 'sin-ficha');
  assert.equal(situacionFicha({ ...equipo, idReparacionCerrada: 4 }), 'terminada');
});
test('reparaciones: repuestos vacíos se ignoran y los incompletos se avisan', () => {
  assert.deepEqual(repuestosParaEnviar([{ descripcion: ' Batería ', cantidad: '2' }, { descripcion: '', cantidad: '1' }]), [{ descripcion: 'Batería', cantidad: 2 }]);
  assert.throws(() => repuestosParaEnviar([{ descripcion: '', cantidad: '3' }]), /qué repuesto/);
  assert.throws(() => repuestosParaEnviar([{ descripcion: 'Cable', cantidad: '1.5' }]), /cantidad válida/);
});

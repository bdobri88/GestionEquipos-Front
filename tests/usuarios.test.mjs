import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

function cargar(archivo, require) {
  const exports = {};
  const source = fs.readFileSync(new URL(archivo, import.meta.url), 'utf8');
  vm.runInNewContext(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, { exports, require });
  return exports;
}
const permisos = cargar('../src/permisos.ts');
const exports = cargar('../src/features/usuarios/usuarioAlcance.ts', () => permisos);
const { opcionesAlcance, alcanceInicial, datosAlcance, textoAlcance, valorAlcance } = exports;
const plano = valor => JSON.parse(JSON.stringify(valor));
const valores = opciones => plano(opciones).map(o => o.value);

const uno = { idDependencia: 1, nombre: 'Centro de despacho', esCentroDespacho: true, activo: true };
const dos = { idDependencia: 2, nombre: 'Centro Dos', esCentroDespacho: true, activo: true };
const comun = { idDependencia: 3, nombre: 'Comisaría', esCentroDespacho: false, activo: true };
const veTodo = { idUsuario: 1, idCentro: null, centro: null, veTodosLosCentros: true };
const delUno = { idUsuario: 2, idCentro: 1, centro: 'Centro de despacho', veTodosLosCentros: false };
const sinCentro = { idUsuario: 3, idCentro: null, centro: null, veTodosLosCentros: false };

test('quien ve todos puede asignar cualquier centro activo o todos', () => {
  assert.deepEqual(valores(opcionesAlcance([uno, dos, comun], veTodo, null)), ['1', '2', 'todos']);
  assert.deepEqual(valores(opcionesAlcance([uno, { ...dos, activo: false }], veTodo, null)), ['1', 'todos']);
});

test('quien está limitado sólo puede asignar su centro', () => {
  assert.deepEqual(valores(opcionesAlcance([uno, dos], delUno, null)), ['1']);
});

test('un usuario conserva su centro aunque esté dado de baja', () => {
  const delDos = { ...delUno, idCentro: 2, centro: 'Centro Dos' };
  assert.deepEqual(plano(opcionesAlcance([uno, { ...dos, activo: false }], veTodo, delDos))[0], { value: '2', label: 'Centro Dos' });
});

test('con la API anterior no se ofrece ni se envía el alcance', () => {
  const viejo = { idUsuario: 1 };
  assert.deepEqual(valores(opcionesAlcance([{ idDependencia: 1, nombre: 'Centro de despacho', activo: true }], viejo, null)), []);
  assert.equal(alcanceInicial([], null), '');
  assert.deepEqual(plano(datosAlcance('', viejo)), {});
});

test('en un alta el centro viene elegido si hay uno solo; ver todos nunca', () => {
  assert.equal(alcanceInicial(opcionesAlcance([uno], veTodo, null), null), '1');
  assert.equal(alcanceInicial(opcionesAlcance([uno, dos], veTodo, null), null), '');
});

test('se envía una sola opción, y sólo si cambió', () => {
  assert.deepEqual(plano(datosAlcance('2', delUno)), { idCentro: 2 });
  assert.deepEqual(plano(datosAlcance('todos', delUno)), { veTodosLosCentros: true });
  assert.deepEqual(plano(datosAlcance('1', veTodo)), { idCentro: 1 });
  assert.deepEqual(plano(datosAlcance('1', delUno)), {});
  assert.deepEqual(plano(datosAlcance('todos', veTodo)), {});
  assert.deepEqual(plano(datosAlcance('1', null)), { idCentro: 1 });
});

test('el alcance se muestra en palabras', () => {
  assert.equal(textoAlcance(veTodo), 'Todos los centros');
  assert.equal(textoAlcance(delUno), 'Centro de despacho');
  assert.match(textoAlcance(sinCentro), /falta asignarle/);
  assert.equal(valorAlcance(sinCentro), '');
});

test('con el rol Patrimonial o Técnico se elige un centro, nunca todos', () => {
  assert.deepEqual(valores(opcionesAlcance([uno, dos], veTodo, veTodo, 'Tecnico')), ['1', '2']);
  assert.deepEqual(valores(opcionesAlcance([uno, dos], veTodo, null, 'Patrimonial')), ['1', '2']);
  assert.deepEqual(valores(opcionesAlcance([uno, dos], veTodo, veTodo, 'Patrimonial')), ['1', '2']);
  assert.equal(exports.alcanceParaRol('todos', opcionesAlcance([uno, dos], veTodo, veTodo, 'Patrimonial')), '');
  assert.equal(exports.alcanceParaRol('todos', opcionesAlcance([uno], veTodo, veTodo, 'Patrimonial')), '1');
  assert.equal(exports.alcanceParaRol('2', opcionesAlcance([uno, dos], veTodo, delUno, 'Admin')), '2');
});

test('un usuario de un taller ve lo que está en reparación ahí', () => {
  const delTaller = { idUsuario: 4, idCentro: null, centro: null, veTodosLosCentros: false, codigoTaller: '06', taller: 'Radiomóvil' };
  assert.equal(textoAlcance(delTaller), 'Los que están en reparación en Radiomóvil');
  assert.deepEqual(plano(datosAlcance('1', delTaller)), { idCentro: 1 });
});

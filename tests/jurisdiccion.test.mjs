import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const exports = {};
const source = fs.readFileSync(new URL('../src/features/dependencias/jurisdiccion.ts', import.meta.url), 'utf8');
vm.runInNewContext(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, { exports });
const { esEntrega, otroCentro } = exports;
const delDos = { idDependencia: 4, nombre: 'Comisaría', idCentro: 2, centro: 'Centro Dos' };

test('avisa sólo si algo de lo que se entrega es de otro centro', () => {
  assert.equal(otroCentro(delDos, [1]), 'Centro Dos');
  assert.equal(otroCentro(delDos, [2, 1]), 'Centro Dos');
  assert.equal(otroCentro(delDos, [2]), null);
});
test('no avisa si es un centro, si no tiene uno asignado o si la API no lo informa', () => {
  assert.equal(otroCentro({ ...delDos, esCentroDespacho: true }, [1]), null);
  assert.equal(otroCentro({ ...delDos, idCentro: null }, [1]), null);
  assert.equal(otroCentro(delDos, [undefined]), null);
  assert.equal(otroCentro(undefined, [1]), null);
});
test('alcanza a los cargos, no a devoluciones ni reparaciones', () => {
  assert.deepEqual(['03', '04', '05', '06', '09', '31', '32', undefined].filter(c => esEntrega(c)), ['03', '04']);
});

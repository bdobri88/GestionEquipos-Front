import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import ts from 'typescript';

const { outputText } = ts.transpileModule(readFileSync('src/features/movimientos/movimientosService.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
const module = { exports: {} };
new Function('module', 'exports', 'require', outputText)(module, module.exports, () => ({}));
const { cambioDeEstado } = module.exports;

test('movimientos: cambio de estado del equipo', () => {
  assert.equal(cambioDeEstado({ estadoOrigen: 'OPERATIVO', estadoDestino: 'SUMARIO' }), 'OPERATIVO → SUMARIO');
  assert.equal(cambioDeEstado({ estadoOrigen: 'OPERATIVO', estadoDestino: 'OPERATIVO' }), 'Sigue en OPERATIVO');
  assert.equal(cambioDeEstado({ estadoOrigen: null, estadoDestino: 'OPERATIVO' }), 'Sin registrar → OPERATIVO');
  assert.equal(cambioDeEstado({ estadoOrigen: null, estadoDestino: null }), null);
});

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
const apiClient = Object.fromEntries(['get', 'put'].map(m => [m, async (...args) => { calls.push([m, ...args]); return { data: { success: true, data: [] } }; }]));
const { responsablesService, periodo } = load('src/features/responsables/responsablesService.ts', {
  '../../services/apiClient': { apiClient }, '../../services/apiResponse': load('src/services/apiResponse.ts'),
});

test('responsables: asignar, quitar y consultar', async () => {
  await responsablesService.cambiar(3, 8, ' Entrega ');
  await responsablesService.cambiar(3, null);
  await responsablesService.list({ idEfectivo: 8 });
  assert.deepEqual(calls, [['put', '/responsables/equipo/3', { idEfectivo: 8, observaciones: 'Entrega' }],
    ['put', '/responsables/equipo/3', { idEfectivo: null, observaciones: null }], ['get', '/responsables', { params: { idEfectivo: 8 } }]]);
});
test('responsables: período vigente y cerrado', () => {
  const desde = '2026-12-01T12:00:00Z';
  assert.match(periodo({ desde, hasta: null }), /^Desde el 1\/12\/2026$/);
  assert.match(periodo({ desde, hasta: '2026-12-05T12:00:00Z' }), /^1\/12\/2026 al 5\/12\/2026$/);
});

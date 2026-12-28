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
const { talleresService, situacionTaller } = load('src/features/talleres/talleresService.ts', {
  '../../services/apiClient': { apiClient }, '../../services/apiResponse': load('src/services/apiResponse.ts'),
});

test('talleres: consulta, cambia y deja sin indicar', async () => {
  await talleresService.list();
  await talleresService.cambiar('06', 40);
  await talleresService.cambiar('06', null);
  assert.deepEqual(calls, [['get', '/talleres'], ['put', '/talleres/06', { idDependencia: 40 }], ['put', '/talleres/06', { idDependencia: null }]]);
});
test('talleres: explica a dónde van los equipos', () => {
  const taller = { codigoIngreso: '06', nombre: 'Radiomóvil', recibo: null, idDependencia: 40, dependencia: 'RADIOMOVIL', dependenciaActiva: true };
  assert.match(situacionTaller(taller), /siempre a RADIOMOVIL/);
  assert.match(situacionTaller({ ...taller, dependenciaActiva: false }), /dada de baja: el destino se elige/);
  assert.match(situacionTaller({ ...taller, idDependencia: null, dependencia: null, dependenciaActiva: false }), /Sin indicar/);
});

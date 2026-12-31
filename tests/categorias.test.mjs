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
let respuesta = [];
const apiClient = { get: async () => ({ data: { success: true, data: respuesta } }) };
const catalogo = load('src/services/catalogService.ts', { './apiClient': { apiClient } });
const { categoriasDeModelos } = load('src/features/categoriasBien/categoriasBienService.ts', { '../../services/catalogService': catalogo });
const { equiposService } = load('src/features/equipos/services/equiposService.ts', {
  '../../../services/apiClient': { apiClient }, '../../../services/apiResponse': load('src/services/apiResponse.ts'),
  '../../../services/listadoPagina': {}, '../../../services/catalogService': catalogo, '../../../config/api.config': { API_CONFIG: { ENDPOINTS: { EQUIPOS: { BASE: '/equipos' } } } },
});
const { textoAlias, textoIdLogico } = load('src/features/recibos/reciboRules.ts');

test('categorías: sin categorías en la API o con una sola no hay nada que elegir', () => {
  assert.deepEqual(categoriasDeModelos([{}, {}]), []);
  assert.equal(categoriasDeModelos([{ idCategoria: 1, categoria: 'Radios' }, { idCategoria: 1, categoria: 'Radios' }]).length, 1);
  assert.deepEqual(categoriasDeModelos([{ idCategoria: 1, categoria: 'Radios' }, { idCategoria: 2, categoria: 'Computadoras' }]).map(c => c.value), ['2', '1']);
});
test('categorías: una serie repetida entre categorías se avisa', async () => {
  respuesta = [{ serie: 'A1', categoria: 'Radios' }];
  assert.equal((await equiposService.findBySerie(' A1 ')).categoria, 'Radios');
  respuesta = [...respuesta, { serie: 'A1', categoria: 'Computadoras' }];
  await assert.rejects(equiposService.findBySerie('A1'), /2 categorías \(Radios, Computadoras\)/);
  respuesta = [];
  assert.equal(await equiposService.findBySerie('A1'), null);
});
test('categorías: en el recibo, sólo a las radios les falta el alias', () => {
  assert.deepEqual([textoAlias({}), textoIdLogico({}), textoAlias({ usaDatosRadio: false }), textoIdLogico({ usaDatosRadio: false }), textoIdLogico({ identiLogico: 7 })], ['Sin alias', 'Sin asignar', '—', '—', 7]);
});

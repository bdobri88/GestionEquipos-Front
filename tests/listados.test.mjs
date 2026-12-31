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
const pedidos = [];
let respuesta = { items: [], totalCount: 0 };
const apiClient = { get: async (url, { params } = {}) => { pedidos.push(params ? `${url}?${params instanceof URLSearchParams ? params : new URLSearchParams(params)}` : url); return { data: { success: true, data: respuesta } }; } };
const listado = load('src/services/listadoPagina.ts', { './apiClient': { apiClient }, './apiResponse': load('src/services/apiResponse.ts') });
const { conCantidad } = load('src/services/filtrosListado.ts');
const estados = load('src/features/dashboard/estadosEquipo.ts');
const { idsDeEstado } = load('src/features/equipos/filtroEstado.ts', { '../dashboard/estadosEquipo': estados });
const consulta = { buscar: ' motorola  la plata ', situacion: 'activos', orden: undefined, descendente: false, pageNumber: 2, pageSize: 50, filtros: {} };

test('la página viaja sin vacíos y con las listas repetidas', async () => {
  await listado.pedirPagina('/equipos', listado.parametrosPagina(consulta, { idModelo: undefined, idCentro: '', idsEstado: [3, 5] }));
  await listado.pedirPagina('/equipos', listado.parametrosPagina({ ...consulta, buscar: '', orden: 'serie', descendente: true, pageNumber: 1 }));
  assert.deepEqual(pedidos.splice(0), [
    '/equipos/pagina?buscar=motorola++la+plata&situacion=activos&pageNumber=2&pageSize=50&idsEstado=3&idsEstado=5',
    '/equipos/pagina?situacion=activos&orden=serie&descendente=true&pageNumber=1&pageSize=50',
  ]);
  respuesta = [];
  await assert.rejects(listado.pedirPagina('/equipos', listado.parametrosPagina(consulta)), /listado inválido/);
});

test('para imprimir se piden todas las páginas, con un tope', async () => {
  const filas = Array.from({ length: 1203 }, (_, i) => i), pedidas = [];
  const pagina = async c => { pedidas.push(c.pageNumber); return { items: filas.slice((c.pageNumber - 1) * c.pageSize, c.pageNumber * c.pageSize), totalCount: filas.length }; };
  assert.deepEqual(await listado.pedirTodas(pagina, consulta), filas);
  assert.deepEqual(pedidas, [1, 2, 3]);
  await assert.rejects(listado.pedirTodas(async () => ({ items: [1], totalCount: 10001 }), consulta), /10001 registros/);
  // Si mientras tanto dieron de baja algunos, no queda pidiendo para siempre.
  assert.deepEqual(await listado.pedirTodas(async c => ({ items: c.pageNumber === 1 ? [1] : [], totalCount: 2 }), consulta), [1]);
});

test('los filtros muestran sólo lo que se usa, con la cantidad', () => {
  const opciones = [{ value: '1', label: 'Uno' }, { value: '2', label: 'Dos' }, { value: 'Oficial', label: 'Oficial' }];
  assert.deepEqual(conCantidad(opciones, [{ id: 2, nombre: 'Dos', activos: 1, total: 3 }, { id: null, nombre: 'Oficial', activos: 4, total: 4 }, { id: null, nombre: null, activos: 1, total: 1 }]),
    [{ value: '2', label: 'Dos · 3' }, { value: 'Oficial', label: 'Oficial · 4' }]);
  assert.deepEqual(conCantidad(opciones), []);
});

test('el grupo de estados se traduce a los estados que lo forman', () => {
  const lista = [{ id: 1, nombre: 'OPERATIVO', activos: 5 }, { id: 2, nombre: 'QRT PARA REPARAR EN TECNICA', activos: 2 }, { id: 3, nombre: 'REPARADO EN TÉCNICA', activos: 1 }, { id: 4, nombre: null, activos: 1 }];
  assert.deepEqual(idsDeEstado(lista, 'reparacion'), [2, 3]);
  assert.deepEqual(idsDeEstado(lista, 'reparacion', '3'), [3]);
  assert.deepEqual(idsDeEstado(lista, 'reparacion', '1'), []);
  assert.deepEqual(estados.contarPorGrupo(lista), { operativo: 5, reparacion: 3, laboratorio: 0, baja: 0, otro: 1 });
});

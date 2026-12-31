import { apiClient } from './apiClient';
import { unwrapResponse } from './apiResponse';

/** Lo que pide un listado que se resuelve en el servidor. */
export interface ConsultaPagina {
  buscar: string;
  situacion: string;
  orden?: string;
  descendente: boolean;
  pageNumber: number;
  pageSize: number;
  /** Los filtros elegidos, por nombre. */
  filtros: Record<string, string>;
}
export interface Pagina<T> { items: T[]; totalCount: number }

/** Una opción de un filtro o una barra de un gráfico, con cuántos hay. */
export interface Cantidad { id: number | null; nombre: string | null; activos: number; total: number }

/** Los vacíos no viajan. Las listas van repitiendo el parámetro, como las lee la API. */
export function parametrosPagina(consulta: ConsultaPagina, filtros: Record<string, unknown> = {}): URLSearchParams {
  const { buscar, situacion, orden, descendente, pageNumber, pageSize } = consulta;
  const params = new URLSearchParams();
  const todos = { buscar: buscar.trim(), situacion, orden, descendente: orden && descendente ? true : undefined, pageNumber, pageSize, ...filtros };
  for (const [nombre, valor] of Object.entries(todos)) {
    for (const v of Array.isArray(valor) ? valor : [valor]) if (v !== undefined && v !== null && v !== '') params.append(nombre, String(v));
  }
  return params;
}

export async function pedirPagina<T>(endpoint: string, params: URLSearchParams): Promise<Pagina<T>> {
  const pagina = unwrapResponse<Pagina<T>>((await apiClient.get(`${endpoint}/pagina`, { params })).data);
  if (!pagina || !Array.isArray(pagina.items) || !Number.isInteger(pagina.totalCount)) throw new Error('La API devolvió un listado inválido.');
  return pagina;
}

/** Tope para imprimir: más que esto no es un listado que se pueda usar en papel. */
export const MAXIMO_IMPRESION = 10000;
const POR_PEDIDO = 500;

/** Todas las filas de la consulta, de a partes. */
export async function pedirTodas<T>(pagina: (consulta: ConsultaPagina) => Promise<Pagina<T>>, consulta: ConsultaPagina): Promise<T[]> {
  const filas: T[] = [];
  for (let pageNumber = 1; ; pageNumber++) {
    const { items, totalCount } = await pagina({ ...consulta, pageNumber, pageSize: POR_PEDIDO });
    if (totalCount > MAXIMO_IMPRESION) throw new Error(`Son ${totalCount} registros. Usá los filtros para imprimir hasta ${MAXIMO_IMPRESION}.`);
    filas.push(...items);
    if (!items.length || filas.length >= totalCount) return filas;
  }
}

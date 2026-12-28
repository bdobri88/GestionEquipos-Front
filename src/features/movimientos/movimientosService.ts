import { apiClient } from '../../services/apiClient';
import { unwrapResponse } from '../../services/apiResponse';
export interface Movimiento {
 idMovimiento: number; fecha: string | null; codigoTipo: string; tipoMovimiento: string;
 observaciones: string | null; idRecibo: number | null; numeroRecibo: string | null;
 idEquipo: number | null; serie: string | null; alias: string | null; marca: string | null; modelo: string | null;
 /** null en los movimientos anteriores al registro de estados. */
 estadoOrigen?: string | null; estadoDestino?: string | null; estadoRetorno?: string | null;
}
/** De qué estado salió el equipo y a cuál pasó; null si el movimiento no lo registró. */
export function cambioDeEstado(m: Pick<Movimiento, 'estadoOrigen' | 'estadoDestino'>): string | null {
 if (!m.estadoOrigen && !m.estadoDestino) return null;
 if (m.estadoOrigen === m.estadoDestino) return `Sigue en ${m.estadoDestino}`;
 return `${m.estadoOrigen || 'Sin registrar'} → ${m.estadoDestino || 'Sin registrar'}`;
}
export interface MovimientoDetalle extends Movimiento {
 dependenciaOrigen: string | null; dependenciaDestino: string | null;
 estadoOrigen: string | null; estadoDestino: string | null;
 numeroAsset: number | null; fechaCargaAsset: string | null;
 documentos: { idDocumento: number; codigoTipo: string | null; tipoDocumento: string | null; titulo: string | null; descripcion: string | null; fecha: string | null }[];
}
export interface FiltrosMovimientos { pageNumber: number; pageSize: number; serie?: string; codigoTipo?: string; idRecibo?: number; idEquipo?: number; fechaDesde?: string; fechaHasta?: string }
export interface PaginaMovimientos { items: Movimiento[]; totalCount: number; totalPages: number; pageNumber: number; pageSize: number }
export const movimientosService = {
 async list(params: FiltrosMovimientos, signal?: AbortSignal) {
  const data = unwrapResponse<PaginaMovimientos>((await apiClient.get('/movimientos', { params, signal })).data);
  if (!data || !Array.isArray(data.items) || !Number.isInteger(data.totalPages)) throw new Error('Respuesta de movimientos inválida.');
  return data;
 },
 /** Tipos activos ordenados por código, para el filtro del listado. */
 async tipos() {
  const data = unwrapResponse<{ idTipoMovimiento: number; codigo: string; descripcion: string }[]>((await apiClient.get('/movimientos/tipos')).data);
  if (!Array.isArray(data)) throw new Error('Respuesta de tipos de movimiento inválida.');
  return data;
 },
 async get(id: number, signal?: AbortSignal) {
  return unwrapResponse<MovimientoDetalle>((await apiClient.get('/movimientos/' + id, { signal })).data);
 }
};

import { apiClient } from '../../services/apiClient';
import { unwrapResponse } from '../../services/apiResponse';

export interface MovimientoAccesorio {
  idMovimientoAccesorio: number; fecha: string;
  idAccesorio: number; marca: string | null; modelo: string | null; detalle: string | null;
  codigoTipo: string | null; tipoMovimiento: string | null; cantidad: number;
  idDependencia: number; dependencia: string | null;
  /** Centro cuyo stock cambió; null en los registros anteriores a los centros. */
  centro?: string | null;
  idDocumento: number; documento: string | null; registradoPor: string | null;
}
export interface FiltrosHistorial { pageNumber: number; pageSize: number; idAccesorio?: number; idDependencia?: number; codigoTipo?: string; fechaDesde?: string; fechaHasta?: string }
export interface PaginaHistorial { items: MovimientoAccesorio[]; totalCount: number; totalPages: number; pageNumber: number; pageSize: number }
export interface ExistenciaAccesorio {
  idAccesorioDependencia: number; idAccesorio: number; marca: string | null; modelo: string | null; tipoDescripcion: string | null; activo: boolean;
  cantidadOperativa: number; cantidadQrt: number; cantidadSumariada: number; cantidadEventos: number;
}

/** Qué pasó con las unidades, según el código que guarda la API. */
export const OPERACIONES_ACCESORIO = [
  { codigo: '12', texto: 'Ingreso al centro', signo: 1 },
  { codigo: '03', texto: 'Entrega permanente', signo: -1 },
  { codigo: '04', texto: 'Entrega temporal', signo: -1 },
  { codigo: '09', texto: 'Devolución al centro', signo: 1 },
  { codigo: '24', texto: 'Retiro de un móvil, en QRT', signo: 0 },
  { codigo: '25', texto: 'QRT reparado', signo: 1 },
  { codigo: '26', texto: 'QRT dado de baja', signo: 0 },
  { codigo: '32', texto: 'Enviado a otro centro', signo: -1 },
  { codigo: '33', texto: 'Recibido de otro centro', signo: 1 },
] as const;

export const nombreOperacion = (m: Pick<MovimientoAccesorio, 'codigoTipo' | 'tipoMovimiento'>) =>
  OPERACIONES_ACCESORIO.find(o => o.codigo === m.codigoTipo)?.texto ?? m.tipoMovimiento ?? 'Sin información';
/** Cómo cambió el stock disponible del centro: «+5», «−2», o sólo la cantidad si no lo cambió. */
export function cambioDisponible(m: Pick<MovimientoAccesorio, 'codigoTipo' | 'cantidad'>): string {
  const signo = OPERACIONES_ACCESORIO.find(o => o.codigo === m.codigoTipo)?.signo ?? 0;
  return signo > 0 ? `+${m.cantidad}` : signo < 0 ? `−${m.cantidad}` : String(m.cantidad);
}
/** El día completo, en hora local. La API compara instantes, así que se envía en UTC. */
export function limitesDelDia(desde: string, hasta: string): { fechaDesde?: string; fechaHasta?: string } {
  return {
    ...(desde ? { fechaDesde: new Date(desde + 'T00:00:00').toISOString() } : {}),
    ...(hasta ? { fechaHasta: new Date(hasta + 'T23:59:59.999').toISOString() } : {}),
  };
}

export const historialAccesoriosService = {
  async list(params: FiltrosHistorial, signal?: AbortSignal) {
    const data = unwrapResponse<PaginaHistorial>((await apiClient.get('/movimientosaccesorios', { params, signal })).data);
    if (!data || !Array.isArray(data.items) || !Number.isInteger(data.totalPages)) throw new Error('Respuesta del historial inválida.');
    return data;
  },
  async existencias(idDependencia: number) {
    return unwrapResponse<ExistenciaAccesorio[]>((await apiClient.get(`/dependencias/${idDependencia}/accesorios`)).data);
  },
};

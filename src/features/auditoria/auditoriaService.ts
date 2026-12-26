import { apiClient } from '../../services/apiClient';
import { unwrapResponse } from '../../services/apiResponse';

export type Operacion = 'INSERT' | 'UPDATE' | 'DELETE' | 'INGRESO' | 'INGRESO_FALLIDO' | 'INGRESO_BLOQUEADO';
export type Valores = Record<string, unknown>;

export interface RegistroAuditoria {
  idAuditoria: number;
  fecha: string;
  idEfectivo: number | null;
  legajo: number | null;
  usuario: string | null;
  ip: string | null;
  tabla: string;
  operacion: Operacion;
  idRegistro: string | null;
  antes: Valores | null;
  despues: Valores | null;
}

export interface FiltrosAuditoria {
  pageNumber: number;
  pageSize: number;
  idEfectivo?: number;
  tabla?: string;
  operacion?: string;
  idRegistro?: string;
  fechaDesde?: string;
  fechaHasta?: string;
}

export interface PaginaAuditoria { items: RegistroAuditoria[]; totalCount: number; totalPages: number; pageNumber: number; pageSize: number }
export interface OpcionesAuditoria { tablas: string[]; usuarios: { idEfectivo: number; legajo: number; nombre: string }[] }

export const auditoriaService = {
  async list(params: FiltrosAuditoria, signal?: AbortSignal) {
    const data = unwrapResponse<PaginaAuditoria>((await apiClient.get('/auditoria', { params, signal })).data);
    if (!data || !Array.isArray(data.items) || !Number.isInteger(data.totalPages)) throw new Error('Respuesta de auditoría inválida.');
    return data;
  },
  async opciones() {
    const data = unwrapResponse<OpcionesAuditoria>((await apiClient.get('/auditoria/opciones')).data);
    if (!data || !Array.isArray(data.tablas) || !Array.isArray(data.usuarios)) throw new Error('Respuesta de opciones inválida.');
    return data;
  },
};

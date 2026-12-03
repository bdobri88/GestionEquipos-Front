import { apiClient } from '../../services/apiClient';
import { unwrapResponse } from '../../services/apiResponse';

export interface DestinoAccion { idEstado: number; descripcion: string; destinoDebeSerCentro: boolean; requiereRetirarDelMovil: boolean }
export interface AccionDisponible {
  codigoTipoMovimiento: string; descripcion: string; requiereRecibo: boolean; idTipoRecibo: number | null;
  requiereEleccion: boolean; destinos: DestinoAccion[];
}
export interface AccionesDisponibles {
  idEquipo: number; serie: string | null; estadoActual: { idEstado: number; descripcion: string } | null;
  estadoRetorno: { idEstado: number; descripcion: string } | null; idDependenciaCentro: number | null;
  instaladoEnMovil: boolean; acciones: AccionDisponible[];
}
export interface RegistrarMovimiento { idEquipo: number; codigoTipoMovimiento: string; idEstadoDestino?: number; observaciones?: string | null; idDocumentos?: number[] }
export const accionesService = {
  async registrar(data: RegistrarMovimiento): Promise<number> {
    return unwrapResponse<number>((await apiClient.post('/movimientos', data)).data);
  },
  async disponibles(idEquipo: number): Promise<AccionesDisponibles> {
    return unwrapResponse<AccionesDisponibles>((await apiClient.get('/movimientos/acciones-disponibles', { params: { idEquipo } })).data);
  },
};

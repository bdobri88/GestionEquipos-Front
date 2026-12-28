import { apiClient } from '../../services/apiClient';
import { unwrapResponse } from '../../services/apiResponse';

export interface Responsable {
  idHistorialResponsable: number; idEquipo: number; serie: string; modelo: string | null; categoria: string | null;
  idEfectivo: number; efectivo: string; legajo: number; desde: string;
  /** null en el responsable actual. */
  hasta: string | null;
  observaciones: string | null; registradoPor: string | null;
}
export const responsablesService = {
  /** Historial de un equipo o bienes de un efectivo; primero lo vigente. */
  async list(filtro: { idEquipo: number } | { idEfectivo: number }) {
    return unwrapResponse<Responsable[]>((await apiClient.get('/responsables', { params: filtro })).data);
  },
  /** Con null, el bien queda sin responsable. */
  async cambiar(idEquipo: number, idEfectivo: number | null, observaciones = '') {
    unwrapResponse((await apiClient.put('/responsables/equipo/' + idEquipo, { idEfectivo, observaciones: observaciones.trim() || null })).data);
  },
};
const fecha = (valor: string) => new Date(valor).toLocaleDateString('es-AR');
export const periodo = (r: Pick<Responsable, 'desde' | 'hasta'>) => r.hasta ? `${fecha(r.desde)} al ${fecha(r.hasta)}` : `Desde el ${fecha(r.desde)}`;

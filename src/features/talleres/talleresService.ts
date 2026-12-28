import { apiClient } from '../../services/apiClient';
import { unwrapResponse } from '../../services/apiResponse';

/** Área de reparación del Ministerio, única en la provincia. La Técnica no figura: es la del centro de cada equipo. */
export interface Taller {
  codigoIngreso: string; nombre: string; recibo: string | null;
  idDependencia: number | null; dependencia: string | null; dependenciaActiva: boolean; puedeCambiar: boolean;
}
export const talleresService = {
  async list() { return unwrapResponse<Taller[]>((await apiClient.get('/talleres')).data); },
  /** Con null, el destino vuelve a elegirse en cada recibo. */
  async cambiar(codigoIngreso: string, idDependencia: number | null) {
    unwrapResponse((await apiClient.put('/talleres/' + encodeURIComponent(codigoIngreso), { idDependencia })).data);
  },
};
export function situacionTaller(taller: Taller): string {
  if (!taller.idDependencia) return 'Sin indicar: el destino se elige en cada recibo.';
  if (!taller.dependenciaActiva) return `${taller.dependencia} está dada de baja: el destino se elige en cada recibo.`;
  return `Los recibos van siempre a ${taller.dependencia}.`;
}

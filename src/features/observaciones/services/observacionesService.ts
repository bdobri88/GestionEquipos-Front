import { apiClient } from '../../../services/apiClient';
import { unwrapResponse } from '../../../services/apiResponse';
import { API_CONFIG } from '../../../config/api.config';
import type { IObservacion, IObservacionCreateDto, TipoEntidadObservada } from '../../../types/observacion.types';

const endpoint = API_CONFIG.ENDPOINTS.OBSERVACIONES.BASE;
export const observacionesEvents = new EventTarget();

export const observacionesService = {
  async list(tipoEntidad: TipoEntidadObservada, entidadId: number): Promise<IObservacion[]> {
    const response = await apiClient.get(endpoint, { params: { tipoEntidad, entidadId } });
    const data = unwrapResponse<IObservacion[]>(response.data);
    if (!Array.isArray(data)) throw new Error('La respuesta del historial no es válida.');
    return data;
  },
  async create(dto: IObservacionCreateDto): Promise<void> {
    unwrapResponse((await apiClient.post(endpoint, dto)).data);
    observacionesEvents.dispatchEvent(new CustomEvent('created', { detail: dto }));
  },
};

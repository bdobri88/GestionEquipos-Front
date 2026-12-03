import { createCatalogService } from '../../../services/catalogService';
import { API_CONFIG } from '../../../config/api.config';
import { apiClient } from '../../../services/apiClient';
import { unwrapResponse } from '../../../services/apiResponse';
import type { ILocalidad, ILocalidadCreateDto, ILocalidadUpdateDto } from '../../../types/localidad.types';

const { list, create, update } = createCatalogService<ILocalidad, ILocalidadCreateDto, ILocalidadUpdateDto>(API_CONFIG.ENDPOINTS.LOCALIDADES.BASE);

export const localidadesService = {
  list, create, update,
  async deactivate(id: number): Promise<void> {
    unwrapResponse((await apiClient.put(`${API_CONFIG.ENDPOINTS.LOCALIDADES.BASE}/${id}`, { idLocalidad: id, activo: false })).data);
  },
};

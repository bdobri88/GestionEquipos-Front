import { createCatalogService } from '../../../services/catalogService';
import { API_CONFIG } from '../../../config/api.config';
import { apiClient } from '../../../services/apiClient';
import { unwrapResponse } from '../../../services/apiResponse';
import type { IMovil, IMovilCreateDto, IMovilUpdateDto } from '../../../types/movil.types';

const { list, create, update, remove } = createCatalogService<IMovil, IMovilCreateDto, IMovilUpdateDto>(API_CONFIG.ENDPOINTS.MOVILES.BASE);

// El endpoint DELETE de móviles realiza una baja lógica.
export const movilesService = {
  list, create, update, deactivate: remove,
  async activate(id: number): Promise<void> {
    unwrapResponse((await apiClient.put(`${API_CONFIG.ENDPOINTS.MOVILES.BASE}/${id}`, { id, activo: true })).data);
  },
};

import { createCatalogService } from '../../../services/catalogService';
import { API_CONFIG } from '../../../config/api.config';
import { apiClient } from '../../../services/apiClient';
import { unwrapResponse } from '../../../services/apiResponse';
import type { IModeloMovil, IModeloMovilCreateDto, IModeloMovilUpdateDto } from '../../../types/modeloMovil.types';

const { list, create, update } = createCatalogService<IModeloMovil, IModeloMovilCreateDto, IModeloMovilUpdateDto>(API_CONFIG.ENDPOINTS.MODELOS_MOVIL.BASE);

export const modelosMovilService = {
  list, create, update,
  async deactivate(id: number): Promise<void> {
    unwrapResponse((await apiClient.put(`${API_CONFIG.ENDPOINTS.MODELOS_MOVIL.BASE}/${id}`, { idModeloMovil: id, activo: false })).data);
  },
};

import { createCatalogService } from '../../../services/catalogService';
import { API_CONFIG } from '../../../config/api.config';
import { apiClient } from '../../../services/apiClient';
import { unwrapResponse } from '../../../services/apiResponse';
import type { IModeloEquipo, IModeloEquipoCreateDto, IModeloEquipoUpdateDto } from '../../../types/modeloEquipo.types';

const { list, create, update } = createCatalogService<IModeloEquipo, IModeloEquipoCreateDto, IModeloEquipoUpdateDto>(API_CONFIG.ENDPOINTS.MODELOS_EQUIPO.BASE);

export const modelosEquipoService = {
  list, create, update,
  async deactivate(id: number): Promise<void> {
    unwrapResponse((await apiClient.put(`${API_CONFIG.ENDPOINTS.MODELOS_EQUIPO.BASE}/${id}`, { idModelo: id, activo: false })).data);
  },
};

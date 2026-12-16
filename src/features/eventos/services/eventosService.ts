import { createCatalogService } from '../../../services/catalogService';
import { API_CONFIG } from '../../../config/api.config';
import { apiClient } from '../../../services/apiClient';
import { unwrapResponse } from '../../../services/apiResponse';
import type { IEquipoEvento, IEvento, IEventoCreateDto, IEventoUpdateDto } from '../../../types/evento.types';

const { list, create, update } = createCatalogService<IEvento, IEventoCreateDto, IEventoUpdateDto>(API_CONFIG.ENDPOINTS.EVENTOS.BASE);

export const eventosService = {
  list, create, update,
  async equipos(idEvento: number): Promise<IEquipoEvento[]> {
    return unwrapResponse<IEquipoEvento[]>((await apiClient.get(API_CONFIG.ENDPOINTS.EVENTOS.BY_ID(idEvento) + '/equipos')).data);
  },
  deactivate: (id: number) => update(id, { idEvento: id, activo: false }),
};

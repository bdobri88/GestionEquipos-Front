import { createCatalogService } from '../../../services/catalogService';
import { API_CONFIG } from '../../../config/api.config';
import type { IEvento, IEventoCreateDto, IEventoUpdateDto } from '../../../types/evento.types';

const { list, create, update } = createCatalogService<IEvento, IEventoCreateDto, IEventoUpdateDto>(API_CONFIG.ENDPOINTS.EVENTOS.BASE);

export const eventosService = {
  list, create, update,
  deactivate: (id: number) => update(id, { idEvento: id, activo: false }),
};

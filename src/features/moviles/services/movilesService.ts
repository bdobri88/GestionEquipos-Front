import { createCatalogService } from '../../../services/catalogService';
import { API_CONFIG } from '../../../config/api.config';
import { apiClient } from '../../../services/apiClient';
import { unwrapResponse } from '../../../services/apiResponse';
import { parametrosPagina, pedirPagina } from '../../../services/listadoPagina';
import type { Cantidad, ConsultaPagina } from '../../../services/listadoPagina';
import type { IMovil, IMovilCreateDto, IMovilUpdateDto } from '../../../types/movil.types';

/** `hayDeOtroCentro`: el usuario es de un centro y ve algunos que no puede modificar. */
export interface ResumenMoviles { activos: number; porDependencia: Cantidad[]; porModelo: Cantidad[]; hayDeOtroCentro: boolean }

const base = API_CONFIG.ENDPOINTS.MOVILES.BASE;
const { create, update, remove } = createCatalogService<IMovil, IMovilCreateDto, IMovilUpdateDto>(base);

// El endpoint DELETE de móviles realiza una baja lógica.
export const movilesService = {
  create, update, deactivate: remove,
  pagina(consulta: ConsultaPagina) {
    const { dependencia, modelo, propios } = consulta.filtros;
    return pedirPagina<IMovil>(base, parametrosPagina(consulta, { idDependencia: dependencia, idModelo: modelo, propios }));
  },
  async obtener(id: number): Promise<IMovil> { return unwrapResponse<IMovil>((await apiClient.get(`${base}/${id}`)).data); },
  async resumen(): Promise<ResumenMoviles> { return unwrapResponse<ResumenMoviles>((await apiClient.get(`${base}/resumen`)).data); },
  /** El móvil con ese RO, esté activo o no. */
  async porRo(ro: number): Promise<IMovil | null> {
    return unwrapResponse<IMovil[]>((await apiClient.get(base, { params: { ro } })).data).find(m => m.ro === ro) ?? null;
  },
  async activate(id: number): Promise<void> {
    unwrapResponse((await apiClient.put(`${base}/${id}`, { id, activo: true })).data);
  },
};

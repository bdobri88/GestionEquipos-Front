import { apiClient } from '../../../services/apiClient';
import { API_CONFIG } from '../../../config/api.config';
import { unwrapResponse } from '../../../services/apiResponse';
import { createCatalogService } from '../../../services/catalogService';
import type { BusquedaEquipos, EstadoEquipo, PaginaEquipos } from '../../../types/seleccionEquipos.types';
import type { IEquipo, IEquipoCreateDto, IEquipoUpdateDto, ITipoInstalacion } from '../../../types/equipo.types';

const endpoint = API_CONFIG.ENDPOINTS.EQUIPOS;
const { list, create, update, remove } = createCatalogService<IEquipo, IEquipoCreateDto, IEquipoUpdateDto>(endpoint.BASE);
export const equiposService = {
  async buscarAsignacion(params: BusquedaEquipos, signal?: AbortSignal): Promise<PaginaEquipos> {
    const result = unwrapResponse<PaginaEquipos>((await apiClient.get(endpoint.BASE + '/busqueda-asignacion', { params, signal })).data);
    if (!result || !Array.isArray(result.items) || !Number.isInteger(result.totalPages)) throw new Error('La API devolvió una búsqueda inválida.');
    return result;
  },
  list, getEquipos: list, create, update, deactivate: remove,
  async findBySerie(serie: string): Promise<IEquipo | null> {
    const value = serie.trim();
    if (!value || value.length > 50) throw new Error('Ingresá una serie de hasta 50 caracteres.');
    const result = unwrapResponse<IEquipo[]>((await apiClient.get(endpoint.BASE, { params: { serie: value } })).data);
    // La serie es única dentro de cada categoría: puede repetirse, por ejemplo, entre una radio y una computadora.
    if (Array.isArray(result) && result.length > 1) throw new Error(`Esa serie está en ${result.length} categorías (${result.map(e => e.categoria).join(', ')}). Elegí la categoría en los filtros.`);
    if (!Array.isArray(result) || (result.length === 1 && result[0].serie !== value)) {
      throw new Error('La API no devolvió una coincidencia exacta para la serie.');
    }
    return result[0] ?? null;
  },
  async activate(id: number): Promise<void> {
    await update(id, { idEquipo: id, activo: true });
  },
  async getEstados(): Promise<EstadoEquipo[]> {
    const result = unwrapResponse<EstadoEquipo[]>((await apiClient.get(endpoint.BASE + '/estados')).data);
    if (!Array.isArray(result)) throw new Error('La API devolvió una lista de estados inválida.');
    return result;
  },
  async getTiposInstalacion(): Promise<ITipoInstalacion[]> {
    return unwrapResponse<ITipoInstalacion[]>((await apiClient.get(endpoint.BASE + '/tipos-instalacion')).data);
  },
};

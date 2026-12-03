import { apiClient } from '../../../services/apiClient';
import { API_CONFIG } from '../../../config/api.config';
import { unwrapResponse } from '../../../services/apiResponse';
import type { IDependencia, IDependenciaCreateDto, IDependenciaUpdateDto, IDependenciaFiltros } from '../../../types/dependencia.types';
import { localidadesService } from '../../localidades/services/localidadesService';

function filterDependencias(list: IDependencia[], filtros?: IDependenciaFiltros): IDependencia[] {
  let result = [...list];
  if (filtros?.busqueda) {
    const q = filtros.busqueda.toLowerCase().trim();
    result = result.filter(
      (d) =>
        (d.nombre || '').toLowerCase().includes(q) ||
        (d.codigo || '').toLowerCase().includes(q) ||
        (d.calle || '').toLowerCase().includes(q) ||
        (d.localidad || '').toLowerCase().includes(q) ||
        (d.partido || '').toLowerCase().includes(q) ||
        (d.departamentoOJurisdiccion || '').toLowerCase().includes(q)
    );
  }
  if (filtros?.localidad && filtros.localidad !== 'Todas') {
    result = result.filter((d) => d.localidad === filtros.localidad);
  }
  if (filtros?.idLocalidad && filtros.idLocalidad !== 'Todas') {
    result = result.filter((d) => d.idLocalidad === filtros.idLocalidad);
  }
  return result;
}


const endpoint = API_CONFIG.ENDPOINTS.DEPENDENCIAS;
export const dependenciasService = {
 invalidateCache(): void { sessionStorage.removeItem('gestion_equipos_cache_dependencias'); },
 async getDependencias(filtros?: IDependenciaFiltros, _forceRefresh = false): Promise<IDependencia[]> {
 sessionStorage.removeItem('gestion_equipos_cache_dependencias');
 const response = await apiClient.get(endpoint.BASE, { params: filtros });
 const list = unwrapResponse<IDependencia[]>(response.data);
 if (!Array.isArray(list)) throw new Error('Respuesta de listado inválida.');
 return filterDependencias(list, filtros);
 },
 async getDependenciaById(id: number): Promise<IDependencia> {
 return unwrapResponse<IDependencia>((await apiClient.get(endpoint.BY_ID(id))).data);
 },
 async createDependencia(dto: IDependenciaCreateDto): Promise<number> {
 return unwrapResponse<number>((await apiClient.post(endpoint.BASE, dto)).data);
 },
 async updateDependencia(id: number, dto: IDependenciaUpdateDto): Promise<void> {
 unwrapResponse((await apiClient.put(endpoint.BY_ID(id), {...dto, idDependencia: id})).data);
 },
 async activarDependencia(id: number, item?: IDependencia): Promise<void> {
 unwrapResponse((await apiClient.put(endpoint.BY_ID(id), {...item, idDependencia: id, activo: true})).data);
 },
 async deleteDependencia(id: number): Promise<void> {
 unwrapResponse((await apiClient.delete(endpoint.BY_ID(id))).data);
 },
 getLocalidades: localidadesService.list,
};

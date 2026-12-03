import { apiClient } from '../../../services/apiClient';
import { API_CONFIG } from '../../../config/api.config';
import { unwrapResponse } from '../../../services/apiResponse';
import type { IEfectivo, IEfectivoCreateDto, IEfectivoUpdateDto, IEfectivoFiltros } from '../../../types/efectivo.types';

// Jerarquías policiales oficiales de la Policía de la Provincia de Buenos Aires
export const JERARQUIAS_PBA = [
  'Comisario General',
  'Comisario Mayor',
  'Comisario Inspector',
  'Comisario',
  'Subcomisario',
  'Oficial Principal',
  'Oficial Inspector',
  'Oficial Subinspector',
  'Oficial Ayudante',
  'Oficial Subayudante',
  'Mayor',
  'Capitán',
  'Teniente 1ro',
  'Teniente',
  'Subteniente',
  'Sargento',
  'Oficial',
];



const endpoint = API_CONFIG.ENDPOINTS.EFECTIVOS;
export const efectivosService = {
 
 async getEfectivos(filtros?: IEfectivoFiltros): Promise<IEfectivo[]> {
 
 const response = await apiClient.get(endpoint.BASE, { params: filtros });
 const list = unwrapResponse<IEfectivo[]>(response.data);
 if (!Array.isArray(list)) throw new Error('Respuesta de listado inválida.');
 return list;
 },
 async getEfectivoById(id: number): Promise<IEfectivo> {
 return unwrapResponse<IEfectivo>((await apiClient.get(endpoint.BY_ID(id))).data);
 },
 async createEfectivo(dto: IEfectivoCreateDto): Promise<void> {
 unwrapResponse((await apiClient.post(endpoint.BASE, dto)).data);
 },
 async updateEfectivo(id: number, dto: IEfectivoUpdateDto): Promise<void> {
 unwrapResponse((await apiClient.put(endpoint.BY_ID(id), {...dto, idEfectivo: id})).data);
 },
 async activarEfectivo(id: number, item?: IEfectivo): Promise<void> {
 unwrapResponse((await apiClient.put(endpoint.BY_ID(id), {...item, idEfectivo: id, activo: true})).data);
 },
 async deleteEfectivo(id: number): Promise<void> {
 unwrapResponse((await apiClient.delete(endpoint.BY_ID(id))).data);
 },
 
};

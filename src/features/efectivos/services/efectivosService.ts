import { apiClient } from '../../../services/apiClient';
import { API_CONFIG } from '../../../config/api.config';
import { unwrapResponse } from '../../../services/apiResponse';
import { parametrosPagina, pedirPagina } from '../../../services/listadoPagina';
import type { Cantidad, ConsultaPagina } from '../../../services/listadoPagina';
import type { IEfectivo, IEfectivoCreateDto, IEfectivoUpdateDto } from '../../../types/efectivo.types';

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


/** `hayDeOtroCentro`: el usuario es de un centro y ve algunos que no puede modificar. */
export interface FiltrosEfectivos { jerarquias: Cantidad[]; dependencias: Cantidad[]; hayDeOtroCentro: boolean }

const endpoint = API_CONFIG.ENDPOINTS.EFECTIVOS;
export const efectivosService = {
 pagina(consulta: ConsultaPagina) {
 const { jerarquia, dependencia, propios } = consulta.filtros;
 return pedirPagina<IEfectivo>(endpoint.BASE, parametrosPagina(consulta, { jerarquia, idDependencia: dependencia, propios }));
 },
 async filtros(): Promise<FiltrosEfectivos> {
 return unwrapResponse<FiltrosEfectivos>((await apiClient.get(`${endpoint.BASE}/filtros`)).data);
 },
 /** Los primeros activos que tienen todas las palabras, por apellido. Para elegir a una persona. */
 async buscar(texto: string, sinUsuario = false): Promise<IEfectivo[]> {
 const consulta = { buscar: texto, situacion: 'activos', orden: 'nombre', descendente: false, pageNumber: 1, pageSize: 30, filtros: {} };
 return (await pedirPagina<IEfectivo>(endpoint.BASE, parametrosPagina(consulta, { sinUsuario: sinUsuario || undefined }))).items;
 },
 async porLegajo(legajo: number): Promise<IEfectivo | null> {
 return unwrapResponse<IEfectivo[]>((await apiClient.get(endpoint.BASE, { params: { legajo } })).data).find(e => e.legajo === legajo) ?? null;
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
 async activarEfectivo(id: number, item: IEfectivo): Promise<void> {
 unwrapResponse((await apiClient.put(endpoint.BY_ID(id), {...item, idEfectivo: id, activo: true})).data);
 },
 async deleteEfectivo(id: number): Promise<void> {
 unwrapResponse((await apiClient.delete(endpoint.BY_ID(id))).data);
 },
 
};

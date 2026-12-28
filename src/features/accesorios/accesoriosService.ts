import { apiClient } from '../../services/apiClient';
import { unwrapResponse } from '../../services/apiResponse';
import { parseApiError } from '../../services/errorHandler';
export interface Accesorio {
 idAccesorio: number; tipo: number; tipoDescripcion: string | null; marca: string | null; modelo: string | null; detalle: string | null; activo: boolean;
 cantidadTotal: number; cantidadOperativa: number; cantidadDisponible: number; cantidadQrt: number; cantidadSumariado: number; cantidadBaja: number;
}
export interface TipoAccesorio { idTipoAccesorio: number; descripcion: string; activo?: boolean }
export interface CentroStock { idCentro: number; nombre: string }
export interface AccesorioDatos { tipo: number; marca: string; modelo: string; detalle: string }
// Seleccionar explícitamente los campos del catálogo: nunca enviar cantidades ni activo.
function payload(data: AccesorioDatos) {
 if (!Number.isSafeInteger(data.tipo) || data.tipo <= 0) throw new Error('Seleccioná un tipo válido.');
 return { tipo: data.tipo, marca: data.marca.trim(), modelo: data.modelo.trim(), detalle: data.detalle.trim() };
}
export const accesoriosService = {
 /** Sin centro: las cantidades que ve el usuario (las de su centro, o las de todos juntos). */
 async list(idCentro?: number) {
  const respuesta = idCentro ? await apiClient.get('/accesorios', { params: { idCentro } }) : await apiClient.get('/accesorios');
  return unwrapResponse<Accesorio[]>(respuesta.data);
 },
 /** Centros cuyo stock ve el usuario. La API anterior al stock por centro no los informa: lista vacía. */
 async centros() {
  try { return unwrapResponse<CentroStock[]>((await apiClient.get('/accesorios/centros')).data); }
  catch (error) { if (parseApiError(error).status === 404) return []; throw error; }
 },
 async tipos(incluirInactivos = false) {
  const respuesta = incluirInactivos ? await apiClient.get('/accesorios/tipos', { params: { incluirInactivos: true } }) : await apiClient.get('/accesorios/tipos');
  return unwrapResponse<TipoAccesorio[]>(respuesta.data);
 },
 async crearTipo(descripcion: string) { return unwrapResponse<number>((await apiClient.post('/accesorios/tipos', { descripcion: descripcion.trim() })).data); },
 async actualizarTipo(id: number, cambios: { descripcion?: string; activo?: boolean }) { unwrapResponse((await apiClient.put('/accesorios/tipos/' + id, cambios)).data); },
 async create(data: AccesorioDatos) { return unwrapResponse<number>((await apiClient.post('/accesorios', payload(data))).data); },
 async update(id: number, data: AccesorioDatos) { unwrapResponse((await apiClient.put('/accesorios/' + id, payload(data))).data); },
 async deactivate(id: number) { unwrapResponse((await apiClient.delete('/accesorios/' + id)).data); },
 async resolverQrt(id: number, destino: 'disponible' | 'baja', cantidad: number, idDocumento: number, idCentro?: number) {
  return unwrapResponse<number>((await apiClient.post(`/accesorios/${id}/qrt/resoluciones`, { destino, cantidad, idDocumento, ...(idCentro ? { idCentro } : {}) })).data);
 }
};

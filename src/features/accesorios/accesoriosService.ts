import { apiClient } from '../../services/apiClient';
import { unwrapResponse } from '../../services/apiResponse';
export interface Accesorio {
 idAccesorio: number; tipo: number; tipoDescripcion: string | null; marca: string | null; modelo: string | null; detalle: string | null; activo: boolean;
 cantidadTotal: number; cantidadOperativa: number; cantidadDisponible: number; cantidadQrt: number; cantidadSumariado: number; cantidadBaja: number;
}
export interface TipoAccesorio { idTipoAccesorio: number; descripcion: string; activo?: boolean }
export interface DependenciaAccesorio { idDependencia: number; nombre: string; cantidadOperativa: number; cantidadLibre: number }
export interface AccesorioDatos { tipo: number; marca: string; modelo: string; detalle: string }
// Seleccionar explícitamente los campos del catálogo: nunca enviar cantidades ni activo.
function payload(data: AccesorioDatos) {
 if (!Number.isSafeInteger(data.tipo) || data.tipo <= 0) throw new Error('Seleccioná un tipo válido.');
 return { tipo: data.tipo, marca: data.marca.trim(), modelo: data.modelo.trim(), detalle: data.detalle.trim() };
}
export const accesoriosService = {
 async list() { return unwrapResponse<Accesorio[]>((await apiClient.get('/accesorios')).data); },
 async tipos(incluirInactivos = false) {
  const respuesta = incluirInactivos ? await apiClient.get('/accesorios/tipos', { params: { incluirInactivos: true } }) : await apiClient.get('/accesorios/tipos');
  return unwrapResponse<TipoAccesorio[]>(respuesta.data);
 },
 async crearTipo(descripcion: string) { return unwrapResponse<number>((await apiClient.post('/accesorios/tipos', { descripcion: descripcion.trim() })).data); },
 async actualizarTipo(id: number, cambios: { descripcion?: string; activo?: boolean }) { unwrapResponse((await apiClient.put('/accesorios/tipos/' + id, cambios)).data); },
 async create(data: AccesorioDatos) { return unwrapResponse<number>((await apiClient.post('/accesorios', payload(data))).data); },
 async update(id: number, data: AccesorioDatos) { unwrapResponse((await apiClient.put('/accesorios/' + id, payload(data))).data); },
 async deactivate(id: number) { unwrapResponse((await apiClient.delete('/accesorios/' + id)).data); },
 /** Dependencias con unidades en uso. */
 async dependencias(id: number) { return unwrapResponse<DependenciaAccesorio[]>((await apiClient.get(`/accesorios/${id}/dependencias`)).data); },
 async ingresar(id: number, cantidad: number, idDocumento: number) {
  return unwrapResponse<number>((await apiClient.post(`/accesorios/${id}/ingresos`, { cantidad, idDocumento })).data);
 },
 async asignar(id: number, idDependencia: number, cantidad: number, idDocumento: number, temporal: boolean) {
  return unwrapResponse<number>((await apiClient.post(`/dependencias/${idDependencia}/accesorios/asignaciones`, { idAccesorio: id, cantidad, idDocumento, codigoTipoMovimiento: temporal ? '04' : '03' })).data);
 },
 async devolver(id: number, idDependencia: number, cantidad: number, idDocumento: number) {
  return unwrapResponse<number>((await apiClient.post(`/dependencias/${idDependencia}/accesorios/devoluciones`, { idAccesorio: id, cantidad, idDocumento })).data);
 },
 async resolverQrt(id: number, destino: 'disponible' | 'baja', cantidad: number, idDocumento: number) {
  return unwrapResponse<number>((await apiClient.post(`/accesorios/${id}/qrt/resoluciones`, { destino, cantidad, idDocumento })).data);
 }
};

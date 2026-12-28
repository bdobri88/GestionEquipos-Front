import { apiClient } from '../../../services/apiClient';
import { unwrapResponse } from '../../../services/apiResponse';
import { API_CONFIG } from '../../../config/api.config';
import type { IEquipo } from '../../../types/equipo.types';
import type { CrearRecibo, ReciboDetalle, TipoRecibo, TiposDisponibles, FiltrosRecibos, PaginaRecibos, OpcionesCompletadoEquipo, EstadoDestinoEquipo, DatosEntrega } from '../../../types/recibo.types';

const TIPOS_RECIBO_OCULTOS = ['07', '08'];
const base = API_CONFIG.ENDPOINTS.RECIBOS.BASE;
export const recibosService = {
  async list(params: FiltrosRecibos, signal?: AbortSignal): Promise<PaginaRecibos> {
    const data = unwrapResponse<PaginaRecibos>((await apiClient.get(base, { params, signal })).data);
    if (!data || !Array.isArray(data.items) || !Number.isInteger(data.totalPages)) throw new Error('Respuesta de listado de recibos inválida.');
    return data;
  },
  async tipos(): Promise<TipoRecibo[]> {
    // 07 y 08 (salidas de reparación) todavía no tienen transiciones en la API: se ocultan.
    const tipos = unwrapResponse<TipoRecibo[]>((await apiClient.get(base + '/tipos')).data);
    return tipos.filter(t => !TIPOS_RECIBO_OCULTOS.includes(t.codigo));
  },
  async tiposDisponibles(equiposIds: number[]): Promise<TiposDisponibles> {
    return unwrapResponse<TiposDisponibles>((await apiClient.post(base + '/tipos-disponibles', { equiposIds })).data);
  },
  async get(id: number): Promise<ReciboDetalle> {
    return unwrapResponse<ReciboDetalle>((await apiClient.get(`${base}/${id}`)).data);
  },
  async getParaMostrar(id: number): Promise<ReciboDetalle> {
    const recibo = await recibosService.get(id);
    const equipos = [...recibo.equipos];
    for (let start = 0; start < equipos.length; start += 6) {
      await Promise.all(equipos.slice(start, start + 6).map(async (linea, offset) => {
        if (linea.identiLogico !== undefined && linea.marca?.trim() && linea.modelo?.trim()) return;
        try {
          const equipo = unwrapResponse<IEquipo>((await apiClient.get(API_CONFIG.ENDPOINTS.EQUIPOS.BY_ID(linea.idEquipo))).data);
          equipos[start + offset] = {
            ...linea,
            usaDatosRadio: equipo.usaDatosRadio,
            identiLogico: linea.identiLogico !== undefined ? linea.identiLogico : equipo.identiLogico ?? null,
            marca: linea.marca?.trim() ? linea.marca : equipo.marcaModelo ?? null,
            modelo: linea.modelo?.trim() ? linea.modelo : equipo.modelo ?? null,
          };
        } catch {
          equipos[start + offset] = { ...linea, datosNoDisponibles: true };
        }
      }));
    }
    return { ...recibo, equipos };
  },
  async create(data: CrearRecibo): Promise<number> {
    return unwrapResponse<number>((await apiClient.post(base, data)).data);
  },
  async addEquipo(id: number, idEquipo: number): Promise<void> {
    unwrapResponse((await apiClient.post(`${base}/${id}/equipos`, { idEquipo })).data);
  },
  async removeEquipo(id: number, idEquipo: number): Promise<void> {
    unwrapResponse((await apiClient.delete(`${base}/${id}/equipos/${idEquipo}`)).data);
  },
  /** Agrega el accesorio o cambia su cantidad; con 0, lo quita. */
  async cambiarAccesorio(id: number, idAccesorio: number, cantidad: number): Promise<void> {
    unwrapResponse((await apiClient.put(`${base}/${id}/accesorios/${idAccesorio}`, { cantidad })).data);
  },
  async enProceso(id: number, idEfectivoEntrega: number): Promise<void> {
    if (!Number.isSafeInteger(idEfectivoEntrega) || idEfectivoEntrega <= 0) throw new Error('Seleccioná quién entrega.');
    unwrapResponse((await apiClient.post(`${base}/${id}/en-proceso`, { idEfectivoEntrega })).data);
  },
  async anular(id: number): Promise<void> {
    unwrapResponse((await apiClient.post(`${base}/${id}/anular`)).data);
  },
  async cargarEntrega(id: number, datos: DatosEntrega): Promise<void> {
    unwrapResponse((await apiClient.put(`${base}/${id}/entrega`, datos)).data);
  },
  async cargarAsset(id: number, equipos: { idEquipo: number; numeroAsset: number | null }[]): Promise<void> {
    unwrapResponse((await apiClient.put(`${base}/${id}/asset`, { equipos })).data);
  },
  async opcionesCompletado(id: number): Promise<OpcionesCompletadoEquipo[]> {
    return unwrapResponse<OpcionesCompletadoEquipo[]>((await apiClient.get(`${base}/${id}/opciones-completado`)).data);
  },
  async completar(id: number, idEfectivoRecibe: number, estadosDestino: EstadoDestinoEquipo[] = []): Promise<void> {
    if (!Number.isSafeInteger(idEfectivoRecibe) || idEfectivoRecibe <= 0) throw new Error('Seleccioná quién recibe.');
    unwrapResponse((await apiClient.post(`${base}/${id}/completar`, { idEfectivoRecibe, estadosDestino })).data);
  },
};

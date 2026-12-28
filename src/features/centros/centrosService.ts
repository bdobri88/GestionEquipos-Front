import { apiClient } from '../../services/apiClient';
import { unwrapResponse } from '../../services/apiResponse';
import type { IDependencia } from '../../types/dependencia.types';

export interface Centro {
  idCentro: number; nombre: string; localidad: string | null; activo: boolean;
  /** El centro con el que empezó el sistema: no puede dejar de serlo. */
  principal: boolean;
  dependencias: number; equipos: number; usuarios: number;
  /** El usuario ve todos los centros. */
  puedeCambiar: boolean;
}
/** Lo que una dependencia tiene en uso de otro centro, y que no cambia de centro con ella. */
export interface EnUso { idDependencia: number; dependencia: string; equipos: number; accesorios: number }

export const centrosService = {
  async list() { return unwrapResponse<Centro[]>((await apiClient.get('/centros')).data); },
  /** Sin centro: lo que tienen en uso de cualquiera. */
  async enUso(idsDependencias: number[], idCentro?: number) {
    return unwrapResponse<EnUso[]>((await apiClient.post('/centros/en-uso', { idsDependencias, ...(idCentro ? { idCentro } : {}) })).data);
  },
  async crear(idDependencia: number) { unwrapResponse((await apiClient.post('/centros', { idDependencia, confirmado: true })).data); },
  async quitar(idCentro: number) { unwrapResponse((await apiClient.delete('/centros/' + idCentro)).data); },
  async asignar(idCentro: number, idsDependencias: number[]) {
    unwrapResponse((await apiClient.put(`/centros/${idCentro}/dependencias`, { idsDependencias, confirmado: true })).data);
  },
};

const cantidad = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
export const textoEnUso = (e: EnUso) => [e.equipos ? cantidad(e.equipos, 'equipo', 'equipos') : '', e.accesorios ? cantidad(e.accesorios, 'accesorio', 'accesorios') : ''].filter(Boolean).join(' y ');
export const resumenCentro = (c: Centro) => [cantidad(c.dependencias, 'dependencia', 'dependencias'), cantidad(c.equipos, 'equipo', 'equipos'), cantidad(c.usuarios, 'usuario', 'usuarios')].join(' · ');

export const SIN_CENTRO = 'sin';
const normalizar = (texto: string) => texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('es');

/** Dependencias que administra un centro: activas y que no sean centros. `centro` es un ID, SIN_CENTRO o vacío para todas. */
export function dependenciasAsignables(dependencias: IDependencia[], busqueda: string, centro: string): IDependencia[] {
  const terminos = normalizar(busqueda).split(/\s+/).filter(Boolean);
  return dependencias
    .filter(d => d.activo !== false && !d.esCentroDespacho)
    .filter(d => !centro || (centro === SIN_CENTRO ? !d.idCentro : String(d.idCentro) === centro))
    .filter(d => { const texto = normalizar([d.nombre, d.localidad, d.partido].join(' ')); return terminos.every(t => texto.includes(t)); })
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es', { numeric: true }));
}

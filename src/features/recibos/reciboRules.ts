import type { CrearRecibo, EstadoRecibo } from '../../types/recibo.types';
import type { IDependencia } from '../../types/dependencia.types';

export const estadosRecibo: Record<EstadoRecibo, string> = {
  Pendiente: 'Pendiente',
  EnProceso: 'En proceso',
  Completado: 'Completado',
};
export function puedeEditarRecibo(estado: string): boolean {
  return estado === 'Pendiente' || estado === 'EnProceso';
}
/** Préstamo temporal y cargo temporal: exigen evento. */
export const CODIGOS_TEMPORALES = ['02', '04'];
export const esTipoTemporal = (codigo: string | undefined) => !!codigo && CODIGOS_TEMPORALES.includes(codigo);

/**
 * Dependencia que tiene hoy todos los equipos (custodia o, si falta, cargo), para proponerla
 * como origen. Vacío si son varias o si el nombre no alcanza para identificarla.
 */
export function origenSugerido(equipos: { cargo?: string | null; custodia?: string | null }[], dependencias: IDependencia[]): string {
  const nombres = new Set(equipos.map(e => e.custodia || e.cargo || null));
  const [nombre] = nombres;
  if (nombres.size !== 1 || !nombre) return '';
  const posibles = dependencias.filter(d => d.nombre === nombre);
  return posibles.length === 1 && posibles[0].activo !== false ? String(posibles[0].idDependencia) : '';
}

export function validarRecibo(data: CrearRecibo): string | null {
  const positive = (id: number) => Number.isSafeInteger(id) && id > 0;
  if (![data.idTipoRecibo, data.idDependenciaOrigen, data.idDependenciaDestino].every(positive)) return 'Seleccioná el tipo, origen y destino.';
  if (data.idDependenciaOrigen === data.idDependenciaDestino) return 'El origen y el destino deben ser diferentes.';
  if (data.idEfectivoEntrega !== null && !positive(data.idEfectivoEntrega)) return 'Seleccioná un efectivo válido.';
  if ((data.numeroExterno?.length ?? 0) > 50) return 'El número externo no puede superar los 50 caracteres.';
  if (data.idEvento !== undefined && !positive(data.idEvento)) return 'Seleccioná un evento válido.';
  if (data.vigenciaDesde && data.vigenciaHasta && data.vigenciaHasta < data.vigenciaDesde) return 'El fin de la vigencia no puede ser anterior al inicio.';
  if (!data.equiposIds.length || !data.equiposIds.every(positive) || new Set(data.equiposIds).size !== data.equiposIds.length) return 'Seleccioná al menos un equipo, sin duplicados.';
  return null;
}

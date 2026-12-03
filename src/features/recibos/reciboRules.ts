import type { CrearRecibo, EstadoRecibo } from '../../types/recibo.types';

export const estadosRecibo: Record<EstadoRecibo, string> = {
  Pendiente: 'Pendiente',
  EnProceso: 'En proceso',
  Completado: 'Completado',
};
export function puedeEditarRecibo(estado: string): boolean {
  return estado === 'Pendiente' || estado === 'EnProceso';
}
export function validarRecibo(data: CrearRecibo): string | null {
  const positive = (id: number) => Number.isSafeInteger(id) && id > 0;
  if (![data.idTipoRecibo, data.idDependenciaOrigen, data.idDependenciaDestino].every(positive)) return 'Seleccioná el tipo, origen y destino.';
  if (data.idDependenciaOrigen === data.idDependenciaDestino) return 'El origen y el destino deben ser diferentes.';
  if (data.idEfectivoEntrega !== null && !positive(data.idEfectivoEntrega)) return 'Seleccioná un efectivo válido.';
  if ((data.numeroExterno?.length ?? 0) > 50) return 'El número externo no puede superar los 50 caracteres.';
  if (!data.equiposIds.length || !data.equiposIds.every(positive) || new Set(data.equiposIds).size !== data.equiposIds.length) return 'Seleccioná al menos un equipo, sin duplicados.';
  return null;
}

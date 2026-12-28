import type { IDependencia } from '../../types/dependencia.types';

/** Cargo permanente y temporal: se elige la dependencia que va a usar los equipos. */
const ENTREGAS = ['03', '04'];
export const esEntrega = (codigo: string | undefined) => !!codigo && ENTREGAS.includes(codigo);

/**
 * Centro que administra la dependencia, si algo de lo que se le entrega es de otro. Null si no hay nada
 * que avisar: es de su centro, no tiene uno asignado o es en sí misma un centro. La API lo vuelve a comprobar.
 */
export function otroCentro(destino: IDependencia | undefined, centros: (number | null | undefined)[]): string | null {
  if (!destino?.idCentro || destino.esCentroDespacho) return null;
  return centros.some(c => c && c !== destino.idCentro) ? destino.centro || `Centro #${destino.idCentro}` : null;
}

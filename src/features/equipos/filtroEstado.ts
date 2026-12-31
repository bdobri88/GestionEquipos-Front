import { grupoDeEstado } from '../dashboard/estadosEquipo';

/** Estados que cumplen a la vez con el grupo y, si se eligió, con el estado. */
export const idsDeEstado = (estados: { id: number | null; nombre: string | null }[], grupo: string, estado?: string): number[] =>
  estados.filter(e => grupoDeEstado(e.nombre) === grupo && (!estado || String(e.id) === estado)).map(e => e.id!);

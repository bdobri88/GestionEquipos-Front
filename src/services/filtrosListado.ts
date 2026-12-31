import type { Cantidad } from './listadoPagina';

/** Sólo las opciones que figuran en algún registro, con cuántos hay. */
export function conCantidad(opciones: { value: string; label: string }[], cantidades: Cantidad[] = []) {
  const cuenta = new Map(cantidades.map(c => [String(c.id ?? c.nombre ?? ''), c.total]));
  return opciones.filter(o => cuenta.has(o.value)).map(o => ({ ...o, label: `${o.label} · ${cuenta.get(o.value)}` }));
}

/** Para quien es de un centro y ve también lo de los demás. */
export const SOLO_PROPIOS = { name: 'propios', label: 'Centro', options: [{ value: 'true', label: 'Los de mi centro' }] };

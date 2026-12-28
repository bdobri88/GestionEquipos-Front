import type { Accesorio, DependenciaAccesorio } from './accesoriosService';

export type OperacionStock = 'ingresar' | 'asignar' | 'devolver';

export const TITULOS: Record<OperacionStock, string> = {
  ingresar: 'Ingresar unidades', asignar: 'Entregar a una dependencia', devolver: 'Devolver al centro',
};

/** Qué se puede hacer con el accesorio según lo que tiene el centro. Uno dado de baja no mueve stock. */
export function operacionesPosibles(a: Accesorio): OperacionStock[] {
  if (!a.activo) return [];
  return ['ingresar', ...(a.cantidadDisponible > 0 ? ['asignar' as const] : []), ...(a.cantidadOperativa > 0 ? ['devolver' as const] : [])];
}

/** Tope de la cantidad; undefined si no hay (ingreso) o si todavía no se eligió de dónde se devuelve. */
export function maximo(operacion: OperacionStock, a: Accesorio, tiene?: DependenciaAccesorio): number | undefined {
  return operacion === 'asignar' ? a.cantidadDisponible : operacion === 'devolver' ? tiene?.cantidadLibre : undefined;
}

/** Mensaje de lo que falta o está mal, o null si se puede registrar. */
export function revisar(operacion: OperacionStock, a: Accesorio, datos: { cantidad: string; documento: string; dependencia: string }, tiene?: DependenciaAccesorio): string | null {
  const cantidad = Number(datos.cantidad);
  const tope = maximo(operacion, a, tiene);
  if (operacion !== 'ingresar' && !Number(datos.dependencia)) return operacion === 'asignar' ? 'Elegí la dependencia que las recibe.' : 'Elegí la dependencia que las devuelve.';
  if (operacion === 'devolver' && !tiene) return 'Esa dependencia no tiene unidades de este accesorio.';
  if (tope === 0) return 'Todas las unidades de esa dependencia están instaladas en móviles. Primero hay que retirarlas del móvil.';
  if (!Number.isSafeInteger(cantidad) || cantidad <= 0) return 'La cantidad tiene que ser un número entero mayor a cero.';
  if (tope !== undefined && cantidad > tope) return operacion === 'asignar' ? `El centro tiene ${tope} disponibles.` : `Esa dependencia puede devolver hasta ${tope}.`;
  if (!Number(datos.documento)) return 'Elegí o cargá el documento de respaldo.';
  return null;
}

/** Cómo queda el disponible del centro después de registrar. */
export function disponibleFinal(operacion: OperacionStock, a: Accesorio, cantidad: number): number {
  return a.cantidadDisponible + (operacion === 'asignar' ? -cantidad : cantidad);
}

/**
 * Clasifica los equipos por la descripción del estado. Los IDs de los estados no son
 * estables entre entornos y el catálogo crece (17 a 20: QRT/REPARADO de Técnica y Radiomóvil),
 * así que no se usan IDs fijos.
 */
const normalizar = (estado: string | null | undefined) =>
  (estado ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toUpperCase();

export type GrupoEstado = 'operativo' | 'reparacion' | 'laboratorio' | 'baja' | 'otro';

export function grupoDeEstado(estado: string | null | undefined): GrupoEstado {
  const e = normalizar(estado);
  if (e === 'OPERATIVO') return 'operativo';
  if (e.includes('BAJA')) return 'baja';
  if (e.includes('LABORATORIO')) return 'laboratorio';
  if (e.startsWith('QRT PARA REPARAR') || e.startsWith('QRT DE') || e.startsWith('REPARADO')) return 'reparacion';
  return 'otro';
}

/** Equipos activos de cada grupo, a partir de cuántos hay en cada estado. */
export function contarPorGrupo(estados: { nombre: string | null; activos: number }[]): Record<GrupoEstado, number> {
  const total: Record<GrupoEstado, number> = { operativo: 0, reparacion: 0, laboratorio: 0, baja: 0, otro: 0 };
  for (const e of estados) total[grupoDeEstado(e.nombre)] += e.activos;
  return total;
}

/** Nombres de los grupos: los usan las tarjetas del Inicio y el filtro de Equipos. */
export const GRUPOS: Record<GrupoEstado, string> = {
  operativo: 'Operativos',
  reparacion: 'En reparación',
  laboratorio: 'En laboratorio',
  baja: 'Bajas',
  otro: 'Otros estados',
};

/**
 * Clasifica los equipos por la descripción del estado. Los IDs de los estados no son
 * estables entre entornos y el catálogo crece (17 a 20: QRT/REPARADO de Técnica MDP y Radiomóvil),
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

export function contarPorGrupo(equipos: { estado?: string | null }[]): Record<GrupoEstado, number> {
  const total: Record<GrupoEstado, number> = { operativo: 0, reparacion: 0, laboratorio: 0, baja: 0, otro: 0 };
  for (const e of equipos) total[grupoDeEstado(e.estado)]++;
  return total;
}

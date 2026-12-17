/** Clase de badge según el estado del equipo, para que se distinga de un vistazo en la tabla. */
export function claseEstadoEquipo(estado?: string | null): string {
  const e = (estado ?? '').toUpperCase();
  if (e === 'DISPONIBLE') return 'badge-operativo';
  if (e === 'OPERATIVO') return 'badge-revision';
  if (e.startsWith('QRT') || e.startsWith('REPARADO') || e === 'HALLADO') return 'badge-mantenimiento';
  if (e.includes('BAJA') || e === 'SUMARIO' || e === 'DESCONOCIDO') return 'badge-fueraservicio';
  return 'badge-neutro';
}

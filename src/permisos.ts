import type { UserRole } from './types/auth.types';

/** Los mismos grupos que usa la API en AppRoles.cs, que es la que decide. Acá sólo ocultan lo que no se puede usar. */
export const ADMINISTRAN: UserRole[] = ['Admin'];
/** El trabajo diario de un centro: equipos, recibos, movimientos y stock. */
export const OPERAN: UserRole[] = ['Admin', 'Patrimonial'];
/** Cargan fichas de reparación. */
export const REPARAN: UserRole[] = [...OPERAN, 'Taller'];

export const ROLES: { value: UserRole; label: string; ayuda: string }[] = [
  { value: 'User', label: 'Consulta', ayuda: 'Mira, sin modificar nada.' },
  { value: 'Patrimonial', label: 'Patrimonial', ayuda: 'Entrega y recibe equipos, y maneja el stock y las fichas de su centro. No da de baja ni administra usuarios o catálogos.' },
  { value: 'Taller', label: 'Taller del Ministerio', ayuda: 'Ve los equipos de todos los centros mientras están en reparación en su área, y carga las fichas.' },
  { value: 'Admin', label: 'Administrador', ayuda: 'Puede hacer todo, dentro del centro que tenga asignado o en todos.' },
];
export const nombreRol = (rol: string | null | undefined) => ROLES.find(r => r.value === rol)?.label ?? rol ?? 'Sin asignar';

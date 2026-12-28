import type { UserRole } from './types/auth.types';

/** Los mismos grupos que usa la API en AppRoles.cs, que es la que decide. Acá sólo ocultan lo que no se puede usar. */
export const ADMINISTRAN: UserRole[] = ['Admin'];
/** El trabajo diario de un centro: equipos, recibos, movimientos y stock. */
export const OPERAN: UserRole[] = ['Admin', 'Patrimonial'];
/** Cargan fichas de reparación. */
export const REPARAN: UserRole[] = [...OPERAN, 'Tecnico', 'Taller'];
/** Miran los recibos; los hacen sólo los que operan. */
export const VEN_RECIBOS: UserRole[] = [...OPERAN, 'Tecnico'];
/** Trabajan en un solo centro de despacho: no pueden ver todos. */
export const DE_UN_CENTRO: string[] = ['Patrimonial', 'Tecnico'];

export const ROLES: { value: UserRole; label: string; ayuda: string }[] = [
  { value: 'User', label: 'Consulta', ayuda: 'Mira, sin modificar nada.' },
  { value: 'Patrimonial', label: 'Patrimonial', ayuda: 'Entrega y recibe equipos, y maneja el stock y las fichas de su centro. No da de baja ni administra usuarios o catálogos.' },
  { value: 'Tecnico', label: 'Técnico', ayuda: 'Carga las fichas de reparación de la Técnica de su centro, y mira equipos, recibos e instalaciones.' },
  { value: 'Taller', label: 'Taller del Ministerio', ayuda: 'Ve los equipos de todos los centros mientras están en reparación en su área, y carga las fichas.' },
  { value: 'Admin', label: 'Administrador', ayuda: 'Puede hacer todo, dentro del centro que tenga asignado o en todos.' },
];
export const nombreRol = (rol: string | null | undefined) => ROLES.find(r => r.value === rol)?.label ?? rol ?? 'Sin asignar';

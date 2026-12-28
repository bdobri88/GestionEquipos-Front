import type { UserRole } from './types/auth.types';

/** Los mismos grupos que usa la API en AppRoles.cs, que es la que decide. Acá sólo ocultan lo que no se puede usar. */
export const ADMINISTRAN: UserRole[] = ['Admin'];
/** El trabajo diario de un centro: equipos, recibos, movimientos, stock, móviles y eventos. */
export const OPERAN: UserRole[] = ['Admin', 'Patrimonial'];
/** Instalan en los móviles e ingresan equipos a reparación. */
export const INSTALAN: UserRole[] = [...OPERAN, 'Tecnico'];
/** Cargan fichas de reparación. */
export const REPARAN: UserRole[] = [...INSTALAN, 'Taller'];
/** Consultan recibos y movimientos: todos menos el Taller, que ve los equipos sólo mientras los repara. */
export const VEN_RECIBOS: UserRole[] = [...INSTALAN, 'User'];
/** Trabajan en un solo centro de despacho: no pueden ver todos. */
export const DE_UN_CENTRO: string[] = ['Patrimonial', 'Tecnico'];

export const ROLES: { value: UserRole; label: string; ayuda: string }[] = [
  { value: 'User', label: 'Consulta', ayuda: 'Ve todo menos usuarios y auditoría. Sólo puede agregar observaciones.' },
  { value: 'Patrimonial', label: 'Patrimonial', ayuda: 'Hace el trabajo diario de su centro: equipos, recibos, movimientos, stock, móviles, eventos y fichas. No da de baja desde las fichas de equipos ni administra usuarios o catálogos.' },
  { value: 'Tecnico', label: 'Técnico', ayuda: 'Instala y retira equipos y componentes en los móviles, ingresa equipos a reparación y carga las fichas de la Técnica de su centro. El resto lo consulta.' },
  { value: 'Taller', label: 'Taller del Ministerio', ayuda: 'Ve los equipos de todos los centros mientras están en reparación en su área, y carga las fichas.' },
  { value: 'Admin', label: 'Administrador', ayuda: 'Puede hacer todo, dentro del centro que tenga asignado o en todos.' },
];
export const nombreRol = (rol: string | null | undefined) => ROLES.find(r => r.value === rol)?.label ?? rol ?? 'Sin asignar';

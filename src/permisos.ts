import type { UserRole } from './types/auth.types';

/** Los mismos grupos que usa la API en AppRoles.cs, que es la que decide. Acá solo ocultan lo que no se puede usar. */
export const ADMINISTRAN: UserRole[] = ['Admin'];
/** El trabajo diario: equipos, recibos, movimientos, stock, móviles y eventos. */
export const OPERAN: UserRole[] = ['Admin', 'Patrimonial'];
/** Instalan en los móviles e ingresan equipos a reparación. */
export const INSTALAN: UserRole[] = [...OPERAN, 'Tecnico'];

export const ROLES: { value: UserRole; label: string; ayuda: string }[] = [
  { value: 'User', label: 'Consulta', ayuda: 'Ve todo menos usuarios y auditoría. Solo puede agregar observaciones.' },
  { value: 'Tecnico', label: 'Técnico', ayuda: 'Instala y retira equipos y componentes en los móviles, e ingresa equipos a reparación. El resto lo consulta.' },
  { value: 'Patrimonial', label: 'Patrimonial', ayuda: 'Hace el trabajo diario: equipos, recibos, movimientos, stock, móviles y eventos. No da de baja desde las fichas ni administra usuarios o catálogos.' },
  { value: 'Admin', label: 'Administrador', ayuda: 'Puede hacer todo.' },
];
export const nombreRol = (rol: string | null | undefined) => ROLES.find(r => r.value === rol)?.label ?? rol ?? 'Sin asignar';

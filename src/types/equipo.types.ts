import type { IDependencia } from './dependencia.types';

/**
 * Modelo adaptado 1:1 con la entidad C# .NET "ModelosEquipo" y PostgreSQL
 */
export interface ModeloEquipo {
  idModelo: number;
  marca?: string;              // ej: "Motorola"
  modelo?: string;             // Columna en BD: "APX 2000", "APX 3000", "XTL 1500", "XTS 2500"
  nombre?: string;             // Alias compatible en UI
  tipo?: string;               // ej: "Portátil / Handy", "Base Móvil", "Base Fija"
  descripcion?: string;
  activo?: boolean;
}

/**
 * Modelo adaptado 1:1 con la entidad C# .NET "EstadosEquipo" y PostgreSQL
 */
export interface EstadoEquipoNet {
  idEstadoEquipo?: number;     // Columna en BD
  idEstado?: number;           // Alias compatible en UI
  descripcion?: string;        // Columna en BD: "Operativo", "En Mantenimiento", etc.
  nombre?: string;             // Alias compatible en UI
  color?: string;
  activo?: boolean;
}

/**
 * Modelo adaptado 1:1 con la entidad C# .NET "Equipo" del Ministerio de Seguridad
 */
export interface IEquipo {
  marcaModelo?: string | null;
  modelo?: string | null;
  idCategoria?: number;
  categoria?: string | null;
  /** Falta si la API es anterior a las categorías: todo es de radio. */
  usaDatosRadio?: boolean;
  llevaResponsable?: boolean;
  /** Efectivo que lo tiene a su nombre. */
  responsable?: string | null;
  idTipoInstalacion?: number | null;
  tipoInstalacion?: string | null;
  estado?: string | null;
  idEquipo: number;
  serie?: string | null;
  idModelo?: number | null;
  
  // Nuevo nombre en BD: identi_logico (anteriormente idLog)
  identiLogico?: number | null;
  idLog?: number | null;       // Fallback de compatibilidad
  
  alias?: string | null;       // ej: "Móvil Patrulla 104", "Handy Táctico UTOI"
  programacion?: string | null;// ej: "P25 Fase II - Flota AMBA v14.2"
  tipoInst?: number | null;    // 1 = Handy / Portátil, 2 = Base Móvil, 3 = Base Fija / Repetidora
  idEstado?: number | null;

  // Claves foráneas a Dependencia en PostgreSQL
  idCustodia?: number | null;
  custodia?: string | number | null; // Dependencia a cargo (texto para UI o fallback)

  idCargo?: number | null;
  cargo?: number | string | null;    // Cargo patrimonial

  idPropietario?: number | null;
  propietario?: string | null;       // Entidad propietaria (ej: "Ministerio de Seguridad PBA")

  idCentro?: number | null;          // Centro de despacho que lo administra
  centro?: string | null;

  // Campos de auditoría PostgreSQL
  activo: boolean;
  fechaCreacion?: string;
  fechaModificacion?: string | null;
  creadoPor?: number | null;
  modificadoPor?: number | null;

  // Objetos de navegación de Entity Framework
  idModeloNavigation?: ModeloEquipo | null;
  idEstadoNavigation?: EstadoEquipoNet | null;
  idCustodiaNavigation?: IDependencia | null;
  idCargoNavigation?: IDependencia | null;
}

export interface IEquipoCreateDto {
  serie: string;
  idModelo: number;
  identiLogico: number | null;
  alias: string;
  programacion: string;
  idTipoInstalacion: number | null;
  idPropietario: number;
  idCustodia: number | null;
  idCargo: number | null;
  /** Si falta, la API lo deduce de quien tiene el equipo. */
  idCentro?: number;
}
export type IEquipoUpdateDto = Partial<Omit<IEquipoCreateDto, 'idCentro'>> & { idEquipo: number; activo?: boolean };
export interface ITipoInstalacion { idTipoInstalacion: number; descripcion: string }

export type TipoInstalacionDesc = 'Handy / Portátil' | 'Base Móvil (Patrulla)' | 'Base Fija (Comisaría)' | 'Repetidora';

export interface IEquipoFiltros {
  busqueda?: string;
  idModelo?: number | 'Todos';
  tipoInst?: number | 'Todos';
  idEstado?: number | 'Todos';
}

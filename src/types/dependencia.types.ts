/**
 * Interfaces para el ABM de Dependencias (Ministerio de Seguridad / PBA)
 * Compatible con la entidad C# Dependencia.cs, DependenciaDto.cs y PostgreSQL
 */
export interface IDependencia {
  idDependencia: number;
  nombre: string;
  idSuperintendencia?: number | null;
  calle?: string | null;
  numero?: string | null;
  idLocalidad: number;
  localidad?: string | null;      // Proyección desde Localidad.Nombre
  partido?: string | null;        // Proyección desde Localidad.Partido
  activo?: boolean;               // Auditoría / estado activo
  /** El usuario lo puede corregir, si su rol lo permite: es de su centro o ve todos. */
  modificable?: boolean;
  esCentroDespacho?: boolean;     // Administra equipos de otras dependencias
  idCentro?: number | null;       // Centro que administra sus equipos
  centro?: string | null;

  // Campos complementarios / compatibles con vistas
  codigo?: string | null;
  direccion?: string | null;
  telefono?: string | null;
  departamentoOJurisdiccion?: string | null;
  estado?: boolean | string | null;
}

export interface IDependenciaCreateDto {
  nombre: string;
  calle: string;
  numero: string;
  idLocalidad: number;
  idSuperintendencia?: number | null;

  // Campos opcionales para compatibilidad
  codigo?: string;
  direccion?: string;
  localidad?: string;
  partido?: string;
  telefono?: string;
  departamentoOJurisdiccion?: string;
}

export interface IDependenciaUpdateDto extends Partial<IDependenciaCreateDto> {
  idDependencia: number;
  activo?: boolean;
  estado?: boolean;
}

export interface IDependenciaFiltros {
  busqueda?: string;
  localidad?: string | 'Todas';
  idLocalidad?: number | 'Todas';
  activo?: boolean;
}

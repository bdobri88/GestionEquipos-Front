/**
 * Interfaces para la entidad Efectivo de la Policía de la Provincia de Buenos Aires
 * Mapeadas 1:1 con Efectivo.cs, EfectivoDto.cs y CreateEfectivoCommand.cs del backend .NET
 */

export interface IEfectivo {
  idEfectivo: number;
  jerarquia: string;
  legajo: number;
  cargo: string;
  apellido: string;
  nombres: string;
  idDependencia: number;
  dependenciaNombre?: string | null;
  activo: boolean;
}

export interface IEfectivoCreateDto {
  jerarquia: string;
  legajo: number;
  cargo: string;
  apellido: string;
  nombres: string;
  idDependencia: number;
}

export interface IEfectivoUpdateDto {
  idEfectivo: number;
  jerarquia?: string;
  legajo?: number;
  cargo?: string;
  apellido?: string;
  nombres?: string;
  idDependencia?: number;
  activo?: boolean;
}

export interface IEfectivoFiltros {
  busqueda?: string;
  idDependencia?: number | 'Todas';
  jerarquia?: string | 'Todas';
}

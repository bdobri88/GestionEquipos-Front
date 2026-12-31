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
  /** El usuario lo puede corregir, si su rol lo permite: es de su centro o ve todos. */
  modificable?: boolean;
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

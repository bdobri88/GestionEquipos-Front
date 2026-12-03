export interface IModeloEquipoCreateDto {
  marca: string;
  modelo: string;
  tipo?: string | null;
  descripcion?: string | null;
}

export interface IModeloEquipo extends IModeloEquipoCreateDto {
  idModelo: number;
  activo: boolean;
}

export type IModeloEquipoUpdateDto = IModeloEquipo;

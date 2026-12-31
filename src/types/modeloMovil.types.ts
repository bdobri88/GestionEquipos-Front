export interface IModeloMovilCreateDto {
  marca: string;
  modelo: string;
  tipo?: string | null;
}

export interface IModeloMovil extends IModeloMovilCreateDto {
  idModeloMovil: number;
  activo: boolean;
  /** Falso para quien es de un centro y no el único: lo usan todos. */
  modificable?: boolean;
}

export type IModeloMovilUpdateDto = IModeloMovil;

export interface IModeloMovilCreateDto {
  marca: string;
  modelo: string;
  tipo?: string | null;
}

export interface IModeloMovil extends IModeloMovilCreateDto {
  idModeloMovil: number;
  activo: boolean;
}

export type IModeloMovilUpdateDto = IModeloMovil;

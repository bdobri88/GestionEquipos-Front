export interface IModeloEquipoCreateDto {
  marca: string;
  modelo: string;
  tipo?: string | null;
  descripcion?: string | null;
  idCategoria?: number;
}

export interface IModeloEquipo extends IModeloEquipoCreateDto {
  idModelo: number;
  activo: boolean;
  /** Falso para quien es de un centro y no el único: lo usan todos. */
  modificable?: boolean;
  categoria?: string | null;
  /** Falta si la API es anterior a las categorías: todo es de radio. */
  usaDatosRadio?: boolean;
}

export type IModeloEquipoUpdateDto = IModeloEquipo;

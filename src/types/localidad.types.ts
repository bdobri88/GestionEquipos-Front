/**
 * Interfaz para la entidad Localidades de la Provincia de Buenos Aires
 * Mapeada 1:1 con la tabla PostgreSQL "localidades" y C# "Localidad.cs"
 */
export interface ILocalidad {
  idLocalidad: number;
  nombre: string;
  partido: string;
  activo: boolean;
  /** Falso para quien es de un centro y no el único: lo usan todos. */
  modificable?: boolean;
}

export interface ILocalidadCreateDto {
  nombre: string;
  partido: string;
}

export interface ILocalidadUpdateDto extends ILocalidadCreateDto {
  idLocalidad: number;
  activo: boolean;
}


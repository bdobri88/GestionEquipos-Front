/**
 * Interfaz para la entidad Localidades de la Provincia de Buenos Aires
 * Mapeada 1:1 con la tabla PostgreSQL "localidades" y C# "Localidad.cs"
 */
export interface ILocalidad {
  idLocalidad: number;
  nombre: string;
  partido: string;
  activo: boolean;
}

/**
 * Localidades de referencia predefinidas para la Provincia de Buenos Aires
 */
export const LOCALIDADES_PBA: ILocalidad[] = [
  { idLocalidad: 1, nombre: 'La Plata', partido: 'La Plata', activo: true },
  { idLocalidad: 2, nombre: 'San Martín', partido: 'General San Martín', activo: true },
  { idLocalidad: 3, nombre: 'San Justo', partido: 'La Matanza', activo: true },
  { idLocalidad: 4, nombre: 'Quilmes', partido: 'Quilmes', activo: true },
  { idLocalidad: 5, nombre: 'Brandsen', partido: 'Brandsen', activo: true },
  { idLocalidad: 6, nombre: 'Lomas de Zamora', partido: 'Lomas de Zamora', activo: true },
  { idLocalidad: 7, nombre: 'Morón', partido: 'Morón', activo: true },
  { idLocalidad: 8, nombre: 'Mar del Plata', partido: 'General Pueyrredón', activo: true },
  { idLocalidad: 9, nombre: 'Bahía Blanca', partido: 'Bahía Blanca', activo: true },
  { idLocalidad: 10, nombre: 'Tigre', partido: 'Tigre', activo: true },
  { idLocalidad: 11, nombre: 'San Isidro', partido: 'San Isidro', activo: true },
  { idLocalidad: 12, nombre: 'Avellaneda', partido: 'Avellaneda', activo: true },
  { idLocalidad: 13, nombre: 'Lanús', partido: 'Lanús', activo: true },
  { idLocalidad: 14, nombre: 'San Nicolás', partido: 'San Nicolás', activo: true },
  { idLocalidad: 15, nombre: 'Pergamino', partido: 'Pergamino', activo: true },
  { idLocalidad: 16, nombre: 'Olavarría', partido: 'Olavarría', activo: true },
  { idLocalidad: 17, nombre: 'Tandil', partido: 'Tandil', activo: true },
  { idLocalidad: 18, nombre: 'Campana', partido: 'Campana', activo: true },
  { idLocalidad: 19, nombre: 'Zárate', partido: 'Zárate', activo: true },
  { idLocalidad: 20, nombre: 'Pilar', partido: 'Pilar', activo: true },
];

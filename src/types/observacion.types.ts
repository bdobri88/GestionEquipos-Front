export type TipoEntidadObservada = 'Dependencia' | 'ModeloMovil' | 'ModeloEquipo' | 'Movil' | 'Equipo';

export interface IObservacion {
  idObservacion: number;
  tipoEntidad: TipoEntidadObservada;
  entidadId: number;
  texto: string;
  fechaCreacion: string;
  creadoPorId: number;
  creadoPorNombre: string;
}

export interface IObservacionCreateDto {
  tipoEntidad: TipoEntidadObservada;
  entidadId: number;
  texto: string;
}

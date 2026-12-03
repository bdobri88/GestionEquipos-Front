export type EstadoRecibo = 'Pendiente' | 'EnProceso' | 'Completado';
export interface TipoRecibo { idTipoRecibo: number; codigo: string; descripcion: string }
export interface FiltrosRecibos { estado?: EstadoRecibo; idTipoRecibo?: number; pageNumber: number; pageSize: number }
export interface ReciboLista {
  idRecibo: number; numeroSistema: number; numeroExterno: string | null; estado: EstadoRecibo;
  codigoTipoRecibo: string; tipoRecibo: string; dependenciaOrigen: string | null;
  dependenciaDestino: string | null; fechaCreacion: string; cantidadEquipos: number;
}
export interface PaginaRecibos { items: ReciboLista[]; totalCount: number; pageNumber: number; pageSize: number; totalPages: number }
export interface CrearRecibo {
  idTipoRecibo: number;
  numeroExterno: string | null;
  idDependenciaOrigen: number;
  idDependenciaDestino: number;
  idEfectivoEntrega: number | null;
  equiposIds: number[];
}
export interface ReciboEquipo {
  idEquipo: number;
  identiLogico?: number | null;
  datosNoDisponibles?: boolean;
  serie: string | null;
  alias: string | null;
  marca: string | null;
  modelo: string | null;
  idMovimiento: number | null;
  codigoMovimiento: string | null;
  descripcionMovimiento: string | null;
  fechaMovimiento: string | null;
}
export interface ReciboDetalle {
  idRecibo: number;
  numeroSistema: number;
  numeroExterno: string | null;
  estado: EstadoRecibo;
  idDocumento: number;
  idTipoRecibo: number;
  tipoRecibo: string;
  codigoTipoRecibo: string;
  idDependenciaOrigen: number | null;
  dependenciaOrigen: string | null;
  idDependenciaDestino: number | null;
  dependenciaDestino: string | null;
  idEfectivoEntrega: number | null;
  jerarquiaEfectivoEntrega: string | null;
  idEfectivoRecibe: number | null;
  jerarquiaEfectivoRecibe: string | null;
  fechaCreacion: string;
  equipos: ReciboEquipo[];
}
export interface EstadoOpcion { idEstado: number; codigo: string; descripcion: string }
export interface OpcionesCompletadoEquipo {
  idEquipo: number; serie: string | null; estadoActual: EstadoOpcion; estadoRetorno: EstadoOpcion | null;
  estadosDestinoPermitidos: EstadoOpcion[]; requiereEleccion: boolean;
}
export interface EstadoDestinoEquipo { idEquipo: number; idEstadoDestino: number }

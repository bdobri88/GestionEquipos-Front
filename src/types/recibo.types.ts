export type EstadoRecibo = 'Pendiente' | 'EnProceso' | 'Completado' | 'Anulado';
export interface TipoRecibo { idTipoRecibo: number; codigo: string; descripcion: string }
export interface FiltrosRecibos { estado?: EstadoRecibo; idTipoRecibo?: number; assetCargado?: boolean; pageNumber: number; pageSize: number }
export interface ReciboLista {
  idRecibo: number; numeroSistema: number; numeroRecibo: string; numeroExterno: string | null; estado: EstadoRecibo;
  codigoTipoRecibo: string; tipoRecibo: string; dependenciaOrigen: string | null;
  dependenciaDestino: string | null; fechaCreacion: string; cantidadEquipos: number; equiposConAsset: number;
}
export interface PaginaRecibos { items: ReciboLista[]; totalCount: number; pageNumber: number; pageSize: number; totalPages: number }
export interface CrearRecibo {
  idTipoRecibo: number;
  numeroExterno: string | null;
  idDependenciaOrigen: number;
  idDependenciaDestino: number;
  idEfectivoEntrega: number | null;
  equiposIds: number[];
  /** Sólo para préstamo temporal (02) y cargo temporal (04); en otros tipos la API responde 400. */
  idEvento?: number;
  vigenciaDesde?: string;
  vigenciaHasta?: string;
}
export type Instalacion = 'MOVIL' | 'FIJA' | 'NO';
export interface ReciboAccesorio {
  idAccesorio: number; tipo: string | null; marca: string | null; modelo: string | null; cantidad: number; cantidadDisponible: number;
}
export interface DatosEntrega {
  equipos: { idEquipo: number; instalacion: Instalacion; ro: number | null; vehiculo: string | null }[];
  accesorios: { idAccesorio: number; cantidad: number }[];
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
  numeroAsset?: number | null;
  tipoInstalacion?: string | null;
  /** Vacío: no se indicó si se instala. */
  instalacion?: Instalacion | null;
  /** Móvil registrado con ese RO, si existe. */
  idMovil?: number | null;
  ro?: number | null;
  vehiculo?: string | null;
}
export interface ReciboDetalle {
  idRecibo: number;
  numeroSistema: number; numeroRecibo: string;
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
  idEvento?: number | null;
  evento?: string | null;
  vigenciaDesde?: string | null;
  vigenciaHasta?: string | null;
  /** Solo los cargos llevan instalación; los accesorios, además, tienen que salir del centro. */
  admiteInstalacion?: boolean;
  admiteAccesorios?: boolean;
  equipos: ReciboEquipo[];
  accesorios?: ReciboAccesorio[];
}
export interface EstadoOpcion { idEstado: number; codigo: string; descripcion: string }
export interface OpcionesCompletadoEquipo {
  idEquipo: number; serie: string | null; estadoActual: EstadoOpcion; estadoRetorno: EstadoOpcion | null;
  estadosDestinoPermitidos: EstadoOpcion[]; requiereEleccion: boolean;
}
export interface EstadoDestinoEquipo { idEquipo: number; idEstadoDestino: number }
/** Tipos que sirven para los equipos elegidos. `idDestinoFijo` viene cuando hay un solo destino posible. */
export interface TipoDisponible extends TipoRecibo { idDestinoFijo: number | null }
export interface TiposDisponibles {
  tipos: TipoDisponible[];
  equipos: { idEquipo: number; serie: string | null; estado: string; tipos: string[] }[];
}

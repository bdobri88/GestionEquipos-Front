export type EstadoRecibo = 'Pendiente' | 'EnProceso' | 'Completado' | 'Anulado';
export interface TipoRecibo { idTipoRecibo: number; codigo: string; descripcion: string }
export interface FiltrosRecibos { estado?: EstadoRecibo; idTipoRecibo?: number; assetCargado?: boolean; pageNumber: number; pageSize: number }
export interface ReciboLista {
  idRecibo: number; numeroSistema: number; numeroRecibo: string;
  /** Centro que lo emitió: cada uno numera los suyos. */
  idCentro: number | null; centro: string | null; esDeMiCentro: boolean; numeroExterno: string | null; estado: EstadoRecibo;
  codigoTipoRecibo: string; tipoRecibo: string; dependenciaOrigen: string | null;
  dependenciaDestino: string | null; fechaCreacion: string; cantidadEquipos: number; equiposConAsset: number;
  /** Unidades de accesorios que se entregan o se transfieren. */
  cantidadAccesorios?: number;
  /** Transferencia ya entregada que tiene que recibir el centro del usuario. */
  paraRecibir?: boolean;
}
export interface PaginaRecibos { items: ReciboLista[]; totalCount: number; pageNumber: number; pageSize: number; totalPages: number }
export interface CrearRecibo {
  idTipoRecibo: number;
  numeroExterno: string | null;
  idDependenciaOrigen: number;
  idDependenciaDestino: number;
  idEfectivoEntrega: number | null;
  equiposIds: number[];
  /** Entregar aunque la dependencia de destino sea de otro centro. */
  confirmado?: boolean;
  /** Sólo para préstamo temporal (02) y cargo temporal (04); en otros tipos la API responde 400. */
  idEvento?: number;
  vigenciaDesde?: string;
  vigenciaHasta?: string;
  /** Sólo en transferencias entre centros (32), que pueden no llevar equipos. */
  accesorios?: { idAccesorio: number; cantidad: number }[];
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
  /** Con false no lleva alias ni ID lógico. */
  usaDatosRadio?: boolean;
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
  numeroSistema: number; numeroRecibo: string; idCentro: number | null; centro: string | null;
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
  /** En una entrega sin terminar, el centro del destino si no es el que entrega. */
  otroCentroDestino?: string | null;
  idEfectivoEntrega: number | null;
  jerarquiaEfectivoEntrega: string | null;
  idEfectivoRecibe: number | null;
  jerarquiaEfectivoRecibe: string | null;
  fechaCreacion: string;
  idEvento?: number | null;
  evento?: string | null;
  vigenciaDesde?: string | null;
  vigenciaHasta?: string | null;
  /** Solo los cargos llevan instalación; los accesorios, además, tienen que salir de un centro hacia una dependencia. */
  admiteInstalacion?: boolean;
  admiteAccesorios?: boolean;
  equipos: ReciboEquipo[];
  accesorios?: ReciboAccesorio[];
  /** Qué puede hacer el usuario. En una transferencia, el origen modifica y el destino completa. La API anterior no los informa. */
  puedeModificar?: boolean;
  puedeCompletar?: boolean;
  /** False si los equipos ya son de otro centro: el número lo carga ese. */
  puedeCargarAsset?: boolean;
}
export interface EstadoOpcion { idEstado: number; codigo: string; descripcion: string }
export interface OpcionesCompletadoEquipo {
  idEquipo: number; serie: string | null; estadoActual: EstadoOpcion; estadoRetorno: EstadoOpcion | null;
  estadosDestinoPermitidos: EstadoOpcion[]; requiereEleccion: boolean;
}
export interface EstadoDestinoEquipo { idEquipo: number; idEstadoDestino: number }
/** Tipos que sirven para los equipos elegidos. `idDestinoFijo` viene cuando hay un solo destino posible. */
export interface TipoDisponible extends TipoRecibo { idDestinoFijo: number | null; /** Si está, el destino se elige sólo entre estas dependencias. */ destinosPosibles?: number[] | null }
export interface TiposDisponibles {
  tipos: TipoDisponible[];
  equipos: { idEquipo: number; serie: string | null; estado: string; tipos: string[]; idCentro?: number }[];
}

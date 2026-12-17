export interface EquipoSeleccionable {
  idEquipo: number;
  serie: string;
  marca: string | null;
  modelo: string | null;
  alias: string | null;
  estado: string | null;
  propietario: string | null;
  cargo: string | null;
  custodia: string | null;
  puedeAsignarse: boolean;
  motivoNoAsignable: string | null;
}
export interface BusquedaEquipos {
  serie?: string;
  idModelo?: number;
  idEstado?: number;
  idDependencia?: number;
  soloSeleccionables?: boolean;
  pageNumber: number;
  pageSize: number;
}
export interface PaginaEquipos {
  items: EquipoSeleccionable[];
  pageNumber: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}
export interface EstadoEquipo {
  idEstado: number;
  descripcion: string;
  admiteRecibo: boolean;
  cantidadEquipos: number;
}

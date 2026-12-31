import { apiClient } from '../../services/apiClient';
import { unwrapResponse } from '../../services/apiResponse';

export interface EquipoInstalado { idEquipo: number; serie: string; desde: string | null; tipoInstalacion: string | null }
export interface EquipoDisponibleInstalacion { idEquipo: number; serie: string; tipoInstalacion: string }
export interface ComponenteInstalado {
  idAccesorio: number; nombre: string; cantidadRequerida: number;
  cantidadInstalada: number; cantidadLibreDependencia: number; cantidadQrtCentro: number; idDependencia: number | null;
}
export interface HistorialEquipoMovil {
  idHistorialEquipo: number; idMovil: number; ro: number | null;
  idEquipo: number; serie: string; desde: string | null; hasta: string | null;
}
export interface EventoInstalacion {
  idEvento: number; accion: string; idEquipo: number | null; idAccesorio: number | null;
  cantidad: number; cantidadAnterior: number | null; fecha: string;
  creadoPor: number; idDocumento: number | null; idDependenciaDestino: number | null; observaciones: string | null;
}
export interface InstalacionMovil {
  idMovil: number; ro: number | null; idDependencia: number | null; idModeloMovil: number | null; estado: 'sin_instalar' | 'parcial' | 'completa';
  instalacionAnteriorSinConciliar: boolean;
  equiposActuales: EquipoInstalado[]; equiposDisponibles: EquipoDisponibleInstalacion[]; componentes: ComponenteInstalado[];
  historialEquipos: HistorialEquipoMovil[]; eventos: EventoInstalacion[];
  /** Falso si el móvil es de otro centro: se instala, pero no se cambian sus requisitos. */
  modificable?: boolean;
}
export interface ComponentePlantilla { idAccesorio: number; nombre: string; cantidadRequerida: number }
export interface PlantillaInstalacion { idModeloMovil: number; modelo: string; activo: boolean; componentes: ComponentePlantilla[]; modificable?: boolean }
export interface OperacionInstalacion {
  accion: string; idEquipo?: number; idAccesorio?: number; cantidad?: number;
  idDocumento?: number; observaciones?: string;
  componentesQrt?: { idAccesorio: number; cantidad: number }[];
}

export const instalacionesService = {
  async movil(id: number): Promise<InstalacionMovil> {
    return unwrapResponse<InstalacionMovil>((await apiClient.get(`/Moviles/${id}/instalacion`)).data);
  },
  async historialEquipo(id: number): Promise<HistorialEquipoMovil[]> {
    return unwrapResponse<HistorialEquipoMovil[]>((await apiClient.get(`/Equipos/${id}/historial-moviles`)).data);
  },
  async registrar(id: number, operacion: OperacionInstalacion): Promise<void> {
    unwrapResponse((await apiClient.post(`/Moviles/${id}/instalacion/operaciones`, operacion)).data);
  },
  async plantilla(idModeloMovil: number): Promise<PlantillaInstalacion> {
    return unwrapResponse<PlantillaInstalacion>((await apiClient.get(`/ModelosMovil/${idModeloMovil}/plantilla-instalacion`)).data);
  },
  async guardarPlantilla(idModeloMovil: number, componentes: { idAccesorio: number; cantidadRequerida: number }[]): Promise<void> {
    unwrapResponse((await apiClient.put(`/ModelosMovil/${idModeloMovil}/plantilla-instalacion`, { componentes })).data);
  },
  async aplicarPlantilla(idMovil: number): Promise<void> {
    unwrapResponse((await apiClient.post(`/Moviles/${idMovil}/instalacion/aplicar-plantilla`)).data);
  },
};

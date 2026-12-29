import { apiClient } from '../../services/apiClient';
import { unwrapResponse } from '../../services/apiResponse';

export type Resultado = 'REPARADO' | 'SIN_REPARACION' | 'DERIVADO';
export interface Repuesto { descripcion: string; cantidad: number }
export interface Recepcion { fecha: string; recibidoPor: string }
export interface Reparacion {
  idReparacion: number; idEquipo: number; /** Falta con una API anterior. */ idModelo?: number; serie: string | null; modelo: string | null; estadoEquipo: string | null; centro: string | null;
  codigoIngreso: string; taller: string;
  /** null si ya estaba en reparación al cargar el sistema. */
  fechaIngreso: string | null;
  fallaInformada: string; diagnostico: string | null; trabajoRealizado: string | null;
  idTecnico: number | null; tecnico: string | null;
  resultado: Resultado | null; fechaCierre: string | null; fechaCreacion: string; registradoPor: string | null;
  /** null si el área no confirmó que lo recibió; falta con una API anterior. */
  recepcion?: Recepcion | null;
  repuestos: Repuesto[];
}
export interface EquipoEnTaller {
  idEquipo: number; serie: string | null; alias: string | null; modelo: string | null; estado: string | null; centro: string | null; cargo: string | null;
  /** null si salió del taller y quedó la ficha abierta. */
  codigoIngreso: string | null; taller: string | null; desde: string | null;
  idReparacion: number | null; codigoIngresoFicha: string | null; tecnico: string | null;
  // Los que siguen faltan con una API anterior.
  /** false si ya estaba en reparación al cargar el sistema: no hay qué recibir. */
  conIngreso?: boolean;
  enviadoPor?: string | null;
  /** Lo que escribió quien registró el ingreso. */
  observaciones?: string | null;
  recepcion?: Recepcion | null;
  /** Ficha ya cerrada de este ingreso: falta registrar la salida. */
  idReparacionCerrada?: number | null; resultado?: Resultado | null;
}
export interface FiltrosReparaciones { pageNumber: number; pageSize: number; idEquipo?: number; abiertas?: boolean; codigoIngreso?: string; serie?: string }
export interface PaginaReparaciones { items: Reparacion[]; totalCount: number; totalPages: number; pageNumber: number; pageSize: number }
export interface DatosFicha { fallaInformada: string; diagnostico: string; trabajoRealizado: string; idTecnico: number | null; repuestos: Repuesto[] }

export const RESULTADOS: { value: Resultado; label: string; ayuda: string }[] = [
  { value: 'REPARADO', label: 'Reparado', ayuda: 'Quedó funcionando.' },
  { value: 'SIN_REPARACION', label: 'Sin reparación', ayuda: 'No se pudo o no conviene reparar.' },
  { value: 'DERIVADO', label: 'Derivado a otra área', ayuda: 'Sigue en otra área, que abre su propia ficha.' },
];
export const nombreResultado = (r: Resultado | null) => RESULTADOS.find(x => x.value === r)?.label ?? 'Abierta';
/** La del centro de cada equipo: es la única área donde carga fichas el rol Técnico. */
export const TECNICA = '05';
export const TALLERES = [{ codigo: '05', nombre: 'Técnica' }, { codigo: '06', nombre: 'Radiomóvil' }, { codigo: '31', nombre: 'Laboratorio LP' }];

export const reparacionesService = {
  async enTaller() { return unwrapResponse<EquipoEnTaller[]>((await apiClient.get('/reparaciones/en-taller')).data); },
  async pendientes() { return unwrapResponse<{ porRecibir: number; sinFicha: number }>((await apiClient.get('/reparaciones/pendientes')).data); },
  async recibir(idEquipo: number) { unwrapResponse((await apiClient.post(`/reparaciones/en-taller/${idEquipo}/recepcion`)).data); },
  async list(params: FiltrosReparaciones, signal?: AbortSignal) {
    const data = unwrapResponse<PaginaReparaciones>((await apiClient.get('/reparaciones', { params, signal })).data);
    if (!data || !Array.isArray(data.items) || !Number.isInteger(data.totalPages)) throw new Error('Respuesta de reparaciones inválida.');
    return data;
  },
  async get(id: number) { return unwrapResponse<Reparacion>((await apiClient.get('/reparaciones/' + id)).data); },
  async abrir(idEquipo: number, fallaInformada: string, idTecnico: number | null) {
    return unwrapResponse<number>((await apiClient.post('/reparaciones', { idEquipo, fallaInformada, idTecnico })).data);
  },
  /** Con un resultado, además de guardar cierra la ficha. */
  async guardar(id: number, datos: DatosFicha, resultado?: Resultado) {
    unwrapResponse((await apiClient.put('/reparaciones/' + id, { ...datos, ...(resultado ? { resultado } : {}) })).data);
  },
  async reabrir(id: number) { unwrapResponse((await apiClient.post(`/reparaciones/${id}/reapertura`)).data); },
};

/** Días completos desde que entró; null si no se sabe. */
export function diasEnTaller(desde: string | null, ahora = new Date()): number | null {
  if (!desde) return null;
  return Math.max(0, Math.floor((ahora.getTime() - new Date(desde).getTime()) / 86400000));
}
export const textoDias = (dias: number | null) => dias === null ? 'Sin fecha' : dias === 0 ? 'Hoy' : dias === 1 ? '1 día' : `${dias} días`;

/** Qué hay que hacer con ese equipo. */
export function situacionFicha(e: EquipoEnTaller): 'por-recibir' | 'sin-ficha' | 'abierta' | 'terminada' | 'por-cerrar' {
  if (e.idReparacion === null) return e.idReparacionCerrada ? 'terminada' : e.conIngreso && !e.recepcion ? 'por-recibir' : 'sin-ficha';
  return e.codigoIngreso === e.codigoIngresoFicha ? 'abierta' : 'por-cerrar';
}

/** Las filas vacías no se envían; una a medio cargar es un error, para no perderla. */
export function repuestosParaEnviar(filas: { descripcion: string; cantidad: string }[]): Repuesto[] {
  return filas.filter(f => f.descripcion.trim() || f.cantidad.trim() !== '1').map(f => {
    const cantidad = Number(f.cantidad);
    if (!f.descripcion.trim()) throw new Error('Indicá qué repuesto se usó, o quitá la fila.');
    if (!Number.isSafeInteger(cantidad) || cantidad < 1 || cantidad > 10000) throw new Error(`Indicá una cantidad válida para «${f.descripcion.trim()}».`);
    return { descripcion: f.descripcion.trim(), cantidad };
  });
}

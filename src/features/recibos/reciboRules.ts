import type { CrearRecibo, EstadoRecibo, ReciboAccesorio, ReciboDetalle, ReciboEquipo, TiposDisponibles } from '../../types/recibo.types';
import type { IDependencia } from '../../types/dependencia.types';

export const estadosRecibo: Record<EstadoRecibo, string> = {
  Pendiente: 'Pendiente',
  EnProceso: 'En proceso',
  Completado: 'Completado',
  Anulado: 'Anulado',
};
/** Color del estado, igual en el listado y en el detalle. */
export const claseEstadoRecibo = (estado: string) =>
  'badge ' + (estado === 'Completado' ? 'badge-operativo' : estado === 'Anulado' ? 'badge-fueraservicio' : 'badge-revision');
export function puedeEditarRecibo(estado: string): boolean {
  return estado === 'Pendiente' || estado === 'EnProceso';
}
/** Transferencia entre centros de despacho: la prepara y entrega el origen, y la recibe el destino. */
export const CODIGO_TRANSFERENCIA = '32';
/** Qué puede hacer el usuario con el recibo. Si la API no lo informa, depende sólo del estado. */
export function permisosRecibo(recibo: Pick<ReciboDetalle, 'estado' | 'puedeModificar' | 'puedeCompletar'>) {
  const abierto = puedeEditarRecibo(recibo.estado);
  return { modificar: abierto && recibo.puedeModificar !== false, completar: abierto && recibo.puedeCompletar !== false };
}
export const nombreAccesorio = (a: Pick<ReciboAccesorio, 'tipo' | 'marca' | 'modelo'>) => [a.tipo, a.marca, a.modelo].filter(Boolean).join(' ') || 'Accesorio';
/** Por ejemplo «2 equipos y 5 accesorios». */
export function contenidoRecibo(equipos: number, accesorios = 0): string {
  const partes = [equipos || !accesorios ? `${equipos} ${equipos === 1 ? 'equipo' : 'equipos'}` : '', accesorios ? `${accesorios} ${accesorios === 1 ? 'accesorio' : 'accesorios'}` : ''];
  return partes.filter(Boolean).join(' y ');
}
/** Préstamo temporal y cargo temporal: exigen evento. */
export const CODIGOS_TEMPORALES = ['02', '04'];
export const esTipoTemporal = (codigo: string | undefined) => !!codigo && CODIGOS_TEMPORALES.includes(codigo);

/**
 * Dependencia que tiene hoy todos los equipos (custodia o, si falta, cargo), para proponerla
 * como origen. Vacío si son varias o si el nombre no alcanza para identificarla.
 * `destino` es el destino fijo del tipo elegido: quien ya va a recibir no puede ser el origen.
 */
export function origenSugerido(equipos: { cargo?: string | null; custodia?: string | null }[], dependencias: IDependencia[], destino = ''): string {
  const nombreDestino = destino && dependencias.find(d => String(d.idDependencia) === destino)?.nombre;
  const nombres = new Set(equipos.map(e => [e.custodia, e.cargo].find(n => n && n !== nombreDestino) || null));
  const [nombre] = nombres;
  if (nombres.size !== 1 || !nombre) return '';
  const posibles = dependencias.filter(d => d.nombre === nombre);
  return posibles.length === 1 && posibles[0].activo !== false ? String(posibles[0].idDependencia) : '';
}

/** Por qué no hay ningún tipo de recibo para los equipos elegidos. */
export function motivoSinTipos(equipos: TiposDisponibles['equipos']): string {
  const estados = [...new Set(equipos.map(e => e.estado))];
  const sinRecibo = equipos.filter(e => !e.tipos.length);
  if (sinRecibo.length) {
    const series = sinRecibo.slice(0, 5).map(e => `${e.serie || '#' + e.idEquipo} (${e.estado})`).join(', ');
    return `Hoy no admiten ningún recibo: ${series}${sinRecibo.length > 5 ? ` y ${sinRecibo.length - 5} más` : ''}.`;
  }
  return estados.length > 1
    ? `No hay un recibo que sirva para todos: elegiste equipos en estado ${estados.join(', ')}. Hacé un recibo por cada estado.`
    : 'No hay un recibo que sirva para todos los equipos elegidos. Hacé recibos separados.';
}

export function validarRecibo(data: CrearRecibo): string | null {
  const positive = (id: number) => Number.isSafeInteger(id) && id > 0;
  if (![data.idTipoRecibo, data.idDependenciaOrigen, data.idDependenciaDestino].every(positive)) return 'Seleccioná el tipo, origen y destino.';
  if (data.idDependenciaOrigen === data.idDependenciaDestino) return 'El origen y el destino deben ser diferentes.';
  if (data.idEfectivoEntrega !== null && !positive(data.idEfectivoEntrega)) return 'Seleccioná un efectivo válido.';
  if ((data.numeroExterno?.length ?? 0) > 50) return 'El número externo no puede superar los 50 caracteres.';
  if (data.idEvento !== undefined && !positive(data.idEvento)) return 'Seleccioná un evento válido.';
  if (data.vigenciaDesde && data.vigenciaHasta && data.vigenciaHasta < data.vigenciaDesde) return 'El fin de la vigencia no puede ser anterior al inicio.';
  if ((!data.equiposIds.length && !data.accesorios?.length) || !data.equiposIds.every(positive) || new Set(data.equiposIds).size !== data.equiposIds.length) return 'Seleccioná al menos un equipo, sin duplicados.';
  return null;
}
/** Un equipo que no es de radio no lleva alias ni ID lógico: no es que falten. */
type LineaRadio = Pick<ReciboEquipo, 'alias' | 'identiLogico' | 'usaDatosRadio' | 'datosNoDisponibles'>;
export const textoAlias = (e: LineaRadio) => e.alias || (e.usaDatosRadio === false ? '—' : 'Sin alias');
export const textoIdLogico = (e: LineaRadio) => e.identiLogico ?? (e.usaDatosRadio === false ? '—' : e.datosNoDisponibles ? 'No disponible' : 'Sin asignar');

/** Carga en Asset de un recibo completado, según cuántos de sus equipos ya tienen número. */
export const textoAsset = (cargados: number, total: number) =>
  cargados === 0 ? 'Pendiente' : cargados < total ? `Cargado en parte (${cargados} de ${total})` : 'Cargado';
export const claseAsset = (cargados: number, total: number) =>
  'badge ' + (cargados > 0 && cargados >= total ? 'badge-operativo' : 'badge-revision');
export const numeroAssetValido = (texto: string) => /^\d+$/.test(texto) && Number(texto) > 0 && Number.isSafeInteger(Number(texto));

/** Un portátil no se instala; los demás van en un móvil o fijos en la dependencia. */
export const esInstalable = (e: { tipoInstalacion?: string | null }) => !e.tipoInstalacion || ['Móvil', 'Fija'].includes(e.tipoInstalacion);

/** Aviso cuando el equipo se instala de otra forma que la cargada. No impide guardarlo. */
export function avisoInstalacion(tipo: string | null | undefined, instalacion: string | null | undefined): string | null {
  if (tipo === 'Móvil' && instalacion === 'FIJA') return 'Está cargado como equipo móvil. Para usarlo fijo suele necesitar una fuente de alimentación: revisá los accesorios.';
  if (tipo === 'Fija' && instalacion === 'MOVIL') return 'Está cargado como equipo fijo. Para ponerlo en un móvil revisá los accesorios (cable de alimentación, antena).';
  return null;
}

/** Qué se hace con el equipo, en palabras. Vacío si no se indicó. */
export function textoInstalacion(e: { instalacion?: string | null; ro?: number | null; vehiculo?: string | null }): string {
  if (e.instalacion === 'NO') return 'No se instala';
  if (e.instalacion === 'FIJA') return 'Fijo en la dependencia';
  if (e.instalacion !== 'MOVIL') return '';
  return ['En un móvil', e.ro ? `RO ${e.ro}` : '', e.vehiculo ?? ''].filter(Boolean).join(' · ');
}

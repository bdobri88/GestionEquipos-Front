import { apiClient } from '../../services/apiClient';
import { unwrapResponse } from '../../services/apiResponse';
import { ESPERA_ARCHIVO, pedirArchivo, textoTamano } from '../../services/archivos';

/** `fila` es la del Excel; null si es de toda la hoja. */
export interface Problema { hoja: string; fila: number | null; mensaje: string }
export interface HojaResumen { hoja: string; filas: number; nuevas: number; yaEstaban: number; /** Ya estaban y cambian de centro. */ cambian: number }
export interface ResultadoCarga {
  /** False si sólo se revisó, o si hay errores: entonces no se guardó nada. */
  aplicada: boolean;
  hojas: HojaResumen[];
  /** Lo que no estaba en un catálogo y se agrega. */
  catalogos: { catalogo: string; nombres: string[] }[];
  /** Los totales pueden ser mayores que las listas, que vienen recortadas. */
  totalErrores: number; errores: Problema[];
  totalAvisos: number; avisos: Problema[];
}

export const NOMBRE_PLANILLA = 'carga-gestion-de-equipos.xlsx';
const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
export const MAXIMO_MB = 5;

/** Null si se puede enviar. La API vuelve a comprobarlo, abriendo el archivo. */
export function problemaPlanilla(archivo: { name: string; size: number } | null): string | null {
  if (!archivo) return 'Elegí la planilla completa.';
  if (!/\.xlsx$/i.test(archivo.name)) return 'El archivo tiene que ser un Excel .xlsx. Si es .xls, abrilo y guardalo como .xlsx.';
  if (!archivo.size) return 'El archivo está vacío.';
  return archivo.size > MAXIMO_MB * 1024 * 1024 ? `El archivo pesa ${textoTamano(archivo.size)}: no puede superar los ${MAXIMO_MB} MB. Dividilo, por ejemplo un archivo por centro.` : null;
}

const numero = (n: number) => n.toLocaleString('es-AR');
/** Cuántas filas agregan o cambian algo. */
export const conCambios = (r: ResultadoCarga) => r.hojas.reduce((suma, h) => suma + h.nuevas + h.cambian, 0);
/** «Se muestran los primeros 300 de 1.200», o vacío si están todos. */
export const recorte = (mostrados: number, total: number) => total > mostrados ? `Se muestran los primeros ${numero(mostrados)} de ${numero(total)}.` : '';

export function conclusion(r: ResultadoCarga): string {
  const cambios = conCambios(r);
  const filas = cambios === 1 ? '1 fila' : `${numero(cambios)} filas`;
  if (r.aplicada) return cambios ? `Listo: se ${cambios === 1 ? 'guardó' : 'guardaron'} ${filas}.` : 'Todo lo del archivo ya estaba cargado.';
  if (r.totalErrores) return `${r.totalErrores === 1 ? 'Hay 1 error' : `Hay ${numero(r.totalErrores)} errores`}: así no se puede guardar nada. ${r.totalErrores === 1 ? 'Corregilo' : 'Corregilos'} en el Excel y volvé a revisarlo.`;
  return cambios ? `El archivo está bien. Todavía no se guardó nada: si lo confirmás, se ${cambios === 1 ? 'guarda' : 'guardan'} ${filas}.` : 'Todo lo del archivo ya está cargado: no hay nada para guardar.';
}

export const cargaExcelService = {
  planilla() { return pedirArchivo('/cargaexcel/planilla', XLSX); },
  /** Sin confirmar, revisa el archivo entero y no guarda nada. */
  async enviar(archivo: File, confirmar: boolean) {
    const formulario = new FormData();
    formulario.append('archivo', archivo);
    formulario.append('confirmar', String(confirmar));
    return unwrapResponse<ResultadoCarga>((await apiClient.post('/cargaexcel', formulario, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: ESPERA_ARCHIVO })).data);
  },
};

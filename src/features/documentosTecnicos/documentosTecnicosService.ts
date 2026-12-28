import { apiClient } from '../../services/apiClient';
import { unwrapResponse } from '../../services/apiResponse';

export type TipoDocumentoTecnico = 'FICHA_TECNICA' | 'PROCEDIMIENTO';
export interface DocumentoTecnico {
  idDocumentoTecnico: number; tipo: TipoDocumentoTecnico; titulo: string; nombreArchivo: string;
  /** En bytes. */
  tamano: number;
  fechaCreacion: string; cargadoPor: string | null;
  /** Lo quita quien lo cargó o un administrador. */
  puedeQuitar: boolean;
}

export const TIPOS: { value: TipoDocumentoTecnico; label: string }[] = [
  { value: 'FICHA_TECNICA', label: 'Ficha técnica' },
  { value: 'PROCEDIMIENTO', label: 'Procedimiento' },
];
export const nombreTipo = (tipo: string) => TIPOS.find(t => t.value === tipo)?.label ?? tipo;

export const MAXIMO_MB = 20;
export function textoTamano(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  return mb >= 1 ? `${mb.toLocaleString('es-AR', { maximumFractionDigits: 1 })} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
/** Null si se puede enviar. La API vuelve a comprobarlo, mirando el contenido. */
export function problemaArchivo(archivo: { name: string; size: number } | null): string | null {
  if (!archivo) return 'Elegí un archivo PDF.';
  if (!/\.pdf$/i.test(archivo.name)) return 'El archivo tiene que ser un PDF.';
  if (!archivo.size) return 'El archivo está vacío.';
  return archivo.size > MAXIMO_MB * 1024 * 1024 ? `El archivo pesa ${textoTamano(archivo.size)}: no puede superar los ${MAXIMO_MB} MB.` : null;
}

/** Con una conexión lenta, un archivo grande tarda más que cualquier otro pedido. */
const ESPERA = 5 * 60 * 1000;

export const documentosTecnicosService = {
  async list(idModelo: number) { return unwrapResponse<DocumentoTecnico[]>((await apiClient.get('/documentostecnicos', { params: { idModelo } })).data); },
  async cargar(idModelo: number, tipo: TipoDocumentoTecnico, titulo: string, archivo: File) {
    const formulario = new FormData();
    formulario.append('idModelo', String(idModelo));
    formulario.append('tipo', tipo);
    formulario.append('titulo', titulo);
    formulario.append('archivo', archivo);
    return unwrapResponse<number>((await apiClient.post('/documentostecnicos', formulario, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: ESPERA })).data);
  },
  async archivo(id: number) {
    try {
      return (await apiClient.get(`/documentostecnicos/${id}/archivo`, { responseType: 'blob', headers: { Accept: 'application/pdf, application/json' }, timeout: ESPERA })).data as Blob;
    } catch (err) {
      // Al pedir un archivo, el mensaje de error también llega como archivo.
      const respuesta = (err as { response?: { data?: unknown } }).response;
      if (respuesta?.data instanceof Blob) respuesta.data = await respuesta.data.text().then(t => JSON.parse(t)).catch(() => '');
      throw err;
    }
  },
  async quitar(id: number) { unwrapResponse((await apiClient.delete(`/documentostecnicos/${id}`)).data); },
};

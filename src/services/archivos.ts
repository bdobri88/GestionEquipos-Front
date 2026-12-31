import { apiClient } from './apiClient';

/** Con una conexión lenta, un archivo grande tarda más que cualquier otro pedido. */
export const ESPERA_ARCHIVO = 5 * 60 * 1000;

export function textoTamano(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  return mb >= 1 ? `${mb.toLocaleString('es-AR', { maximumFractionDigits: 1 })} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export async function pedirArchivo(ruta: string, tipo: string): Promise<Blob> {
  try {
    return (await apiClient.get(ruta, { responseType: 'blob', headers: { Accept: `${tipo}, application/json` }, timeout: ESPERA_ARCHIVO })).data as Blob;
  } catch (err) {
    // Al pedir un archivo, el mensaje de error también llega como archivo.
    const respuesta = (err as { response?: { data?: unknown } }).response;
    if (respuesta?.data instanceof Blob) respuesta.data = await respuesta.data.text().then(t => JSON.parse(t)).catch(() => '');
    throw err;
  }
}

export function guardarArchivo(contenido: Blob, nombre: string) {
  const url = URL.createObjectURL(contenido);
  const enlace = document.createElement('a');
  enlace.href = url; enlace.download = nombre; enlace.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

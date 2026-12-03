import { apiClient } from '../../services/apiClient';
import { unwrapResponse } from '../../services/apiResponse';

export interface DocumentoOpcion {
  idDocumento: number;
  titulo: string | null;
  fecha: string | null;
  numeroSistema: number | null;
  numeroExterno: string | null;
  dependenciaOrigen: string | null;
  dependenciaDestino: string | null;
}

export const documentosService = {
  async buscar(texto: string): Promise<DocumentoOpcion[]> {
    return unwrapResponse<DocumentoOpcion[]>((await apiClient.get('/Documentos', { params: { texto } })).data);
  },
};

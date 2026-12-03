import { apiClient } from './apiClient';
import type { ApiResponse } from '../types/api.types';

export function createCatalogService<T, C, U>(endpoint: string) {
  return {
    async list(): Promise<T[]> {
      const { data } = await apiClient.get<ApiResponse<T[]>>(endpoint);
      if (!data.success) throw new Error(data.message || 'No se pudo cargar el listado.');
      return data.data;
    },
    async create(value: C): Promise<number> {
      const { data } = await apiClient.post<ApiResponse<number>>(endpoint, value);
      if (!data.success) throw new Error(data.message || 'No se pudo crear el registro.');
      return data.data;
    },
    async update(id: number, value: U): Promise<void> {
      const { data } = await apiClient.put<ApiResponse>(`${endpoint}/${id}`, value);
      if (!data.success) throw new Error(data.message || 'No se pudo actualizar el registro.');
    },
    async remove(id: number): Promise<void> {
      const { data } = await apiClient.delete<ApiResponse>(`${endpoint}/${id}`);
      if (!data.success) throw new Error(data.message || 'No se pudo eliminar el registro.');
    },
  };
}

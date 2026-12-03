import type { ApiResponse } from '../types/api.types';

export function unwrapResponse<T>(response: T | ApiResponse<T>): T {
  if (response && typeof response === 'object' && 'success' in response) {
    const envelope = response as ApiResponse<T>;
    if (!envelope.success) throw new Error(envelope.message || 'La operación no pudo completarse.');
    return envelope.data;
  }
  return response as T;
}

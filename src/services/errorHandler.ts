import axios, { AxiosError } from 'axios';
import type { DotNetProblemDetails } from '../types/api.types';

export interface ParsedApiError {
  status: number;
  message: string;
  details?: string;
  fieldErrors?: Record<string, string[]>;
}

export function parseApiError(error: unknown): ParsedApiError {
  if (!axios.isAxiosError(error)) {
    return {
      status: 500,
      message: error instanceof Error ? error.message : 'Ha ocurrido un error inesperado.',
    };
  }

  const axiosErr = error as AxiosError<DotNetProblemDetails | string>;
  const status = axiosErr.response?.status || 0;

  // Si no hubo respuesta del servidor (backend caído o error CORS)
  if (!axiosErr.response) {
    if (axiosErr.code === 'ECONNABORTED') {
      return {
        status: 408,
        message: 'Tiempo de espera agotado al conectar con el servidor.',
      };
    }
    return {
      status: 0,
      message: 'No se pudo establecer conexión con el backend en .NET. Verifica que esté en ejecución.',
    };
  }

  const data = axiosErr.response.data;

  // Si la respuesta es de tipo RFC 7807 (ProblemDetails / ValidationProblemDetails)
  if (data && typeof data === 'object') {
    const title = data.title || 'Error en la solicitud';
    const detail = data.detail || (typeof data.message === 'string' ? data.message : undefined);
    const fieldErrors = data.errors;

    // Si existen errores de validación de ModelState en .NET
    if (fieldErrors && Object.keys(fieldErrors).length > 0) {
      const firstField = Object.keys(fieldErrors)[0];
      const firstErrorMessage = fieldErrors[firstField]?.[0] || 'Datos inválidos';
      return {
        status,
        message: `${firstErrorMessage}`,
        details: detail || title,
        fieldErrors,
      };
    }

    return {
      status,
      message: detail || title,
      details: detail,
    };
  }

  if (typeof data === 'string' && data.length > 0) {
    return {
      status,
      message: data,
    };
  }

  switch (status) {
    case 400:
      return { status, message: 'Solicitud incorrecta. Revisa los datos ingresados.' };
    case 401:
      return { status, message: 'Tu sesión ha expirado o no estás autorizado.' };
    case 403:
      return { status, message: 'No tienes permisos suficientes para realizar esta acción.' };
    case 409:
      return { status, message: 'La operación entra en conflicto con el estado actual del recurso.' };
    case 429:
      return { status, message: 'Demasiadas solicitudes. Esperá un minuto y volvé a intentar.' };
    case 404:
      return { status, message: 'El recurso solicitado no fue encontrado en el servidor.' };
    case 500:
      return { status, message: 'Ocurrió un error interno en el servidor .NET.' };
    default:
      return { status, message: `Error en la petición (Código ${status}).` };
  }
}

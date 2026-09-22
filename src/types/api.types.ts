/**
 * Estructura estándar RFC 7807 Problem Details y ValidationProblemDetails de ASP.NET Core
 */
export interface DotNetProblemDetails {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  errors?: Record<string, string[]>;
  [key: string]: unknown;
}

export interface ApiResponse<T = unknown> {
  data: T;
  message?: string;
  success: boolean;
}

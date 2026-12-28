/**
 * Configuración centralizada de la API y variables de entorno
 */
export const API_CONFIG = {
  BASE_URL: import.meta.env.VITE_API_BASE_URL || 'https://localhost:7238/api',
  TIMEOUT: Number(import.meta.env.VITE_API_TIMEOUT) || 15000,
  TOKEN_KEY: import.meta.env.VITE_TOKEN_STORAGE_KEY || 'gestion_equipos_token',
  REFRESH_TOKEN_KEY: import.meta.env.VITE_REFRESH_TOKEN_STORAGE_KEY || 'gestion_equipos_refresh_token',
  ENDPOINTS: {
    AUTH: {
      LOGIN: '/auth/login',
      REGISTER: '/auth/register',
      REFRESH: '/auth/refresh-token',
      LOGOUT: '/auth/logout',
      ME: '/auth/me',
      CONTRASENA: '/auth/contrasena',
    },
    EQUIPOS: {
      BASE: '/equipos',
      BY_ID: (id: string | number) => `/equipos/${id}`,
      MANTENIMIENTOS: (id: string | number) => `/equipos/${id}/mantenimientos`,
    },
    DEPENDENCIAS: {
      BASE: '/dependencias',
      BY_ID: (id: number | string) => `/dependencias/${id}`,
    },
    EFECTIVOS: {
      BASE: '/efectivos',
      BY_ID: (id: number | string) => `/efectivos/${id}`,
    },
    EVENTOS: {
      BASE: '/eventos',
      BY_ID: (id: number | string) => `/eventos/${id}`,
    },
    LOCALIDADES: {
      BASE: '/localidades',
      BY_ID: (id: number | string) => `/localidades/${id}`,
    },
    MODELOS_MOVIL: { BASE: '/modelosmovil' },
    MOVILES: { BASE: '/moviles' },
    RECIBOS: { BASE: '/recibos' },
    USUARIOS: { BASE: '/usuarios' },
    OBSERVACIONES: { BASE: '/observaciones' },
    MODELOS_EQUIPO: { BASE: '/modelosequipo' },
  },
} as const;

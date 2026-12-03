import axios, { AxiosError } from 'axios';
import type { InternalAxiosRequestConfig } from 'axios';
import { API_CONFIG } from '../config/api.config';
import { tokenService } from './tokenService';

export const apiClient = axios.create({
  baseURL: API_CONFIG.BASE_URL,
  timeout: API_CONFIG.TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

type UnauthorizedCallback = () => void;
const unauthorizedListeners: UnauthorizedCallback[] = [];

export const onUnauthorized = (cb: UnauthorizedCallback) => {
  unauthorizedListeners.push(cb);
  return () => {
    const index = unauthorizedListeners.indexOf(cb);
    if (index > -1) unauthorizedListeners.splice(index, 1);
  };
};

const notifyUnauthorized = () => {
  unauthorizedListeners.forEach((cb) => cb());
};

// Interceptor de Petición (Request): Inyección de Token JWT Bearer
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    if (config.url === API_CONFIG.ENDPOINTS.AUTH.LOGIN) return config;
    const token = tokenService.getToken();

    if (token) {
      // Verificar si el token ya expiró antes de disparar la petición
      if (tokenService.isTokenExpired(token)) {
        tokenService.clearTokens();
        notifyUnauthorized();
        return Promise.reject(new axios.Cancel('Token expirado localmente'));
      }

      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Interceptor de Respuesta (Response): Detección de 401 y 403
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    if (error.response?.status === 401) {
      // Sesión inválida o expirada en el backend
      tokenService.clearTokens();
      notifyUnauthorized();
    }
    return Promise.reject(error);
  }
);

import { apiClient } from '../../../services/apiClient';
import { tokenService } from '../../../services/tokenService';
import { API_CONFIG } from '../../../config/api.config';
import type {
  AuthResponse,
  LoginCredentials,
  User,
  UserRole,
  BackendLoginResponseDto,
} from '../../../types/auth.types';

export const authService = {
  /**
   * Autentica por N° de Legajo y Contraseña contra el backend .NET (POST /api/auth/login).
   */
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    const rawInput = String(credentials.legajo ?? credentials.email ?? '').trim();
    const legajoNum = parseInt(rawInput, 10);

    if (isNaN(legajoNum) || legajoNum <= 0) {
      throw new Error('El legajo debe ser un número mayor a 0.');
    }

    // 1. Enviar petición real al backend .NET
    try {
      const response = await apiClient.post<
        { data: BackendLoginResponseDto; success: boolean; message?: string } | BackendLoginResponseDto
      >(API_CONFIG.ENDPOINTS.AUTH.LOGIN, {
        legajo: legajoNum,
        contraseña: credentials.password,
      });

      const resData = response.data;
      const backendData: BackendLoginResponseDto =
        typeof resData === 'object' && 'data' in resData && resData.data
          ? resData.data
          : (resData as BackendLoginResponseDto);

      const token = backendData.token;
      if (!token || tokenService.isTokenExpired(token)) throw new Error('La API no devolvió un token válido.');
      tokenService.setToken(token, credentials.rememberMe ?? true);

      const mappedUser: User = {
        id: String(backendData.idUsuario),
        nombre: backendData.nombreCompleto || `Oficial Legajo ${backendData.legajo || legajoNum}`,
        email: '',
        legajo: backendData.legajo || legajoNum,
        jerarquia: backendData.jerarquia || 'Oficial Policial',
        idDependencia: backendData.idDependencia || undefined,
        roles: backendData.rol ? [backendData.rol as UserRole] : [],
        departamento: backendData.jerarquia ? `${backendData.jerarquia} · Policía PBA` : 'Ministerio de Seguridad PBA',
      };

      return {
        token,
        user: mappedUser,
      };
    } catch (err: unknown) {
      // Si el backend respondió un error HTTP (por ejemplo 401 Unauthorized o 400 Bad Request)
      if (typeof err === 'object' && err !== null && 'response' in err) {
        const axiosErr = err as { response?: { status?: number; data?: { message?: string; errors?: Record<string, string[]> } } };
        const status = axiosErr.response?.status;
        const msg = axiosErr.response?.data?.message;

        if (status === 429) {
          throw new Error(msg || 'Demasiados intentos de inicio de sesión. Esperá un minuto y volvé a intentar.');
        }
        if (status === 401) {
          throw new Error(msg || 'El legajo o la contraseña son incorrectos.');
        }
        if (status === 400 && axiosErr.response?.data?.errors) {
          const firstErr = Object.values(axiosErr.response.data.errors)[0]?.[0];
          throw new Error(firstErr || 'Datos de inicio de sesión inválidos.');
        }
        if (msg) {
          throw new Error(msg);
        }
      }

      throw err;
    }
  },

  async logout(): Promise<void> {
    try {
      const token = tokenService.getToken();
      if (token) {
        await apiClient.post(API_CONFIG.ENDPOINTS.AUTH.LOGOUT);
      }
    } catch {
      // Ignorar errores al cerrar sesión
    } finally {
      tokenService.clearTokens();
    }
  },

  /** Al cambiarla, la API cierra todas las sesiones de la cuenta, incluida esta. */
  async cambiarContrasena(actual: string, nueva: string): Promise<void> {
    await apiClient.put(API_CONFIG.ENDPOINTS.AUTH.CONTRASENA, { actual, nueva });
  },

  async getProfile(): Promise<User | null> {
    const token = tokenService.getToken();
    if (!token) return null;

    try {
      const response = await apiClient.get<User>(API_CONFIG.ENDPOINTS.AUTH.ME);
      return response.data;
    } catch {
      return tokenService.getUserFromToken(token);
    }
  },

  hasAnyRole(user: User | null, requiredRoles?: UserRole[]): boolean {
    return !!user && (!requiredRoles?.length || requiredRoles.some(role => user.roles.includes(role)));
  },
};

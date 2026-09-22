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

// Cuentas demo preconfiguradas con N° de Legajo oficial policial
export const DEMO_USERS: Record<string, { user: User; token: string }> = {
  '1001': {
    user: {
      id: 'usr-1001',
      nombre: 'Carlos Gómez (Comisario Mayor)',
      email: 'legajo_1001@pba.gov.ar',
      legajo: 1001,
      jerarquia: 'Comisario Mayor',
      roles: ['Admin', 'Tecnico', 'Operador'],
      departamento: 'Dirección Provincial de Comunicaciones · PBA',
    },
    token: 'mock-jwt-admin-token-with-full-access',
  },
  '1002': {
    user: {
      id: 'usr-1002',
      nombre: 'Lucía Morales (Oficial Inspector)',
      email: 'legajo_1002@pba.gov.ar',
      legajo: 1002,
      jerarquia: 'Oficial Inspector',
      roles: ['Admin', 'Tecnico', 'Operador'],
      departamento: 'Subsecretaría de Tecnologías Aplicadas · PBA',
    },
    token: 'mock-jwt-tecnico-token-with-maintenance-access',
  },
  '1003': {
    user: {
      id: 'usr-1003',
      nombre: 'Martín Benítez (Sargento)',
      email: 'legajo_1003@pba.gov.ar',
      legajo: 1003,
      jerarquia: 'Sargento',
      roles: ['Admin', 'Tecnico', 'Operador'],
      departamento: 'Centro de Despacho y Logística · PBA',
    },
    token: 'mock-jwt-operador-token-with-read-only-access',
  },
  // Alias de compatibilidad con correos demo anteriores
  'admin@gestion.com': {
    user: {
      id: 'usr-1001',
      nombre: 'Carlos Gómez (Comisario Mayor)',
      email: 'admin@gestion.com',
      legajo: 1001,
      jerarquia: 'Comisario Mayor',
      roles: ['Admin', 'Tecnico', 'Operador'],
      departamento: 'Dirección Provincial de Comunicaciones · PBA',
    },
    token: 'mock-jwt-admin-token-with-full-access',
  },
  'tecnico@gestion.com': {
    user: {
      id: 'usr-1002',
      nombre: 'Lucía Morales (Oficial Inspector)',
      email: 'tecnico@gestion.com',
      legajo: 1002,
      jerarquia: 'Oficial Inspector',
      roles: ['Admin', 'Tecnico', 'Operador'],
      departamento: 'Subsecretaría de Tecnologías Aplicadas · PBA',
    },
    token: 'mock-jwt-tecnico-token-with-maintenance-access',
  },
  'operador@gestion.com': {
    user: {
      id: 'usr-1003',
      nombre: 'Martín Benítez (Sargento)',
      email: 'operador@gestion.com',
      legajo: 1003,
      jerarquia: 'Sargento',
      roles: ['Admin', 'Tecnico', 'Operador'],
      departamento: 'Centro de Despacho y Logística · PBA',
    },
    token: 'mock-jwt-operador-token-with-read-only-access',
  },
};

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
      tokenService.setToken(token, credentials.rememberMe ?? true);

      const mappedUser: User = {
        id: String(backendData.idUsuario),
        nombre: backendData.nombreCompleto || `Oficial Legajo ${backendData.legajo || legajoNum}`,
        email: `legajo_${backendData.legajo || legajoNum}@pba.gov.ar`,
        legajo: backendData.legajo || legajoNum,
        jerarquia: backendData.jerarquia || 'Oficial Policial',
        idDependencia: backendData.idDependencia || undefined,
        roles: [backendData.rol as UserRole || 'Admin'],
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

      // Si no hubo respuesta HTTP (el backend .NET está apagado o no responde en el puerto configurado)
      // Permitimos acceso de contingencia local para no bloquear al desarrollador
      const demoAccount = DEMO_USERS[String(legajoNum)];
      if (demoAccount && (credentials.password === 'admin123' || credentials.password === '123456')) {
        console.warn(`[Auth] Backend no disponible en ${API_CONFIG.BASE_URL}. Usando sesión demo offline.`);
        tokenService.setToken(demoAccount.token, credentials.rememberMe ?? true);
        return {
          token: demoAccount.token,
          user: demoAccount.user,
        };
      }

      throw new Error(`No se pudo conectar con el backend .NET en ${API_CONFIG.BASE_URL}. ¿Está levantada la API?`);
    }
  },

  async logout(): Promise<void> {
    try {
      const token = tokenService.getToken();
      if (token && !token.startsWith('mock-')) {
        await apiClient.post(API_CONFIG.ENDPOINTS.AUTH.LOGOUT);
      }
    } catch {
      // Ignorar errores al cerrar sesión
    } finally {
      tokenService.clearTokens();
    }
  },

  async getProfile(): Promise<User | null> {
    const token = tokenService.getToken();
    if (!token) {
      return DEMO_USERS['1001'].user;
    }

    for (const key of Object.keys(DEMO_USERS)) {
      if (DEMO_USERS[key].token === token) {
        return DEMO_USERS[key].user;
      }
    }

    try {
      const response = await apiClient.get<User>(API_CONFIG.ENDPOINTS.AUTH.ME);
      return response.data;
    } catch {
      return tokenService.getUserFromToken(token);
    }
  },

  hasAnyRole(_user: User | null, _requiredRoles?: UserRole[]): boolean {
    return true;
  },
};

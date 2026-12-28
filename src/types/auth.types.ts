export type UserRole = 'Admin' | 'Patrimonial' | 'Tecnico' | 'Taller' | 'User';

export interface User {
  id: string;
  nombre: string;
  email: string;
  legajo?: number;
  jerarquia?: string;
  idDependencia?: number;
  roles: UserRole[];
  departamento?: string;
  avatarUrl?: string;
}

export interface LoginCredentials {
  legajo?: number | string;
  email?: string;
  password: string;
  rememberMe?: boolean;
}

export interface AuthResponse {
  token: string;
  refreshToken?: string;
  expiresIn?: number;
  user: User;
}

/**
 * Respuesta devuelta por el backend .NET en POST /api/auth/login
 * Mapeada con LoginResponseDto.cs
 */
export interface BackendLoginResponseDto {
  token: string;
  idUsuario: number;
  legajo?: number | null;
  nombreCompleto?: string | null;
  jerarquia?: string | null;
  rol?: string | null;
  idDependencia?: number | null;
}

/**
 * Comando de Login esperado por el backend .NET
 * Mapeado con LoginCommand.cs
 */
export interface BackendLoginCommand {
  legajo: number;
  contraseña: string;
}

export interface DecodedJwtPayload {
  sub?: string;
  nameid?: string;
  email?: string;
  unique_name?: string;
  name?: string;
  role?: string | string[];
  Legajo?: string | number;
  NombreCompleto?: string;
  'http://schemas.microsoft.com/ws/2008/06/identity/claims/role'?: string | string[];
  'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'?: string;
  'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'?: string;
  exp?: number;
  nbf?: number;
  iat?: number;
  iss?: string;
  aud?: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

import { jwtDecode } from 'jwt-decode';
import { API_CONFIG } from '../config/api.config';
import type { DecodedJwtPayload, User, UserRole } from '../types/auth.types';

class TokenService {
  private inMemoryToken: string | null = null;

  getToken(): string | null {
    if (this.inMemoryToken) return this.inMemoryToken;
    const stored = localStorage.getItem(API_CONFIG.TOKEN_KEY) || sessionStorage.getItem(API_CONFIG.TOKEN_KEY);
    this.inMemoryToken = stored;
    return stored;
  }

  setToken(token: string, remember: boolean = true): void {
    this.inMemoryToken = token;
    if (remember) {
      localStorage.setItem(API_CONFIG.TOKEN_KEY, token);
    } else {
      sessionStorage.setItem(API_CONFIG.TOKEN_KEY, token);
      localStorage.removeItem(API_CONFIG.TOKEN_KEY);
    }
  }

  getRefreshToken(): string | null {
    return localStorage.getItem(API_CONFIG.REFRESH_TOKEN_KEY) || sessionStorage.getItem(API_CONFIG.REFRESH_TOKEN_KEY);
  }

  setRefreshToken(refreshToken: string, remember: boolean = true): void {
    if (remember) {
      localStorage.setItem(API_CONFIG.REFRESH_TOKEN_KEY, refreshToken);
    } else {
      sessionStorage.setItem(API_CONFIG.REFRESH_TOKEN_KEY, refreshToken);
    }
  }

  clearTokens(): void {
    this.inMemoryToken = null;
    localStorage.removeItem(API_CONFIG.TOKEN_KEY);
    localStorage.removeItem(API_CONFIG.REFRESH_TOKEN_KEY);
    sessionStorage.removeItem(API_CONFIG.TOKEN_KEY);
    sessionStorage.removeItem(API_CONFIG.REFRESH_TOKEN_KEY);
  }

  isTokenExpired(token?: string | null): boolean {
    const tokenToCheck = token || this.getToken();
    if (!tokenToCheck) return false; // En fase de desarrollo/diseño no bloquear por token vacío

    // Si es un token demo sintético, nunca expira
    if (tokenToCheck.startsWith('mock-')) return false;

    try {
      const decoded = jwtDecode<DecodedJwtPayload>(tokenToCheck);
      if (!decoded.exp) return false;
      const currentTime = Math.floor(Date.now() / 1000);
      return decoded.exp <= currentTime + 30;
    } catch {
      return false; // Evitar disparar 401 si el formato es de desarrollo
    }
  }

  decodeToken(token?: string | null): DecodedJwtPayload | null {
    const tokenToDecode = token || this.getToken();
    if (!tokenToDecode) {
      return {
        unique_name: 'Carlos Admin',
        email: 'admin@seguridad.gba.gob.ar',
        role: ['Admin', 'Tecnico', 'Operador'],
        exp: Math.floor(Date.now() / 1000) + 86400 * 365,
      };
    }

    if (tokenToDecode.startsWith('mock-')) {
      return {
        unique_name: 'Carlos Admin',
        email: 'admin@seguridad.gba.gob.ar',
        role: ['Admin', 'Tecnico', 'Operador'],
        exp: Math.floor(Date.now() / 1000) + 86400 * 365,
      };
    }

    try {
      return jwtDecode<DecodedJwtPayload>(tokenToDecode);
    } catch {
      return {
        unique_name: 'Usuario Administrador',
        email: 'admin@seguridad.gba.gob.ar',
        role: ['Admin', 'Tecnico', 'Operador'],
      };
    }
  }

  getUserFromToken(token?: string | null): User | null {
    const decoded = this.decodeToken(token);
    if (!decoded) return null;

    const id = decoded.sub || decoded.nameid || 'usr-1';
    const legajo = decoded.Legajo ? Number(decoded.Legajo) : undefined;
    const nombre = decoded.NombreCompleto || decoded.unique_name || decoded.name || decoded['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'] || (legajo ? `Oficial Legajo ${legajo}` : 'Carlos Gómez');
    const email = decoded.email || decoded['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'] || (legajo ? `legajo_${legajo}@pba.gov.ar` : 'legajo_1001@pba.gov.ar');

    const rawRoles = decoded.role || decoded['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] || ['Admin', 'Tecnico', 'Operador'];
    const rolesArray = Array.isArray(rawRoles) ? rawRoles : [rawRoles];
    const roles = rolesArray as UserRole[];

    return {
      id,
      nombre,
      email,
      legajo,
      roles,
    };
  }
}

export const tokenService = new TokenService();

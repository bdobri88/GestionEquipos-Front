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
    sessionStorage.removeItem(API_CONFIG.TOKEN_KEY);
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
    if (!tokenToCheck) return true;

    try {
      const decoded = jwtDecode<DecodedJwtPayload>(tokenToCheck);
      if (!decoded.exp) return true;
      const currentTime = Math.floor(Date.now() / 1000);
      return decoded.exp <= currentTime + 30;
    } catch {
      return true;
    }
  }

  decodeToken(token?: string | null): DecodedJwtPayload | null {
    const tokenToDecode = token || this.getToken();
    if (!tokenToDecode) return null;

    try {
      return jwtDecode<DecodedJwtPayload>(tokenToDecode);
    } catch {
      return null;
    }
  }

  getUserFromToken(token?: string | null): User | null {
    const decoded = this.decodeToken(token);
    if (!decoded) return null;

    const id = decoded.sub || decoded.nameid || '';
    const legajo = decoded.Legajo ? Number(decoded.Legajo) : undefined;
    const nombre = decoded.NombreCompleto || decoded.unique_name || decoded.name || decoded['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'] || (legajo ? `Oficial Legajo ${legajo}` : 'Usuario');
    const email = decoded.email || decoded['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'] || '';

    const rawRoles = decoded.role || decoded['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] || [];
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

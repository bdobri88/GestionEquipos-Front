import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import type { User, LoginCredentials, UserRole } from '../types/auth.types';
import { authService, DEMO_USERS } from '../features/auth/services/authService';
import { tokenService } from '../services/tokenService';
import { onUnauthorized } from '../services/apiClient';
import { parseApiError } from '../services/errorHandler';

// Usuario administrador por defecto para permitir navegación libre e inmediata
const DEFAULT_USER: User = DEMO_USERS['admin@gestion.com'].user;

interface AuthContextType {
  user: User;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
  hasRole: (roles: UserRole | UserRole[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User>(() => {
    const existing = tokenService.getUserFromToken();
    return existing || DEFAULT_USER;
  });
  const [token, setToken] = useState<string | null>(() => tokenService.getToken() || 'mock-jwt-admin-token-with-full-access');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Inicializar estado de sesión
  useEffect(() => {
    const stored = tokenService.getToken();
    if (!stored) {
      tokenService.setToken('mock-jwt-admin-token-with-full-access', true);
      setUser(DEFAULT_USER);
    }
  }, []);

  // Suscribirse a eventos de desautorización (401) sólo para tokens reales no mock
  useEffect(() => {
    const unsubscribe = onUnauthorized(() => {
      const currentToken = tokenService.getToken();
      if (currentToken && !currentToken.startsWith('mock-')) {
        setError('Tu sesión ha expirado. Por favor, inicia sesión nuevamente.');
      }
    });

    return () => unsubscribe();
  }, []);

  const login = useCallback(async (credentials: LoginCredentials) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await authService.login(credentials);
      setToken(response.token);
      setUser(response.user);
    } catch (err) {
      const parsed = parseApiError(err);
      setError(parsed.message);
      throw parsed;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setIsLoading(true);
    try {
      await authService.logout();
    } finally {
      setUser(DEFAULT_USER);
      setError(null);
      setIsLoading(false);
    }
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // Todos son admin actualmente según los requerimientos
  const hasRole = useCallback((_roles: UserRole | UserRole[]): boolean => {
    return true;
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: true, // Siempre navegable en esta etapa
      isLoading,
      error,
      login,
      logout,
      clearError,
      hasRole,
    }),
    [user, token, isLoading, error, login, logout, clearError, hasRole]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe ser utilizado dentro de un AuthProvider');
  }
  return context;
};

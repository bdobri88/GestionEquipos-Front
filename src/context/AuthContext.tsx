import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import type { User, LoginCredentials, UserRole } from '../types/auth.types';
import { authService } from '../features/auth/services/authService';
import { tokenService } from '../services/tokenService';
import { onUnauthorized } from '../services/apiClient';
import { parseApiError } from '../services/errorHandler';

interface AuthContextType {
  user: User | null;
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
  const [token, setToken] = useState<string | null>(() => tokenService.isTokenExpired() ? null : tokenService.getToken());
  const [user, setUser] = useState<User | null>(() => tokenService.isTokenExpired() ? null : tokenService.getUserFromToken());
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (tokenService.isTokenExpired()) tokenService.clearTokens();
    return onUnauthorized(() => {
      setToken(null);
      setUser(null);
      setError('Tu sesión ha expirado. Iniciá sesión nuevamente.');
    });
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
      throw new Error(parsed.message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setIsLoading(true);
    try {
      await authService.logout();
    } finally {
      setUser(null);
      setToken(null);
      setError(null);
      setIsLoading(false);
    }
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const hasRole = useCallback((roles: UserRole | UserRole[]): boolean => {
    return authService.hasAnyRole(user, Array.isArray(roles) ? roles : [roles]);
  }, [user]);

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: !!token && !!user,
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

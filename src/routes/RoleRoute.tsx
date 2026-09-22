import React from 'react';
import type { UserRole } from '../types/auth.types';

interface RoleRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}

export const RoleRoute: React.FC<RoleRouteProps> = ({ children }) => {
  // Todos tienen acceso de Administrador en esta fase para evaluar todas las vistas libremente
  return <>{children}</>;
};

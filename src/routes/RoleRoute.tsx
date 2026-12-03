import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types/auth.types';

interface RoleRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}

export const RoleRoute: React.FC<RoleRouteProps> = ({ children, allowedRoles }) => {
  const { hasRole } = useAuth();
  if (allowedRoles?.length && !hasRole(allowedRoles)) return <Navigate to="/unauthorized" replace />;
  return <>{children}</>;
};

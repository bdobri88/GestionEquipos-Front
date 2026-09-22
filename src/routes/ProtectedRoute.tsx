import React from 'react';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  // Permite navegación libre e inmediata entre pantallas mientras se integra la API
  return <>{children}</>;
};

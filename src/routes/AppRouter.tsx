import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthLayout } from '../layouts/AuthLayout';
import { AppLayout } from '../layouts/AppLayout';
import { LoginForm } from '../features/auth/components/LoginForm';
import { ProtectedRoute } from './ProtectedRoute';
import { RoleRoute } from './RoleRoute';
import { DashboardView } from '../features/dashboard/DashboardView';
import { EquiposList } from '../features/equipos/components/EquiposList';
import { DependenciasList } from '../features/dependencias/components/DependenciasList';
import { EfectivosList } from '../features/efectivos/components/EfectivosList';
import { MantenimientosView } from '../features/mantenimientos/MantenimientosView';
import { SeguridadView } from '../features/admin/SeguridadView';
import { UnauthorizedView } from '../features/auth/components/UnauthorizedView';

export const AppRouter: React.FC = () => {
  return (
    <Routes>
      {/* Rutas Públicas de Autenticación */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginForm />} />
      </Route>

      {/* Rutas Protegidas bajo Sesión Autenticada */}
      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<DashboardView />} />
        <Route path="/equipos" element={<EquiposList />} />
        <Route path="/dependencias" element={<DependenciasList />} />
        <Route path="/efectivos" element={<EfectivosList />} />

        {/* Ruta restringida: Requiere Técnico o Admin */}
        <Route
          path="/mantenimientos"
          element={
            <RoleRoute allowedRoles={['Admin', 'Tecnico']}>
              <MantenimientosView />
            </RoleRoute>
          }
        />

        {/* Ruta restringida: Solo Administradores */}
        <Route
          path="/seguridad"
          element={
            <RoleRoute allowedRoles={['Admin']}>
              <SeguridadView />
            </RoleRoute>
          }
        />

        <Route path="/unauthorized" element={<UnauthorizedView />} />
      </Route>

      {/* Redirección por defecto */}
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};

import { HistorialAccesoriosPage } from '../features/accesorios/HistorialAccesoriosPage';
import { AccesoriosList } from '../features/accesorios/AccesoriosList';
import { MovimientosPage } from '../features/movimientos/MovimientosPage';
import { MovimientoDetallePage } from '../features/movimientos/MovimientoDetallePage';
import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthLayout } from '../layouts/AuthLayout';
import { AppLayout } from '../layouts/AppLayout';
import { LoginForm } from '../features/auth/components/LoginForm';
import { ProtectedRoute } from './ProtectedRoute';
import { RoleRoute } from './RoleRoute';
import { DashboardView } from '../features/dashboard/DashboardView';
import { EquiposList } from '../features/equipos/components/EquiposList';
import { SeleccionEquipos } from '../features/equipos/components/SeleccionEquipos';
import { RecibosHome } from '../features/recibos/components/RecibosHome';
import { ReciboDetallePage } from '../features/recibos/components/ReciboDetallePage';
import { DependenciasList } from '../features/dependencias/components/DependenciasList';
import { EfectivosList } from '../features/efectivos/components/EfectivosList';
import { UnauthorizedView } from '../features/auth/components/UnauthorizedView';
import { EventosList } from '../features/eventos/components/EventosList';
import { LocalidadesList } from '../features/localidades/components/LocalidadesList';
import { UsuariosList } from '../features/usuarios/components/UsuariosList';
import { ModelosMovilList } from '../features/modelosMovil/components/ModelosMovilList';
import { ModelosEquipoList } from '../features/modelosEquipo/components/ModelosEquipoList';
import { MovilesList } from '../features/moviles/components/MovilesList';
import { InstalacionMovilPage } from '../features/instalaciones/InstalacionMovilPage';
import { HistorialEquipoMovilesPage } from '../features/instalaciones/HistorialEquipoMovilesPage';
import { PlantillaInstalacionPage } from '../features/instalaciones/PlantillaInstalacionPage';
import { FichaReparacionPage } from '../features/reparaciones/FichaReparacionPage';
import { ReparacionesPage } from '../features/reparaciones/ReparacionesPage';
import { CategoriasBienPage } from '../features/categoriasBien/CategoriasBienPage';
import { CargaExcelPage } from '../features/cargaExcel/CargaExcelPage';
import { CentrosPage } from '../features/centros/CentrosPage';
import { TalleresPage } from '../features/talleres/TalleresPage';
import { CambiarContrasenaPage } from '../features/auth/components/CambiarContrasenaPage';
import { AuditoriaPage } from '../features/auditoria/AuditoriaPage';
import { ADMINISTRAN, OPERAN, VEN_RECIBOS } from '../permisos';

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
        <Route path="/accesorios/historial" element={<RoleRoute allowedRoles={OPERAN}><HistorialAccesoriosPage /></RoleRoute>} />
        <Route path="/accesorios" element={<AccesoriosList />} />
        <Route path="/equipos" element={<EquiposList />} />
        <Route path="/equipos/:id/historial-moviles" element={<HistorialEquipoMovilesPage />} />
        <Route path="/equipos/seleccion" element={<SeleccionEquipos />} />
        <Route path="/recibos" element={<RoleRoute allowedRoles={VEN_RECIBOS}><RecibosHome /></RoleRoute>} />
        <Route path="/recibos/:id" element={<RoleRoute allowedRoles={VEN_RECIBOS}><ReciboDetallePage /></RoleRoute>} />
        <Route path="/movimientos" element={<RoleRoute allowedRoles={VEN_RECIBOS}><MovimientosPage /></RoleRoute>} />
        <Route path="/movimientos/:id" element={<RoleRoute allowedRoles={VEN_RECIBOS}><MovimientoDetallePage /></RoleRoute>} />
        <Route path="/dependencias" element={<DependenciasList />} />
        <Route path="/efectivos" element={<EfectivosList />} />
        <Route path="/eventos" element={<EventosList />} />
        <Route path="/localidades" element={<LocalidadesList />} />
        <Route path="/usuarios" element={<RoleRoute allowedRoles={ADMINISTRAN}><UsuariosList /></RoleRoute>} />
        <Route path="/reparaciones" element={<ReparacionesPage />} />
        <Route path="/reparaciones/:id" element={<FichaReparacionPage />} />
        <Route path="/centros" element={<RoleRoute allowedRoles={ADMINISTRAN}><CentrosPage /></RoleRoute>} />
        <Route path="/talleres" element={<RoleRoute allowedRoles={ADMINISTRAN}><TalleresPage /></RoleRoute>} />
        <Route path="/carga-excel" element={<RoleRoute allowedRoles={ADMINISTRAN}><CargaExcelPage /></RoleRoute>} />
        <Route path="/auditoria" element={<RoleRoute allowedRoles={ADMINISTRAN}><AuditoriaPage /></RoleRoute>} />
        <Route path="/modelos-movil" element={<ModelosMovilList />} />
        <Route path="/modelos-movil/:id/plantilla-instalacion" element={<PlantillaInstalacionPage />} />
        <Route path="/moviles" element={<MovilesList />} />
        <Route path="/moviles/:id/instalacion" element={<InstalacionMovilPage />} />
        <Route path="/categorias-bien" element={<RoleRoute allowedRoles={ADMINISTRAN}><CategoriasBienPage /></RoleRoute>} />
        <Route path="/modelos-equipo" element={<ModelosEquipoList />} />

        <Route path="/contrasena" element={<CambiarContrasenaPage />} />
        <Route path="/unauthorized" element={<UnauthorizedView />} />
      </Route>

      {/* Redirección por defecto */}
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};

import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PbaLogo } from '../components/common/PbaLogo';
import './AppLayout.css';

export const AppLayout: React.FC = () => {
  const { user, logout, hasRole } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const isAdmin = hasRole(['Admin']);
  const canAccessMaintenance = hasRole(['Admin']);

  return (
    <div className="pba-app-wrapper">
      {/* Barra Superior Institucional (Exacta a la imagen de referencia) */}
      <header className="pba-navbar">
        <div className="pba-navbar-inner">
          <div className="pba-nav-left" onClick={() => navigate('/dashboard')} style={{ cursor: 'pointer' }}>
            <PbaLogo variant="white" subtitle="GESTIÓN DE EQUIPOS" />
          </div>

          <button
            className="pba-mobile-toggle"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Alternar menú"
          >
            ☰
          </button>

          <nav className={`pba-nav-center ${mobileMenuOpen ? 'open' : ''}`}>
            <NavLink
              to="/dashboard"
              className={({ isActive }) => `pba-nav-link ${isActive ? 'active' : ''}`}
              onClick={() => setMobileMenuOpen(false)}
            >
              Dashboard
            </NavLink>

            <NavLink
              to="/equipos"
              className={({ isActive }) => `pba-nav-link ${isActive ? 'active' : ''}`}
              onClick={() => setMobileMenuOpen(false)}
            >
              Inventario Equipos
            </NavLink>

            <NavLink
              to="/dependencias"
              className={({ isActive }) => `pba-nav-link ${isActive ? 'active' : ''}`}
              onClick={() => setMobileMenuOpen(false)}
            >
              Dependencias
            </NavLink>

            <NavLink
              to="/efectivos"
              className={({ isActive }) => `pba-nav-link ${isActive ? 'active' : ''}`}
              onClick={() => setMobileMenuOpen(false)}
            >
              Personal Policial
            </NavLink>

            <NavLink to="/eventos" className={({ isActive }) => `pba-nav-link ${isActive ? 'active' : ''}`} onClick={() => setMobileMenuOpen(false)}>
              Eventos
            </NavLink>
            <NavLink to="/localidades" className={({ isActive }) => `pba-nav-link ${isActive ? 'active' : ''}`} onClick={() => setMobileMenuOpen(false)}>
              Localidades
            </NavLink>

            <NavLink to="/moviles" className={({ isActive }) => `pba-nav-link ${isActive ? 'active' : ''}`} onClick={() => setMobileMenuOpen(false)}>
              Móviles
            </NavLink>
            <NavLink to="/modelos-movil" className={({ isActive }) => `pba-nav-link ${isActive ? 'active' : ''}`} onClick={() => setMobileMenuOpen(false)}>
              Modelos de móviles
            </NavLink>
            <NavLink to="/modelos-equipo" className={({ isActive }) => `pba-nav-link ${isActive ? 'active' : ''}`} onClick={() => setMobileMenuOpen(false)}>
              Modelos de equipos
            </NavLink>

            {isAdmin && <NavLink to="/usuarios" className={({ isActive }) => `pba-nav-link ${isActive ? 'active' : ''}`} onClick={() => setMobileMenuOpen(false)}>
              Usuarios
            </NavLink>}
            {isAdmin && <NavLink to="/recibos" className={({ isActive }) => `pba-nav-link ${isActive ? 'active' : ''}`} onClick={() => setMobileMenuOpen(false)}>Recibos</NavLink>}
            <NavLink to="/accesorios" className={({ isActive }) => `pba-nav-link ${isActive ? 'active' : ''}`} onClick={() => setMobileMenuOpen(false)}>Accesorios</NavLink>
            {isAdmin && <NavLink to="/movimientos" className={({ isActive }) => `pba-nav-link ${isActive ? 'active' : ''}`} onClick={() => setMobileMenuOpen(false)}>Movimientos</NavLink>}

            {canAccessMaintenance ? (
              <NavLink
                to="/mantenimientos"
                className={({ isActive }) => `pba-nav-link ${isActive ? 'active' : ''}`}
                onClick={() => setMobileMenuOpen(false)}
              >
                Mantenimientos
              </NavLink>
            ) : (
              <span className="pba-nav-link disabled" title="Requiere rol de Administrador">
                Mantenimientos 🔒
              </span>
            )}

            {isAdmin ? (
              <NavLink
                to="/seguridad"
                className={({ isActive }) => `pba-nav-link ${isActive ? 'active' : ''}`}
                onClick={() => setMobileMenuOpen(false)}
              >
                Auditoría & RBAC
              </NavLink>
            ) : (
              <span className="pba-nav-link disabled" title="Requiere rol de Administrador">
                Auditoría 🔒
              </span>
            )}
          </nav>

          <div className="pba-nav-right">
            <div className="pba-user-badge">
              <span className="pba-user-name">{user?.nombre}</span>
              <div className="pba-user-roles">
                {user?.roles.map((r) => (
                  <span key={r} className="pba-role-pill">
                    {r}
                  </span>
                ))}
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="pba-logout-btn"
              title="Cerrar sesión de forma segura"
            >
              Salir
            </button>
          </div>
        </div>
      </header>

      {/* Sub-barra de Estado del Sistema */}
      <div className="pba-subbar">
        <div className="pba-subbar-inner">
          <div className="pba-subbar-left">
            <span className="pba-status-bullet"></span>
            <span>Sistema Central de Seguridad y Control de Activos</span>
            <span className="pba-subbar-divider">|</span>
            <small>Gestión de equipos</small>
          </div>
          <div className="pba-subbar-right">
            <span>
              {user?.jerarquia ? `${user.jerarquia} · ` : ''}
              Legajo: <strong>#{user?.legajo || user?.email}</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Área Principal de Contenido (Plantilla Unificada) */}
      <main className="pba-main-content">
        <div className="pba-container">
          <Outlet />
        </div>
      </main>

      {/* Pie Institucional Oficial */}
      <footer className="pba-footer">
        <div className="pba-footer-inner">
          <div className="pba-footer-left">
            <strong>MINISTERIO DE SEGURIDAD</strong> &middot; GOBIERNO DE LA PROVINCIA DE BUENOS AIRES
            <p>Subsecretaría de Tecnologías Aplicadas a la Seguridad</p>
          </div>
          <div className="pba-footer-right">
            <span>Control de Equipamiento &middot; Arquitectura Segura JWT / RBAC</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

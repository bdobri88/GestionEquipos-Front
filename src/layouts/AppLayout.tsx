import React, { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PbaLogo } from '../components/common/PbaLogo';
import { ThemeToggle } from '../components/common/ThemeToggle';
import './AppLayout.css';
import { usePendientes } from '../features/reparaciones/usePendientes';
import { ADMINISTRAN, REPARAN, VEN_RECIBOS, nombreRol } from '../permisos';
import type { UserRole } from '../types/auth.types';

interface ItemMenu {
  to: string;
  label: string;
  /** Sin indicar, lo ven todos. */
  roles?: UserRole[];
}

interface SeccionMenu {
  id: string;
  label: string;
  items: ItemMenu[];
}

/** Menú agrupado por sección. Los ítems que el rol no puede usar no se muestran. */
const SECCIONES: SeccionMenu[] = [
  {
    id: 'inventario',
    label: 'Inventario',
    items: [
      { to: '/equipos', label: 'Equipos' },
      { to: '/accesorios', label: 'Accesorios' },
      { to: '/moviles', label: 'Móviles' },
    ],
  },
  {
    id: 'operaciones',
    label: 'Operaciones',
    items: [
      { to: '/movimientos', label: 'Movimientos', roles: VEN_RECIBOS },
      { to: '/recibos', label: 'Recibos', roles: VEN_RECIBOS },
      { to: '/reparaciones', label: 'Reparaciones' },
      { to: '/eventos', label: 'Eventos' },
    ],
  },
  {
    id: 'catalogos',
    label: 'Catálogos',
    items: [
      { to: '/dependencias', label: 'Dependencias' },
      { to: '/efectivos', label: 'Personal policial' },
      { to: '/localidades', label: 'Localidades' },
      { to: '/categorias-bien', label: 'Categorías de bienes', roles: ADMINISTRAN },
      { to: '/modelos-equipo', label: 'Modelos de equipos' },
      { to: '/modelos-movil', label: 'Modelos de móviles' },
    ],
  },
  {
    id: 'administracion',
    label: 'Administración',
    items: [
      { to: '/usuarios', label: 'Usuarios', roles: ADMINISTRAN },
      { to: '/centros', label: 'Centros de despacho', roles: ADMINISTRAN },
      { to: '/talleres', label: 'Talleres', roles: ADMINISTRAN },
      { to: '/carga-excel', label: 'Carga desde Excel', roles: ADMINISTRAN },
      { to: '/auditoria', label: 'Auditoría', roles: ADMINISTRAN },
      { to: '/contrasena', label: 'Cambiar contraseña' },
    ],
  },
];

const CON_PENDIENTES = '/reparaciones';
const Pendientes = ({ cantidad }: { cantidad: number }) => cantidad > 0
  ? <span className="pba-nav-pendientes" title={cantidad === 1 ? '1 equipo espera en reparación' : `${cantidad} equipos esperan en reparación`}>{cantidad > 99 ? '99+' : cantidad}</span> : null;

export const AppLayout: React.FC = () => {
  const { user, logout, hasRole } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuMovilAbierto, setMenuMovilAbierto] = useState(false);
  const [seccionAbierta, setSeccionAbierta] = useState<string | null>(null);
  const nav = useRef<HTMLElement>(null);
  const pendientes = usePendientes(hasRole(REPARAN), location.pathname);

  const secciones = SECCIONES
    .map(s => ({ ...s, items: s.items.filter(i => !i.roles || hasRole(i.roles)) }))
    .filter(s => s.items.length > 0);

  const cerrarMenus = () => { setSeccionAbierta(null); setMenuMovilAbierto(false); };

  // Clic afuera o Escape cierran el desplegable abierto.
  useEffect(() => {
    if (!seccionAbierta && !menuMovilAbierto) return;
    const clicAfuera = (e: MouseEvent) => {
      if (!nav.current?.contains(e.target as Node)) { setSeccionAbierta(null); setMenuMovilAbierto(false); }
    };
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') { setSeccionAbierta(null); setMenuMovilAbierto(false); } };
    document.addEventListener('mousedown', clicAfuera);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('mousedown', clicAfuera); document.removeEventListener('keydown', escape); };
  }, [seccionAbierta, menuMovilAbierto]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const esActiva = (s: SeccionMenu) => s.items.some(i => location.pathname === i.to || location.pathname.startsWith(i.to + '/'));

  return (
    <div className="pba-app-wrapper">
      <header className="pba-navbar">
        <div className="pba-navbar-inner">
          <div className="pba-nav-left" onClick={() => navigate('/dashboard')} role="link" tabIndex={0}
            onKeyDown={e => { if (e.key === 'Enter') navigate('/dashboard'); }} title="Ir al inicio">
            <PbaLogo variant="white" subtitle="GESTIÓN DE EQUIPOS" compact />
          </div>

          <nav ref={nav} className="pba-nav" aria-label="Menú principal">
            <button
              type="button"
              className="pba-mobile-toggle"
              onClick={() => setMenuMovilAbierto(v => !v)}
              aria-label="Abrir menú"
              aria-expanded={menuMovilAbierto}
            >
              ☰
            </button>

            <ul className={`pba-nav-center ${menuMovilAbierto ? 'open' : ''}`}>
              <li>
                <NavLink to="/dashboard" onClick={cerrarMenus} className={({ isActive }) => `pba-nav-link ${isActive ? 'active' : ''}`}>
                  Inicio
                </NavLink>
              </li>
              {secciones.map(s => s.items.length === 1 ? (
                // Una sección con un solo ítem no necesita desplegable: va directo.
                <li key={s.id}>
                  <NavLink to={s.items[0].to} onClick={cerrarMenus} className={({ isActive }) => `pba-nav-link pba-nav-directo ${isActive ? 'active' : ''}`}>
                    {s.items[0].label}
                  </NavLink>
                </li>
              ) : (
                <li key={s.id} className={`pba-nav-seccion ${seccionAbierta === s.id ? 'abierta' : ''}`}>
                  <button
                    type="button"
                    className={`pba-nav-link pba-nav-grupo ${esActiva(s) ? 'active' : ''}`}
                    aria-expanded={seccionAbierta === s.id}
                    aria-controls={`menu-${s.id}`}
                    onClick={() => setSeccionAbierta(actual => (actual === s.id ? null : s.id))}
                  >
                    {s.label} {s.items.some(i => i.to === CON_PENDIENTES) && <Pendientes cantidad={pendientes} />}<span className="pba-nav-flecha" aria-hidden="true">▾</span>
                  </button>
                  <ul id={`menu-${s.id}`} className="pba-nav-desplegable">
                    {s.items.map(i => (
                      <li key={i.to}>
                        <NavLink to={i.to} onClick={cerrarMenus} className={({ isActive }) => `pba-nav-item ${isActive ? 'active' : ''}`}>
                          {i.label} {i.to === CON_PENDIENTES && <Pendientes cantidad={pendientes} />}
                        </NavLink>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </nav>

          <div className="pba-nav-right">
            <div className="pba-user-badge">
              <span className="pba-user-name" title={user?.nombre}>{user?.nombre}</span>
              <span className="pba-user-detalle">
                <span className="pba-user-texto">{user?.jerarquia ? `${user.jerarquia} · ` : ''}Legajo {user?.legajo ?? user?.email}</span>
                {user?.roles.map(r => <span key={r} className="pba-role-pill">{nombreRol(r)}</span>)}
              </span>
            </div>

            <ThemeToggle className="pba-tema-btn" />

            <button onClick={handleLogout} className="pba-logout-btn" title="Cerrar sesión">
              Salir
            </button>
          </div>
        </div>
      </header>

      <main className="pba-main-content">
        <div className="pba-container">
          <Outlet />
        </div>
      </main>

      <footer className="pba-footer">
        <div className="pba-footer-inner">
          <div className="pba-footer-left">
            <strong>MINISTERIO DE SEGURIDAD</strong> &middot; GOBIERNO DE LA PROVINCIA DE BUENOS AIRES
            <p>Subsecretaría de Tecnologías Aplicadas a la Seguridad</p>
          </div>
          <div className="pba-footer-right">
            <span>Control de Equipamiento</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

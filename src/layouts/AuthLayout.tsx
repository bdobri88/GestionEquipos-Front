import React from 'react';
import { Outlet } from 'react-router-dom';
import { PbaLogo } from '../components/common/PbaLogo';
import './AuthLayout.css';

export const AuthLayout: React.FC = () => {
  return (
    <div className="pba-auth-wrapper">
      <header className="pba-auth-topbar">
        <div className="pba-auth-topbar-inner">
          <PbaLogo variant="white" subtitle="SISTEMA DE CONTROL DE EQUIPOS" />
        </div>
      </header>

      <main className="pba-auth-main">
        <Outlet />
      </main>

      <footer className="pba-auth-footer">
        <span>MINISTERIO DE SEGURIDAD &middot; GOBIERNO DE LA PROVINCIA DE BUENOS AIRES</span>
        <small>Acceso Restringido y Auditado &middot; Integración Segura .NET API</small>
      </footer>
    </div>
  );
};

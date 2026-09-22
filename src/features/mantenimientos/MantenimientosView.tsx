import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { PageHeader } from '../../components/common/PageHeader';

export const MantenimientosView: React.FC = () => {
  const { user } = useAuth();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <PageHeader
        title="CENTRO DE MANTENIMIENTO TÉCNICO"
        subtitle="Programación oficial de órdenes de trabajo (OT) y seguimiento preventivo de activos"
        actions={
          <button className="btn btn-primary">
            + Nueva Orden de Servicio
          </button>
        }
      />

      <div className="glass-card" style={{ padding: '2rem' }}>
        <div className="alert alert-info">
          <span>🛡️</span>
          <div>
            <strong>Módulo Oficial Protegido (RBAC):</strong>
            <p style={{ marginTop: '0.2rem' }}>
              Este módulo requiere rol <code>Admin</code> o <code>Tecnico</code>. Tu sesión activa: {user?.nombre} con roles [{user?.roles.join(', ')}].
            </p>
          </div>
        </div>

        <h3 style={{ color: 'var(--pba-teal-primary)', margin: '1.5rem 0 1rem', textTransform: 'uppercase', fontSize: '1.1rem' }}>
          Órdenes de Trabajo Activas
        </h3>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem' }}>
          <div className="glass-card pba-stat-card">
            <div className="stat-card-body">
              <span className="badge badge-mantenimiento">OT-2026-089</span>
              <h4 style={{ fontSize: '1.05rem', margin: '0.5rem 0' }}>Fresadora Haas VF-2SS</h4>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Cambio preventivo de husillo y calibración de ejes.</p>
              <small style={{ color: 'var(--text-muted)' }}>Asignado a: Lucía Técnica</small>
            </div>
            <div className="pba-ribbon">
              <span>DIRECCIÓN DE TALLERES CENTRALES</span>
            </div>
          </div>

          <div className="glass-card pba-stat-card">
            <div className="stat-card-body">
              <span className="badge badge-fueraservicio">OT-2026-092</span>
              <h4 style={{ fontSize: '1.05rem', margin: '0.5rem 0' }}>Impresora Zebra ZT411</h4>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Reemplazo de cabezal térmico y calibración.</p>
              <small style={{ color: 'var(--text-muted)' }}>Asignado a: Servicio Externo Certificado</small>
            </div>
            <div className="pba-ribbon">
              <span>SUBSECRETARÍA DE LOGÍSTICA</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

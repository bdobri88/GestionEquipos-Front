import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { tokenService } from '../../services/tokenService';
import { PageHeader } from '../../components/common/PageHeader';

export const SeguridadView: React.FC = () => {
  const { user, token } = useAuth();
  const decoded = tokenService.decodeToken(token);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <PageHeader
        title="AUDITORÍA & SEGURIDAD DEL SISTEMA"
        subtitle="Monitoreo de identidades, tokens JWT, claims decodificados y políticas de seguridad RBAC"
      />

      <div className="alert alert-warning">
        <span>🛡️</span>
        <div>
          <strong>Zona de Seguridad Restringida (Admin Only):</strong>
          <p style={{ marginTop: '0.2rem' }}>
            Acceso concedido exclusivamente para usuarios con el rol <code>Admin</code>. Sesión actual: {user?.nombre} ({user?.email}).
          </p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: '1.5rem' }}>
        <div className="glass-card" style={{ padding: '1.75rem' }}>
          <h3 style={{ color: 'var(--pba-teal-primary)', fontSize: '1.15rem', marginBottom: '1rem', textTransform: 'uppercase' }}>
            Claims Decodificados del Token JWT
          </h3>
          <div style={{ background: '#f8fafc', padding: '1.25rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)', overflowX: 'auto' }}>
            <pre style={{ color: 'var(--pba-teal-dark)', fontFamily: 'var(--font-mono)', fontSize: '0.85rem', lineHeight: '1.5' }}>
              {JSON.stringify(decoded || { token: token?.substring(0, 30) + '...' }, null, 2)}
            </pre>
          </div>
        </div>

        <div className="glass-card" style={{ padding: '1.75rem' }}>
          <h3 style={{ color: 'var(--pba-teal-primary)', fontSize: '1.15rem', marginBottom: '1rem', textTransform: 'uppercase' }}>
            Políticas de Integración Activas
          </h3>
          <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '1rem', fontSize: '0.92rem' }}>
            <li style={{ display: 'flex', alignItems: 'flex-start', gap: '0.65rem' }}>
              <span style={{ color: 'var(--status-operativo)', fontWeight: 800 }}>✓</span>
              <div>
                <strong>Inyección Bearer JWT:</strong>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  Interceptor Axios configurado en `apiClient.ts` adjuntando cabecera a todos los endpoints.
                </p>
              </div>
            </li>
            <li style={{ display: 'flex', alignItems: 'flex-start', gap: '0.65rem' }}>
              <span style={{ color: 'var(--status-operativo)', fontWeight: 800 }}>✓</span>
              <div>
                <strong>Cierre de Sesión por Expiración (401):</strong>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  Captura de códigos 401 en tiempo real con redirección automática al portal de ingreso.
                </p>
              </div>
            </li>
            <li style={{ display: 'flex', alignItems: 'flex-start', gap: '0.65rem' }}>
              <span style={{ color: 'var(--status-operativo)', fontWeight: 800 }}>✓</span>
              <div>
                <strong>Control Basado en Roles (RBAC):</strong>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  Evaluación estricta de claims para Admin, Técnico y Operador en frontend y backend.
                </p>
              </div>
            </li>
            <li style={{ display: 'flex', alignItems: 'flex-start', gap: '0.65rem' }}>
              <span style={{ color: 'var(--status-operativo)', fontWeight: 800 }}>✓</span>
              <div>
                <strong>Manejo de Errores RFC 7807:</strong>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  Soporte completo para ProblemDetails y ValidationProblemDetails de ASP.NET Core.
                </p>
              </div>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

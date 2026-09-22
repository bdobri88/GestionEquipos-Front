import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';

export const UnauthorizedView: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  return (
    <div style={{ padding: '3rem 1.5rem', maxWidth: '650px', margin: '0 auto', textAlign: 'center' }}>
      <div className="glass-card" style={{ padding: '2.5rem', borderTop: '4px solid var(--pba-teal-primary)' }}>
        <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🛡️</div>
        <h2 style={{ fontSize: '1.75rem', marginBottom: '0.75rem', color: 'var(--pba-teal-primary)', textTransform: 'uppercase' }}>
          Acceso Restringido (403 Forbidden)
        </h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', lineHeight: '1.6' }}>
          Tu cuenta <strong>{user?.email}</strong> con roles{' '}
          <span style={{ color: 'var(--pba-teal-dark)', fontWeight: 700 }}>[{user?.roles.join(', ')}]</span> no posee las credenciales requeridas
          para acceder a este módulo institucional.
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            ← Volver Atrás
          </button>
          <button className="btn btn-primary" onClick={() => navigate('/dashboard')}>
            Ir al Panel Principal
          </button>
        </div>
      </div>
    </div>
  );
};

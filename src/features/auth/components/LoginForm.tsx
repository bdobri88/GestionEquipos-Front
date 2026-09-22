import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import { API_CONFIG } from '../../../config/api.config';
import './LoginForm.css';

export const LoginForm: React.FC = () => {
  const { login, isLoading, error, clearError } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [legajo, setLegajo] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  // Ruta a la que intentaba acceder el usuario antes de ser redirigido
  const from = (location.state as { from?: { pathname: string } })?.from?.pathname || '/dashboard';
  const targetRoute = from && from !== '/login' ? from : '/dashboard';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearError();

    const legajoNum = parseInt(legajo.trim(), 10);
    if (!legajo.trim() || isNaN(legajoNum) || legajoNum <= 0) {
      setLocalError('Por favor ingresa un número de legajo válido (mayor a 0).');
      return;
    }

    if (!password) {
      setLocalError('Por favor ingresa tu contraseña institucional.');
      return;
    }

    try {
      await login({ legajo: legajoNum, password, rememberMe });
      navigate(targetRoute, { replace: true });
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Error de autenticación.');
    }
  };

  const handleQuickLogin = async (demoLegajo: string) => {
    setLegajo(demoLegajo);
    setPassword('admin123');
    setLocalError(null);
    clearError();
    try {
      await login({ legajo: Number(demoLegajo), password: 'admin123', rememberMe: true });
      navigate(targetRoute, { replace: true });
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Error de autenticación.');
    }
  };

  const displayedError = localError || error;

  return (
    <div className="glass-card login-card">
      <div className="login-card-header">
        <h2 className="login-title">Ingreso Institucional</h2>
        <p className="login-desc">Acceso con N° de Legajo y Clave de la Policía PBA</p>
      </div>

      {displayedError && (
        <div className="alert alert-error" role="alert">
          <span>⚠️</span>
          <div>
            <strong>Error de autenticación:</strong>
            <p style={{ marginTop: '0.2rem' }}>{displayedError}</p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="login-form">
        <div className="form-group">
          <label className="form-label" htmlFor="login-legajo">
            N° de Legajo Policial *
          </label>
          <input
            id="login-legajo"
            type="number"
            min="1"
            className="form-input"
            placeholder="ej: 1001, 1002, 54890"
            value={legajo}
            onChange={(e) => setLegajo(e.target.value)}
            disabled={isLoading}
            required
            autoComplete="username"
          />
          <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '0.25rem', display: 'block' }}>
            Identificador numérico asignado en la nómina de Efectivos
          </span>
        </div>

        <div className="form-group">
          <div className="password-header">
            <label className="form-label" htmlFor="login-password">
              Contraseña Institucional *
            </label>
            <button
              type="button"
              className="toggle-password-btn"
              onClick={() => setShowPassword(!showPassword)}
              tabIndex={-1}
            >
              {showPassword ? 'Ocultar' : 'Mostrar'}
            </button>
          </div>
          <input
            id="login-password"
            type={showPassword ? 'text' : 'password'}
            className="form-input"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={isLoading}
            required
            autoComplete="current-password"
          />
        </div>

        <div className="login-options">
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              disabled={isLoading}
            />
            <span>Recordar sesión</span>
          </label>
        </div>

        <button
          type="submit"
          className="btn btn-primary login-submit-btn"
          disabled={isLoading}
        >
          {isLoading ? (
            <>
              <div className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }}></div>
              <span>Validando con .NET API...</span>
            </>
          ) : (
            'Acceder a Gestión de Equipos'
          )}
        </button>
      </form>

      <div className="login-divider">
        <span>O prueba perfiles oficiales preconfigurados</span>
      </div>

      <div className="demo-accounts-grid">
        <button
          type="button"
          onClick={() => handleQuickLogin('1001')}
          className="demo-btn demo-btn-admin"
          disabled={isLoading}
        >
          <span className="demo-badge">ADMIN</span>
          <span className="demo-email">Legajo: 1001</span>
          <small className="demo-role-desc">Comisario Mayor (Acceso Total)</small>
        </button>

        <button
          type="button"
          onClick={() => handleQuickLogin('1002')}
          className="demo-btn demo-btn-tecnico"
          disabled={isLoading}
        >
          <span className="demo-badge">TÉCNICO</span>
          <span className="demo-email">Legajo: 1002</span>
          <small className="demo-role-desc">Oficial Inspector (Taller / Equipos)</small>
        </button>

        <button
          type="button"
          onClick={() => handleQuickLogin('1003')}
          className="demo-btn demo-btn-operador"
          disabled={isLoading}
        >
          <span className="demo-badge">OPERADOR</span>
          <span className="demo-email">Legajo: 1003</span>
          <small className="demo-role-desc">Sargento (Despacho / Consulta)</small>
        </button>
      </div>

      <div style={{ marginTop: '1.25rem', textAlign: 'center' }}>
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="btn btn-secondary"
          style={{ width: '100%', fontSize: '0.85rem' }}
        >
          🚀 Explorar Vistas Directamente (Sin Login) →
        </button>
      </div>

      <div className="backend-connection-info">
        <div className="connection-status-dot"></div>
        <span>Backend .NET configurado en: <code>{API_CONFIG.BASE_URL}</code></span>
      </div>
    </div>
  );
};

import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/common/PageHeader';
import '../../../components/common/CatalogPage.css';
import { useAuth } from '../../../context/AuthContext';
import { parseApiError } from '../../../services/errorHandler';
import { authService } from '../services/authService';

export function CambiarContrasenaPage() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [listo, setListo] = useState(false);

  async function guardar(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (nueva !== confirmacion) { setError('Las contraseñas nuevas no coinciden.'); return; }
    setBusy(true); setError('');
    try {
      await authService.cambiarContrasena(actual, nueva);
      setActual(''); setNueva(''); setConfirmacion(''); setListo(true);
    } catch (err) {
      const { message, fieldErrors } = parseApiError(err);
      setError(Object.values(fieldErrors ?? {})[0]?.[0] ?? message);
    } finally { setBusy(false); }
  }
  async function ingresar() { await logout(); navigate('/login', { replace: true }); }

  return <section className="catalog-page">
    <PageHeader title="Cambiar contraseña" subtitle="La de tu propia cuenta" />
    {listo ? <div className="glass-card cambiar-contrasena">
      <p role="status"><strong>Contraseña cambiada.</strong> Se cerraron todas tus sesiones: ingresá de nuevo con la contraseña nueva.</p>
      <button className="btn btn-primary" onClick={() => void ingresar()}>Ingresar de nuevo</button>
    </div> : <form className="glass-card cambiar-contrasena" onSubmit={guardar}>
      <div className="form-group"><label className="form-label" htmlFor="contrasena-actual">Contraseña actual *</label>
        <input id="contrasena-actual" className="form-input" type="password" autoComplete="current-password" required value={actual} disabled={busy} onChange={e => setActual(e.target.value)} /></div>
      <div className="form-group"><label className="form-label" htmlFor="contrasena-nueva">Contraseña nueva *</label>
        <input id="contrasena-nueva" className="form-input" type="password" autoComplete="new-password" required minLength={12} aria-describedby="contrasena-ayuda" value={nueva} disabled={busy} onChange={e => setNueva(e.target.value)} />
        <p id="contrasena-ayuda">12 caracteres o más, no solo números. Una frase corta sirve.</p></div>
      <div className="form-group"><label className="form-label" htmlFor="contrasena-confirmacion">Repetir la contraseña nueva *</label>
        <input id="contrasena-confirmacion" className="form-input" type="password" autoComplete="new-password" required value={confirmacion} disabled={busy} onChange={e => setConfirmacion(e.target.value)} /></div>
      {error && <p className="alert alert-error" role="alert">{error}</p>}
      <button className="btn btn-primary" disabled={busy}>{busy ? 'Guardando…' : 'Cambiar contraseña'}</button>
    </form>}
  </section>;
}

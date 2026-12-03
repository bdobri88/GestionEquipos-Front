import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { parseApiError } from '../../services/errorHandler';
import { instalacionesService } from './instalacionesService';
import type { HistorialEquipoMovil } from './instalacionesService';
import './InstalacionMovilPage.css';

export function HistorialEquipoMovilesPage() {
  const { id } = useParams();
  const idEquipo = Number(id);
  const [historial, setHistorial] = useState<HistorialEquipoMovil[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!Number.isSafeInteger(idEquipo) || idEquipo <= 0) return;
    let active = true;
    instalacionesService.historialEquipo(idEquipo).then(items => { if (active) setHistorial(items); })
      .catch(e => { if (active) setError(parseApiError(e).message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [idEquipo]);
  if (!Number.isSafeInteger(idEquipo) || idEquipo <= 0) return <p role="alert">ID de equipo inválido.</p>;
  const fecha = (value: string | null) => value ? new Date(value).toLocaleString('es-AR') : 'Actual';
  return <section className="instalacion-page">
    <PageHeader title={`Historial de móviles del equipo #${idEquipo}`} actions={<Link className="btn btn-secondary" to="/equipos">Volver a equipos</Link>} />
    {loading ? <p>Cargando historial…</p> : error ? <p role="alert" className="alert alert-error">{error}</p>
      : <div className="glass-card instalacion-block">{historial.length ? <div className="instalacion-scroll"><table><thead><tr><th>Móvil</th><th>Desde</th><th>Hasta</th><th>Detalle</th></tr></thead><tbody>{historial.map(h => <tr key={h.idHistorialEquipo}><td>{h.ro != null ? `RO ${h.ro}` : `Móvil #${h.idMovil}`}</td><td>{fecha(h.desde)}</td><td>{fecha(h.hasta)}</td><td><Link to={`/moviles/${h.idMovil}/instalacion`}>Ver instalación</Link></td></tr>)}</tbody></table></div> : <p>Este equipo todavía no tiene instalaciones registradas.</p>}</div>}
  </section>;
}

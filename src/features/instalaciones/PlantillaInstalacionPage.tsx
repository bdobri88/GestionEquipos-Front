import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { useAuth } from '../../context/AuthContext';
import { parseApiError } from '../../services/errorHandler';
import { accesoriosService } from '../accesorios/accesoriosService';
import type { Accesorio } from '../accesorios/accesoriosService';
import { instalacionesService } from './instalacionesService';
import type { PlantillaInstalacion } from './instalacionesService';
import './InstalacionMovilPage.css';

export function PlantillaInstalacionPage() {
  const { id } = useParams();
  const idModelo = Number(id);
  const { hasRole } = useAuth();
  const [plantilla, setPlantilla] = useState<PlantillaInstalacion | null>(null);
  const admin = hasRole('Admin') && plantilla?.modificable !== false;
  const [accesorios, setAccesorios] = useState<Accesorio[]>([]);
  const [cantidades, setCantidades] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const cargar = useCallback(async () => {
    if (!Number.isSafeInteger(idModelo) || idModelo <= 0) return;
    setLoading(true); setError('');
    try {
      const [modelo, catalogo] = await Promise.all([instalacionesService.plantilla(idModelo), accesoriosService.list()]);
      setPlantilla(modelo); setAccesorios(catalogo);
      setCantidades(Object.fromEntries(modelo.componentes.map(c => [c.idAccesorio, String(c.cantidadRequerida)])));
    } catch (e) { setError(parseApiError(e).message); }
    finally { setLoading(false); }
  }, [idModelo]);
  useEffect(() => {
    if (!Number.isSafeInteger(idModelo) || idModelo <= 0) return;
    let vigente = true;
    void Promise.all([instalacionesService.plantilla(idModelo), accesoriosService.list()])
      .then(([modelo, catalogo]) => {
        if (!vigente) return;
        setPlantilla(modelo); setAccesorios(catalogo);
        setCantidades(Object.fromEntries(modelo.componentes.map(c => [c.idAccesorio, String(c.cantidadRequerida)])));
      })
      .catch(e => { if (vigente) setError(parseApiError(e).message); })
      .finally(() => { if (vigente) setLoading(false); });
    return () => { vigente = false; };
  }, [idModelo]);

  async function guardar(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const componentes = accesorios.map(a => ({ idAccesorio: a.idAccesorio, cantidadRequerida: Number(cantidades[a.idAccesorio] ?? 0) }));
    if (componentes.some(c => !Number.isSafeInteger(c.cantidadRequerida) || c.cantidadRequerida < 0 || c.cantidadRequerida > 2147483647)) {
      setError('Revisá las cantidades requeridas.'); return;
    }
    if (componentes.some(c => c.cantidadRequerida > 0 && !accesorios.find(a => a.idAccesorio === c.idAccesorio)?.activo)) {
      setError('Quitá los accesorios inactivos de la plantilla antes de guardar.'); return;
    }
    setBusy(true); setError(''); setNotice('');
    try {
      await instalacionesService.guardarPlantilla(idModelo, componentes.filter(c => c.cantidadRequerida > 0));
      setNotice('Plantilla guardada. Se aplicará únicamente a los móviles donde elijas «Aplicar plantilla».');
      await cargar();
    } catch (e) { setError(parseApiError(e).message); }
    finally { setBusy(false); }
  }

  if (!Number.isSafeInteger(idModelo) || idModelo <= 0) return <p role="alert">ID de modelo inválido.</p>;
  return <section className="instalacion-page">
    <PageHeader title={plantilla ? `Plantilla de instalación · ${plantilla.modelo}` : 'Plantilla de instalación'}
      subtitle="Accesorios obligatorios para este modelo de móvil"
      actions={<Link className="btn btn-secondary" to="/modelos-movil">Volver a modelos</Link>} />
    {error && <p role="alert" className="alert alert-error">{error}</p>}
    {notice && <p role="status" className="alert">{notice}</p>}
    {loading && !plantilla ? <p>Cargando plantilla…</p> : plantilla && <div className="glass-card instalacion-block">
      <p>Indicá cuántas unidades de cada accesorio son obligatorias. Dejá 0 para los opcionales. Guardar la plantilla no instala piezas ni cambia los móviles existentes.</p>
      <form onSubmit={e => void guardar(e)}>
        <div className="instalacion-scroll"><table><thead><tr><th>Accesorio</th><th>Cantidad obligatoria</th></tr></thead><tbody>
          {accesorios.filter(a => a.activo || plantilla.componentes.some(c => c.idAccesorio === a.idAccesorio)).map(a =>
            <tr key={a.idAccesorio}><td>{[a.tipoDescripcion, a.marca, a.modelo].filter(Boolean).join(' · ')}{!a.activo ? ' (inactivo)' : ''}</td><td>
              <input type="number" min="0" max="2147483647" step="1" value={cantidades[a.idAccesorio] ?? '0'}
                disabled={busy || !admin || !plantilla.activo} onChange={e => setCantidades({ ...cantidades, [a.idAccesorio]: e.target.value })} />
            </td></tr>)}
        </tbody></table></div>
        {admin && plantilla.activo && <button className="btn btn-primary" disabled={busy || loading} style={{ marginTop: '1rem' }}>Guardar plantilla</button>}
        {hasRole('Admin') && !admin && <p>La usan todos los centros de despacho: la corrige quien ve todos.</p>}
        {!plantilla.activo && <p>El modelo está inactivo; su plantilla solo puede consultarse.</p>}
      </form>
    </div>}
  </section>;
}

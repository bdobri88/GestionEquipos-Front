import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { parseApiError } from '../../services/errorHandler';
import { historialAccesoriosService } from './historialAccesoriosService';
import type { ExistenciaAccesorio } from './historialAccesoriosService';
import '../../components/common/CatalogPage.css';
import '../recibos/components/Recibos.css';
import { OPERAN } from '../../permisos';

/** Accesorios que tiene una dependencia. Quien está limitado a un centro ve los que entregó el suyo. */
export function AccesoriosDependenciaButton({ idDependencia, nombre }: { idDependencia: number; nombre: string }) {
  const { hasRole } = useAuth();
  const dialog = useRef<HTMLDialogElement>(null);
  const version = useRef(0);
  const [items, setItems] = useState<ExistenciaAccesorio[] | null>(null);
  const [error, setError] = useState('');

  function cargar() {
    const actual = ++version.current;
    setItems(null); setError('');
    historialAccesoriosService.existencias(idDependencia).then(lista => { if (actual === version.current) setItems(lista); })
      .catch(err => { if (actual === version.current) setError(parseApiError(err).message); });
  }
  const conUnidades = items?.filter(a => a.cantidadOperativa + a.cantidadQrt + a.cantidadSumariada + a.cantidadEventos > 0);

  return <>
    <button type="button" className="btn btn-secondary" onClick={() => { dialog.current?.showModal(); cargar(); }}>Accesorios</button>
    <dialog ref={dialog} className="catalog-dialog" aria-labelledby={`accesorios-dep-${idDependencia}`} onClose={() => { version.current++; }}>
      <h2 id={`accesorios-dep-${idDependencia}`}>Accesorios en {nombre}</h2>
      {error ? <p role="alert" className="alert alert-error">{error} <button type="button" className="btn btn-secondary" onClick={cargar}>Reintentar</button></p>
        : !conUnidades ? <p role="status">Cargando accesorios…</p>
        : conUnidades.length === 0 ? <p>No tiene accesorios.</p>
        : <div className="recibo-table" tabIndex={0} role="region" aria-label="Accesorios de la dependencia"><table>
          <thead><tr><th>Accesorio</th><th>En uso</th><th>QRT</th><th>En sumario</th><th>En eventos</th></tr></thead>
          <tbody>{conUnidades.map(a => <tr key={a.idAccesorioDependencia}>
            <td>{[a.tipoDescripcion, a.marca, a.modelo].filter(Boolean).join(' · ')}{a.activo ? '' : ' (inactivo)'}</td>
            <td>{a.cantidadOperativa}</td><td>{a.cantidadQrt}</td><td>{a.cantidadSumariada}</td><td>{a.cantidadEventos}</td></tr>)}</tbody>
        </table></div>}
      <div className="catalog-actions">
        <button type="button" className="btn btn-secondary" onClick={() => dialog.current?.close()}>Cerrar</button>
        {hasRole(OPERAN) && <Link className="btn btn-secondary" to={`/accesorios/historial?idDependencia=${idDependencia}`}>Ver su historial</Link>}
      </div>
    </dialog>
  </>;
}

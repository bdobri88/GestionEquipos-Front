import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { eventosService } from '../services/eventosService';
import { parseApiError } from '../../../services/errorHandler';
import type { IEquipoEvento } from '../../../types/evento.types';
import '../../../components/common/CatalogPage.css';

const fecha = (value: string) => new Date(value).toLocaleDateString('es-AR');

export function EquiposEventoButton({ idEvento, nombre }: { idEvento: number; nombre: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const version = useRef(0);
  const [items, setItems] = useState<IEquipoEvento[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function abrir() {
    const current = ++version.current;
    setItems(null); setError(''); setLoading(true);
    dialog.current?.showModal();
    try { const data = await eventosService.equipos(idEvento); if (current === version.current) setItems(data); }
    catch (err) { if (current === version.current) setError(parseApiError(err).message); }
    finally { if (current === version.current) setLoading(false); }
  }

  return <>
    <button type="button" className="btn btn-secondary" onClick={() => void abrir()}>Equipos entregados</button>
    {createPortal(<dialog ref={dialog} className="catalog-dialog" aria-label={'Equipos entregados para ' + nombre} onClose={() => { version.current++; }}>
      <h2>Equipos entregados · {nombre}</h2>
      {loading && <p role="status">Cargando equipos…</p>}
      {error && <p className="alert alert-error" role="alert">{error}</p>}
      {items && (items.length === 0 ? <p>Todavía no se entregaron equipos para este evento.</p> : <>
        <p>{items.length} {items.length === 1 ? 'equipo' : 'equipos'}. «Vencida» indica que el período terminó; todavía no se registra la devolución.</p>
        <ul>{items.map(e => <li key={e.idMovimiento + '-' + e.idEquipo}>
          <strong>{e.serie || 'Equipo #' + e.idEquipo}</strong>{e.alias ? ' · ' + e.alias : ''}
          {' — '}{fecha(e.desde)} a {fecha(e.hasta)}{e.vigenciaVencida && <strong role="status"> · Vigencia vencida</strong>}
          <br />{e.tipoRecibo || 'Sin recibo'}{e.dependencia ? ' → ' + e.dependencia : ''}
          {e.idRecibo != null && <> · <Link to={'/recibos/' + e.idRecibo}>Recibo {e.numeroSistemaRecibo ?? e.idRecibo}</Link></>}
        </li>)}</ul>
      </>)}
      <div className="catalog-actions"><button type="button" className="btn btn-secondary" onClick={() => dialog.current?.close()}>Cerrar</button></div>
    </dialog>, document.body)}
  </>;
}

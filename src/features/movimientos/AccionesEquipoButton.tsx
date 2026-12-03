import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { DocumentoSelector } from '../documentos/DocumentoSelector';
import { accionesService } from './accionesService';
import type { AccionesDisponibles, AccionDisponible } from './accionesService';
import { parseApiError } from '../../services/errorHandler';
import '../../components/common/CatalogPage.css';

export function AccionesEquipoButton({ idEquipo, nombre, onRegistrado }: { idEquipo: number; nombre: string; onRegistrado?: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const version = useRef(0);
  const [data, setData] = useState<AccionesDisponibles | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [registrando, setRegistrando] = useState<AccionDisponible | null>(null);
  const [destino, setDestino] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [documento, setDocumento] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const lock = useRef(false);

  async function cargar(current: number) {
    try { const result = await accionesService.disponibles(idEquipo); if (current === version.current) setData(result); }
    catch (err) { if (current === version.current) setError(parseApiError(err).message); }
    finally { if (current === version.current) setLoading(false); }
  }
  function abrir() {
    const current = ++version.current;
    setData(null); setError(''); setLoading(true); setRegistrando(null); setNotice('');
    dialog.current?.showModal();
    void cargar(current);
  }
  function elegir(a: AccionDisponible) {
    setRegistrando(a); setObservaciones(''); setDocumento(''); setError(''); setNotice('');
    setDestino(a.destinos.length === 1 ? String(a.destinos[0].idEstado) : '');
  }
  async function registrar(event: FormEvent) {
    event.preventDefault();
    if (!registrando || lock.current) return;
    lock.current = true; setBusy(true); setError('');
    try {
      await accionesService.registrar({ idEquipo, codigoTipoMovimiento: registrando.codigoTipoMovimiento,
        ...(destino ? { idEstadoDestino: Number(destino) } : {}), observaciones: observaciones.trim() || null, ...(documento ? { idDocumentos: [Number(documento)] } : {}) });
      setNotice('Movimiento registrado.'); setRegistrando(null); onRegistrado?.();
    } catch (err) { setError(parseApiError(err).message); }
    finally {
      lock.current = false; setBusy(false);
      const current = ++version.current; await cargar(current); // las acciones cambian después de registrar
    }
  }
  function cerrar() { version.current++; dialog.current?.close(); }

  return <>
    <button type="button" className="btn btn-secondary" onClick={abrir}>Acciones disponibles</button>
    {createPortal(<dialog ref={dialog} className="catalog-dialog" aria-label={'Acciones disponibles de ' + nombre} onClose={() => { version.current++; }}>
      <h2>Acciones disponibles · {nombre}</h2>
      {loading && <p role="status">Cargando acciones…</p>}
      {notice && <p role="status">{notice}</p>}
      {error && <p className="alert alert-error" role="alert">{error}</p>}
      {data && <>
        <p><strong>Estado actual:</strong> {data.estadoActual?.descripcion ?? 'Sin información'}{data.instaladoEnMovil && ' · instalado en un móvil'}</p>
        {data.acciones.length === 0 ? <p>El equipo no admite operaciones hoy.</p> : <ul>
          {data.acciones.map(a => <li key={a.codigoTipoMovimiento}>
            <strong>{a.codigoTipoMovimiento} · {a.descripcion}</strong> — {a.requiereRecibo ? 'con recibo' : 'sin recibo'}
            {!a.requiereRecibo && a.destinos.length > 0 && <> <button type="button" className="btn btn-primary" disabled={busy} onClick={() => elegir(a)}>Registrar</button></>}
            {a.destinos.length === 0 ? <div>Sin destinos disponibles.</div> : <ul>{a.destinos.map(d => <li key={d.idEstado}>
              {a.requiereEleccion ? 'Opción: ' : 'Destino: '}{d.descripcion}
              {d.destinoDebeSerCentro && ' · la dependencia destino debe ser el Centro de despacho'}
              {d.requiereRetirarDelMovil && ' · primero hay que retirarlo del móvil'}
            </li>)}</ul>}
          </li>)}
        </ul>}
        {registrando && <form onSubmit={registrar}>
          <h3>Registrar: {registrando.descripcion}</h3>
          {registrando.requiereEleccion && <label>Estado destino *<select className="form-select" required value={destino} onChange={e => setDestino(e.target.value)}><option value="">Seleccionar…</option>{registrando.destinos.map(d => <option key={d.idEstado} value={d.idEstado}>{d.descripcion}</option>)}</select></label>}
          {registrando.destinos.some(d => d.requiereRetirarDelMovil) && <p role="alert">Antes hay que retirar el equipo del móvil.</p>}
          <label>Observaciones<textarea className="form-input" maxLength={2000} value={observaciones} onChange={e => setObservaciones(e.target.value)} /></label>
          <DocumentoSelector value={documento} onChange={setDocumento} disabled={busy} label="Documento de respaldo (opcional)" />
          <div className="catalog-actions"><button type="button" className="btn btn-secondary" disabled={busy} onClick={() => setRegistrando(null)}>Cancelar</button><button className="btn btn-primary" disabled={busy}>{busy ? 'Registrando…' : 'Confirmar'}</button></div>
        </form>}
        {data.acciones.some(a => a.requiereRecibo) && <p><Link to="/equipos/seleccion">Crear un recibo</Link> para las acciones que lo requieren.</p>}
      </>}
      <div className="catalog-actions"><button type="button" className="btn btn-secondary" onClick={cerrar}>Cerrar</button></div>
    </dialog>, document.body)}
  </>;
}

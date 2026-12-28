import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../../context/AuthContext';
import { parseApiError } from '../../services/errorHandler';
import type { IEfectivo } from '../../types/efectivo.types';
import { EfectivoPorLegajo } from '../efectivos/components/EfectivoPorLegajo';
import { periodo, responsablesService } from './responsablesService';
import type { Responsable } from './responsablesService';
import '../../components/common/CatalogPage.css';
import '../recibos/components/Recibos.css';
import { OPERAN } from '../../permisos';

/** De un equipo: quién lo tiene a su nombre, su historial y, para quien puede hacerlo, el cambio. */
export function ResponsableEquipoButton({ idEquipo, nombre, admiteCambio, onCambio }: { idEquipo: number; nombre: string; admiteCambio: boolean; onCambio: () => void }) {
  return <Ventana texto="Responsable" titulo={'Responsable · ' + nombre} filtro={{ idEquipo }} vacio="Nunca tuvo responsable."
    cambio={admiteCambio ? { idEquipo, onCambio } : undefined} />;
}

/** De un efectivo: los bienes que tiene o tuvo a su nombre. */
export function BienesEfectivoButton({ idEfectivo, nombre }: { idEfectivo: number; nombre: string }) {
  return <Ventana texto="Bienes a su nombre" titulo={'Bienes a nombre de ' + nombre} filtro={{ idEfectivo }} vacio="No tiene ni tuvo bienes a su nombre." />;
}

function Ventana({ texto, titulo, filtro, vacio, cambio }: {
  texto: string; titulo: string; filtro: { idEquipo: number } | { idEfectivo: number }; vacio: string; cambio?: { idEquipo: number; onCambio: () => void };
}) {
  const { hasRole } = useAuth();
  const dialog = useRef<HTMLDialogElement>(null);
  const version = useRef(0);
  const lock = useRef(false);
  const [items, setItems] = useState<Responsable[] | null>(null);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [nuevo, setNuevo] = useState<IEfectivo | null>(null);
  const [nota, setNota] = useState('');
  const [busy, setBusy] = useState(false);
  const [aviso, setAviso] = useState('');
  const deEquipo = 'idEquipo' in filtro;
  const actual = items?.find(r => !r.hasta);

  function cargar() {
    const pedido = ++version.current;
    setItems(null); setError('');
    responsablesService.list(filtro).then(lista => { if (pedido === version.current) setItems(lista); })
      .catch(err => { if (pedido === version.current) setError(parseApiError(err).message); });
  }
  async function cambiar(idEfectivo: number | null) {
    if (!cambio || lock.current) return;
    lock.current = true; setBusy(true); setFormError(''); setAviso('');
    try {
      await responsablesService.cambiar(cambio.idEquipo, idEfectivo, nota);
      setAviso(idEfectivo ? 'Responsable registrado.' : 'El bien quedó sin responsable.');
      setNuevo(null); setNota(''); cargar(); cambio.onCambio();
    } catch (err) { setFormError(parseApiError(err).message); }
    finally { lock.current = false; setBusy(false); }
  }

  return <>
    <button type="button" className="btn btn-secondary" onClick={() => { setNuevo(null); setNota(''); setFormError(''); setAviso(''); dialog.current?.showModal(); cargar(); }}>{texto}</button>
    {createPortal(<dialog ref={dialog} className="catalog-dialog" aria-label={titulo} onCancel={e => { if (busy) e.preventDefault(); }} onClose={() => { version.current++; }}>
      <h2>{titulo}</h2>
      {aviso && <p role="status">{aviso}</p>}
      {error ? <p role="alert" className="alert alert-error">{error} <button type="button" className="btn btn-secondary" onClick={cargar}>Reintentar</button></p>
        : !items ? <p role="status">Cargando…</p> : <>
          {deEquipo && <p><strong>Actual:</strong> {actual ? `${actual.efectivo} · Legajo ${actual.legajo}` : 'Sin responsable'}</p>}
          {cambio && hasRole(OPERAN) && <form className="recibo-fields" onSubmit={(e: FormEvent) => { e.preventDefault(); if (nuevo) void cambiar(nuevo.idEfectivo); }}>
            <EfectivoPorLegajo key={actual?.idHistorialResponsable ?? 0} label="Poner a nombre de" value={nuevo} onChange={setNuevo} disabled={busy} />
            {nuevo && <label>Observaciones<textarea className="form-input" rows={2} maxLength={500} value={nota} disabled={busy} onChange={e => setNota(e.target.value)} /></label>}
            {formError && <p role="alert" className="alert alert-error">{formError}</p>}
            <div className="catalog-actions">
              {nuevo && <button className="btn btn-primary" disabled={busy}>{busy ? 'Guardando…' : 'Guardar responsable'}</button>}
              {actual && !nuevo && <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => void cambiar(null)}>Dejar sin responsable</button>}
            </div>
          </form>}
          {items.length === 0 ? <p>{vacio}</p>
            : <div className="recibo-table" tabIndex={0} role="region" aria-label="Historial"><table>
              <thead><tr><th>Período</th>{deEquipo ? <><th>Efectivo</th><th>Legajo</th></> : <><th>Serie</th><th>Bien</th></>}<th>Observaciones</th></tr></thead>
              <tbody>{items.map(r => <tr key={r.idHistorialResponsable}><td>{periodo(r)}</td>
                {deEquipo ? <><td>{r.efectivo}</td><td>{r.legajo}</td></> : <><td>{r.serie}</td><td>{[r.categoria, r.modelo].filter(Boolean).join(' · ')}</td></>}
                <td>{r.observaciones ?? '—'}</td></tr>)}</tbody></table></div>}
        </>}
      <div className="catalog-actions"><button type="button" className="btn btn-secondary" disabled={busy} onClick={() => dialog.current?.close()}>Cerrar</button></div>
    </dialog>, document.body)}
  </>;
}

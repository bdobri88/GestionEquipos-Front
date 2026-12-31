import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { accesoriosService } from './accesoriosService';
import type { TipoAccesorio } from './accesoriosService';
import { parseApiError } from '../../services/errorHandler';
import '../../components/common/CatalogPage.css';

export function TiposAccesorioAdmin({ onChanged }: { onChanged: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const lock = useRef(false);
  const [tipos, setTipos] = useState<TipoAccesorio[]>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [nuevo, setNuevo] = useState('');
  const [editando, setEditando] = useState<{ id: number; texto: string } | null>(null);

  async function cargar() {
    setLoading(true);
    try { setTipos(await accesoriosService.tipos(true)); }
    catch (err) { setError(parseApiError(err).message); }
    finally { setLoading(false); }
  }
  function abrir() { setError(''); setNuevo(''); setEditando(null); dialog.current?.showModal(); void cargar(); }
  // Cada cambio se relee del servidor; los mensajes de 409 (nombre repetido, con el ID del tipo de baja) se muestran tal cual.
  async function ejecutar(accion: () => Promise<unknown>) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError('');
    try { await accion(); setNuevo(''); setEditando(null); onChanged(); }
    catch (err) { setError(parseApiError(err).message); }
    finally { lock.current = false; setBusy(false); await cargar(); }
  }
  function crear(event: FormEvent) {
    event.preventDefault();
    if (!nuevo.trim()) { setError('Ingresá el nombre del tipo.'); return; }
    void ejecutar(() => accesoriosService.crearTipo(nuevo));
  }

  return <>
    <button type="button" className="btn btn-secondary" onClick={abrir}>Tipos de accesorio</button>
    <dialog ref={dialog} className="catalog-dialog" aria-labelledby="tipos-accesorio-title">
      <h2 id="tipos-accesorio-title">Tipos de accesorio</h2>
      {loading && <p role="status">Cargando tipos…</p>}
      {error && <p className="alert alert-error" role="alert">{error}</p>}
      <form onSubmit={crear} className="catalog-form">
        <label>Nuevo tipo<input className="form-input" maxLength={50} value={nuevo} disabled={busy} onChange={e => setNuevo(e.target.value)} /></label>
        <button className="btn btn-primary" disabled={busy}>Agregar</button>
      </form>
      <p>Los nombres se guardan en mayúsculas y no pueden repetirse.{tipos.some(t => t.modificable === false) && ' Los usan todos los centros de despacho: los corrige quien ve todos.'}</p>
      <ul>{tipos.map(t => <li key={t.idTipoAccesorio}>
        {editando?.id === t.idTipoAccesorio
          ? <><input className="form-input" maxLength={50} value={editando.texto} disabled={busy} onChange={e => setEditando({ id: t.idTipoAccesorio, texto: e.target.value })} />
            <button type="button" className="btn btn-primary" disabled={busy || !editando.texto.trim()} onClick={() => void ejecutar(() => accesoriosService.actualizarTipo(t.idTipoAccesorio, { descripcion: editando.texto.trim() }))}>Guardar</button>
            <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => setEditando(null)}>Cancelar</button></>
          : <><strong>{t.descripcion}</strong>{t.activo === false && ' (de baja)'}{t.modificable !== false && <>{' '}
            <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => setEditando({ id: t.idTipoAccesorio, texto: t.descripcion })}>Renombrar</button>{' '}
            <button type="button" className={t.activo === false ? 'btn btn-primary' : 'btn btn-danger'} disabled={busy} onClick={() => void ejecutar(() => accesoriosService.actualizarTipo(t.idTipoAccesorio, { activo: t.activo === false }))}>{t.activo === false ? 'Reactivar' : 'Dar de baja'}</button></>}</>}
      </li>)}</ul>
      <div className="catalog-actions"><button type="button" className="btn btn-secondary" onClick={() => dialog.current?.close()}>Cerrar</button></div>
    </dialog>
  </>;
}

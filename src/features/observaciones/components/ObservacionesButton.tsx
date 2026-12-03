import { useEffect, useId, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { observacionesService } from '../services/observacionesService';
import { parseApiError } from '../../../services/errorHandler';
import type { IObservacion, TipoEntidadObservada } from '../../../types/observacion.types';
import './ObservacionesButton.css';

interface Props {
  tipoEntidad: TipoEntidadObservada;
  entidadId: number;
  nombre: string;
}

export function ObservacionesButton({ tipoEntidad, entidadId, nombre }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const textId = useId();
  const request = useRef({ version: 0 });
  const [items, setItems] = useState<IObservacion[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [notice, setNotice] = useState('');
  const [texto, setTexto] = useState('');

  useEffect(() => {
    const pending = request.current;
    return () => { pending.version++; };
  }, []);

  async function cargar() {
    const version = ++request.current.version;
    setLoading(true);
    setError('');
    try {
      const result = await observacionesService.list(tipoEntidad, entidadId);
      if (version === request.current.version) setItems(result);
    } catch (err) {
      if (version === request.current.version) setError(parseApiError(err).message);
    } finally {
      if (version === request.current.version) setLoading(false);
    }
  }

  function abrir() {
    setTexto('');
    setSaveError('');
    setNotice('');
    setItems([]);
    dialog.current?.showModal();
    void cargar();
  }

  function cerrar() {
    request.current.version++;
    dialog.current?.close();
  }

  async function agregar(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    const value = texto.trim();
    if (!value || value.length > 4000) { setSaveError('Ingresá una observación de entre 1 y 4000 caracteres.'); return; }
    setSaving(true);
    setSaveError('');
    setNotice('');
    try {
      await observacionesService.create({ tipoEntidad, entidadId, texto: value });
      setTexto('');
      setNotice('Observación agregada al historial.');
      await cargar();
    } catch (err) { setSaveError(parseApiError(err).message); }
    finally { setSaving(false); }
  }

  return <>
    <button type="button" className="btn btn-secondary" onClick={abrir} aria-label={`Observaciones de ${nombre}`}>Observaciones</button>
    {createPortal(<dialog ref={dialog} className="observaciones-panel" aria-labelledby={titleId} onCancel={e => { if (saving) e.preventDefault(); else cerrar(); }}>
      <header className="observaciones-header"><div><h2 id={titleId}>Historial de observaciones</h2><p>{nombre}</p></div><button type="button" className="btn btn-secondary" disabled={saving} onClick={cerrar}>Cerrar</button></header>
      <form onSubmit={agregar} className="observaciones-form">
        <label className="form-label" htmlFor={textId}>Agregar observación</label>
        <textarea id={textId} className="form-input" rows={4} maxLength={4000} required value={texto} disabled={saving} onChange={e => setTexto(e.target.value)} />
        <small>{texto.length}/4000 caracteres. Cada entrada conserva su autor y fecha.</small>
        {saveError && <p className="alert alert-error" role="alert">{saveError}</p>}
        <button className="btn btn-primary" disabled={saving || !texto.trim()}>{saving ? 'Guardando…' : 'Agregar al historial'}</button>
      </form>
      {notice && <p role="status">{notice}</p>}
      <div className="observaciones-header"><h3>Historial</h3><button type="button" className="btn btn-secondary" disabled={loading || saving} onClick={() => void cargar()}>Actualizar</button></div>
      {loading ? <p role="status">Cargando observaciones…</p> : error ? <p className="alert alert-error" role="alert">{error} Usá Actualizar para reintentar.</p> : items.length === 0 ? <p>Este registro todavía no tiene observaciones.</p> : <ol className="observaciones-history">
        {items.map(item => <li key={item.idObservacion}><strong>{item.creadoPorNombre || `Efectivo #${item.creadoPorId}`}</strong><time dateTime={item.fechaCreacion}>{new Date(item.fechaCreacion).toLocaleString('es-AR')}</time><p>{item.texto}</p></li>)}
      </ol>}
    </dialog>, document.body)}
  </>;
}

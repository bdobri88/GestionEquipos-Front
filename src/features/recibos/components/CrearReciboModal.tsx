import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { recibosService } from '../services/recibosService';
import { validarRecibo } from '../reciboRules';
import { dependenciasService } from '../../dependencias/services/dependenciasService';
import { EfectivoPorLegajo } from '../../efectivos/components/EfectivoPorLegajo';
import { parseApiError } from '../../../services/errorHandler';
import type { IDependencia } from '../../../types/dependencia.types';
import type { IEfectivo } from '../../../types/efectivo.types';
import type { TipoRecibo } from '../../../types/recibo.types';
import './Recibos.css';
import '../../../components/common/CatalogPage.css';

interface Props { equipos: { idEquipo: number; serie: string }[]; onClose: () => void }
export function CrearReciboModal({ equipos, onClose }: Props) {
  const navigate = useNavigate();
  const dialog = useRef<HTMLDialogElement>(null);
  const lock = useRef(false);
  const [tipos, setTipos] = useState<TipoRecibo[]>([]);
  const [dependencias, setDependencias] = useState<IDependencia[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [retry, setRetry] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [tipo, setTipo] = useState('');
  const [origen, setOrigen] = useState('');
  const [destino, setDestino] = useState('');
  const [entrega, setEntrega] = useState<IEfectivo | null>(null);
  const [externo, setExterno] = useState('');
  useEffect(() => { dialog.current?.showModal(); }, []);
  useEffect(() => {
    let active = true;
    void Promise.allSettled([recibosService.tipos(), dependenciasService.getDependencias()]).then(([t, d]) => {
      if (!active) return;
      const errors: string[] = [];
      if (t.status === 'fulfilled') setTipos(t.value); else errors.push('Tipos: ' + parseApiError(t.reason).message);
      if (d.status === 'fulfilled') setDependencias(d.value); else errors.push('Dependencias: ' + parseApiError(d.reason).message);
      setLoadError(errors.join(' '));
      setLoading(false);
    });
    return () => { active = false; };
  }, [retry]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (lock.current || loading || loadError) return;
    const data = { idTipoRecibo: Number(tipo), numeroExterno: externo.trim() || null, idDependenciaOrigen: Number(origen), idDependenciaDestino: Number(destino), idEfectivoEntrega: entrega?.idEfectivo ?? null, equiposIds: equipos.map(e => e.idEquipo) };
    const validation = validarRecibo(data);
    if (validation) { setError(validation); return; }
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      const id = await recibosService.create(data);
      navigate('/recibos/' + id);
    } catch (err) { setError(parseApiError(err).message); }
    finally { lock.current = false; setBusy(false); }
  }

  return <dialog ref={dialog} className="catalog-dialog recibo-modal" aria-labelledby="crear-recibo-title" onCancel={e => { e.preventDefault(); if (!busy) onClose(); }}>
    <h2 id="crear-recibo-title">Preparar recibo</h2>
    <p>Sin efectivo de entrega se creará Pendiente; si lo indicás se creará En proceso. Quién recibe se informa al completar.</p>
    {loading && <p role="status">Cargando opciones…</p>}
    {loadError && <div className="alert alert-error" role="alert">{loadError} <button className="btn btn-secondary" onClick={() => { setLoading(true); setRetry(n => n + 1); }}>Reintentar</button></div>}
    {!loading && !loadError && (!tipos.length || !dependencias.some(d => d.activo !== false)) && <p role="alert">Faltan tipos de recibo o dependencias activas. Cargalos antes de crear el recibo.</p>}
    <form onSubmit={submit}>
      <fieldset disabled={busy || loading || !!loadError} className="recibo-fields">
        <label>Tipo de recibo *<select className="form-select" required value={tipo} onChange={e => setTipo(e.target.value)}><option value="">Seleccionar…</option>{tipos.map(t => <option key={t.idTipoRecibo} value={t.idTipoRecibo}>{t.codigo} · {t.descripcion}</option>)}</select></label>
        <label>Dependencia de origen *<select className="form-select" required value={origen} onChange={e => setOrigen(e.target.value)}><option value="">Seleccionar…</option>{dependencias.filter(d => d.activo !== false).map(d => <option key={d.idDependencia} value={d.idDependencia}>{d.nombre}</option>)}</select></label>
        <label>Dependencia de destino *<select className="form-select" required value={destino} onChange={e => setDestino(e.target.value)}><option value="">Seleccionar…</option>{dependencias.filter(d => d.activo !== false).map(d => <option key={d.idDependencia} value={d.idDependencia}>{d.nombre}</option>)}</select></label>
        <EfectivoPorLegajo label="Efectivo que entrega (opcional al crear)" value={entrega} onChange={setEntrega} disabled={busy || loading || !!loadError} />
        <label>Número externo (opcional)<input className="form-input" value={externo} maxLength={50} onChange={e => setExterno(e.target.value)} /></label>
      </fieldset>
      <p>El número interno se asignará automáticamente.</p>
      <details><summary>{equipos.length} equipos incluidos</summary><ul>{equipos.map(e => <li key={e.idEquipo}>{e.serie}</li>)}</ul></details>
      {error && <p className="alert alert-error" role="alert">{error}</p>}
      <div className="catalog-actions"><button type="button" className="btn btn-secondary" disabled={busy} onClick={onClose}>Volver a la selección</button><button className="btn btn-primary" disabled={busy || loading || !!loadError || !equipos.length}>{busy ? 'Creando…' : 'Crear recibo'}</button></div>
    </form>
  </dialog>;
}

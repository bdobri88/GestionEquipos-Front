import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { recibosService } from '../services/recibosService';
import { validarRecibo, esTipoTemporal, origenSugerido } from '../reciboRules';
import { eventosService } from '../../eventos/services/eventosService';
import type { IEvento } from '../../../types/evento.types';
import { dependenciasService } from '../../dependencias/services/dependenciasService';
import { EfectivoPorLegajo } from '../../efectivos/components/EfectivoPorLegajo';
import { parseApiError } from '../../../services/errorHandler';
import type { IDependencia } from '../../../types/dependencia.types';
import type { IEfectivo } from '../../../types/efectivo.types';
import type { TipoRecibo } from '../../../types/recibo.types';
import { SearchSelect } from '../../../components/common/SearchSelect';
import { opcionesDependencia } from '../../dependencias/opcionesDependencia';
import './Recibos.css';
import '../../../components/common/CatalogPage.css';

interface Props { equipos: { idEquipo: number; serie: string; cargo?: string | null; custodia?: string | null }[]; onClose: () => void }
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
  const [eventos, setEventos] = useState<IEvento[]>([]);
  const [evento, setEvento] = useState('');
  const [vigDesde, setVigDesde] = useState('');
  const [vigHasta, setVigHasta] = useState('');
  const temporal = esTipoTemporal(tipos.find(t => String(t.idTipoRecibo) === tipo)?.codigo);
  const eventoElegido = eventos.find(e => String(e.idEvento) === evento);
  const eventoTienePeriodo = !!(eventoElegido?.desde && eventoElegido?.hasta);
  useEffect(() => { dialog.current?.showModal(); }, []);
  useEffect(() => {
    let active = true;
    void Promise.allSettled([recibosService.tipos(), dependenciasService.getDependencias(), eventosService.list()]).then(([t, d, ev]) => {
      if (!active) return;
      const errors: string[] = [];
      if (t.status === 'fulfilled') setTipos(t.value); else errors.push('Tipos: ' + parseApiError(t.reason).message);
      if (d.status === 'fulfilled') { setDependencias(d.value); setOrigen(actual => actual || origenSugerido(equipos, d.value)); } else errors.push('Dependencias: ' + parseApiError(d.reason).message);
      if (ev.status === 'fulfilled') setEventos(ev.value.filter(e => e.activo)); else errors.push('Eventos: ' + parseApiError(ev.reason).message);
      setLoadError(errors.join(' '));
      setLoading(false);
    });
    return () => { active = false; };
  }, [retry, equipos]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (lock.current || loading || loadError) return;
    const data = { idTipoRecibo: Number(tipo), numeroExterno: externo.trim() || null, idDependenciaOrigen: Number(origen), idDependenciaDestino: Number(destino), idEfectivoEntrega: entrega?.idEfectivo ?? null, equiposIds: equipos.map(e => e.idEquipo),
      ...(temporal ? { idEvento: Number(evento), ...(vigDesde ? { vigenciaDesde: vigDesde } : {}), ...(vigHasta ? { vigenciaHasta: vigHasta } : {}) } : {}) };
    if (temporal && !evento) { setError('Seleccioná el evento: es obligatorio en préstamos y cargos temporales.'); return; }
    if (temporal && !eventoTienePeriodo && (!vigDesde || !vigHasta)) { setError('El evento no tiene fechas propias: indicá el período de vigencia.'); return; }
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
        <label>Dependencia de origen *<SearchSelect required value={origen} onChange={setOrigen} options={opcionesDependencia(dependencias.filter(d => d.activo !== false))} /><small>Tiene que ser quien hoy tiene los equipos a cargo o en custodia.</small></label>
        <label>Dependencia de destino *<SearchSelect required value={destino} onChange={setDestino} options={opcionesDependencia(dependencias.filter(d => d.activo !== false))} /></label>
        {temporal && <>
          <label>Evento *<select className="form-select" required value={evento} onChange={e => setEvento(e.target.value)}><option value="">Seleccionar…</option>{eventos.map(e => <option key={e.idEvento} value={e.idEvento}>{e.descripcion}</option>)}</select></label>
          {!eventos.length && <p role="alert">No hay eventos activos. Cargá uno en Eventos antes de crear el recibo.</p>}
          <label>Vigencia desde{eventoTienePeriodo ? ' (opcional: se usa la del evento)' : ' *'}<input className="form-input" type="date" required={!eventoTienePeriodo} value={vigDesde} onChange={e => setVigDesde(e.target.value)} /></label>
          <label>Vigencia hasta{eventoTienePeriodo ? ' (opcional: se usa la del evento)' : ' *'}<input className="form-input" type="date" required={!eventoTienePeriodo} min={vigDesde || undefined} value={vigHasta} onChange={e => setVigHasta(e.target.value)} /></label>
        </>}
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

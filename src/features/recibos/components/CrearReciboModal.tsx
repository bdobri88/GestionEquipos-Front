import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { recibosService } from '../services/recibosService';
import { validarRecibo, esTipoTemporal, CODIGO_TRANSFERENCIA, origenSugerido, motivoSinTipos } from '../reciboRules';
import { eventosService } from '../../eventos/services/eventosService';
import type { IEvento } from '../../../types/evento.types';
import { dependenciasService } from '../../dependencias/services/dependenciasService';
import { EfectivoPorLegajo } from '../../efectivos/components/EfectivoPorLegajo';
import { parseApiError } from '../../../services/errorHandler';
import type { IDependencia } from '../../../types/dependencia.types';
import type { IEfectivo } from '../../../types/efectivo.types';
import type { TiposDisponibles } from '../../../types/recibo.types';
import { SearchSelect } from '../../../components/common/SearchSelect';
import { opcionesDependencia } from '../../dependencias/opcionesDependencia';
import { AvisoOtroCentro } from '../../dependencias/AvisoOtroCentro';
import { esEntrega, otroCentro } from '../../dependencias/jurisdiccion';
import './Recibos.css';
import '../../../components/common/CatalogPage.css';

interface Props { equipos: { idEquipo: number; serie: string; cargo?: string | null; custodia?: string | null }[]; onClose: () => void }
export function CrearReciboModal({ equipos, onClose }: Props) {
  const navigate = useNavigate();
  const dialog = useRef<HTMLDialogElement>(null);
  const lock = useRef(false);
  const [disponibles, setDisponibles] = useState<TiposDisponibles>({ tipos: [], equipos: [] });
  const [dependencias, setDependencias] = useState<IDependencia[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [retry, setRetry] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [tipo, setTipo] = useState('');
  const [origen, setOrigen] = useState('');
  const [destino, setDestino] = useState('');
  const [confirmadoPara, setConfirmadoPara] = useState('');
  const [entrega, setEntrega] = useState<IEfectivo | null>(null);
  const [externo, setExterno] = useState('');
  const [eventos, setEventos] = useState<IEvento[]>([]);
  const [evento, setEvento] = useState('');
  const [vigDesde, setVigDesde] = useState('');
  const [vigHasta, setVigHasta] = useState('');
  const tipos = disponibles.tipos;
  const tipoElegido = tipos.find(t => String(t.idTipoRecibo) === tipo);
  const destinoFijo = tipoElegido?.idDestinoFijo ? String(tipoElegido.idDestinoFijo) : '';
  const posibles = tipoElegido?.destinosPosibles;
  const transferencia = tipoElegido?.codigo === CODIGO_TRANSFERENCIA;
  const activas = dependencias.filter(d => d.activo !== false);
  const dependenciaDestino = dependencias.find(d => String(d.idDependencia) === destino);
  const ajeno = esEntrega(tipoElegido?.codigo) ? otroCentro(dependenciaDestino, disponibles.equipos.map(e => e.idCentro)) : null;
  const temporal = esTipoTemporal(tipoElegido?.codigo);
  const eventoElegido = eventos.find(e => String(e.idEvento) === evento);
  const eventoTienePeriodo = !!(eventoElegido?.desde && eventoElegido?.hasta);
  useEffect(() => { dialog.current?.showModal(); }, []);
  useEffect(() => {
    let active = true;
    void Promise.allSettled([recibosService.tiposDisponibles(equipos.map(e => e.idEquipo)), dependenciasService.getDependencias(), eventosService.list()]).then(([t, d, ev]) => {
      if (!active) return;
      const errors: string[] = [];
      if (t.status === 'fulfilled') setDisponibles(t.value); else errors.push('Tipos: ' + parseApiError(t.reason).message);
      if (d.status === 'fulfilled') { setDependencias(d.value); setOrigen(actual => actual || origenSugerido(equipos, d.value)); } else errors.push('Dependencias: ' + parseApiError(d.reason).message);
      if (ev.status === 'fulfilled') setEventos(ev.value.filter(e => e.activo)); else errors.push('Eventos: ' + parseApiError(ev.reason).message);
      setLoadError(errors.join(' '));
      setLoading(false);
    });
    return () => { active = false; };
  }, [retry, equipos]);

  function elegirTipo(valor: string) {
    const nuevo = tipos.find(t => String(t.idTipoRecibo) === valor);
    const fijo = nuevo?.idDestinoFijo;
    setTipo(valor);
    if (!fijo) { if (destinoFijo || (nuevo?.destinosPosibles && !nuevo.destinosPosibles.includes(Number(destino)))) setDestino(''); return; }
    setDestino(String(fijo));
    if (!origen || origen === String(fijo)) setOrigen(origenSugerido(equipos, dependencias, String(fijo)));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (lock.current || loading || loadError) return;
    const data = { idTipoRecibo: Number(tipo), numeroExterno: externo.trim() || null, idDependenciaOrigen: Number(origen), idDependenciaDestino: Number(destino), idEfectivoEntrega: entrega?.idEfectivo ?? null, equiposIds: equipos.map(e => e.idEquipo), ...(ajeno ? { confirmado: true } : {}),
      ...(temporal ? { idEvento: Number(evento), ...(vigDesde ? { vigenciaDesde: vigDesde } : {}), ...(vigHasta ? { vigenciaHasta: vigHasta } : {}) } : {}) };
    if (temporal && !evento) { setError('Seleccioná el evento: es obligatorio en préstamos y cargos temporales.'); return; }
    if (temporal && !eventoTienePeriodo && (!vigDesde || !vigHasta)) { setError('El evento no tiene fechas propias: indicá el período de vigencia.'); return; }
    if (ajeno && confirmadoPara !== destino) { setError('Marcá «Entregar igual» para confirmar la entrega, o elegí otra dependencia.'); return; }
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
    {!loading && !loadError && !activas.length && <p role="alert">Faltan dependencias activas. Cargalas antes de crear el recibo.</p>}
    {!loading && !loadError && !tipos.length && <p className="alert alert-error" role="alert">{motivoSinTipos(disponibles.equipos)}</p>}
    <form onSubmit={submit}>
      <fieldset disabled={busy || loading || !!loadError || !tipos.length} className="recibo-fields">
        <label>Tipo de recibo *<select className="form-select" required value={tipo} onChange={e => elegirTipo(e.target.value)}><option value="">Seleccionar…</option>{tipos.map(t => <option key={t.idTipoRecibo} value={t.idTipoRecibo}>{t.codigo} · {t.descripcion}</option>)}</select><small>Solo aparecen los que corresponden al estado de los equipos. El inicio de sumario no lleva recibo: se registra en Equipos, con «Acciones disponibles».</small></label>
        <label>Dependencia de origen *<SearchSelect required value={origen} onChange={setOrigen} disabled={!tipos.length} options={opcionesDependencia(activas)} /><small>Tiene que ser quien hoy tiene los equipos a cargo o en custodia.</small></label>
        <label>Dependencia de destino *<SearchSelect required value={destino} disabled={!tipoElegido || !!destinoFijo} placeholder={tipoElegido ? undefined : 'Primero elegí el tipo de recibo'} onChange={setDestino} options={opcionesDependencia(activas.filter(d => destinoFijo ? String(d.idDependencia) === destinoFijo : String(d.idDependencia) !== origen && (!posibles || posibles.includes(d.idDependencia))))} />{transferencia ? <small>La recepción la confirma ese centro. Hasta entonces, los equipos siguen siendo del tuyo. Los accesorios se agregan después, en el recibo.</small> : destinoFijo && <small>Este tipo de recibo siempre va a esa dependencia.</small>}</label>
        {ajeno && <AvisoOtroCentro dependencia={dependenciaDestino!.nombre} centro={ajeno} confirmado={confirmadoPara === destino} disabled={busy} onChange={si => { setConfirmadoPara(si ? destino : ''); setError(''); }} />}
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
      <div className="catalog-actions"><button type="button" className="btn btn-secondary" disabled={busy} onClick={onClose}>Volver a la selección</button><button className="btn btn-primary" disabled={busy || loading || !!loadError || !equipos.length || !tipos.length}>{busy ? 'Creando…' : 'Crear recibo'}</button></div>
    </form>
  </dialog>;
}

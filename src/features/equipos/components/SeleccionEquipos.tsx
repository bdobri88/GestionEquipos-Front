import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../../components/common/PageHeader';
import { equiposService } from '../services/equiposService';
import { modelosEquipoService } from '../../modelosEquipo/services/modelosEquipoService';
import { dependenciasService } from '../../dependencias/services/dependenciasService';
import { parseApiError } from '../../../services/errorHandler';
import type { IModeloEquipo } from '../../../types/modeloEquipo.types';
import type { IDependencia } from '../../../types/dependencia.types';
import type { BusquedaEquipos, EquipoSeleccionable, EstadoEquipo, PaginaEquipos } from '../../../types/seleccionEquipos.types';
import { SearchSelect } from '../../../components/common/SearchSelect';
import { opcionesDependencia } from '../../dependencias/opcionesDependencia';
import './SeleccionEquipos.css';
import { useAuth } from '../../../context/AuthContext';
import { CrearReciboModal } from '../../recibos/components/CrearReciboModal';
import { OPERAN } from '../../../permisos';

const prioridad = (s: EstadoEquipo) => s.descripcion === 'DISPONIBLE' ? 0 : s.descripcion === 'OPERATIVO' ? 1 : s.admiteRecibo ? 2 : 3;

export function SeleccionEquipos() {
  const { hasRole } = useAuth();
  const [preparar, setPreparar] = useState(false);
  const [modelos, setModelos] = useState<IModeloEquipo[]>([]);
  const [dependencias, setDependencias] = useState<IDependencia[]>([]);
  const [estados, setEstados] = useState<EstadoEquipo[]>([]);
  const [catalogError, setCatalogError] = useState('');
  const [catalogRetry, setCatalogRetry] = useState(0);
  const [serie, setSerie] = useState('');
  const [modelo, setModelo] = useState('');
  const [dependencia, setDependencia] = useState('');
  const [estado, setEstado] = useState('');
  const [soloSeleccionables, setSoloSeleccionables] = useState(true);
  const [consulta, setConsulta] = useState<BusquedaEquipos>({ soloSeleccionables: true, pageNumber: 1, pageSize: 20 });
  const [pagina, setPagina] = useState<PaginaEquipos | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [seleccion, setSeleccion] = useState<Map<number, EquipoSeleccionable>>(new Map());
  const [scan, setScan] = useState('');
  const [scanBusy, setScanBusy] = useState(false);
  const [scanMessage, setScanMessage] = useState('');
  const scanner = useRef<HTMLInputElement>(null);
  const scanRequest = useRef<AbortController | null>(null);
  const allCheckbox = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let current = true;
    void Promise.allSettled([modelosEquipoService.list(), dependenciasService.getDependencias(), equiposService.getEstados()]).then(([m, d, s]) => {
      if (!current) return;
      if (m.status === 'fulfilled') setModelos(m.value);
      if (d.status === 'fulfilled') setDependencias(d.value);
      if (s.status === 'fulfilled') setEstados(s.value);
      setCatalogError([m.status === 'rejected' ? 'Modelos: ' + parseApiError(m.reason).message : '', d.status === 'rejected' ? 'Dependencias: ' + parseApiError(d.reason).message : '', s.status === 'rejected' ? 'Estados: ' + parseApiError(s.reason).message : ''].filter(Boolean).join(' '));
    });
    return () => { current = false; };
  }, [catalogRetry]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    void equiposService.buscarAsignacion(consulta, controller.signal).then(result => {
      if (controller.signal.aborted) return;
      setPagina(result);
      // Actualizar disponibilidad de los seleccionados que vuelven a aparecer.
      setSeleccion(previous => {
        const next = new Map(previous);
        result.items.forEach(item => { if (next.has(item.idEquipo)) next.set(item.idEquipo, item); });
        return next;
      });
    }).catch(err => { if (!controller.signal.aborted) setError(parseApiError(err).message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [consulta]);
  useEffect(() => () => scanRequest.current?.abort(), []);

  const elegidos = useMemo(() => Array.from(seleccion.values()), [seleccion]);
  const disponibles = pagina?.items.filter(item => item.puedeAsignarse) ?? [];
  const marcados = disponibles.filter(item => seleccion.has(item.idEquipo)).length;
  useEffect(() => { if (allCheckbox.current) allCheckbox.current.indeterminate = marcados > 0 && marcados < disponibles.length; }, [marcados, disponibles.length]);

  function toggle(item: EquipoSeleccionable, checked: boolean) {
    setSeleccion(previous => {
      const next = new Map(previous);
      if (checked && item.puedeAsignarse) next.set(item.idEquipo, item);
      else next.delete(item.idEquipo);
      return next;
    });
  }

  async function scanSerie(event: FormEvent) {
    event.preventDefault();
    const value = scan.trim();
    if (!value || scanRequest.current) return;
    const controller = new AbortController();
    scanRequest.current = controller;
    setScanBusy(true);
    setScanMessage('');
    try {
      // La búsqueda es parcial: recorrer sus páginas y aceptar solo la serie exacta.
      let pageNumber = 1;
      let match: EquipoSeleccionable | undefined;
      do {
        const result = await equiposService.buscarAsignacion({ serie: value, pageNumber, pageSize: 100 }, controller.signal);
        match = result.items.find(item => item.serie === value);
        if (match || pageNumber >= result.totalPages) break;
        pageNumber++;
      } while (!controller.signal.aborted);
      if (controller.signal.aborted) return;
      if (!match) setScanMessage('No existe un equipo con esa serie exacta. Podés registrarlo desde Equipos.');
      else if (!match.puedeAsignarse) setScanMessage(match.motivoNoAsignable || 'El equipo no puede seleccionarse.');
      else {
        toggle(match, true);
        setScanMessage(seleccion.has(match.idEquipo) ? 'El equipo ya estaba seleccionado.' : 'Equipo agregado: ' + match.serie);
      }
    } catch (err) { if (!controller.signal.aborted) setScanMessage(parseApiError(err).message); }
    finally {
      scanRequest.current = null;
      if (!controller.signal.aborted) { setScanBusy(false); scanner.current?.focus(); scanner.current?.select(); }
    }
  }

  // DISPONIBLE y OPERATIVO primero, después los que admiten recibo y el resto.
  const estadosVisibles = estados
    .filter(s => s.cantidadEquipos > 0 && (!soloSeleccionables || s.admiteRecibo))
    .sort((a, b) => prioridad(a) - prioridad(b) || b.cantidadEquipos - a.cantidadEquipos);

  function buscar(cambios: { estado?: string; solo?: boolean }) {
    const idEstado = cambios.estado ?? estado;
    setConsulta({
      serie: serie.trim() || undefined, idModelo: modelo ? Number(modelo) : undefined,
      idEstado: idEstado ? Number(idEstado) : undefined, idDependencia: dependencia ? Number(dependencia) : undefined,
      soloSeleccionables: cambios.solo ?? soloSeleccionables, pageNumber: 1, pageSize: consulta.pageSize,
    });
  }

  return <section className="seleccion-equipos">
    <PageHeader title="Seleccionar equipos" subtitle="Marcá los equipos que van en un recibo: entregas, devoluciones o envíos a reparar." actions={<Link className="btn btn-secondary" to="/equipos">Volver a Equipos</Link>} />
    <p>La selección se conserva al cambiar filtros o páginas. Usá Preparar recibo para guardar los equipos en un comprobante; los movimientos se aplican al completarlo. Si salís sin crear el recibo, se pierde la selección.</p>
    <form className="glass-card seleccion-filtros" onSubmit={event => { event.preventDefault(); buscar({}); }}>
      <label>Serie parcial<input className="form-input" value={serie} maxLength={50} onChange={e => setSerie(e.target.value)} placeholder="Parte de la serie" /></label>
      <label>Estado<select className="form-select" value={estado} onChange={e => { setEstado(e.target.value); buscar({ estado: e.target.value }); }}>
        <option value="">{soloSeleccionables ? 'Todos los que admiten recibo' : 'Todos'}</option>
        {estadosVisibles.map(s => <option key={s.idEstado} value={String(s.idEstado)}>{s.descripcion} ({s.cantidadEquipos})</option>)}
      </select></label>
      <label>Modelo<SearchSelect value={modelo} onChange={setModelo} options={modelos.map(m => ({ value: String(m.idModelo), label: `${m.marca} ${m.modelo}` }))} emptyLabel="Todos" /></label>
      <label>Dependencia (propietario, cargo o custodia)<SearchSelect value={dependencia} onChange={setDependencia} options={opcionesDependencia(dependencias)} emptyLabel="Todas" /></label>
      <label className="seleccion-check"><input type="checkbox" checked={soloSeleccionables} onChange={e => {
        const solo = e.target.checked;
        const estadoValido = !solo || !estado || estados.some(s => String(s.idEstado) === estado && s.admiteRecibo) ? estado : '';
        setSoloSeleccionables(solo); setEstado(estadoValido); buscar({ solo, estado: estadoValido });
      }} /> Solo los que pueden ir en un recibo</label>
      <button className="btn btn-primary">Buscar</button>
      <button type="button" className="btn btn-secondary" onClick={() => { setSerie(''); setModelo(''); setDependencia(''); setEstado(''); setSoloSeleccionables(true); setConsulta({ soloSeleccionables: true, pageNumber: 1, pageSize: consulta.pageSize }); }}>Limpiar filtros</button>
    </form>
    {catalogError && <div className="alert alert-error" role="alert">{catalogError} <button className="btn btn-secondary" onClick={() => setCatalogRetry(n => n + 1)}>Reintentar catálogos</button></div>}
    <form className="glass-card seleccion-filtros" onSubmit={scanSerie}>
      <label>Agregar con lectora (serie exacta)<input ref={scanner} className="form-input" autoComplete="off" value={scan} maxLength={50} onChange={e => setScan(e.target.value)} readOnly={scanBusy} placeholder="Escaneá y presioná Enter" /></label>
      <button className="btn btn-secondary" disabled={scanBusy || !scan.trim()}>{scanBusy ? 'Buscando…' : 'Agregar a la selección'}</button>
      {scanMessage && <p role="status">{scanMessage}</p>}
    </form>
    <div className="seleccion-layout">
      <div className="glass-card seleccion-resultados">
        {error && <div role="alert" className="alert alert-error">{error} <button className="btn btn-secondary" onClick={() => setConsulta({ ...consulta })}>Reintentar</button></div>}
        {loading ? <p role="status">Buscando equipos…</p> : !error && <>
          <p>{(pagina?.totalCount ?? 0).toLocaleString('es-AR')} equipos encontrados{consulta.soloSeleccionables ? ' que pueden ir en un recibo' : ''}</p>
          <div className="seleccion-tabla"><table><thead><tr>
            <th><input ref={allCheckbox} type="checkbox" aria-label="Seleccionar disponibles de esta página" disabled={!disponibles.length} checked={disponibles.length > 0 && marcados === disponibles.length} onChange={e => { const checked = e.target.checked; setSeleccion(previous => { const next = new Map(previous); disponibles.forEach(item => { if (checked) next.set(item.idEquipo, item); else next.delete(item.idEquipo); }); return next; }); }} /></th>
            <th>Serie / Alias</th><th>Modelo</th><th>Estado / Disponibilidad</th><th>Dependencias</th>
          </tr></thead><tbody>{pagina?.items.map(item => <tr key={item.idEquipo} className={seleccion.has(item.idEquipo) ? 'seleccion-marcada' : ''}>
            <td><input type="checkbox" aria-label={'Seleccionar ' + item.serie} checked={seleccion.has(item.idEquipo)} disabled={!item.puedeAsignarse && !seleccion.has(item.idEquipo)} onChange={e => toggle(item, e.target.checked)} /></td>
            <td><strong>{item.serie}</strong><br />{item.alias || 'Sin alias'}</td><td>{[item.marca, item.modelo].filter(Boolean).join(' ') || 'Sin información'}</td>
            <td><span className={'badge ' + (item.puedeAsignarse ? 'badge-operativo' : 'badge-fueraservicio')}>{item.estado || 'Sin estado'}</span><p>{item.puedeAsignarse ? 'Seleccionable' : item.motivoNoAsignable || 'No asignable'}</p></td>
            <td><div>Propietario: {item.propietario || 'Sin información'}</div><div>Cargo: {item.cargo || 'Sin asignar'}</div><div>Custodia: {item.custodia || 'Sin asignar'}</div></td>
          </tr>)}</tbody></table></div>
          {!pagina?.items.length && <p>No hay equipos que coincidan con los filtros.{consulta.soloSeleccionables ? ' Si buscás uno que no puede ir en un recibo, desmarcá "Solo los que pueden ir en un recibo".' : ''}</p>}
          <div className="seleccion-paginacion">
            <button className="btn btn-secondary" disabled={consulta.pageNumber <= 1} onClick={() => setConsulta({ ...consulta, pageNumber: consulta.pageNumber - 1 })}>Anterior</button>
            <span>Página {pagina?.pageNumber ?? 1} de {Math.max(1, pagina?.totalPages ?? 1)}</span>
            <button className="btn btn-secondary" disabled={consulta.pageNumber >= (pagina?.totalPages ?? 0)} onClick={() => setConsulta({ ...consulta, pageNumber: consulta.pageNumber + 1 })}>Siguiente</button>
            <label>Por página <select className="form-select" value={consulta.pageSize} onChange={e => setConsulta({ ...consulta, pageSize: Number(e.target.value), pageNumber: 1 })}>{[10, 20, 50, 100].map(size => <option key={size}>{size}</option>)}</select></label>
          </div>
        </>}
      </div>
      <aside className="glass-card seleccion-resumen" aria-label="Equipos seleccionados">
        <h2 aria-live="polite">{seleccion.size} equipos seleccionados</h2>
        <p>La disponibilidad deberá validarse nuevamente al confirmar una futura entrega.</p>
        {!seleccion.size && <p>Marcá equipos en la tabla o escaneá sus series.</p>}
        <ul>{Array.from(seleccion.values()).map(item => <li key={item.idEquipo}><strong>{item.serie}</strong><div>{item.marca} {item.modelo}</div>{!item.puedeAsignarse && <p role="status">{item.motivoNoAsignable || 'Ya no es asignable'}</p>}<button className="btn btn-secondary" aria-label={'Quitar ' + item.serie} onClick={() => toggle(item, false)}>Quitar</button></li>)}</ul>
        {!!seleccion.size && <button className="btn btn-secondary" onClick={() => setSeleccion(new Map())}>Vaciar selección</button>}
        {hasRole(OPERAN) && <div className="catalog-actions"><button className="btn btn-primary" disabled={!seleccion.size || scanBusy || loading || Array.from(seleccion.values()).some(e => !e.puedeAsignarse)} onClick={() => setPreparar(true)}>Preparar recibo</button></div>}
      </aside>
    </div>
    {preparar && hasRole(OPERAN) && <CrearReciboModal equipos={elegidos} onClose={() => setPreparar(false)} />}
  </section>;
}

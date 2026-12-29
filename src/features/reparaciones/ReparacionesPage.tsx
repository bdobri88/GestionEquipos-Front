import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { SearchSelect } from '../../components/common/SearchSelect';
import { useAuth } from '../../context/AuthContext';
import { parseApiError } from '../../services/errorHandler';
import { useOpcionesTecnico } from './useOpcionesTecnico';
import { TECNICA, TALLERES, diasEnTaller, nombreResultado, reparacionesService, situacionFicha, textoDias } from './reparacionesService';
import type { EquipoEnTaller, FiltrosReparaciones, PaginaReparaciones } from './reparacionesService';
import '../../components/common/CatalogPage.css';
import '../recibos/components/Recibos.css';
import './Reparaciones.css';
import { REPARAN } from '../../permisos';
import { avisarCambioReparaciones } from './usePendientes';

const SITUACIONES = { 'por-recibir': { texto: 'Por recibir', badge: 'badge-mantenimiento' }, 'sin-ficha': { texto: 'Sin ficha', badge: 'badge-neutro' }, abierta: { texto: 'Ficha abierta', badge: 'badge-revision' },
  terminada: { texto: 'Ficha cerrada', badge: 'badge-operativo' }, 'por-cerrar': { texto: 'Falta cerrar', badge: 'badge-mantenimiento' } };
const POR_PAGINA = 50;
const nombreEquipo = (e: EquipoEnTaller) => e.serie || 'Equipo #' + e.idEquipo;

export function ReparacionesPage() {
  const [search, setSearch] = useSearchParams();
  const idEquipo = Number(search.get('idEquipo'));
  const deUnEquipo = Number.isSafeInteger(idEquipo) && idEquipo > 0;
  const vista = deUnEquipo || search.get('vista') === 'fichas' ? 'fichas' : 'taller';
  return <section className="recibos-page">
    <PageHeader title="Reparaciones" subtitle="Equipos en Técnica, Radiomóvil y Laboratorio LP" />
    <div className="reparaciones-vistas" role="group" aria-label="Vista">
      <button className={'btn ' + (vista === 'taller' ? 'btn-primary' : 'btn-secondary')} aria-pressed={vista === 'taller'} onClick={() => setSearch({})}>En reparación</button>
      <button className={'btn ' + (vista === 'fichas' ? 'btn-primary' : 'btn-secondary')} aria-pressed={vista === 'fichas'} onClick={() => setSearch({ vista: 'fichas' })}>Fichas</button>
    </div>
    {vista === 'taller' ? <EnTaller /> : <Fichas key={idEquipo || 0} idEquipo={deUnEquipo ? idEquipo : undefined} />}
  </section>;
}

function EnTaller() {
  const { hasRole } = useAuth();
  const navigate = useNavigate();
  const dialog = useRef<HTMLDialogElement>(null);
  const recepcion = useRef<HTMLDialogElement>(null);
  const lock = useRef(false);
  const [equipos, setEquipos] = useState<EquipoEnTaller[] | null>(null);
  const [error, setError] = useState('');
  const [recarga, setRecarga] = useState(0);
  const [taller, setTaller] = useState('');
  const [situacion, setSituacion] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [pagina, setPagina] = useState(1);
  const [elegido, setElegido] = useState<EquipoEnTaller | null>(null);
  const [porRecibir, setPorRecibir] = useState<EquipoEnTaller | null>(null);
  const [aviso, setAviso] = useState('');
  const [falla, setFalla] = useState('');
  const [tecnico, setTecnico] = useState('');
  const [busy, setBusy] = useState(false);
  const [dialogError, setDialogError] = useState('');
  const tecnicos = useOpcionesTecnico(!!elegido);

  useEffect(() => {
    let vigente = true;
    reparacionesService.enTaller().then(lista => { if (vigente) setEquipos(lista); })
      .catch(err => { if (vigente) { const { status, message } = parseApiError(err); setError(status === 404 ? 'La API instalada todavía no tiene las fichas de reparación.' : message); } });
    return () => { vigente = false; };
  }, [recarga]);

  const visibles = useMemo(() => {
    const texto = busqueda.trim().toLocaleLowerCase('es');
    return (equipos ?? []).filter(e => (!taller || e.codigoIngreso === taller) && (!situacion || situacionFicha(e) === situacion)
      && (!texto || [e.serie, e.alias, e.modelo, e.cargo, e.enviadoPor, e.observaciones].join(' ').toLocaleLowerCase('es').includes(texto)));
  }, [equipos, taller, situacion, busqueda]);
  const paginas = Math.max(1, Math.ceil(visibles.length / POR_PAGINA));
  const actual = Math.min(pagina, paginas);
  const conCentro = new Set((equipos ?? []).map(e => e.centro).filter(Boolean)).size > 1;

  async function abrir(event: FormEvent) {
    event.preventDefault();
    if (!elegido || lock.current) return;
    if (!falla.trim()) { setDialogError('Indicá la falla informada.'); return; }
    lock.current = true; setBusy(true); setDialogError('');
    try {
      const id = await reparacionesService.abrir(elegido.idEquipo, falla.trim(), tecnico ? Number(tecnico) : null);
      avisarCambioReparaciones(); navigate('/reparaciones/' + id);
    }
    catch (err) { setDialogError(parseApiError(err).message); }
    finally { lock.current = false; setBusy(false); }
  }

  async function recibir() {
    if (!porRecibir || lock.current) return;
    lock.current = true; setBusy(true); setDialogError('');
    try {
      await reparacionesService.recibir(porRecibir.idEquipo);
      setAviso(`Recibido: ${nombreEquipo(porRecibir)}.`); recepcion.current?.close(); setRecarga(n => n + 1); avisarCambioReparaciones();
    }
    catch (err) { setDialogError(parseApiError(err).message); }
    finally { lock.current = false; setBusy(false); }
  }
  /** El rol Técnico trabaja sólo con los de su Técnica. */
  const esSuyo = (e: EquipoEnTaller) => hasRole(REPARAN) && (!hasRole('Tecnico') || e.codigoIngreso === TECNICA);
  function pedirFicha(e: EquipoEnTaller) { setElegido(e); setFalla(e.observaciones ?? ''); setTecnico(''); setDialogError(''); setAviso(''); dialog.current?.showModal(); }
  function pedirRecepcion(e: EquipoEnTaller) { setPorRecibir(e); setDialogError(''); setAviso(''); recepcion.current?.showModal(); }

  if (error) return <p role="alert" className="alert alert-error">{error} <button className="btn btn-secondary" onClick={() => { setError(''); setRecarga(n => n + 1); }}>Reintentar</button></p>;
  if (!equipos) return <p role="status">Cargando equipos en reparación…</p>;
  return <>
    <div className="glass-card recibo-block recibo-inline">
      <label>Buscar<input className="form-input" type="search" placeholder="Serie, modelo, quién lo envió…" value={busqueda} onChange={e => { setBusqueda(e.target.value); setPagina(1); }} /></label>
      <label>Área<select className="form-select" value={taller} onChange={e => { setTaller(e.target.value); setPagina(1); }}><option value="">Todas</option>
        {TALLERES.map(t => <option key={t.codigo} value={t.codigo}>{t.nombre} · {equipos.filter(e => e.codigoIngreso === t.codigo).length}</option>)}</select></label>
      <label>Situación<select className="form-select" value={situacion} onChange={e => { setSituacion(e.target.value); setPagina(1); }}><option value="">Todas</option>
        {Object.entries(SITUACIONES).map(([valor, s]) => <option key={valor} value={valor}>{s.texto} · {equipos.filter(e => situacionFicha(e) === valor).length}</option>)}</select></label>
    </div>
    {aviso && <p role="status">{aviso}</p>}
    <p role="status">{visibles.length === 1 ? '1 equipo' : `${visibles.length} equipos`}</p>
    {visibles.length ? <div className="glass-card catalog-tabla-contenedor"><table className="catalog-tabla">
      <thead><tr><th>Serie</th><th>Modelo</th><th>Área</th><th>Hace</th><th>Enviado por</th><th>A cargo de</th>{conCentro && <th>Centro</th>}<th>Técnico</th><th>Situación</th><th><span className="sr-only">Acción</span></th></tr></thead>
      <tbody>{visibles.slice((actual - 1) * POR_PAGINA, actual * POR_PAGINA).map(e => { const s = SITUACIONES[situacionFicha(e)]; return <tr key={e.idEquipo}>
        <td data-label="Serie" className="catalog-celda-mono catalog-celda-principal">{e.serie || 'Sin serie'}</td>
        <td data-label="Modelo">{e.modelo}</td>
        <td data-label="Área">{e.taller ?? `Ya salió (${e.estado})`}</td>
        <td data-label="Hace">{e.taller ? textoDias(diasEnTaller(e.desde)) : '—'}</td>
        <td data-label="Enviado por">{e.enviadoPor ?? '—'}{e.observaciones && <small className="reparaciones-observacion">{e.observaciones}</small>}</td>
        <td data-label="A cargo de">{e.cargo ?? 'Sin asignar'}</td>
        {conCentro && <td data-label="Centro">{e.centro ?? '—'}</td>}
        <td data-label="Técnico">{e.tecnico ?? '—'}</td>
        <td data-label="Situación"><span className={'badge ' + s.badge}>{s.texto}</span>{e.resultado && <small className="reparaciones-observacion">{nombreResultado(e.resultado)}</small>}</td>
        <td><div className="reparaciones-acciones">
          {(e.idReparacion ?? e.idReparacionCerrada) && <Link className="btn btn-secondary btn-sm" to={'/reparaciones/' + (e.idReparacion ?? e.idReparacionCerrada)}>Ver ficha</Link>}
          {e.idReparacion === null && esSuyo(e) && <>
            {situacionFicha(e) === 'por-recibir' && <button className="btn btn-primary btn-sm" aria-label={'Recibir ' + nombreEquipo(e)} onClick={() => pedirRecepcion(e)}>Recibir</button>}
            <button className={'btn btn-sm ' + (situacionFicha(e) === 'sin-ficha' ? 'btn-primary' : 'btn-secondary')} onClick={() => pedirFicha(e)}>{e.idReparacionCerrada ? 'Abrir otra' : 'Abrir ficha'}</button></>}
        </div></td>
      </tr>; })}</tbody></table></div>
      : <div className="glass-card catalog-empty"><p>{equipos.length ? 'Ningún equipo coincide con los filtros.' : 'No hay equipos en reparación.'}</p></div>}
    {paginas > 1 && <nav className="catalog-paginacion" aria-label="Páginas"><button className="btn btn-secondary" disabled={actual === 1} onClick={() => setPagina(actual - 1)}>Anterior</button><span>Página {actual} de {paginas}</span><button className="btn btn-secondary" disabled={actual === paginas} onClick={() => setPagina(actual + 1)}>Siguiente</button></nav>}
    <dialog ref={recepcion} className="catalog-dialog" aria-labelledby="recibir-equipo" onCancel={e => { if (busy) e.preventDefault(); }} onClose={() => setPorRecibir(null)}>
      {porRecibir && <form className="catalog-form" onSubmit={e => { e.preventDefault(); void recibir(); }}>
        <h2 id="recibir-equipo">¿Llegó {nombreEquipo(porRecibir)}?</h2>
        <p>{porRecibir.modelo} · a {porRecibir.taller}{porRecibir.enviadoPor && <> · lo envió {porRecibir.enviadoPor}</>}{porRecibir.desde && ` el ${new Date(porRecibir.desde).toLocaleDateString('es-AR')}`}</p>
        {porRecibir.observaciones && <p className="reparaciones-observacion">{porRecibir.observaciones}</p>}
        <p>Queda anotado que lo recibiste vos, con la fecha y la hora.</p>
        {dialogError && <p role="alert" className="alert alert-error">{dialogError}</p>}
        <div className="catalog-actions"><button type="button" className="btn btn-secondary" disabled={busy} onClick={() => recepcion.current?.close()}>Cancelar</button><button className="btn btn-primary" disabled={busy}>{busy ? 'Guardando…' : 'Recibido'}</button></div>
      </form>}
    </dialog>
    <dialog ref={dialog} className="catalog-dialog" aria-labelledby="abrir-ficha" onCancel={e => { if (busy) e.preventDefault(); }} onClose={() => setElegido(null)}>
      {elegido && <form className="catalog-form" onSubmit={e => void abrir(e)}>
        <h2 id="abrir-ficha">Abrir ficha · {nombreEquipo(elegido)}</h2>
        <p>{elegido.modelo} · en {elegido.taller}</p>
        <label>Falla informada *<textarea className="form-input" rows={3} maxLength={2000} required value={falla} disabled={busy} onChange={e => setFalla(e.target.value)} />{elegido.observaciones && <small className="reparaciones-observacion">Viene de lo que escribió {elegido.enviadoPor ?? 'quien lo envió'}. La podés corregir.</small>}</label>
        <label>Técnico<SearchSelect value={tecnico} onChange={setTecnico} disabled={busy || tecnicos.cargando} emptyLabel="Sin asignar" placeholder={tecnicos.cargando ? 'Cargando…' : 'Sin asignar'} options={tecnicos.opciones} /></label>
        {(dialogError || tecnicos.error) && <p role="alert" className="alert alert-error">{dialogError || tecnicos.error}</p>}
        <div className="catalog-actions"><button type="button" className="btn btn-secondary" disabled={busy} onClick={() => dialog.current?.close()}>Cancelar</button><button className="btn btn-primary" disabled={busy}>{busy ? 'Abriendo…' : 'Abrir ficha'}</button></div>
      </form>}
    </dialog>
  </>;
}

function Fichas({ idEquipo }: { idEquipo?: number }) {
  const [consulta, setConsulta] = useState<FiltrosReparaciones>({ pageNumber: 1, pageSize: 20, idEquipo });
  const [result, setResult] = useState<{ consulta: FiltrosReparaciones; data?: PaginaReparaciones; error?: string }>();
  useEffect(() => {
    const controller = new AbortController();
    void reparacionesService.list(consulta, controller.signal).then(data => {
      if (controller.signal.aborted) return;
      if (data.totalPages > 0 && consulta.pageNumber > data.totalPages) { setConsulta({ ...consulta, pageNumber: data.totalPages }); return; }
      setResult({ consulta, data });
    }).catch(err => { if (!controller.signal.aborted) setResult({ consulta, error: parseApiError(err).message }); });
    return () => controller.abort();
  }, [consulta]);
  const cargando = result?.consulta !== consulta;
  const data = cargando ? undefined : result?.data;
  return <>
    {idEquipo ? <p>Fichas de un solo equipo{data?.items[0]?.serie ? `: ${data.items[0].serie}` : ''}. <Link to="/reparaciones?vista=fichas">Ver todas</Link></p>
      : <form className="glass-card recibo-block recibo-inline" onSubmit={e => {
        e.preventDefault(); const v = new FormData(e.currentTarget); const estado = String(v.get('estado'));
        setConsulta({ pageNumber: 1, pageSize: consulta.pageSize, serie: String(v.get('serie') || '').trim() || undefined,
          codigoIngreso: String(v.get('taller') || '') || undefined, abiertas: estado ? estado === 'abiertas' : undefined });
      }} onReset={() => setConsulta({ pageNumber: 1, pageSize: consulta.pageSize })}>
        <label>Serie parcial<input className="form-input" name="serie" maxLength={50} /></label>
        <label>Área<select className="form-select" name="taller" defaultValue=""><option value="">Todas</option>{TALLERES.map(t => <option key={t.codigo} value={t.codigo}>{t.nombre}</option>)}</select></label>
        <label>Situación<select className="form-select" name="estado" defaultValue=""><option value="">Todas</option><option value="abiertas">Abiertas</option><option value="cerradas">Cerradas</option></select></label>
        <button className="btn btn-primary">Buscar</button><button className="btn btn-secondary" type="reset">Limpiar filtros</button>
      </form>}
    {cargando ? <p role="status">Cargando fichas…</p>
      : result?.error ? <p role="alert" className="alert alert-error">{result.error} <button className="btn btn-secondary" onClick={() => setConsulta({ ...consulta })}>Reintentar</button></p>
      : data && <>
        <p role="status">{data.totalCount === 1 ? '1 ficha' : `${data.totalCount} fichas`}</p>
        {data.items.length ? <div className="glass-card catalog-tabla-contenedor"><table className="catalog-tabla">
          <thead><tr><th>Ficha</th><th>Abierta</th><th>Serie</th><th>Modelo</th><th>Área</th><th>Falla</th><th>Técnico</th><th>Resultado</th><th><span className="sr-only">Ver</span></th></tr></thead>
          <tbody>{data.items.map(r => <tr key={r.idReparacion}>
            <td data-label="Ficha">{r.idReparacion}</td><td data-label="Abierta">{new Date(r.fechaCreacion).toLocaleDateString('es-AR')}</td>
            <td data-label="Serie" className="catalog-celda-mono catalog-celda-principal">{r.serie || 'Sin serie'}</td><td data-label="Modelo">{r.modelo}</td><td data-label="Área">{r.taller}</td>
            <td data-label="Falla" className="reparaciones-falla">{r.fallaInformada}</td><td data-label="Técnico">{r.tecnico ?? '—'}</td>
            <td data-label="Resultado"><span className={'badge ' + (r.resultado === 'REPARADO' ? 'badge-operativo' : r.resultado === 'SIN_REPARACION' ? 'badge-fueraservicio' : r.resultado ? 'badge-neutro' : 'badge-revision')}>{nombreResultado(r.resultado)}</span></td>
            <td><Link className="btn btn-secondary btn-sm" to={'/reparaciones/' + r.idReparacion}>Ver ficha</Link></td></tr>)}</tbody></table></div>
          : <div className="glass-card catalog-empty"><p>{idEquipo ? 'El equipo no tiene fichas de reparación.' : 'No hay fichas para los filtros elegidos.'}</p></div>}
        {data.totalPages > 1 && <nav className="catalog-paginacion" aria-label="Páginas de fichas"><button className="btn btn-secondary" disabled={data.pageNumber <= 1} onClick={() => setConsulta({ ...consulta, pageNumber: data.pageNumber - 1 })}>Anterior</button><span>Página {data.pageNumber} de {data.totalPages}</span><button className="btn btn-secondary" disabled={data.pageNumber >= data.totalPages} onClick={() => setConsulta({ ...consulta, pageNumber: data.pageNumber + 1 })}>Siguiente</button></nav>}
      </>}
  </>;
}

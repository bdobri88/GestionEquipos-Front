import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { SearchSelect } from '../../components/common/SearchSelect';
import { parseApiError } from '../../services/errorHandler';
import type { IDependencia } from '../../types/dependencia.types';
import { dependenciasService } from '../dependencias/services/dependenciasService';
import { opcionesDependencia } from '../dependencias/opcionesDependencia';
import { SIN_CENTRO, centrosService, dependenciasAsignables, resumenCentro, textoEnUso } from './centrosService';
import type { Centro, EnUso } from './centrosService';
import '../../components/common/CatalogPage.css';
import '../recibos/components/Recibos.css';
import './CentrosPage.css';

type Accion = { tipo: 'crear' } | { tipo: 'quitar'; centro: Centro } | { tipo: 'asignar'; centro: Centro; ids: number[] };
const POR_PAGINA = 50;

export function CentrosPage() {
  const dialog = useRef<HTMLDialogElement>(null);
  const lock = useRef(false);
  const [centros, setCentros] = useState<Centro[] | null>(null);
  const [dependencias, setDependencias] = useState<IDependencia[]>([]);
  const [recarga, setRecarga] = useState(0);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [filtro, setFiltro] = useState('');
  const [pagina, setPagina] = useState(1);
  const [elegidas, setElegidas] = useState<Set<number>>(new Set());
  const [destino, setDestino] = useState('');
  const [accion, setAccion] = useState<Accion | null>(null);
  const [nueva, setNueva] = useState('');
  // null mientras se consulta: sin saberlo no se puede confirmar.
  const [enUso, setEnUso] = useState<EnUso[] | null>(null);
  const [dialogError, setDialogError] = useState('');
  const [busy, setBusy] = useState(false);
  const consulta = useRef(0);

  useEffect(() => {
    let vigente = true;
    Promise.all([centrosService.list(), dependenciasService.getDependencias()])
      .then(([lista, deps]) => { if (vigente) { setCentros(lista); setDependencias(deps); } })
      .catch(err => { if (vigente) { const { status, message } = parseApiError(err); setError(status === 404 ? 'La API instalada todavía no permite administrar centros.' : message); } });
    return () => { vigente = false; };
  }, [recarga]);

  const puedeCambiar = !!centros?.some(c => c.puedeCambiar);
  const activos = (centros ?? []).filter(c => c.activo);
  const visibles = useMemo(() => dependenciasAsignables(dependencias, busqueda, filtro), [dependencias, busqueda, filtro]);
  const paginas = Math.max(1, Math.ceil(visibles.length / POR_PAGINA));
  const actual = Math.min(pagina, paginas);
  const enPagina = visibles.slice((actual - 1) * POR_PAGINA, actual * POR_PAGINA);
  const sinCentro = useMemo(() => dependenciasAsignables(dependencias, '', SIN_CENTRO).length, [dependencias]);
  const asigna = puedeCambiar && activos.length > 1;

  function abrir(nuevaAccion: Accion) {
    if (busy) return;
    setAccion(nuevaAccion); setDialogError(''); setNotice(''); setNueva(''); setEnUso(nuevaAccion.tipo === 'quitar' ? [] : null);
    dialog.current?.showModal();
    if (nuevaAccion.tipo === 'asignar') consultar(nuevaAccion.ids, nuevaAccion.centro.idCentro);
  }
  function consultar(ids: number[], idCentro?: number) {
    const numero = ++consulta.current;
    setEnUso(null); setDialogError('');
    centrosService.enUso(ids, idCentro).then(lista => { if (numero === consulta.current) setEnUso(lista); })
      .catch(err => { if (numero === consulta.current) setDialogError(parseApiError(err).message); });
  }
  async function confirmar(event: FormEvent) {
    event.preventDefault();
    if (!accion || !enUso || lock.current) return;
    lock.current = true; setBusy(true); setDialogError('');
    try {
      if (accion.tipo === 'crear') {
        await centrosService.crear(Number(nueva));
        setNotice(`${dependencias.find(d => String(d.idDependencia) === nueva)?.nombre} ya es un centro de despacho. Ahora asignale las dependencias que administra y sus usuarios.`);
      } else if (accion.tipo === 'quitar') {
        await centrosService.quitar(accion.centro.idCentro);
        setNotice(`${accion.centro.nombre} dejó de ser un centro de despacho.`);
      } else {
        await centrosService.asignar(accion.centro.idCentro, accion.ids);
        setNotice(`${accion.ids.length === 1 ? '1 dependencia asignada' : accion.ids.length + ' dependencias asignadas'} a ${accion.centro.nombre}.`);
        setElegidas(new Set());
      }
      dialog.current?.close(); setRecarga(n => n + 1);
    } catch (err) { setDialogError(parseApiError(err).message); }
    finally { lock.current = false; setBusy(false); }
  }
  function marcar(ids: number[], marcadas: boolean) {
    setElegidas(previas => { const siguiente = new Set(previas); ids.forEach(id => { if (marcadas) siguiente.add(id); else siguiente.delete(id); }); return siguiente; });
  }

  const todasMarcadas = enPagina.length > 0 && enPagina.every(d => elegidas.has(d.idDependencia));
  const accesorios = (enUso ?? []).reduce((suma, e) => suma + e.accesorios, 0);
  const bloqueado = busy || !enUso || (accion?.tipo === 'crear' && (!nueva || accesorios > 0));

  return <section className="recibos-page">
    <PageHeader title="Centros de despacho" subtitle="Qué centros hay y qué dependencias administra cada uno"
      actions={puedeCambiar && <button className="btn btn-primary" onClick={() => abrir({ tipo: 'crear' })}>Agregar centro</button>} />
    {notice && <p role="status">{notice}</p>}
    {error && <p role="alert" className="alert alert-error">{error} <button className="btn btn-secondary" onClick={() => { setError(''); setRecarga(n => n + 1); }}>Reintentar</button></p>}
    {!centros && !error && <p role="status">Cargando centros…</p>}
    {centros && !puedeCambiar && <p>Los centros los administra quien ve todos. Acá ves sólo el tuyo.</p>}
    <div className="centros-tarjetas">{centros?.map(c => <article key={c.idCentro} className="glass-card recibo-block">
      <h2>{c.nombre}</h2>
      <p>{c.localidad}{c.principal && <> <span className="badge badge-operativo">Principal</span></>}{!c.activo && <> <span className="badge badge-neutro">De baja</span></>}</p>
      <p>{resumenCentro(c)}</p>
      <div className="catalog-actions">
        <button className="btn btn-secondary" onClick={() => { setFiltro(String(c.idCentro)); setPagina(1); }}>Ver sus dependencias</button>
        {c.puedeCambiar && !c.principal && <button className="btn btn-danger" onClick={() => abrir({ tipo: 'quitar', centro: c })}>Dejar de ser centro</button>}
      </div>
    </article>)}</div>

    {centros && <div className="glass-card recibo-block">
      <h2>Dependencias</h2>
      {asigna ? <p>Marcá las dependencias y elegí el centro que las administra. Cada una tiene un solo centro.</p>
        : puedeCambiar && <p>Con un solo centro, administra todas las dependencias. Para repartirlas, agregá otro.</p>}
      {sinCentro > 0 && activos.length > 1 && <p role="status" className="alert">{sinCentro === 1 ? 'Hay 1 dependencia sin centro asignado.' : `Hay ${sinCentro} dependencias sin centro asignado.`}</p>}
      <div className="catalog-filtros-fila">
        <label>Buscar<input className="form-input" type="search" placeholder="Nombre, localidad o partido" value={busqueda} onChange={e => { setBusqueda(e.target.value); setPagina(1); }} /></label>
        <label>Centro<select className="form-select" value={filtro} onChange={e => { setFiltro(e.target.value); setPagina(1); }}>
          <option value="">Todos</option>{centros.map(c => <option key={c.idCentro} value={c.idCentro}>{c.nombre}</option>)}<option value={SIN_CENTRO}>Sin centro asignado</option></select></label>
      </div>
      {asigna && <form className="recibo-inline centros-asignar" onSubmit={e => { e.preventDefault(); const centro = activos.find(c => String(c.idCentro) === destino); if (centro && elegidas.size) abrir({ tipo: 'asignar', centro, ids: [...elegidas] }); }}>
        <label>Pasar {elegidas.size === 1 ? 'la elegida' : elegidas.size ? `las ${elegidas.size} elegidas` : 'las elegidas'} a<select className="form-select" value={destino} onChange={e => setDestino(e.target.value)}>
          <option value="">Seleccionar…</option>{activos.map(c => <option key={c.idCentro} value={c.idCentro}>{c.nombre}</option>)}</select></label>
        <button className="btn btn-primary" disabled={!elegidas.size || !destino}>Asignar</button>
        <button type="button" className="btn btn-secondary" disabled={!elegidas.size} onClick={() => setElegidas(new Set())}>Quitar selección</button>
      </form>}
      <p>{visibles.length === 1 ? '1 dependencia' : `${visibles.length} dependencias`}</p>
      <div className="recibo-table" tabIndex={0} role="region" aria-label="Dependencias y su centro"><table>
        <thead><tr>{asigna && <th><input type="checkbox" aria-label="Marcar las de esta página" checked={todasMarcadas} disabled={!enPagina.length} onChange={e => marcar(enPagina.map(d => d.idDependencia), e.target.checked)} /></th>}<th>Dependencia</th><th>Localidad</th><th>Centro</th></tr></thead>
        <tbody>{enPagina.map(d => <tr key={d.idDependencia}>
          {asigna && <td><input type="checkbox" aria-label={'Marcar ' + d.nombre} checked={elegidas.has(d.idDependencia)} onChange={e => marcar([d.idDependencia], e.target.checked)} /></td>}
          <td>{d.nombre}</td><td>{d.localidad || 'Sin cargar'}</td><td>{d.centro || 'Sin asignar'}</td></tr>)}</tbody>
      </table></div>
      {paginas > 1 && <div className="catalog-actions centros-paginas"><button className="btn btn-secondary" disabled={actual === 1} onClick={() => setPagina(actual - 1)}>Anterior</button><span>Página {actual} de {paginas}</span><button className="btn btn-secondary" disabled={actual === paginas} onClick={() => setPagina(actual + 1)}>Siguiente</button></div>}
    </div>}

    <dialog ref={dialog} className="catalog-dialog" aria-labelledby="centro-title" onCancel={e => { if (busy) e.preventDefault(); }} onClose={() => { consulta.current++; setAccion(null); }}>
      {accion && <form className="catalog-form" onSubmit={e => void confirmar(e)}>
        <h2 id="centro-title">{accion.tipo === 'crear' ? 'Agregar centro de despacho' : accion.tipo === 'quitar' ? 'Dejar de ser centro' : `Asignar a ${accion.centro.nombre}`}</h2>
        {accion.tipo === 'crear' && <>
          <p>Elegí una dependencia ya cargada. Si falta, creala primero en Dependencias.</p>
          <label>Dependencia *<SearchSelect value={nueva} disabled={busy} onChange={v => { setNueva(v); if (v) consultar([Number(v)]); }}
            options={opcionesDependencia(dependencias.filter(d => d.activo !== false && !d.esCentroDespacho))} /></label>
          <p>Va a tener su propia Técnica, su stock y sus usuarios. Arranca sin dependencias ni equipos.</p>
        </>}
        {accion.tipo === 'quitar' && <p>{accion.centro.nombre} vuelve a ser una dependencia común. Sólo se puede si no tiene equipos, accesorios, dependencias ni usuarios.</p>}
        {accion.tipo === 'asignar' && <p>{accion.ids.length === 1 ? '1 dependencia pasa' : `${accion.ids.length} dependencias pasan`} a {accion.centro.nombre} y {accion.ids.length === 1 ? 'deja' : 'dejan'} de ser del centro anterior.</p>}
        {!enUso && !dialogError && (accion.tipo === 'asignar' || nueva) && <p role="status">Revisando qué tienen en uso…</p>}
        {!!enUso?.length && <div className="alert centros-aviso" role="status">
          {accion.tipo === 'crear' && accesorios > 0
            ? <p>Tiene {textoEnUso(enUso[0])} de otro centro. Para convertirla, primero hay que devolver los accesorios.</p>
            : <><p><strong>Lo que ya tienen en uso no cambia de centro.</strong> Lo sigue administrando el que lo entregó, hasta que se devuelva:</p>
              <ul className="centros-en-uso">{enUso.map(e => <li key={e.idDependencia}>{e.dependencia}: {textoEnUso(e)}</li>)}</ul></>}
        </div>}
        {dialogError && <p role="alert" className="alert alert-error">{dialogError}</p>}
        <div className="catalog-actions"><button type="button" className="btn btn-secondary" disabled={busy} onClick={() => dialog.current?.close()}>Cancelar</button>
          <button className="btn btn-primary" disabled={bloqueado}>{busy ? 'Guardando…' : 'Confirmar'}</button></div>
      </form>}
    </dialog>
  </section>;
}

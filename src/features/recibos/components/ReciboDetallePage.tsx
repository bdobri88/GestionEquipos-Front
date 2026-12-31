import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PageHeader } from '../../../components/common/PageHeader';
import { useAuth } from '../../../context/AuthContext';
import { OPERAN } from '../../../permisos';
import { recibosService } from '../services/recibosService';
import { equiposService } from '../../equipos/services/equiposService';
import { efectivosService } from '../../efectivos/services/efectivosService';
import { parseApiError } from '../../../services/errorHandler';
import { CODIGO_TRANSFERENCIA, claseEstadoRecibo, contenidoRecibo, estadosRecibo, permisosRecibo, puedeEditarRecibo, textoAlias, textoIdLogico } from '../reciboRules';
import type { ReciboDetalle, ReciboEquipo, OpcionesCompletadoEquipo } from '../../../types/recibo.types';
import type { IEfectivo } from '../../../types/efectivo.types';
import '../../../components/common/CatalogPage.css';
import './Recibos.css';
import { AccesoriosTransferencia } from './AccesoriosTransferencia';
import { ReciboImpresion } from './ReciboImpresion';
import { AssetRecibo } from './AssetRecibo';
import { EntregaRecibo } from './EntregaRecibo';
import { EfectivoPorLegajo } from '../../efectivos/components/EfectivoPorLegajo';

export function ReciboDetallePage() {
  const { id } = useParams();
  const value = Number(id);
  if (!Number.isSafeInteger(value) || value <= 0) return <p role="alert">ID de recibo inválido. <Link to="/recibos">Volver a Recibos</Link></p>;
  return <Detalle key={value} id={value} />;
}

type Accion = { type: 'completar' } | { type: 'proceso' } | { type: 'anular' } | { type: 'quitar'; equipo: ReciboEquipo };
function Detalle({ id }: { id: number }) {
  const { hasRole } = useAuth();
  const opera = hasRole(OPERAN);
  const [recibo, setRecibo] = useState<ReciboDetalle | null>(null);
  const [efectivos, setEfectivos] = useState<IEfectivo[]>([]);
  const [personError, setPersonError] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [retry, setRetry] = useState(0);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [serie, setSerie] = useState('');
  const [accion, setAccion] = useState<Accion | null>(null);
  const [efectivoAccion, setEfectivoAccion] = useState<IEfectivo | null>(null);
  const [opciones, setOpciones] = useState<OpcionesCompletadoEquipo[]>([]);
  const [elecciones, setElecciones] = useState<Record<number, string>>({});
  const [opcionesError, setOpcionesError] = useState('');
  const [opcionesLoading, setOpcionesLoading] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const scanner = useRef<HTMLInputElement>(null);
  useEffect(() => {
    let current = true;
    void recibosService.getParaMostrar(id).then(data => { if (current) setRecibo(data); })
      .catch(err => { if (current) { setError(parseApiError(err).message); setRecibo(null); } })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [id, retry]);

  // Quién entrega y quién recibe.
  const [idEntrega, idRecibe] = [recibo?.idEfectivoEntrega ?? null, recibo?.idEfectivoRecibe ?? null];
  useEffect(() => {
    let current = true;
    const ids = [...new Set([idEntrega, idRecibe])].filter(x => x !== null);
    Promise.all(ids.map(x => efectivosService.getEfectivoById(x))).then(data => { if (current) { setEfectivos(data); setPersonError(''); } })
      .catch(() => { if (current) setPersonError('No se pudieron cargar los nombres de los efectivos. Se muestran sus IDs.'); });
    return () => { current = false; };
  }, [idEntrega, idRecibe, retry]);

  const abierto = recibo ? puedeEditarRecibo(recibo.estado) : false;
  const { modificar: editable, completar: puedeCompletar } = recibo && opera ? permisosRecibo(recibo) : { modificar: false, completar: false };
  const transferencia = recibo?.codigoTipoRecibo === CODIGO_TRANSFERENCIA;
  const unidades = (recibo?.accesorios ?? []).reduce((suma, a) => suma + a.cantidad, 0);
  const vacio = !recibo?.equipos.length && !unidades;
  const completado = recibo?.estado === 'Completado';
  const efectivo = (efectivoId: number | null, jerarquia: string | null) => {
    if (efectivoId === null) return 'Sin indicar';
    const item = efectivos.find(e => e.idEfectivo === efectivoId);
    return item ? `${jerarquia || item.jerarquia} ${item.apellido}, ${item.nombres} · Legajo ${item.legajo}` : `${jerarquia || ''} · Efectivo ID ${efectivoId}`;
  };
  function reload() { setLoading(true); setError(''); setRetry(n => n + 1); }
  async function refreshAfterAction() {
    try { setRecibo(await recibosService.getParaMostrar(id)); }
    catch (err) { setRecibo(null); setError('No se pudo actualizar el detalle. Consultá nuevamente antes de realizar otra acción. ' + parseApiError(err).message); }
  }
  async function add(event: FormEvent) {
    event.preventDefault();
    if (lock.current || !editable) return;
    lock.current = true; setBusy(true); setError(''); setNotice('');
    try {
      const equipo = await equiposService.findBySerie(serie);
      if (!equipo) throw new Error('No existe un equipo con esa serie. Registralo en Equipos antes de agregarlo.');
      if (recibo?.equipos.some(e => e.idEquipo === equipo.idEquipo)) throw new Error('El equipo ya está incluido en este recibo.');
      await recibosService.addEquipo(id, equipo.idEquipo);
      setNotice('Equipo agregado al recibo.'); setSerie('');
    } catch (err) { setError(parseApiError(err).message); }
    finally { await refreshAfterAction(); lock.current = false; setBusy(false); scanner.current?.focus(); }
  }
  function confirm(action: Accion) {
    if (!(action.type === 'completar' ? puedeCompletar : editable) || busy || loading) return;
    if (action.type === 'completar' && (recibo?.estado !== 'EnProceso' || !recibo.idEfectivoEntrega)) return;
    setEfectivoAccion(null); setAccion(action); setOpciones([]); setElecciones({}); setOpcionesError('');
    dialog.current?.showModal();
    if (action.type === 'completar') {
      setOpcionesLoading(true);
      recibosService.opcionesCompletado(id).then(data => {
        setOpciones(data);
        setElecciones(Object.fromEntries(data.filter(o => o.estadosDestinoPermitidos.length === 1).map(o => [o.idEquipo, String(o.estadosDestinoPermitidos[0].idEstado)])));
      }).catch(err => setOpcionesError(parseApiError(err).message)).finally(() => setOpcionesLoading(false));
    }
  }
  const sinDestino = opciones.filter(o => o.estadosDestinoPermitidos.length === 0);
  const faltaElegir = opciones.some(o => o.requiereEleccion && !elecciones[o.idEquipo]);
  const pideEfectivo = accion?.type === 'completar' || accion?.type === 'proceso';
  const mismoEfectivo = accion?.type === 'completar' && !!efectivoAccion && efectivoAccion.idEfectivo === recibo?.idEfectivoEntrega;
  const completarBloqueado = accion?.type === 'completar' && (opcionesLoading || !!opcionesError || sinDestino.length > 0 || faltaElegir || mismoEfectivo);
  async function execute() {
    if (!accion || !(accion.type === 'completar' ? puedeCompletar : editable) || lock.current) return;
    if (pideEfectivo && !efectivoAccion?.activo) return;
    if (accion.type === 'completar' && (recibo?.estado !== 'EnProceso' || !recibo.idEfectivoEntrega)) return;
    lock.current = true; setBusy(true); setError(''); setNotice('');
    try {
      if (accion.type === 'completar') await recibosService.completar(id, efectivoAccion!.idEfectivo,
        opciones.some(o => o.requiereEleccion) ? opciones.map(o => ({ idEquipo: o.idEquipo, idEstadoDestino: Number(elecciones[o.idEquipo]) })) : []);
      else if (accion.type === 'proceso') await recibosService.enProceso(id, efectivoAccion!.idEfectivo);
      else if (accion.type === 'anular') await recibosService.anular(id);
      else await recibosService.removeEquipo(id, accion.equipo.idEquipo);
      setNotice(accion.type === 'completar' && transferencia ? `Recepción confirmada. Lo recibido ya es de ${recibo?.dependenciaDestino}.` : accion.type === 'completar' ? 'Recibo completado. Los movimientos fueron generados.' : accion.type === 'proceso' ? 'Recibo en proceso. Todavía no se aplicaron movimientos.' : accion.type === 'anular' ? 'Recibo anulado.' : 'Equipo quitado del recibo.');
      dialog.current?.close();
    } catch (err) {
      // Ante un conflicto o respuesta incierta, releer el estado antes de permitir otra operación.
      setError(parseApiError(err).message); dialog.current?.close();
    } finally { await refreshAfterAction(); lock.current = false; setBusy(false); }
  }

  return <section className="recibos-page">
    {recibo && !loading && <ReciboImpresion recibo={recibo} entrega={efectivo(recibo.idEfectivoEntrega, recibo.jerarquiaEfectivoEntrega)} recibe={efectivo(recibo.idEfectivoRecibe, recibo.jerarquiaEfectivoRecibe)} />}
    <PageHeader title={recibo ? `Recibo N.º ${recibo.numeroRecibo}` : 'Recibo'} subtitle={`ID de consulta: ${id}`} actions={<Link className="btn btn-secondary" to="/recibos">Volver a Recibos</Link>} />
    <div className="recibo-inline"><button className="btn btn-secondary" disabled={busy || loading} onClick={reload}>Actualizar detalle</button><button className="btn btn-primary" disabled={!recibo || busy || loading} onClick={() => window.print()}>Imprimir recibo</button></div>
    {notice && <p role="status">{notice}</p>}
    {error && <p role="alert" className="alert alert-error">{error}</p>}
    {loading ? <p role="status">Cargando recibo…</p> : recibo && <>
      <div><span className={claseEstadoRecibo(recibo.estado)}>{estadosRecibo[recibo.estado] || recibo.estado}</span></div>
      <dl className="glass-card recibo-header">
        {recibo.centro && <div><dt>Centro que lo emite</dt><dd>{recibo.centro}</dd></div>}
        <div><dt>Tipo</dt><dd>{recibo.codigoTipoRecibo} · {recibo.tipoRecibo}</dd></div>
        {recibo.numeroExterno?.trim() && <div><dt>Recibo manual</dt><dd>{recibo.numeroExterno.trim()}</dd></div>}
        {recibo.idEvento != null && <div><dt>Evento</dt><dd>{recibo.evento || 'Evento ID ' + recibo.idEvento}</dd></div>}
        {(recibo.vigenciaDesde || recibo.vigenciaHasta) && <div><dt>Vigencia</dt><dd>{recibo.vigenciaDesde ? new Date(recibo.vigenciaDesde).toLocaleDateString('es-AR') : 'Sin inicio'} – {recibo.vigenciaHasta ? new Date(recibo.vigenciaHasta).toLocaleDateString('es-AR') : 'Sin fin'}</dd></div>}
        <div><dt>Origen</dt><dd>{recibo.dependenciaOrigen || `Dependencia ID ${recibo.idDependenciaOrigen ?? 'sin indicar'}`}</dd></div>
        <div><dt>Destino</dt><dd>{recibo.dependenciaDestino || `Dependencia ID ${recibo.idDependenciaDestino ?? 'sin indicar'}`}</dd></div>
        <div><dt>Entrega</dt><dd>{efectivo(recibo.idEfectivoEntrega, recibo.jerarquiaEfectivoEntrega)}</dd></div>
        <div><dt>Recibe</dt><dd>{efectivo(recibo.idEfectivoRecibe, recibo.jerarquiaEfectivoRecibe)}</dd></div>
        <div><dt>Fecha de creación</dt><dd>{new Date(recibo.fechaCreacion).toLocaleString('es-AR')}</dd></div>
      </dl>
      {personError && <p role="status">{personError}</p>}
      {recibo.otroCentroDestino && <p className="alert alert-warning" role="status">{recibo.dependenciaDestino} depende de {recibo.otroCentroDestino}, que es otro centro de despacho. Lo habitual es entregarle por medio de su centro.</p>}
      {editable && <form className="glass-card recibo-block recibo-inline" onSubmit={add}>
        <label>Agregar equipo por serie exacta o lectora<input ref={scanner} className="form-input" maxLength={50} required autoComplete="off" value={serie} disabled={busy} onChange={e => setSerie(e.target.value)} /></label>
        <button className="btn btn-primary" disabled={busy || !serie.trim()}>{busy ? 'Procesando…' : 'Agregar equipo'}</button>
      </form>}
      {completado && recibo.equipos.length > 0 && <AssetRecibo recibo={recibo} editable={opera} disabled={busy || loading} onSaved={() => { setNotice('Número de Asset guardado.'); setError(''); void refreshAfterAction(); }} />}
      <EntregaRecibo recibo={recibo} editable={editable} disabled={busy || loading} onSaved={() => { setNotice('Instalación y accesorios guardados.'); setError(''); void refreshAfterAction(); }} />
      <Link className="btn btn-secondary" to={"/movimientos?idRecibo=" + id}>Ver movimientos del recibo</Link>
      <div className="glass-card recibo-block"><h2>{recibo.equipos.length} {recibo.equipos.length === 1 ? 'equipo' : 'equipos'}</h2>{recibo.equipos.some(e => e.datosNoDisponibles) && <p role="alert">No se pudieron consultar algunos datos de los equipos. Actualizá el detalle para reintentar.</p>}<div className="recibo-table" tabIndex={0} role="region" aria-label="Equipos del recibo"><table><thead><tr><th>Serie</th><th>Marca</th><th>Modelo</th><th>Alias</th><th>ID lógico</th>{completado && <th>Asset</th>}{editable && <th>Acción</th>}</tr></thead><tbody>{recibo.equipos.map(e => <tr key={e.idEquipo}><td>{e.serie || 'Sin serie'}</td><td>{e.marca || 'Sin información'}</td><td>{e.modelo || 'Sin información'}</td><td>{textoAlias(e)}</td><td>{textoIdLogico(e)}</td>{completado && <td>{e.numeroAsset ?? 'Pendiente'}</td>}{editable && <td><button className="btn btn-danger" disabled={busy} onClick={() => confirm({ type: 'quitar', equipo: e })}>Quitar del recibo</button></td>}</tr>)}</tbody></table></div>{!recibo.equipos.length && !transferencia && <p>Agregá al menos un equipo para completar el recibo.</p>}</div>
      {transferencia && <AccesoriosTransferencia idRecibo={id} idCentroOrigen={recibo.idDependenciaOrigen} accesorios={recibo.accesorios ?? []} editable={editable} disabled={busy} onCambio={refreshAfterAction} />}
      {transferencia && abierto && <p role="status">{vacio ? 'Agregá al menos un equipo o un accesorio.'
        : recibo.estado === 'Pendiente' ? (editable ? 'Cuando salgan, registrá la entrega.' : `${recibo.dependenciaOrigen} todavía no registró la entrega.`)
        : puedeCompletar ? `Revisá que haya llegado todo. Si falta algo, pedile a ${recibo.dependenciaOrigen} que lo quite del recibo antes de confirmar.`
        : `Entregado. Falta que ${recibo.dependenciaDestino} confirme la recepción; hasta entonces todo sigue siendo de ${recibo.dependenciaOrigen}.`}</p>}
      {abierto && opera ? <div className="catalog-actions">
        {editable && recibo.estado === 'Pendiente' && <button className="btn btn-secondary" disabled={busy} onClick={() => confirm({ type: 'proceso' })}>Registrar entrega / En proceso</button>}
        {puedeCompletar && recibo.estado === 'EnProceso' && <button className="btn btn-primary" disabled={busy || vacio || !recibo.idEfectivoEntrega} onClick={() => confirm({ type: 'completar' })}>Registrar recepción / Completar</button>}
        {editable && <button className="btn btn-danger" disabled={busy} onClick={() => confirm({ type: 'anular' })}>Anular recibo</button>}
      </div> : <p>{abierto ? 'Este recibo sigue abierto. Lo modifica Patrimonial o un administrador.' : recibo.estado === 'Completado' ? 'Este recibo está completado y no admite modificaciones.' : recibo.estado === 'Anulado' ? 'Este recibo está anulado: no movió equipos y no admite modificaciones.' : 'El estado recibido no permite modificar este comprobante.'}</p>}
    </>}
    <dialog ref={dialog} className="catalog-dialog" aria-labelledby="recibo-confirm-title" onCancel={e => { if (busy) e.preventDefault(); }}>
      <h2 id="recibo-confirm-title">{accion?.type === 'completar' ? 'Completar recibo' : accion?.type === 'proceso' ? 'Pasar a En proceso' : accion?.type === 'anular' ? 'Anular recibo' : 'Quitar equipo'}</h2>
      {accion?.type === 'completar' ? <p>Vas a completar el recibo N.º {recibo?.numeroRecibo}, de tipo {recibo?.tipoRecibo}, con {contenidoRecibo(recibo?.equipos.length ?? 0, unidades)} y destino {recibo?.dependenciaDestino}. {transferencia ? `Dejan de ser de ${recibo?.dependenciaOrigen} y pasan a ser de ${recibo?.dependenciaDestino}.` : `Se generarán movimientos y se aplicarán los cambios de cargo y/o custodia que correspondan.${unidades ? ` Los accesorios se descontarán del stock de ${recibo?.dependenciaOrigen}.` : ''}`} Después no podrá editarse.</p> : accion?.type === 'proceso' ? <p>El recibo quedará En proceso. Podrás seguir modificando sus equipos; todavía no se aplicarán movimientos.</p> : accion?.type === 'anular' ? <p>El recibo N.º {recibo?.numeroRecibo} quedará guardado como Anulado, con su número, y no se podrá modificar. Sus equipos no se mueven y se pueden usar en otro recibo.</p> : <p>¿Querés quitar «{accion?.type === 'quitar' ? accion.equipo.serie || accion.equipo.idEquipo : ''}» del recibo? El equipo seguirá registrado en el inventario.</p>}
      {accion?.type === 'completar' && <>
        {opcionesLoading && <p role="status">Consultando destinos de los equipos…</p>}
        {opcionesError && <p className="alert alert-error" role="alert">{opcionesError}</p>}
        {sinDestino.length > 0 && <p className="alert alert-error" role="alert">No se puede completar: {sinDestino.map(o => o.serie || 'Equipo ' + o.idEquipo).join(', ')} no tiene destino permitido con este tipo de recibo.</p>}
        {opciones.filter(o => o.requiereEleccion).map(o => <label key={o.idEquipo}>Estado destino de {o.serie || 'equipo ' + o.idEquipo} *<select className="form-select" value={elecciones[o.idEquipo] ?? ''} onChange={e => setElecciones({ ...elecciones, [o.idEquipo]: e.target.value })}><option value="">Seleccionar…</option>{o.estadosDestinoPermitidos.map(d => <option key={d.idEstado} value={d.idEstado}>{d.descripcion}</option>)}</select></label>)}
      </>}
      {accion && pideEfectivo && <EfectivoPorLegajo key={accion.type} label={accion.type === 'proceso' ? 'Efectivo que entrega (obligatorio)' : 'Efectivo que recibe (obligatorio)'} value={efectivoAccion} onChange={setEfectivoAccion} disabled={busy} />}
      {mismoEfectivo && <p className="alert alert-error" role="alert">Es el mismo efectivo que entrega. Elegí a quien recibe.</p>}
      <div className="catalog-actions"><button className="btn btn-secondary" disabled={busy} onClick={() => dialog.current?.close()}>Cancelar</button><button className="btn btn-primary" disabled={busy || completarBloqueado || (pideEfectivo && !efectivoAccion?.activo)} onClick={() => void execute()}>{busy ? 'Procesando…' : 'Confirmar'}</button></div>
    </dialog>
  </section>;
}

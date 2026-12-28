import { useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CatalogPage } from '../../components/common/CatalogPage';
import type { CatalogColumn } from '../../components/common/CatalogPage';
import { useAuth } from '../../context/AuthContext';
import { parseApiError } from '../../services/errorHandler';
import { DocumentoSelector } from '../documentos/DocumentoSelector';
import { OPERAN } from '../../permisos';
import { accesoriosService } from './accesoriosService';
import { StockAccesorioDialog } from './StockAccesorioDialog';
import { TransferirAccesorioDialog } from './TransferirAccesorioDialog';
import { dependenciasService } from '../dependencias/services/dependenciasService';
import { TITULOS, operacionesPosibles } from './stockAccesorio';
import type { OperacionStock } from './stockAccesorio';
import { TiposAccesorioAdmin } from './TiposAccesorioAdmin';
import type { Accesorio, CentroStock, TipoAccesorio } from './accesoriosService';
const vacio = (texto: string) => <span className="catalog-celda-vacia">{texto}</span>;
const COLUMNAS: CatalogColumn<Accesorio>[] = [
 { key: 'tipo', label: 'Tipo', className: 'catalog-celda-principal', sortValue: a => a.tipoDescripcion, render: a => a.tipoDescripcion || 'Tipo ' + a.tipo },
 { key: 'marca', label: 'Marca', sortValue: a => a.marca, render: a => a.marca || vacio('Sin cargar') },
 { key: 'modelo', label: 'Modelo', sortValue: a => a.modelo, render: a => a.modelo || vacio('Sin cargar') },
 { key: 'disponible', label: 'Disponible', sortValue: a => a.cantidadDisponible, render: a => a.cantidadDisponible },
 { key: 'operativa', label: 'Operativa', sortValue: a => a.cantidadOperativa, render: a => a.cantidadOperativa },
 { key: 'qrt', label: 'QRT', sortValue: a => a.cantidadQrt, render: a => a.cantidadQrt },
 { key: 'total', label: 'Total', sortValue: a => a.cantidadTotal, render: a => a.cantidadTotal },
];
export function AccesoriosList() {
 const { hasRole } = useAuth();
 const [stock, setStock] = useState<{ operacion: OperacionStock; accesorio: Accesorio } | null>(null);
 const [qrtTarget, setQrtTarget] = useState<Accesorio | null>(null);
 const [qrtDestino, setQrtDestino] = useState<'disponible' | 'baja'>('disponible');
 const [qrtCantidad, setQrtCantidad] = useState('1');
 const [qrtDocumento, setQrtDocumento] = useState('');
 const [qrtBusy, setQrtBusy] = useState(false);
 const [qrtError, setQrtError] = useState('');
 const [qrtNotice, setQrtNotice] = useState('');
 const [reloadKey, setReloadKey] = useState(0);
 const qrtDialog = useRef<HTMLDialogElement>(null);
 useEffect(() => {
  if (qrtTarget && !qrtDialog.current?.open) qrtDialog.current?.showModal();
  if (!qrtTarget && qrtDialog.current?.open) qrtDialog.current.close();
 }, [qrtTarget]);
 const [tipos, setTipos] = useState<TipoAccesorio[]>([]);
 const [centros, setCentros] = useState<CentroStock[]>([]);
 const [centro, setCentro] = useState(0); // 0: todos juntos
 const [centrosError, setCentrosError] = useState('');
 useEffect(() => {
  let activo = true;
  accesoriosService.centros().then(lista => { if (activo) setCentros(lista); })
   .catch(err => { if (activo) setCentrosError('No se pudieron cargar los centros de despacho: ' + parseApiError(err).message); });
  return () => { activo = false; };
 }, []);
 // Todos los centros activos, para enviarles accesorios. Si falla, sólo no se ofrece el envío.
 const [activos, setActivos] = useState<CentroStock[]>([]);
 const [envio, setEnvio] = useState<Accesorio | null>(null);
 useEffect(() => {
  let activo = true;
  dependenciasService.getDependencias().then(lista => { if (activo) setActivos(lista.filter(d => d.esCentroDespacho && d.activo !== false).map(d => ({ idCentro: d.idDependencia, nombre: d.nombre }))); }).catch(() => undefined);
  return () => { activo = false; };
 }, []);
 const eligeCentro = centros.length > 1;
 const origen = centros.length === 1 ? centros[0] : centros.find(c => c.idCentro === centro);
 const otros = origen ? activos.filter(c => c.idCentro !== origen.idCentro) : [];
 const nombreCentro = centros.length === 1 ? centros[0].nombre : centros.find(c => c.idCentro === centro)?.nombre;
 const [items, setItems] = useState<Accesorio[]>([]);
 const [ready, setReady] = useState(false);
 const [error, setError] = useState('');
 const version = useRef(0);
 const list = useCallback(async () => {
  const current = ++version.current;
  const [catalogo, opciones] = await Promise.allSettled([accesoriosService.list(centro || undefined), accesoriosService.tipos()]);
  if (current === version.current) {
   if (catalogo.status === 'fulfilled') setItems(catalogo.value);
   if (opciones.status === 'fulfilled') { setTipos(opciones.value); setReady(true); setError(opciones.value.length ? '' : 'No hay tipos activos. Es necesario cargar un tipo en el sistema antes de crear accesorios.'); }
   else { setReady(false); setError('No se pudieron cargar los tipos: ' + parseApiError(opciones.reason).message); }
  }
  if (catalogo.status === 'rejected') throw catalogo.reason;
  return catalogo.value;
 }, [centro]);
 const options = tipos.map(t => ({ value: String(t.idTipoAccesorio), label: t.descripcion }));
 const historicos = items.filter(a => !tipos.some(t => t.idTipoAccesorio === a.tipo));
 const inactive = [...new Map(historicos.map(a => [a.tipo, { value: String(a.tipo), label: (a.tipoDescripcion || 'Tipo ' + a.tipo) + ' (inactivo)', disabled: true }])).values()];
 async function resolverQrt(event: FormEvent) {
  event.preventDefault();
  if (!qrtTarget || qrtBusy) return;
  const cantidad = Number(qrtCantidad);
  const idDocumento = Number(qrtDocumento);
  if (!Number.isSafeInteger(cantidad) || cantidad <= 0 || cantidad > qrtTarget.cantidadQrt ||
      !Number.isSafeInteger(idDocumento) || idDocumento <= 0) {
   setQrtError('Indicá una cantidad QRT válida y seleccioná el documento de respaldo.'); return;
  }
  setQrtBusy(true); setQrtError('');
  try {
   await accesoriosService.resolverQrt(qrtTarget.idAccesorio, qrtDestino, cantidad, idDocumento, centro || undefined);
   setQrtTarget(null); setQrtNotice(qrtDestino === 'disponible' ? 'Reparación registrada.' : 'Baja definitiva registrada.');
   setReloadKey(value => value + 1);
  } catch (error) { setQrtError(parseApiError(error).message); }
  finally { setQrtBusy(false); }
 }
 return <>
 {qrtNotice && <p role="status" className="alert">{qrtNotice}</p>}

 {centrosError && <p role="alert" className="alert alert-error">{centrosError}</p>}

 <CatalogPage<Accesorio> key={reloadKey} title="Accesorios" singular="accesorio" list={list}
  headerActions={hasRole(OPERAN) && <><Link className="btn btn-secondary" to="/accesorios/historial">Historial</Link>{hasRole('Admin') && <TiposAccesorioAdmin onChanged={() => setReloadKey(value => value + 1)} />}</>}
  subtitle={nombreCentro ? 'Stock de ' + nombreCentro : eligeCentro ? 'Stock de todos los centros de despacho' : undefined}
  belowHeader={eligeCentro && <div className="glass-card catalog-filtros">
   <label className="catalog-busqueda-campo">Stock de<select className="form-select" value={centro} onChange={e => { setCentro(Number(e.target.value)); setQrtNotice(''); }}>
    <option value={0}>Todos los centros</option>{centros.map(c => <option key={c.idCentro} value={c.idCentro}>{c.nombre}</option>)}</select></label>
  </div>}
  columns={COLUMNAS}
  removalMode="deactivate" remove={accesoriosService.deactivate} canEdit={a => a.activo} showActiveField={false}
  deactivationHint="Se conservarán las cantidades, asociaciones e historial. Esta baja afecta al catálogo, no a las unidades del stock. No se podrá editar ni reactivar el accesorio."
  formReady={ready && tipos.length > 0} formLoadError={error}
  formHint="Al crear un accesorio, las cantidades comienzan en cero. Después cargalas con «Ingresar unidades»."
  id={a => a.idAccesorio} label={a => [a.tipoDescripcion, a.marca, a.modelo].filter(Boolean).join(' · ') || 'Accesorio'}
  fields={[{ name: 'tipo', label: 'Tipo', type: 'select', required: true, options: [...options, ...inactive] }, { name: 'marca', label: 'Marca', maxLength: 50 }, { name: 'modelo', label: 'Modelo', maxLength: 50 }, { name: 'detalle', label: 'Detalle', type: 'textarea' }]}
  values={a => ({ tipo: a ? String(a.tipo) : '', marca: a?.marca || '', modelo: a?.modelo || '', detalle: a?.detalle || '' })}
  searchText={a => [a.tipoDescripcion, a.marca, a.modelo, a.detalle].join(' ')}
  filters={[{ name: 'tipo', label: 'Tipo de accesorio', options: [...options, ...inactive], value: a => String(a.tipo) }]}
  details={a => <><p style={{ whiteSpace: 'pre-wrap' }}>{a.detalle || 'Sin detalle'}</p><dl><dt>Total</dt><dd>{a.cantidadTotal}</dd><dt>Operativa</dt><dd>{a.cantidadOperativa}</dd><dt>Disponible</dt><dd>{a.cantidadDisponible}</dd><dt>QRT</dt><dd>{a.cantidadQrt}</dd><dt>Sumariado</dt><dd>{a.cantidadSumariado}</dd><dt>Baja</dt><dd>{a.cantidadBaja}</dd></dl></>}
  extraActions={a => {
   const operaciones = operacionesPosibles(a);
   if (!hasRole(OPERAN)) return null;
   const historial = <Link className="btn btn-secondary" to={'/accesorios/historial?idAccesorio=' + a.idAccesorio}>Historial</Link>;
   if (!operaciones.length && a.cantidadQrt <= 0) return historial;
   if (eligeCentro && !centro) return <>{historial}<p>Para mover stock o resolver QRT, elegí un centro en «Stock de».</p></>;
   return <>
    {operaciones.map(operacion => <button key={operacion} className="btn btn-secondary" onClick={() => { setQrtNotice(''); setStock({ operacion, accesorio: a }); }}>{TITULOS[operacion]}</button>)}
    {otros.length > 0 && a.activo && a.cantidadDisponible > 0 && <button className="btn btn-secondary" onClick={() => { setQrtNotice(''); setEnvio(a); }}>Enviar a otro centro</button>}
    {a.cantidadQrt > 0 && <button className="btn btn-secondary" onClick={() => { setQrtTarget(a); setQrtCantidad('1'); setQrtDocumento(''); setQrtDestino('disponible'); setQrtError(''); setQrtNotice(''); }}>Resolver QRT</button>}
    {historial}
   </>;
  }}
  save={async (values, target) => {
   const data = { tipo: Number(values.tipo), marca: values.marca, modelo: values.modelo, detalle: values.detalle };
   if (target && !target.activo) throw new Error('No se puede editar un accesorio dado de baja.');
   if (!tipos.some(t => t.idTipoAccesorio === data.tipo)) throw new Error('Seleccioná un tipo activo.');
   if (target) await accesoriosService.update(target.idAccesorio, data);
   else return accesoriosService.create(data);
  }}
 />
 {stock && <StockAccesorioDialog {...stock} idCentro={centro || undefined} idCentroStock={origen?.idCentro} nombreCentro={nombreCentro} onClose={() => setStock(null)}
  onRegistrado={mensaje => { setStock(null); setQrtNotice(mensaje); setReloadKey(value => value + 1); }} />}
 {envio && origen && <TransferirAccesorioDialog accesorio={envio} origen={origen} destinos={otros} onClose={() => setEnvio(null)} />}
 <dialog ref={qrtDialog} className="catalog-dialog" aria-labelledby="qrt-title" onClose={() => setQrtTarget(null)}>
 {qrtTarget && <>
  <h2 id="qrt-title">Resolver QRT · {qrtTarget.tipoDescripcion} {qrtTarget.marca} {qrtTarget.modelo}</h2>
  <p>QRT en {nombreCentro ?? 'el centro'}: {qrtTarget.cantidadQrt}. La reparación vuelve al stock disponible; la baja queda registrada como definitiva.</p>
  {qrtError && <p role="alert" className="alert alert-error">{qrtError}</p>}
  <form onSubmit={e => void resolverQrt(e)} className="catalog-form">
   <label>Resultado<select className="form-select" value={qrtDestino} onChange={e => setQrtDestino(e.target.value as 'disponible' | 'baja')}><option value="disponible">Reparado · disponible</option><option value="baja">Baja definitiva</option></select></label>
   <label>Cantidad<input className="form-input" type="number" min="1" max={qrtTarget.cantidadQrt} step="1" required value={qrtCantidad} onChange={e => setQrtCantidad(e.target.value)} /></label>
   <DocumentoSelector value={qrtDocumento} onChange={setQrtDocumento} disabled={qrtBusy} required permiteCargar />
   <div className="catalog-actions"><button className="btn btn-primary" disabled={qrtBusy}>Registrar</button><button type="button" className="btn btn-secondary" disabled={qrtBusy} onClick={() => setQrtTarget(null)}>Cancelar</button></div>
  </form>
 </>}
 </dialog>
 </>;
}

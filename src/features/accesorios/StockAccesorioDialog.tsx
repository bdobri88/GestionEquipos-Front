import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { SearchSelect } from '../../components/common/SearchSelect';
import { parseApiError } from '../../services/errorHandler';
import { DocumentoSelector } from '../documentos/DocumentoSelector';
import { dependenciasService } from '../dependencias/services/dependenciasService';
import { opcionesDependencia } from '../dependencias/opcionesDependencia';
import { AvisoOtroCentro } from '../dependencias/AvisoOtroCentro';
import { otroCentro } from '../dependencias/jurisdiccion';
import type { IDependencia } from '../../types/dependencia.types';
import { accesoriosService } from './accesoriosService';
import type { Accesorio, DependenciaAccesorio } from './accesoriosService';
import { TITULOS, disponibleFinal, maximo, revisar } from './stockAccesorio';
import type { OperacionStock } from './stockAccesorio';
import './StockAccesorioDialog.css';

interface Props {
  operacion: OperacionStock;
  accesorio: Accesorio;
  /** Centro elegido por quien ve todos; sin indicar, lo decide la API. */
  idCentro?: number;
  /** Centro del que sale el stock, para avisar si se entrega a una dependencia de otro. */
  idCentroStock?: number;
  nombreCentro?: string;
  onClose: () => void;
  onRegistrado: (mensaje: string) => void;
}

/** Ingreso, entrega o devolución de un accesorio. Se monta abierto; cada apertura empieza de cero. */
export function StockAccesorioDialog({ operacion, accesorio, idCentro, idCentroStock, nombreCentro = 'el centro de despacho', onClose, onRegistrado }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const lock = useRef(false);
  const [cantidad, setCantidad] = useState('1');
  const [documento, setDocumento] = useState('');
  const [dependencia, setDependencia] = useState('');
  const [confirmadoPara, setConfirmadoPara] = useState('');
  const [temporal, setTemporal] = useState(false);
  const [destinos, setDestinos] = useState<IDependencia[]>([]);
  const [tenedoras, setTenedoras] = useState<DependenciaAccesorio[]>([]);
  const [loading, setLoading] = useState(operacion !== 'ingresar');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { if (!dialog.current?.open) dialog.current?.showModal(); }, []);
  useEffect(() => {
    if (operacion === 'ingresar') return;
    let vigente = true;
    const carga = operacion === 'asignar'
      ? dependenciasService.getDependencias().then(lista => { if (vigente) setDestinos(lista.filter(d => d.activo !== false && !d.esCentroDespacho)); })
      : accesoriosService.dependencias(accesorio.idAccesorio, idCentro).then(lista => { if (vigente) setTenedoras(lista); });
    carga.catch(err => { if (vigente) setError('No se pudieron cargar las dependencias: ' + parseApiError(err).message); })
      .finally(() => { if (vigente) setLoading(false); });
    return () => { vigente = false; };
  }, [operacion, accesorio.idAccesorio, idCentro]);

  const tiene = tenedoras.find(d => String(d.idDependencia) === dependencia);
  const destino = operacion === 'asignar' ? destinos.find(d => String(d.idDependencia) === dependencia) : undefined;
  const ajeno = otroCentro(destino, [idCentroStock]);
  const tope = maximo(operacion, accesorio, tiene);
  const numero = Number(cantidad);
  const cantidadValida = Number.isSafeInteger(numero) && numero > 0 && (tope === undefined || numero <= tope);

  async function registrar(event: FormEvent) {
    event.preventDefault();
    if (lock.current) return;
    const falta = revisar(operacion, accesorio, { cantidad, documento, dependencia }, tiene);
    if (falta) { setError(falta); return; }
    if (ajeno && confirmadoPara !== dependencia) { setError('Marcá «Entregar igual» para confirmar la entrega, o elegí otra dependencia.'); return; }
    lock.current = true; setBusy(true); setError('');
    const id = accesorio.idAccesorio; const idDocumento = Number(documento);
    try {
      if (operacion === 'ingresar') await accesoriosService.ingresar(id, numero, idDocumento, idCentro);
      else if (operacion === 'asignar') await accesoriosService.asignar(id, Number(dependencia), numero, idDocumento, temporal, idCentro, !!ajeno);
      else await accesoriosService.devolver(id, Number(dependencia), numero, idDocumento);
      onRegistrado(operacion === 'ingresar' ? 'Ingreso registrado.' : operacion === 'asignar' ? 'Entrega registrada.' : 'Devolución registrada.');
    } catch (err) {
      const { status, message } = parseApiError(err);
      // Sin respuesta no se sabe si quedó registrado, y repetirlo lo cargaría dos veces.
      setError(status === 0 || status === 408 ? 'No hubo respuesta del servidor. Puede haberse registrado igual: cerrá, actualizá y revisá las cantidades antes de repetirlo.' : message);
    } finally { lock.current = false; setBusy(false); }
  }

  return <dialog ref={dialog} className="catalog-dialog" aria-labelledby="stock-title" onClose={onClose} onCancel={e => { if (busy) e.preventDefault(); }}>
    <h2 id="stock-title">{TITULOS[operacion]} · {[accesorio.tipoDescripcion, accesorio.marca, accesorio.modelo].filter(Boolean).join(' ')}</h2>
    <p>{operacion === 'ingresar' ? `Suma unidades nuevas al stock de ${nombreCentro}.` : operacion === 'asignar' ? `Salen del stock disponible de ${nombreCentro}.` : `Vuelven al stock disponible de ${nombreCentro}. Solo las que estén en condiciones de volver a entregarse.`}</p>
    <form onSubmit={e => void registrar(e)} className="catalog-form stock-form">
      {operacion === 'asignar' && <>
        <label>Dependencia que las recibe *<SearchSelect value={dependencia} onChange={setDependencia} required disabled={loading || busy}
          placeholder={loading ? 'Cargando…' : undefined} options={opcionesDependencia(destinos)} /></label>
        {ajeno && <AvisoOtroCentro dependencia={destino!.nombre} centro={ajeno} confirmado={confirmadoPara === dependencia} disabled={busy} onChange={si => { setConfirmadoPara(si ? dependencia : ''); setError(''); }} />}
        <label>Tipo de entrega<select className="form-select" value={temporal ? '04' : '03'} disabled={busy} onChange={e => setTemporal(e.target.value === '04')}>
          <option value="03">Permanente</option><option value="04">Temporal</option></select></label>
      </>}
      {operacion === 'devolver' && <>
        <label>Dependencia que las devuelve *<SearchSelect value={dependencia} onChange={setDependencia} required disabled={loading || busy}
          placeholder={loading ? 'Cargando…' : undefined}
          options={tenedoras.map(d => ({ value: String(d.idDependencia), label: `${d.nombre} · ${d.cantidadLibre} de ${d.cantidadOperativa} para devolver` }))} /></label>
        {tiene && tiene.cantidadLibre < tiene.cantidadOperativa && <p>Tiene {tiene.cantidadOperativa - tiene.cantidadLibre} instaladas en móviles: para devolverlas, primero hay que retirarlas del móvil.</p>}
      </>}
      <label>Cantidad *<input className="form-input" type="number" min="1" max={tope || undefined} step="1" required disabled={busy} value={cantidad} onChange={e => setCantidad(e.target.value)} /></label>
      <DocumentoSelector value={documento} onChange={setDocumento} disabled={busy} required permiteCargar />
      {cantidadValida && <p role="status">Disponibles en {nombreCentro}: {accesorio.cantidadDisponible} → <strong>{disponibleFinal(operacion, accesorio, numero)}</strong></p>}
      {error && <p role="alert" className="alert alert-error">{error}</p>}
      <div className="catalog-actions">
        <button className="btn btn-primary" disabled={busy || loading}>{busy ? 'Registrando…' : 'Registrar'}</button>
        <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => dialog.current?.close()}>Cancelar</button>
      </div>
    </form>
  </dialog>;
}

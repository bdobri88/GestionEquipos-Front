import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { SearchSelect } from '../../../components/common/SearchSelect';
import { parseApiError } from '../../../services/errorHandler';
import { accesoriosService } from '../../accesorios/accesoriosService';
import type { Accesorio } from '../../accesorios/accesoriosService';
import type { ReciboAccesorio } from '../../../types/recibo.types';
import { recibosService } from '../services/recibosService';
import { nombreAccesorio } from '../reciboRules';

interface Props {
  idRecibo: number;
  idCentroOrigen: number | null;
  accesorios: ReciboAccesorio[];
  editable: boolean;
  disabled: boolean;
  /** Vuelve a leer el recibo después de cada cambio, haya salido bien o no. */
  onCambio: () => Promise<void>;
}

/** Accesorios de una transferencia entre centros. Las cantidades recién cambian cuando el destino confirma. */
export function AccesoriosTransferencia({ idRecibo, idCentroOrigen, accesorios, editable, disabled, onCambio }: Props) {
  const lock = useRef(false);
  const [catalogo, setCatalogo] = useState<Accesorio[]>([]);
  const [elegido, setElegido] = useState('');
  const [cantidad, setCantidad] = useState('1');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!editable || !idCentroOrigen) return;
    let vigente = true;
    accesoriosService.list(idCentroOrigen).then(lista => { if (vigente) setCatalogo(lista.filter(a => a.activo && a.cantidadDisponible > 0)); })
      .catch(err => { if (vigente) setError('No se pudieron cargar los accesorios: ' + parseApiError(err).message); });
    return () => { vigente = false; };
  }, [editable, idCentroOrigen]);

  const tope = catalogo.find(a => String(a.idAccesorio) === elegido)?.cantidadDisponible;
  const yaEsta = accesorios.some(a => String(a.idAccesorio) === elegido);

  async function guardar(idAccesorio: number, nueva: number) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError('');
    try { await recibosService.cambiarAccesorio(idRecibo, idAccesorio, nueva); setElegido(''); setCantidad('1'); }
    catch (err) { setError(parseApiError(err).message); }
    finally { await onCambio(); lock.current = false; setBusy(false); }
  }
  function agregar(event: FormEvent) {
    event.preventDefault();
    const nueva = Number(cantidad);
    if (!elegido) { setError('Elegí el accesorio.'); return; }
    if (!Number.isSafeInteger(nueva) || nueva <= 0 || (tope !== undefined && nueva > tope)) { setError(`Indicá una cantidad entre 1 y ${tope ?? 'lo disponible'}.`); return; }
    void guardar(Number(elegido), nueva);
  }

  return <div className="glass-card recibo-block">
    <h2>Accesorios</h2>
    {accesorios.length > 0 ? <div className="recibo-table" tabIndex={0} role="region" aria-label="Accesorios del recibo"><table>
      <thead><tr><th>Accesorio</th><th>Cantidad</th>{editable && <th>Acción</th>}</tr></thead>
      <tbody>{accesorios.map(a => <tr key={a.idAccesorio}><td>{nombreAccesorio(a)}</td><td>{a.cantidad}</td>
        {editable && <td><button className="btn btn-danger" disabled={busy || disabled} aria-label={'Quitar ' + nombreAccesorio(a)} onClick={() => void guardar(a.idAccesorio, 0)}>Quitar</button></td>}</tr>)}</tbody>
    </table></div> : <p>Esta transferencia no incluye accesorios.</p>}
    {editable && <form className="recibo-inline recibo-accesorios-alta" onSubmit={agregar}>
      <label>Accesorio<SearchSelect value={elegido} onChange={setElegido} disabled={busy || disabled || !catalogo.length}
        placeholder={catalogo.length ? undefined : 'No hay accesorios disponibles'}
        options={catalogo.map(a => ({ value: String(a.idAccesorio), label: `${nombreAccesorio({ ...a, tipo: a.tipoDescripcion })} · ${a.cantidadDisponible} disponibles` }))} /></label>
      <label className="recibo-cantidad">Cantidad<input className="form-input" type="number" min="1" max={tope} step="1" required disabled={busy || disabled} value={cantidad} onChange={e => setCantidad(e.target.value)} /></label>
      <button className="btn btn-secondary" disabled={busy || disabled || !elegido}>{busy ? 'Guardando…' : yaEsta ? 'Cambiar cantidad' : 'Agregar accesorio'}</button>
    </form>}
    {error && <p role="alert" className="alert alert-error">{error}</p>}
  </div>;
}

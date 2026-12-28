import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { parseApiError } from '../../services/errorHandler';
import { recibosService } from '../recibos/services/recibosService';
import { CODIGO_TRANSFERENCIA } from '../recibos/reciboRules';
import type { Accesorio, CentroStock } from './accesoriosService';
import './StockAccesorioDialog.css';

interface Props { accesorio: Accesorio; origen: CentroStock; destinos: CentroStock[]; onClose: () => void }

/** Arma el recibo de transferencia con este accesorio y sigue en el recibo, donde se suma lo demás. */
export function TransferirAccesorioDialog({ accesorio, origen, destinos, onClose }: Props) {
  const navigate = useNavigate();
  const dialog = useRef<HTMLDialogElement>(null);
  const lock = useRef(false);
  const [destino, setDestino] = useState(destinos.length === 1 ? String(destinos[0].idCentro) : '');
  const [cantidad, setCantidad] = useState('1');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { if (!dialog.current?.open) dialog.current?.showModal(); }, []);

  async function crear(event: FormEvent) {
    event.preventDefault();
    if (lock.current) return;
    const unidades = Number(cantidad);
    if (!destino) { setError('Elegí el centro de destino.'); return; }
    if (!Number.isSafeInteger(unidades) || unidades <= 0 || unidades > accesorio.cantidadDisponible) { setError(`Indicá una cantidad entre 1 y ${accesorio.cantidadDisponible}.`); return; }
    lock.current = true; setBusy(true); setError('');
    try {
      const tipo = (await recibosService.tipos()).find(t => t.codigo === CODIGO_TRANSFERENCIA);
      if (!tipo) throw new Error('La API instalada todavía no permite transferir entre centros.');
      const id = await recibosService.create({ idTipoRecibo: tipo.idTipoRecibo, numeroExterno: null, idDependenciaOrigen: origen.idCentro, idDependenciaDestino: Number(destino),
        idEfectivoEntrega: null, equiposIds: [], accesorios: [{ idAccesorio: accesorio.idAccesorio, cantidad: unidades }] });
      navigate('/recibos/' + id);
    } catch (err) {
      const { status, message } = parseApiError(err);
      setError(status === 0 || status === 408 ? 'No hubo respuesta del servidor. Antes de repetir, fijate en Recibos si la transferencia quedó creada.' : message);
    } finally { lock.current = false; setBusy(false); }
  }

  return <dialog ref={dialog} className="catalog-dialog" aria-labelledby="transferir-title" onClose={onClose} onCancel={e => { if (busy) e.preventDefault(); }}>
    <h2 id="transferir-title">Enviar a otro centro · {[accesorio.tipoDescripcion, accesorio.marca, accesorio.modelo].filter(Boolean).join(' ')}</h2>
    <p>Se prepara un recibo de transferencia desde {origen.nombre}. Las unidades siguen siendo de este centro hasta que el otro confirme que las recibió.</p>
    <form className="catalog-form stock-form" onSubmit={e => void crear(e)}>
      <label>Centro de destino *<select className="form-select" required value={destino} disabled={busy} onChange={e => setDestino(e.target.value)}>
        <option value="">Seleccionar…</option>{destinos.map(c => <option key={c.idCentro} value={c.idCentro}>{c.nombre}</option>)}</select></label>
      <label>Cantidad * (hay {accesorio.cantidadDisponible} disponibles)<input className="form-input" type="number" min="1" max={accesorio.cantidadDisponible} step="1" required disabled={busy} value={cantidad} onChange={e => setCantidad(e.target.value)} /></label>
      <p>En el paso siguiente podés sumar otros accesorios y equipos, e indicar quién entrega.</p>
      {error && <p role="alert" className="alert alert-error">{error}</p>}
      <div className="catalog-actions"><button className="btn btn-primary" disabled={busy}>{busy ? 'Preparando…' : 'Preparar recibo'}</button>
        <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => dialog.current?.close()}>Cancelar</button></div>
    </form>
  </dialog>;
}

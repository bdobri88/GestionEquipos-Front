import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { parseApiError } from '../../../services/errorHandler';
import type { ReciboDetalle } from '../../../types/recibo.types';
import { claseAsset, numeroAssetValido, textoAsset } from '../reciboRules';
import { recibosService } from '../services/recibosService';

/** Estado de la carga en Asset de un recibo completado y el formulario para registrar sus números. */
export function AssetRecibo({ recibo, editable, disabled, onSaved }: { recibo: ReciboDetalle; editable: boolean; disabled: boolean; onSaved: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [abierto, setAbierto] = useState(false);
  const [separados, setSeparados] = useState(false);
  const [unico, setUnico] = useState('');
  const [numeros, setNumeros] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { equipos } = recibo;
  const cargados = equipos.filter(e => e.numeroAsset != null).length;

  function abrir() {
    const actuales = equipos.map(e => e.numeroAsset?.toString() ?? '');
    const iguales = new Set(actuales).size === 1;
    setUnico(iguales ? actuales[0] : '');
    setNumeros(Object.fromEntries(equipos.map((e, i) => [e.idEquipo, actuales[i]])));
    setSeparados(!iguales); setError(''); setAbierto(true);
    dialog.current?.showModal();
  }
  const nuevo = (idEquipo: number) => (separados ? numeros[idEquipo] ?? '' : unico).trim();
  const cambios = abierto ? equipos.filter(e => nuevo(e.idEquipo) !== (e.numeroAsset?.toString() ?? '')) : [];
  const quitados = cambios.filter(e => !nuevo(e.idEquipo)).length;

  async function guardar(event: FormEvent) {
    event.preventDefault();
    if (busy || !cambios.length) return;
    if (cambios.some(e => nuevo(e.idEquipo) && !numeroAssetValido(nuevo(e.idEquipo)))) {
      setError('El número de Asset lleva solo dígitos y debe ser mayor a 0.');
      return;
    }
    setBusy(true); setError('');
    try {
      await recibosService.cargarAsset(recibo.idRecibo, cambios.map(e => ({ idEquipo: e.idEquipo, numeroAsset: nuevo(e.idEquipo) ? Number(nuevo(e.idEquipo)) : null })));
      dialog.current?.close();
      onSaved();
    } catch (err) { setError(parseApiError(err).message); }
    finally { setBusy(false); }
  }

  return <div className="glass-card recibo-block recibo-asset">
    <p>Asset: <span className={claseAsset(cargados, equipos.length)}>{textoAsset(cargados, equipos.length)}</span></p>
    {!editable ? null : recibo.puedeCargarAsset === false ? <p>Lo carga el centro que ahora tiene los equipos.</p>
      : <button className="btn btn-primary" disabled={disabled} onClick={abrir}>{cargados === equipos.length ? 'Corregir Asset' : 'Cargar Asset'}</button>}
    <dialog ref={dialog} className="catalog-dialog" aria-labelledby="asset-title" onCancel={e => { if (busy) e.preventDefault(); }} onClose={() => setAbierto(false)}>
      <form className="recibo-fields" onSubmit={guardar}>
        <h2 id="asset-title">Número de Asset del recibo N.º {recibo.numeroRecibo}</h2>
        {equipos.length > 1 && <label className="recibo-asset-opcion"><input type="checkbox" checked={separados} disabled={busy} onChange={e => { setSeparados(e.target.checked); setError(''); }} /> Cada equipo tiene su propio número</label>}
        {separados
          ? equipos.map(e => <label key={e.idEquipo}>{e.serie || 'Equipo ' + e.idEquipo}<input className="form-input" inputMode="numeric" autoComplete="off" maxLength={16} value={numeros[e.idEquipo] ?? ''} disabled={busy} onChange={ev => setNumeros({ ...numeros, [e.idEquipo]: ev.target.value })} /></label>)
          : <label>{equipos.length > 1 ? `Número para los ${equipos.length} equipos` : 'Número de Asset'}<input className="form-input" inputMode="numeric" autoComplete="off" maxLength={16} value={unico} disabled={busy} onChange={e => setUnico(e.target.value)} /></label>}
        {quitados > 0 && <p role="status">{quitados === 1 ? 'Un equipo va a quedar' : `${quitados} equipos van a quedar`} sin número, como pendiente.</p>}
        {error && <p className="alert alert-error" role="alert">{error}</p>}
        <div className="catalog-actions"><button type="button" className="btn btn-secondary" disabled={busy} onClick={() => dialog.current?.close()}>Cancelar</button><button className="btn btn-primary" disabled={busy || !cambios.length}>{busy ? 'Guardando…' : 'Guardar'}</button></div>
      </form>
    </dialog>
  </div>;
}

import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { SearchSelect } from '../../../components/common/SearchSelect';
import { parseApiError } from '../../../services/errorHandler';
import type { IModeloMovil } from '../../../types/modeloMovil.types';
import { modelosMovilService } from '../../modelosMovil/services/modelosMovilService';
import { movilesService } from '../../moviles/services/movilesService';

interface Props { ro: number; idDependencia: number; dependencia: string; disabled: boolean; onCreado: () => Promise<void>; onCancelar: () => void }

/** Alta de un móvil sin salir del recibo. Va dentro de otro formulario: por eso no usa submit. */
export function CrearMovilRecibo({ ro, idDependencia, dependencia, disabled, onCreado, onCancelar }: Props) {
  const lock = useRef(false);
  const [modelos, setModelos] = useState<IModeloMovil[]>([]);
  const [modelo, setModelo] = useState('');
  const [dominio, setDominio] = useState('');
  const [ploteado, setPloteado] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let vigente = true;
    modelosMovilService.list().then(lista => { if (vigente) setModelos(lista.filter(m => m.activo)); })
      .catch(err => { if (vigente) setError('No se pudieron cargar los modelos: ' + parseApiError(err).message); });
    return () => { vigente = false; };
  }, []);

  async function crear() {
    if (lock.current || disabled) return;
    lock.current = true; setBusy(true); setError('');
    try {
      await movilesService.create({ ro, ni: null, numeroPloteado: ploteado.trim() || null, dominio: dominio.trim() || null, idModelo: modelo ? Number(modelo) : null, idDependencia, estado: 'OPERATIVO' });
      await onCreado();
    } catch (err) { setError(parseApiError(err).message); }
    finally { lock.current = false; setBusy(false); }
  }
  const alPresionar = (e: KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); void crear(); } };

  return <fieldset className="recibo-entrega-equipo" disabled={busy || disabled}>
    <legend>Móvil nuevo · RO {ro}</legend>
    <label>Marca y modelo<SearchSelect value={modelo} onChange={setModelo} disabled={busy || disabled} emptyLabel="Sin indicar"
      options={modelos.map(m => ({ value: String(m.idModeloMovil), label: `${m.marca} ${m.modelo}` }))} /></label>
    <label>Dominio<input className="form-input" autoComplete="off" maxLength={20} value={dominio} onKeyDown={alPresionar} onChange={e => setDominio(e.target.value)} /></label>
    <label>Número ploteado<input className="form-input" autoComplete="off" maxLength={30} value={ploteado} onKeyDown={alPresionar} onChange={e => setPloteado(e.target.value)} /></label>
    <p>Se registra en {dependencia}, aunque después canceles los cambios del recibo. Solo el RO es necesario.</p>
    {error && <p className="alert alert-error" role="alert">{error}</p>}
    <div className="catalog-actions"><button type="button" className="btn btn-secondary" onClick={onCancelar}>No crear</button><button type="button" className="btn btn-primary" onClick={() => void crear()}>{busy ? 'Creando…' : 'Crear móvil'}</button></div>
  </fieldset>;
}

import { useId, useRef, useState, useEffect } from 'react';
import type { IEfectivo } from '../../../types/efectivo.types';
import { efectivosService } from '../services/efectivosService';
import { parseApiError } from '../../../services/errorHandler';

interface Props { label: string; value: IEfectivo | null; onChange: (value: IEfectivo | null) => void; disabled?: boolean }
export function EfectivoPorLegajo({ label, value, onChange, disabled = false }: Props) {
  const id = useId();
  const [legajo, setLegajo] = useState('');
  const [results, setResults] = useState<IEfectivo[]>([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const version = useRef(0);
  useEffect(() => () => { version.current++; }, []);
  async function search() {
    if (disabled || busy) return;
    const number = Number(legajo);
    if (!/^\d+$/.test(legajo.trim()) || !Number.isSafeInteger(number) || number <= 0) { setMessage('Ingresá un legajo válido.'); return; }
    const current = ++version.current;
    setBusy(true); setMessage(''); setResults([]);
    try {
      // El endpoint actual no filtra: limitar los resultados mostrados al legajo exacto.
      const items = (await efectivosService.getEfectivos()).filter(e => e.legajo === number && e.activo);
      if (current !== version.current) return;
      setResults(items);
      if (!items.length) setMessage('No hay un efectivo activo con ese legajo.');
    } catch (err) { if (current === version.current) setMessage(parseApiError(err).message); }
    finally { if (current === version.current) setBusy(false); }
  }
  return <div className="recibo-fields">
    <label htmlFor={id}>{label}</label>
    {value ? <div role="status"><strong>{value.jerarquia} {value.apellido}, {value.nombres}</strong><p>Legajo {value.legajo} · {value.dependenciaNombre || 'Dependencia sin información'}</p><button type="button" className="btn btn-secondary" disabled={disabled} onClick={() => { onChange(null); setResults([]); setMessage(''); }}>Cambiar / quitar</button></div> : <>
      <div className="recibo-inline"><input id={id} aria-label={label + ': legajo'} className="form-input" inputMode="numeric" placeholder="Ingresá el legajo" value={legajo} disabled={disabled} onChange={e => { version.current++; setBusy(false); setLegajo(e.target.value); setResults([]); setMessage(''); }} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); void search(); } }} /><button type="button" className="btn btn-secondary" disabled={disabled || busy || !legajo.trim()} onClick={() => void search()}>{busy ? 'Buscando…' : 'Buscar legajo'}</button></div>
      {results.map(item => <div key={item.idEfectivo}><p>{item.jerarquia} {item.apellido}, {item.nombres} · Legajo {item.legajo} · {item.dependenciaNombre || 'Dependencia sin información'}</p><button type="button" className="btn btn-secondary" disabled={disabled} onClick={() => onChange(item)}>Seleccionar efectivo</button></div>)}
    </>}
    {message && <p role="status">{message}</p>}
  </div>;
}

import { useEffect, useRef, useState } from 'react';
import { parseApiError } from '../../services/errorHandler';
import { documentosService } from './documentosService';
import type { DocumentoOpcion } from './documentosService';
import './DocumentoSelector.css';

function etiqueta(documento: DocumentoOpcion) {
  const nombre = documento.numeroSistema != null
    ? `Recibo ${documento.numeroSistema}${documento.numeroExterno ? ` (${documento.numeroExterno})` : ''}`
    : documento.titulo?.trim() || 'Documento sin título';
  const trayecto = [documento.dependenciaOrigen, documento.dependenciaDestino].filter(Boolean).join(' → ');
  const fecha = documento.fecha ? new Date(documento.fecha).toLocaleDateString('es-AR') : '';
  return [nombre, trayecto, fecha, `doc. #${documento.idDocumento}`].filter(Boolean).join(' · ');
}

interface Props {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  required?: boolean;
  label?: string;
}

export function DocumentoSelector({ value, onChange, disabled, required, label = 'Documento de respaldo' }: Props) {
  const [texto, setTexto] = useState('');
  const [opciones, setOpciones] = useState<DocumentoOpcion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const version = useRef(0);

  async function buscar(consulta: string) {
    const actual = ++version.current;
    setLoading(true); setError('');
    try {
      const resultados = await documentosService.buscar(consulta.trim());
      if (actual === version.current) { setOpciones(resultados); onChange(''); }
    } catch (e) { if (actual === version.current) setError(parseApiError(e).message); }
    finally { if (actual === version.current) setLoading(false); }
  }

  useEffect(() => {
    const counter = version;
    const actual = ++counter.current;
    void documentosService.buscar('').then(resultados => {
      if (actual === counter.current) setOpciones(resultados);
    }).catch(e => {
      if (actual === counter.current) setError(parseApiError(e).message);
    });
    return () => { counter.current++; };
  }, []);

  return <div className="documento-selector">
    <label>Buscar documento o recibo
      <input type="search" value={texto} maxLength={100} disabled={disabled || loading}
        placeholder="Título, número o dependencia" onChange={e => setTexto(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); void buscar(texto); } }} />
    </label>
    <button type="button" className="btn btn-secondary" disabled={disabled || loading} onClick={() => void buscar(texto)}>{loading ? 'Buscando…' : 'Buscar'}</button>
    <label>{label}
      <select value={value} disabled={disabled || loading} required={required} onChange={e => onChange(e.target.value)}>
        <option value="">Seleccionar documento</option>
        {opciones.map(d => <option key={d.idDocumento} value={d.idDocumento}>{etiqueta(d)}</option>)}
      </select>
    </label>
    {!loading && !opciones.length && !error && <span>No se encontraron documentos activos.</span>}
    {error && <span role="alert" className="alert alert-error">{error}</span>}
  </div>;
}

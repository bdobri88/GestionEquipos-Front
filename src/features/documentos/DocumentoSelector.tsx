import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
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
  /** Ofrece cargar un remito u otro respaldo que todavía no está en el sistema. */
  permiteCargar?: boolean;
}

export function DocumentoSelector({ value, onChange, disabled, required, label = 'Documento de respaldo', permiteCargar }: Props) {
  const [texto, setTexto] = useState('');
  const [opciones, setOpciones] = useState<DocumentoOpcion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const version = useRef(0);
  const [cargando, setCargando] = useState(false); // formulario de documento nuevo abierto
  const [titulo, setTitulo] = useState('');
  const [fecha, setFecha] = useState('');
  const [guardando, setGuardando] = useState(false);
  const lock = useRef(false);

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

  async function cargar() {
    if (lock.current) return;
    if (!titulo.trim()) { setError('Indicá el título o número del documento.'); return; }
    lock.current = true; setGuardando(true); setError('');
    const actual = ++version.current; // descarta una búsqueda en curso
    setLoading(false);
    try {
      const idDocumento = await documentosService.crear(titulo, fecha);
      if (actual !== version.current) return;
      setOpciones(prev => [{ idDocumento, titulo: titulo.trim(), fecha: fecha ? `${fecha}T12:00:00Z` : new Date().toISOString(),
        numeroSistema: null, numeroExterno: null, dependenciaOrigen: null, dependenciaDestino: null }, ...prev]);
      onChange(String(idDocumento));
      setCargando(false); setTitulo(''); setFecha('');
    } catch (e) {
      const { status, message } = parseApiError(e);
      if (actual === version.current) setError(status === 404 || status === 405 ? 'La API instalada todavía no permite cargar documentos.' : message);
    } finally { lock.current = false; setGuardando(false); }
  }
  // Va dentro de otro formulario: Enter carga el documento, no registra la operación.
  const alPresionar = (e: KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); void cargar(); } };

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
    {permiteCargar && !cargando && <button type="button" className="btn btn-secondary" disabled={disabled} onClick={() => { setError(''); setCargando(true); }}>Cargar un documento nuevo</button>}
    {permiteCargar && cargando && <fieldset className="documento-nuevo" disabled={disabled || guardando}>
      <legend>Documento nuevo</legend>
      <label>Título o número *<input value={titulo} maxLength={150} placeholder="Ej.: Remito 0001-00001234" autoFocus onKeyDown={alPresionar} onChange={e => setTitulo(e.target.value)} /></label>
      <label>Fecha del documento<input type="date" value={fecha} onKeyDown={alPresionar} onChange={e => setFecha(e.target.value)} /></label>
      <button type="button" className="btn btn-secondary" onClick={() => void cargar()}>{guardando ? 'Guardando…' : 'Guardar documento'}</button>
      <button type="button" className="btn btn-secondary" onClick={() => { setCargando(false); setError(''); }}>Cancelar documento</button>
    </fieldset>}
    {!loading && !opciones.length && !error && <span>No se encontraron documentos activos.</span>}
    {error && <span role="alert" className="alert alert-error">{error}</span>}
  </div>;
}

import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../../context/AuthContext';
import { INSTALAN } from '../../permisos';
import { parseApiError } from '../../services/errorHandler';
import { documentosTecnicosService, MAXIMO_MB, nombreTipo, problemaArchivo, textoTamano, TIPOS } from './documentosTecnicosService';
import type { DocumentoTecnico, TipoDocumentoTecnico } from './documentosTecnicosService';
import '../../components/common/CatalogPage.css';
import '../recibos/components/Recibos.css';

const fecha = (valor: string) => new Date(valor).toLocaleDateString('es-AR');

/** Fichas técnicas y procedimientos en PDF. Son del modelo: sirven para todos sus equipos. */
export function DocumentosTecnicosButton({ idModelo, modelo, admiteCarga = true }: { idModelo: number; modelo: string; admiteCarga?: boolean }) {
  const { hasRole } = useAuth();
  const dialog = useRef<HTMLDialogElement>(null);
  const version = useRef(0);
  const lock = useRef(false);
  const [items, setItems] = useState<DocumentoTecnico[] | null>(null);
  const [error, setError] = useState('');
  const [accionError, setAccionError] = useState('');
  const [aviso, setAviso] = useState('');
  const [busy, setBusy] = useState('');
  const [cargando, setCargando] = useState(false);
  const [tipo, setTipo] = useState<TipoDocumentoTecnico>('FICHA_TECNICA');
  const [titulo, setTitulo] = useState('');
  const [archivo, setArchivo] = useState<File | null>(null);
  const [quitando, setQuitando] = useState<number | null>(null);
  const puedeCargar = admiteCarga && hasRole(INSTALAN);

  function cargarLista() {
    const pedido = ++version.current;
    setItems(null); setError('');
    documentosTecnicosService.list(idModelo).then(lista => { if (pedido === version.current) setItems(lista); })
      .catch(err => {
        if (pedido !== version.current) return;
        const { status, message } = parseApiError(err);
        setError(status === 404 && !message.includes('modelo') ? 'La API instalada todavía no tiene la documentación técnica.' : message);
      });
  }
  function limpiarCarga() { setCargando(false); setTipo('FICHA_TECNICA'); setTitulo(''); setArchivo(null); }
  function abrir() { limpiarCarga(); setAviso(''); setAccionError(''); setQuitando(null); dialog.current?.showModal(); cargarLista(); }
  async function ejecutar(texto: string, accion: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true; setBusy(texto); setAccionError(''); setAviso('');
    try { await accion(); }
    catch (err) { setAccionError(parseApiError(err).message); }
    finally { lock.current = false; setBusy(''); }
  }
  function enviar(event: FormEvent) {
    event.preventDefault();
    const problema = problemaArchivo(archivo) ?? (titulo.trim() ? null : 'Indicá el título.');
    if (problema || !archivo) { setAccionError(problema ?? ''); return; }
    void ejecutar('Cargando el archivo…', async () => {
      await documentosTecnicosService.cargar(idModelo, tipo, titulo.trim(), archivo);
      setAviso('Documento cargado.'); limpiarCarga(); cargarLista();
    });
  }
  function descargar(d: DocumentoTecnico) {
    void ejecutar('Descargando…', async () => {
      const url = URL.createObjectURL(await documentosTecnicosService.archivo(d.idDocumentoTecnico));
      const enlace = document.createElement('a');
      enlace.href = url; enlace.download = d.nombreArchivo; enlace.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    });
  }
  function ver(d: DocumentoTecnico) {
    // La pestaña se abre con el clic: si se abre al terminar la descarga, el navegador la bloquea.
    const pestana = window.open('', '_blank');
    if (!pestana) { descargar(d); return; }
    pestana.document.title = d.titulo;
    void ejecutar('Abriendo…', async () => {
      try {
        const url = URL.createObjectURL(await documentosTecnicosService.archivo(d.idDocumentoTecnico));
        pestana.location.replace(url);
        window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      } catch (err) { pestana.close(); throw err; }
    });
  }

  return <>
    <button type="button" className="btn btn-secondary" onClick={abrir}>Documentación técnica</button>
    {createPortal(<dialog ref={dialog} className="catalog-dialog" aria-label={'Documentación técnica de ' + modelo} onCancel={e => { if (busy) e.preventDefault(); }} onClose={() => { version.current++; }}>
      <h2>Documentación técnica · {modelo}</h2>
      <p>Sirve para todos los equipos de este modelo.</p>
      {aviso && <p role="status">{aviso}</p>}
      {error ? <p role="alert" className="alert alert-error">{error} <button type="button" className="btn btn-secondary" onClick={cargarLista}>Reintentar</button></p>
        : !items ? <p role="status">Cargando…</p>
        : !items.length ? <p>Todavía no tiene fichas técnicas ni procedimientos.</p>
        : <ul className="documentos-tecnicos">{items.map(d => <li key={d.idDocumentoTecnico}>
          <div><strong>{d.titulo}</strong> <span className="badge badge-neutro">{nombreTipo(d.tipo)}</span>
            <br /><small>{textoTamano(d.tamano)} · {fecha(d.fechaCreacion)}{d.cargadoPor && ` · ${d.cargadoPor}`}</small></div>
          <div className="documentos-tecnicos-acciones">
            {quitando === d.idDocumentoTecnico ? <><span>¿Quitarlo?</span>
              <button type="button" className="btn btn-danger btn-sm" disabled={!!busy} onClick={() => void ejecutar('Quitando…', async () => {
                await documentosTecnicosService.quitar(d.idDocumentoTecnico); setQuitando(null); setAviso('Documento quitado.'); cargarLista(); })}>Quitar</button>
              <button type="button" className="btn btn-secondary btn-sm" disabled={!!busy} onClick={() => setQuitando(null)}>Cancelar</button></>
              : <><button type="button" className="btn btn-primary btn-sm" disabled={!!busy} aria-label={'Ver ' + d.titulo} onClick={() => ver(d)}>Ver</button>
                <button type="button" className="btn btn-secondary btn-sm" disabled={!!busy} aria-label={'Descargar ' + d.titulo} onClick={() => descargar(d)}>Descargar</button>
                {d.puedeQuitar && <button type="button" className="catalog-accion-texto catalog-accion-peligro" disabled={!!busy} aria-label={'Quitar ' + d.titulo} onClick={() => setQuitando(d.idDocumentoTecnico)}>Quitar</button>}</>}
          </div></li>)}</ul>}
      {cargando && <form className="recibo-fields" onSubmit={enviar}>
        <label>Archivo PDF *<input className="form-input" type="file" accept="application/pdf,.pdf" required disabled={!!busy} onChange={e => {
          const elegido = e.target.files?.[0] ?? null;
          setArchivo(elegido); setAccionError(elegido ? problemaArchivo(elegido) ?? '' : '');
          if (elegido && !titulo.trim()) setTitulo(elegido.name.replace(/\.pdf$/i, '').slice(0, 150));
        }} /><small>Hasta {MAXIMO_MB} MB.</small></label>
        <label>Tipo *<select className="form-select" value={tipo} disabled={!!busy} onChange={e => setTipo(e.target.value as TipoDocumentoTecnico)}>{TIPOS.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}</select></label>
        <label>Título *<input className="form-input" maxLength={150} required value={titulo} disabled={!!busy} onChange={e => setTitulo(e.target.value)} /></label>
        <div className="catalog-actions"><button className="btn btn-primary" disabled={!!busy}>Cargar documento</button>
          <button type="button" className="btn btn-secondary" disabled={!!busy} onClick={() => { limpiarCarga(); setAccionError(''); }}>Cancelar</button></div>
      </form>}
      {busy && <p role="status">{busy}</p>}
      {accionError && <p role="alert" className="alert alert-error">{accionError}</p>}
      <div className="catalog-actions">
        {puedeCargar && !cargando && items && <button type="button" className="btn btn-primary" disabled={!!busy} onClick={() => { setCargando(true); setAviso(''); setAccionError(''); }}>Agregar PDF</button>}
        <button type="button" className="btn btn-secondary" disabled={!!busy} onClick={() => dialog.current?.close()}>Cerrar</button></div>
    </dialog>, document.body)}
  </>;
}

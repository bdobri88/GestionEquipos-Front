import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { guardarArchivo } from '../../services/archivos';
import { parseApiError } from '../../services/errorHandler';
import { centrosService } from '../centros/centrosService';
import { cargaExcelService, conCambios, conclusion, NOMBRE_PLANILLA, problemaPlanilla, recorte } from './cargaExcelService';
import type { Problema, ResultadoCarga } from './cargaExcelService';
import '../../components/common/CatalogPage.css';
import '../recibos/components/Recibos.css';
import './CargaExcelPage.css';

export function CargaExcelPage() {
  const lock = useRef(false);
  const selector = useRef<HTMLInputElement>(null);
  const conclusionRef = useRef<HTMLParagraphElement>(null);
  // null mientras se consulta.
  const [veTodos, setVeTodos] = useState<boolean | null>(null);
  const [archivo, setArchivo] = useState<File | null>(null);
  // Lo que se revisó, en memoria: se guarda eso mismo, aunque después cambien el archivo.
  const [revisado, setRevisado] = useState<File | null>(null);
  const [resultado, setResultado] = useState<ResultadoCarga | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');

  useEffect(() => {
    let vigente = true;
    centrosService.list().then(lista => { if (vigente) setVeTodos(lista.some(c => c.puedeCambiar)); })
      .catch(err => { if (vigente) setError(parseApiError(err).message); });
    return () => { vigente = false; };
  }, []);
  useEffect(() => { if (resultado) conclusionRef.current?.focus(); }, [resultado]);

  async function ejecutar(texto: string, accion: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true; setBusy(texto); setError('');
    try { await accion(); }
    catch (err) {
      const { status, message } = parseApiError(err);
      setError(status === 404 ? 'La API instalada todavía no tiene la carga desde Excel.' : message);
    }
    finally { lock.current = false; setBusy(''); }
  }
  function elegir(nuevo: File | null) { setArchivo(nuevo); setRevisado(null); setResultado(null); setError(''); }
  function revisar(event: FormEvent) {
    event.preventDefault();
    const problema = problemaPlanilla(archivo);
    if (problema || !archivo) { setError(problema ?? ''); return; }
    void ejecutar('Revisando el archivo…', async () => {
      setResultado(null); setRevisado(null);
      const contenido = await archivo.arrayBuffer().catch(() => null);
      if (!contenido) {
        // El navegador no deja leer un archivo que cambió desde que se eligió.
        if (selector.current) selector.current.value = '';
        setArchivo(null);
        setError('El archivo cambió desde que lo elegiste. Elegilo de nuevo.');
        return;
      }
      const copia = new File([contenido], archivo.name);
      setResultado(await cargaExcelService.enviar(copia, false));
      setRevisado(copia);
    });
  }
  function guardar() {
    if (!revisado) return;
    void ejecutar('Guardando… No cierres esta pantalla.', async () => {
      setResultado(await cargaExcelService.enviar(revisado, true));
      setRevisado(null); setArchivo(null);
      if (selector.current) selector.current.value = '';
    });
  }

  const puedeGuardar = !!revisado && !!resultado && !resultado.aplicada && !resultado.totalErrores && conCambios(resultado) > 0;
  const cambian = !!resultado?.hojas.some(h => h.cambian);

  return <section className="recibos-page">
    <PageHeader title="Carga desde Excel" subtitle="Centros, dependencias, móviles, equipos, accesorios e instalaciones, todo en un archivo" />
    {veTodos === false && <p>Esta carga la hace quien ve todos los centros de despacho. Completá la planilla y pasásela.</p>}
    {veTodos && <>
      <div className="glass-card recibo-block">
        <h2>1. Completá la planilla</h2>
        <p>Tiene una hoja para cada cosa y las instrucciones adentro. Podés completar sólo algunas hojas, y hacer un archivo por centro.</p>
        <button className="btn btn-secondary" disabled={!!busy} onClick={() => void ejecutar('Preparando la planilla…', async () => guardarArchivo(await cargaExcelService.planilla(), NOMBRE_PLANILLA))}>Descargar planilla</button>
      </div>
      <form className="glass-card recibo-block" onSubmit={revisar}>
        <h2>2. Revisá el archivo</h2>
        <p>Al revisarlo no se guarda nada. Lo que ya está en el sistema no se modifica ni se repite.</p>
        <div className="recibo-inline">
          <label>Archivo<input ref={selector} className="form-input" type="file" accept=".xlsx" disabled={!!busy} onChange={e => elegir(e.target.files?.[0] ?? null)} /></label>
          <button className="btn btn-primary" disabled={!!busy || !archivo}>Revisar</button>
        </div>
      </form>
    </>}
    {busy && <p role="status">{busy}</p>}
    {error && <p role="alert" className="alert alert-error">{error}</p>}
    {resultado && <div className="glass-card recibo-block carga-resultado">
      <h2>{puedeGuardar ? '3. Mirá el resultado y guardá' : 'Resultado'}</h2>
      <p ref={conclusionRef} tabIndex={-1} role="status" className={'alert ' + (resultado.totalErrores ? 'alert-error' : 'alert-info')}>{conclusion(resultado)}</p>
      <div className="recibo-table" tabIndex={0} role="region" aria-label="Resumen por hoja"><table>
        <thead><tr><th>Hoja</th><th>Filas</th><th>Nuevas</th><th>Ya estaban</th>{cambian && <th>Cambian de centro</th>}</tr></thead>
        <tbody>{resultado.hojas.filter(h => h.filas).map(h => <tr key={h.hoja}><td>{h.hoja}</td><td>{h.filas.toLocaleString('es-AR')}</td><td>{h.nuevas.toLocaleString('es-AR')}</td><td>{h.yaEstaban.toLocaleString('es-AR')}</td>{cambian && <td>{h.cambian.toLocaleString('es-AR')}</td>}</tr>)}</tbody>
      </table></div>
      <Problemas titulo="Errores" lista={resultado.errores} total={resultado.totalErrores} />
      <Problemas titulo="Avisos" ayuda="No impiden guardar, pero conviene leerlos." lista={resultado.avisos} total={resultado.totalAvisos} />
      {resultado.catalogos.length > 0 && !resultado.totalErrores && <>
        <h3>{resultado.aplicada ? 'Se agregaron a los catálogos' : 'Se agregan a los catálogos'}</h3>
        {!resultado.aplicada && <p>No estaban en el sistema. Si alguno es un error de tipeo, corregilo en el Excel antes de guardar.</p>}
        <dl>{resultado.catalogos.map(c => <div key={c.catalogo}><dt>{c.catalogo} ({c.nombres.length})</dt><dd>{c.nombres.join(' · ')}</dd></div>)}</dl>
      </>}
      {puedeGuardar && <div className="catalog-actions"><button className="btn btn-primary" disabled={!!busy} onClick={guardar}>Guardar la carga</button></div>}
    </div>}
  </section>;
}

function Problemas({ titulo, ayuda, lista, total }: { titulo: string; ayuda?: string; lista: Problema[]; total: number }) {
  if (!total) return null;
  return <>
    <h3>{titulo} ({total.toLocaleString('es-AR')})</h3>
    {ayuda && <p>{ayuda}</p>}
    <div className="recibo-table carga-problemas" tabIndex={0} role="region" aria-label={titulo}><table>
      <thead><tr><th>Hoja</th><th>Fila</th><th>Qué pasa</th></tr></thead>
      <tbody>{lista.map((p, i) => <tr key={i}><td>{p.hoja}</td><td>{p.fila ?? '—'}</td><td>{p.mensaje}</td></tr>)}</tbody>
    </table></div>
    {recorte(lista.length, total) && <p>{recorte(lista.length, total)}</p>}
  </>;
}

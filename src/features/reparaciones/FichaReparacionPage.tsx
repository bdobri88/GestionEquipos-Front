import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { Link, useParams } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { SearchSelect } from '../../components/common/SearchSelect';
import { useAuth } from '../../context/AuthContext';
import { parseApiError } from '../../services/errorHandler';
import { useOpcionesTecnico } from './useOpcionesTecnico';
import { TECNICA, RESULTADOS, nombreResultado, reparacionesService, repuestosParaEnviar } from './reparacionesService';
import type { DatosFicha, Reparacion, Resultado } from './reparacionesService';
import '../../components/common/CatalogPage.css';
import '../recibos/components/Recibos.css';
import './Reparaciones.css';
import { DocumentosTecnicosButton } from '../documentosTecnicos/DocumentosTecnicosButton';
import { OPERAN, REPARAN } from '../../permisos';

const fecha = (valor: string | null) => valor ? new Date(valor).toLocaleString('es-AR') : 'Sin fecha';
interface Formulario { fallaInformada: string; diagnostico: string; trabajoRealizado: string; idTecnico: string; repuestos: { clave: number; descripcion: string; cantidad: string }[] }
const formularioDe = (r: Reparacion): Formulario => ({
  fallaInformada: r.fallaInformada, diagnostico: r.diagnostico ?? '', trabajoRealizado: r.trabajoRealizado ?? '', idTecnico: r.idTecnico ? String(r.idTecnico) : '',
  repuestos: r.repuestos.map((x, i) => ({ clave: i, descripcion: x.descripcion, cantidad: String(x.cantidad) })),
});

export function FichaReparacionPage() {
  const id = Number(useParams().id);
  const { hasRole } = useAuth();
  const [ficha, setFicha] = useState<Reparacion | null>(null);
  const [error, setError] = useState('');
  const [recarga, setRecarga] = useState(0);
  const [form, setForm] = useState<Formulario | null>(null);
  const [aviso, setAviso] = useState('');
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [cerrando, setCerrando] = useState(false);
  const [resultado, setResultado] = useState<Resultado | ''>('');
  const lock = useRef(false);
  const clave = useRef(1000);
  const cierre = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let vigente = true;
    reparacionesService.get(id).then(r => { if (vigente) { setFicha(r); setForm(formularioDe(r)); setError(''); } })
      .catch(err => { if (vigente) setError(parseApiError(err).message); });
    return () => { vigente = false; };
  }, [id, recarga]);

  const editable = hasRole(REPARAN) && !!ficha && !ficha.fechaCierre && (!hasRole('Tecnico') || ficha.codigoIngreso === TECNICA);
  const tecnicos = useOpcionesTecnico(editable);
  // El técnico actual puede estar dado de baja: se mantiene en la lista.
  const opciones = ficha?.idTecnico && !tecnicos.opciones.some(o => o.value === String(ficha.idTecnico))
    ? [{ value: String(ficha.idTecnico), label: ficha.tecnico ?? 'Técnico actual' }, ...tecnicos.opciones] : tecnicos.opciones;
  const cambio = !!ficha && !!form && JSON.stringify(datosComparables(form)) !== JSON.stringify(datosComparables(formularioDe(ficha)));
  useEffect(() => {
    if (!cambio) return;
    const avisar = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', avisar);
    return () => window.removeEventListener('beforeunload', avisar);
  }, [cambio]);

  function poner(cambios: Partial<Formulario>) { setAviso(''); setForm(previo => previo && { ...previo, ...cambios }); }
  function datos(): DatosFicha {
    if (!form) throw new Error('La ficha no terminó de cargar.');
    if (!form.fallaInformada.trim()) throw new Error('Indicá la falla informada.');
    return { fallaInformada: form.fallaInformada, diagnostico: form.diagnostico, trabajoRealizado: form.trabajoRealizado,
      idTecnico: form.idTecnico ? Number(form.idTecnico) : null, repuestos: repuestosParaEnviar(form.repuestos) };
  }
  async function ejecutar(accion: () => Promise<void>, mensaje: string) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setFormError(''); setAviso('');
    try { await accion(); cierre.current?.close(); setAviso(mensaje); setRecarga(n => n + 1); }
    catch (err) { setFormError(parseApiError(err).message); }
    finally { lock.current = false; setBusy(false); }
  }
  function pedirCierre() {
    try { datos(); setFormError(''); setAviso(''); setResultado(''); setCerrando(true); cierre.current?.showModal(); }
    catch (err) { setFormError(parseApiError(err).message); }
  }

  if (error) return <section className="recibos-page"><p role="alert" className="alert alert-error">{error} <button className="btn btn-secondary" onClick={() => { setError(''); setRecarga(n => n + 1); }}>Reintentar</button> <Link className="btn btn-secondary" to="/reparaciones">Volver</Link></p></section>;
  if (!ficha || !form) return <p role="status">Cargando ficha…</p>;

  return <section className="recibos-page">
    <PageHeader title={`Ficha de reparación ${ficha.idReparacion}`} subtitle={[ficha.serie, ficha.modelo].filter(Boolean).join(' · ')}
      actions={<><Link className="btn btn-secondary" to="/reparaciones">Volver</Link>{ficha.idModelo && <DocumentosTecnicosButton idModelo={ficha.idModelo} modelo={ficha.modelo ?? 'Modelo'} />}<button className="btn btn-secondary" disabled={cambio} title={cambio ? 'Guardá los cambios antes de imprimir' : undefined} onClick={() => window.print()}>Imprimir</button></>} />
    {aviso && <p role="status">{aviso}</p>}
    <dl className="glass-card recibo-header">
      <div><dt>Situación</dt><dd><span className={'badge ' + (ficha.resultado === 'REPARADO' ? 'badge-operativo' : ficha.resultado === 'SIN_REPARACION' ? 'badge-fueraservicio' : ficha.resultado ? 'badge-neutro' : 'badge-revision')}>{nombreResultado(ficha.resultado)}</span></dd></div>
      <div><dt>Área</dt><dd>{ficha.taller}</dd></div>
      <div><dt>Ingresó al área</dt><dd>{fecha(ficha.fechaIngreso)}</dd></div>
      {ficha.recepcion && <div><dt>Lo recibió</dt><dd>{ficha.recepcion.recibidoPor} · {fecha(ficha.recepcion.fecha)}</dd></div>}
      {ficha.fechaCierre && <div><dt>Ficha cerrada</dt><dd>{fecha(ficha.fechaCierre)}</dd></div>}
      <div><dt>Estado del equipo</dt><dd>{ficha.estadoEquipo ?? 'Sin información'}</dd></div>
      {ficha.centro && <div><dt>Centro de despacho</dt><dd>{ficha.centro}</dd></div>}
      <div><dt>Abrió la ficha</dt><dd>{ficha.registradoPor ?? '—'} · {fecha(ficha.fechaCreacion)}</dd></div>
      <div><dt>Otras fichas</dt><dd><Link to={'/reparaciones?idEquipo=' + ficha.idEquipo}>Ver las de este equipo</Link></dd></div>
    </dl>

    {editable ? <form className="glass-card recibo-block" onSubmit={e => { e.preventDefault(); void ejecutar(async () => reparacionesService.guardar(id, datos()), 'Ficha guardada.'); }}>
      <fieldset className="recibo-fields" disabled={busy}>
        <label>Falla informada *<textarea className="form-input" rows={2} maxLength={2000} required value={form.fallaInformada} onChange={e => poner({ fallaInformada: e.target.value })} /></label>
        <label>Técnico<SearchSelect value={form.idTecnico} onChange={v => poner({ idTecnico: v })} disabled={busy || tecnicos.cargando} emptyLabel="Sin asignar" placeholder={tecnicos.cargando ? 'Cargando…' : 'Sin asignar'} options={opciones} /></label>
        {tecnicos.error && <p role="alert" className="alert alert-error">{tecnicos.error}</p>}
        <label>Diagnóstico<textarea className="form-input" rows={4} maxLength={4000} value={form.diagnostico} onChange={e => poner({ diagnostico: e.target.value })} /></label>
        <label>Trabajo realizado<textarea className="form-input" rows={4} maxLength={4000} value={form.trabajoRealizado} onChange={e => poner({ trabajoRealizado: e.target.value })} /></label>
        <div className="reparaciones-repuestos" role="group" aria-label="Repuestos usados"><strong>Repuestos usados</strong>
          {form.repuestos.map((r, i) => <div className="recibo-inline" key={r.clave}>
            <label>Repuesto<input className="form-input" maxLength={200} value={r.descripcion} onChange={e => poner({ repuestos: form.repuestos.map(x => x === r ? { ...x, descripcion: e.target.value } : x) })} /></label>
            <label className="recibo-cantidad">Cantidad<input className="form-input" type="number" min={1} max={10000} step={1} value={r.cantidad} onChange={e => poner({ repuestos: form.repuestos.map(x => x === r ? { ...x, cantidad: e.target.value } : x) })} /></label>
            <button type="button" className="btn btn-secondary" aria-label={'Quitar repuesto ' + (r.descripcion || i + 1)} onClick={() => poner({ repuestos: form.repuestos.filter(x => x !== r) })}>Quitar</button></div>)}
          <div><button type="button" className="btn btn-secondary" disabled={form.repuestos.length >= 50} onClick={() => poner({ repuestos: [...form.repuestos, { clave: clave.current++, descripcion: '', cantidad: '1' }] })}>Agregar repuesto</button></div>
          <small>Es una anotación: no descuenta stock de accesorios.</small></div>
      </fieldset>
      {formError && !cerrando && <p role="alert" className="alert alert-error">{formError}</p>}
      <div className="catalog-actions"><button className="btn btn-primary" disabled={busy || !cambio}>{busy ? 'Guardando…' : 'Guardar'}</button>
        <button type="button" className="btn btn-secondary" disabled={busy} onClick={pedirCierre}>Cerrar ficha</button></div>
    </form> : <div className="glass-card recibo-block">
      <DatosCerrados ficha={ficha} />
      {formError && !cerrando && <p role="alert" className="alert alert-error">{formError}</p>}
      {hasRole(OPERAN) && ficha.fechaCierre && <div className="catalog-actions"><button className="btn btn-secondary" disabled={busy} onClick={() => void ejecutar(() => reparacionesService.reabrir(id), 'Ficha abierta de nuevo.')}>Volver a abrir</button></div>}
    </div>}

    <dialog ref={cierre} className="catalog-dialog" aria-labelledby="cerrar-ficha" onCancel={e => { if (busy) e.preventDefault(); }} onClose={() => { setCerrando(false); setFormError(''); }}>
      <form className="catalog-form" onSubmit={(e: FormEvent) => { e.preventDefault(); if (resultado) void ejecutar(async () => reparacionesService.guardar(id, datos(), resultado), 'Ficha cerrada.'); }}>
        <h2 id="cerrar-ficha">Cerrar ficha</h2>
        <fieldset className="reparaciones-resultados" disabled={busy}><legend>¿Cómo terminó?</legend>
          {RESULTADOS.map(r => <label key={r.value}><input type="radio" name="resultado" value={r.value} checked={resultado === r.value} onChange={() => setResultado(r.value)} /> <span><strong>{r.label}</strong><br />{r.ayuda}</span></label>)}</fieldset>
        <p>Cerrar la ficha no cambia el estado del equipo.</p>
        {formError && <p role="alert" className="alert alert-error">{formError}</p>}
        <div className="catalog-actions"><button type="button" className="btn btn-secondary" disabled={busy} onClick={() => cierre.current?.close()}>Cancelar</button><button className="btn btn-primary" disabled={busy || !resultado}>{busy ? 'Cerrando…' : 'Guardar y cerrar'}</button></div>
      </form>
    </dialog>
    {createPortal(<Impresion ficha={ficha} />, document.body)}
  </section>;
}

const datosComparables = (f: Formulario) => ({ ...f, repuestos: f.repuestos.map(r => [r.descripcion, r.cantidad]) });

function DatosCerrados({ ficha }: { ficha: Reparacion }) {
  return <dl className="reparaciones-datos">
    <dt>Falla informada</dt><dd>{ficha.fallaInformada}</dd>
    <dt>Técnico</dt><dd>{ficha.tecnico ?? 'Sin asignar'}</dd>
    <dt>Diagnóstico</dt><dd>{ficha.diagnostico ?? 'Sin cargar'}</dd>
    <dt>Trabajo realizado</dt><dd>{ficha.trabajoRealizado ?? 'Sin cargar'}</dd>
    <dt>Repuestos usados</dt><dd>{ficha.repuestos.length ? <ul>{ficha.repuestos.map((r, i) => <li key={i}>{r.cantidad} × {r.descripcion}</li>)}</ul> : 'Ninguno'}</dd>
  </dl>;
}

function Impresion({ ficha }: { ficha: Reparacion }) {
  return <article className="recibo-impresion">
    <header><h1>Ficha de reparación N.º {ficha.idReparacion}</h1><p>{ficha.centro} · {ficha.taller}</p></header>
    <dl>
      <div><dt>Equipo</dt><dd>{ficha.modelo} · Serie {ficha.serie ?? 'sin cargar'}</dd></div>
      <div><dt>Ingreso al área</dt><dd>{fecha(ficha.fechaIngreso)}{ficha.recepcion && ` · recibió ${ficha.recepcion.recibidoPor}`}</dd></div>
      <div><dt>Resultado</dt><dd>{nombreResultado(ficha.resultado)}{ficha.fechaCierre && ` · ${fecha(ficha.fechaCierre)}`}</dd></div>
    </dl>
    <DatosCerrados ficha={ficha} />
    <footer>Firma y aclaración del técnico: ______________________________</footer>
  </article>;
}

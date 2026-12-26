import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { SearchSelect } from '../../components/common/SearchSelect';
import { parseApiError } from '../../services/errorHandler';
import { auditoriaService } from './auditoriaService';
import type { FiltrosAuditoria, OpcionesAuditoria, PaginaAuditoria, RegistroAuditoria } from './auditoriaService';
import { OPERACIONES, accion, campos, fechaHora, nombreCampo, nombreTabla, resumen, valorTexto } from './textosAuditoria';
import '../../components/common/CatalogPage.css';
import '../recibos/components/Recibos.css';
import './AuditoriaPage.css';

const vacio = (texto: string) => <span className="catalog-celda-vacia">{texto}</span>;

function quien(r: RegistroAuditoria) {
  if (r.operacion === 'INGRESO_FALLIDO' || r.operacion === 'INGRESO_BLOQUEADO') return vacio(r.usuario ? `Intento sobre ${r.usuario}` : 'Legajo desconocido');
  if (!r.usuario) return vacio(r.idEfectivo ? `Efectivo #${r.idEfectivo}` : 'Sistema');
  return <>{r.usuario}{r.legajo != null && <small className="auditoria-legajo"> · {r.legajo}</small>}</>;
}

export function AuditoriaPage() {
  const [search] = useSearchParams();
  const [consulta, setConsulta] = useState<FiltrosAuditoria>(() => ({
    pageNumber: 1, pageSize: 50,
    tabla: search.get('tabla') || undefined,
    idRegistro: search.get('idRegistro') || undefined,
  }));
  const [result, setResult] = useState<{ consulta: FiltrosAuditoria; data?: PaginaAuditoria; error?: string }>();
  const [opciones, setOpciones] = useState<OpcionesAuditoria | null>(null);
  const [usuario, setUsuario] = useState('');
  const [tabla, setTabla] = useState(consulta.tabla ?? '');
  const [validacion, setValidacion] = useState('');
  const [detalle, setDetalle] = useState<RegistroAuditoria | null>(null);
  const dialogo = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    auditoriaService.opciones().then(setOpciones).catch(() => setOpciones({ tablas: [], usuarios: [] }));
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void auditoriaService.list(consulta, controller.signal).then(data => {
      if (controller.signal.aborted) return;
      if (data.totalPages > 0 && consulta.pageNumber > data.totalPages) { setConsulta({ ...consulta, pageNumber: data.totalPages }); return; }
      setResult({ consulta, data });
    }).catch(err => { if (!controller.signal.aborted) setResult({ consulta, error: parseApiError(err).message }); });
    return () => controller.abort();
  }, [consulta]);

  useEffect(() => {
    if (detalle && !dialogo.current?.open) dialogo.current?.showModal();
    if (!detalle && dialogo.current?.open) dialogo.current.close();
  }, [detalle]);

  const cargando = result?.consulta !== consulta;
  const data = cargando ? undefined : result?.data;
  const tablas = [...new Set([...(opciones?.tablas ?? []), ...(consulta.tabla ? [consulta.tabla] : [])])];

  return <section className="recibos-page auditoria-page">
    <PageHeader title="Auditoría" subtitle="Quién cambió qué y cuándo, e ingresos al sistema" />
    <form className="glass-card recibo-block recibo-inline" onSubmit={e => {
      e.preventDefault();
      const valores = new FormData(e.currentTarget);
      const desde = String(valores.get('desde') || '');
      const hasta = String(valores.get('hasta') || '');
      if (desde && hasta && desde > hasta) { setValidacion('La fecha hasta debe ser igual o posterior a la fecha desde.'); return; }
      setValidacion('');
      setConsulta({
        pageNumber: 1, pageSize: consulta.pageSize,
        idEfectivo: usuario ? Number(usuario) : undefined,
        tabla: tabla || undefined,
        operacion: String(valores.get('operacion') || '') || undefined,
        idRegistro: String(valores.get('idRegistro') || '').trim() || undefined,
        fechaDesde: desde ? desde + 'T00:00:00' : undefined,
        fechaHasta: hasta ? hasta + 'T23:59:59.9999999' : undefined,
      });
    }} onReset={() => { setValidacion(''); setUsuario(''); setTabla(''); setConsulta({ pageNumber: 1, pageSize: consulta.pageSize }); }}>
      <label>Usuario<SearchSelect value={usuario} onChange={setUsuario} emptyLabel="Todos"
        placeholder={opciones === null ? 'Cargando…' : 'Todos'} disabled={opciones === null}
        options={(opciones?.usuarios ?? []).map(u => ({ value: String(u.idEfectivo), label: `${u.nombre} · ${u.legajo}` }))} /></label>
      <label>Qué se modificó<SearchSelect value={tabla} onChange={setTabla} emptyLabel="Todo"
        placeholder={opciones === null ? 'Cargando…' : 'Todo'} disabled={opciones === null}
        options={tablas.map(t => ({ value: t, label: nombreTabla(t) }))} /></label>
      <label>Acción<select className="form-select" name="operacion" defaultValue={consulta.operacion ?? ''}>
        <option value="">Todas</option>
        {OPERACIONES.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select></label>
      <label>N° de registro<input className="form-input" name="idRegistro" maxLength={100} defaultValue={consulta.idRegistro} inputMode="numeric" /></label>
      <label>Desde<input className="form-input" name="desde" type="date" /></label>
      <label>Hasta<input className="form-input" name="hasta" type="date" /></label>
      <button className="btn btn-primary" type="submit">Buscar</button>
      <button className="btn btn-secondary" type="reset">Limpiar filtros</button>
    </form>
    {validacion && <p role="alert">{validacion}</p>}

    {cargando ? <p role="status">Cargando auditoría…</p>
      : result?.error ? <div className="alert alert-error" role="alert">{result.error} <button className="btn btn-secondary" onClick={() => setConsulta({ ...consulta })}>Reintentar</button></div>
      : data && <>
        <p role="status">{data.totalCount === 1 ? '1 registro' : `${data.totalCount} registros`}</p>
        {data.items.length ? <div className="glass-card catalog-tabla-contenedor"><table className="catalog-tabla">
          <thead><tr><th>Fecha</th><th>Usuario</th><th>Acción</th><th>Qué</th><th>Registro</th><th>Detalle</th><th className="catalog-tabla-ver"><span className="sr-only">Ver</span></th></tr></thead>
          <tbody>{data.items.map(r => {
            const a = accion(r);
            return <tr key={r.idAuditoria} onClick={() => setDetalle(r)}>
              <td data-label="Fecha" className="auditoria-fecha">{fechaHora(r.fecha)}</td>
              <td data-label="Usuario" className="catalog-celda-principal">{quien(r)}</td>
              <td data-label="Acción"><span className={`badge ${a.badge}`}>{a.texto}</span></td>
              <td data-label="Qué">{nombreTabla(r.tabla)}</td>
              <td data-label="Registro" className="catalog-celda-mono">{r.idRegistro ?? vacio('—')}</td>
              <td data-label="Detalle" className="auditoria-resumen">{resumen(r) || vacio('—')}</td>
              <td className="catalog-tabla-ver"><button type="button" className="btn btn-secondary btn-sm"
                onClick={e => { e.stopPropagation(); setDetalle(r); }} aria-label={`Ver detalle del registro ${r.idAuditoria}`}>Ver</button></td>
            </tr>;
          })}</tbody>
        </table></div> : <div className="glass-card catalog-empty"><p>No hay registros para los filtros elegidos.</p></div>}
        {data.totalCount > 10 && <nav className="catalog-paginacion" aria-label="Páginas de auditoría">
          <button className="btn btn-secondary" disabled={data.pageNumber <= 1} onClick={() => setConsulta({ ...consulta, pageNumber: data.pageNumber - 1 })}>Anterior</button>
          <span>Página {data.pageNumber} de {Math.max(1, data.totalPages)}</span>
          <button className="btn btn-secondary" disabled={data.pageNumber >= data.totalPages} onClick={() => setConsulta({ ...consulta, pageNumber: data.pageNumber + 1 })}>Siguiente</button>
          <label>Por página<select className="form-select" value={consulta.pageSize} onChange={e => setConsulta({ ...consulta, pageSize: Number(e.target.value), pageNumber: 1 })}>
            {[20, 50, 100].map(n => <option key={n}>{n}</option>)}
          </select></label>
        </nav>}
      </>}

    <dialog ref={dialogo} className="catalog-dialog auditoria-dialogo" aria-labelledby="auditoria-detalle-titulo" onClose={() => setDetalle(null)}>
      {detalle && <>
        <h2 id="auditoria-detalle-titulo">{accion(detalle).texto} · {nombreTabla(detalle.tabla)}{detalle.idRegistro ? ` #${detalle.idRegistro}` : ''}</h2>
        <dl className="auditoria-datos">
          <dt>Fecha</dt><dd>{fechaHora(detalle.fecha)}</dd>
          <dt>Usuario</dt><dd>{quien(detalle)}</dd>
          <dt>IP</dt><dd>{detalle.ip || '—'}</dd>
        </dl>
        {campos(detalle).length > 0 && <div className="auditoria-cambios"><table>
          <thead><tr><th>Campo</th>{detalle.antes && <th>Antes</th>}{detalle.despues && <th>{detalle.antes ? 'Después' : 'Valor'}</th>}</tr></thead>
          <tbody>{campos(detalle).map(c => <tr key={c}>
            <th scope="row">{nombreCampo(c)}</th>
            {detalle.antes && <td className={detalle.despues ? 'auditoria-antes' : ''}>{valorTexto(detalle.antes[c])}</td>}
            {detalle.despues && <td className={detalle.antes ? 'auditoria-despues' : ''}>{valorTexto(detalle.despues[c])}</td>}
          </tr>)}</tbody>
        </table></div>}
        <div className="catalog-actions"><button type="button" className="btn btn-secondary" onClick={() => setDetalle(null)}>Cerrar</button></div>
      </>}
    </dialog>
  </section>;
}

import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { parseApiError } from '../../services/errorHandler';
import { cambioDeEstado, movimientosService } from './movimientosService';
import type { FiltrosMovimientos, PaginaMovimientos } from './movimientosService';
import { SearchSelect } from '../../components/common/SearchSelect';
import '../recibos/components/Recibos.css';
export const fechaMovimiento = (value: string | null) => value ? new Date(value).toLocaleString('es-AR') : 'Sin fecha';
export function MovimientosPage() {
 const [search] = useSearchParams();
 const [consulta, setConsulta] = useState<FiltrosMovimientos>(() => {
  const idRecibo = Number(search.get('idRecibo'));
  const idEquipo = Number(search.get('idEquipo'));
  return { pageNumber: 1, pageSize: 20, ...(Number.isSafeInteger(idRecibo) && idRecibo > 0 ? { idRecibo } : {}), ...(Number.isSafeInteger(idEquipo) && idEquipo > 0 ? { idEquipo } : {}) };
 });
 const [result, setResult] = useState<{ consulta: FiltrosMovimientos; data?: PaginaMovimientos; error?: string }>();
 const [validation, setValidation] = useState('');
 const [tipo, setTipo] = useState('');
 // null = todavía cargando; [] con error = se cae al campo de texto.
 const [tipos, setTipos] = useState<{ codigo: string; descripcion: string }[] | null>(null);
 const [tiposError, setTiposError] = useState(false);
 useEffect(() => {
  movimientosService.tipos().then(setTipos).catch(() => { setTipos([]); setTiposError(true); });
 }, []);
 useEffect(() => {
  const controller = new AbortController();
  void movimientosService.list(consulta, controller.signal).then(data => {
   if (controller.signal.aborted) return;
   if (data.totalPages > 0 && consulta.pageNumber > data.totalPages) { setConsulta({ ...consulta, pageNumber: data.totalPages }); return; }
   setResult({ consulta, data });
  }).catch(err => { if (!controller.signal.aborted) setResult({ consulta, error: parseApiError(err).message }); });
  return () => controller.abort();
 }, [consulta]);
 const loading = result?.consulta !== consulta;
 const data = loading ? undefined : result?.data;
 return <section className="recibos-page">
  <PageHeader title="Movimientos" subtitle="Historial de movimientos de equipos" />
  <form className="glass-card recibo-block recibo-inline" onSubmit={e => {
   e.preventDefault(); const values = new FormData(e.currentTarget);
   const desde = String(values.get('desde') || ''); const hasta = String(values.get('hasta') || '');
   if (desde && hasta && desde > hasta) { setValidation('La fecha hasta debe ser igual o posterior a la fecha desde.'); return; }
   setValidation(''); setConsulta({ pageNumber: 1, pageSize: consulta.pageSize,
    serie: String(values.get('serie') || '').trim() || undefined, codigoTipo: (tiposError ? String(values.get('tipo') || '') : tipo).trim() || undefined,
    idRecibo: consulta.idRecibo, idEquipo: consulta.idEquipo,
    fechaDesde: desde ? desde + 'T00:00:00' : undefined, fechaHasta: hasta ? hasta + 'T23:59:59.9999999' : undefined });
  }} onReset={() => { setValidation(''); setTipo(''); setConsulta({ pageNumber: 1, pageSize: consulta.pageSize }); }}>
   <label>Serie parcial<input className="form-input" name="serie" maxLength={50} /></label>
   {tiposError
    ? <label>Código de tipo<input className="form-input" name="tipo" maxLength={2} placeholder="Ej.: 03" /></label>
    : <label>Tipo de movimiento<SearchSelect value={tipo} onChange={setTipo} sort={false} emptyLabel="Todos"
        placeholder={tipos === null ? 'Cargando tipos…' : 'Todos'} disabled={tipos === null}
        options={(tipos ?? []).map(t => ({ value: t.codigo, label: `${t.codigo} · ${t.descripcion}` }))} /></label>}
   <label>Desde<input className="form-input" name="desde" type="date" /></label>
   <label>Hasta<input className="form-input" name="hasta" type="date" /></label>
   <button className="btn btn-primary" type="submit">Buscar</button><button className="btn btn-secondary" type="reset">Limpiar filtros</button>
  </form>
  {consulta.idRecibo && <p>Movimientos del recibo seleccionado · <Link to={'/recibos/' + consulta.idRecibo}>Ver recibo</Link></p>}
  {consulta.idEquipo && <p>Movimientos de un solo equipo{data?.items[0]?.serie ? `: ${data.items[0].serie}` : ''}. Para ver todos, limpiá los filtros.</p>}
  {validation && <p role="alert">{validation}</p>}
  {loading ? <p role="status">Cargando movimientos…</p> : result?.error ? <div className="alert alert-error" role="alert">{result.error} <button className="btn btn-secondary" onClick={() => setConsulta({ ...consulta })}>Reintentar</button></div> : data && <>
   <p role="status">{data.totalCount} movimientos encontrados</p>
   <div className="glass-card recibo-block recibo-table" tabIndex={0} role="region" aria-label="Listado de movimientos">{data.items.length ? <table><thead><tr><th>Fecha</th><th>Movimiento</th><th>Estado del equipo</th><th>Serie</th><th>Marca</th><th>Modelo</th><th>Alias</th><th>Recibo</th><th>Detalle</th></tr></thead><tbody>
    {data.items.map(m => <tr key={m.idMovimiento}><td>{fechaMovimiento(m.fecha)}</td><td>{m.codigoTipo} · {m.tipoMovimiento}</td><td>{cambioDeEstado(m) ?? '—'}</td><td>{m.serie || 'Sin serie'}</td><td>{m.marca || 'Sin información'}</td><td>{m.modelo || 'Sin información'}</td><td>{m.alias || 'Sin alias'}</td><td>{m.idRecibo ? <Link to={'/recibos/' + m.idRecibo}>Recibo {m.numeroRecibo ?? 'asociado'}</Link> : 'Sin recibo'}</td><td><Link className="btn btn-secondary" to={'/movimientos/' + m.idMovimiento}>Ver detalle</Link></td></tr>)}
   </tbody></table> : <p>No hay movimientos para los filtros seleccionados.</p>}</div>
   {data.totalCount > 10 && <nav className="catalog-paginacion" aria-label="Páginas de movimientos"><button className="btn btn-secondary" disabled={data.pageNumber <= 1} onClick={() => setConsulta({ ...consulta, pageNumber: data.pageNumber - 1 })}>Anterior</button><span>Página {data.pageNumber} de {Math.max(1, data.totalPages)}</span><button className="btn btn-secondary" disabled={data.pageNumber >= data.totalPages} onClick={() => setConsulta({ ...consulta, pageNumber: data.pageNumber + 1 })}>Siguiente</button><label>Por página<select className="form-select" value={consulta.pageSize} onChange={e => setConsulta({ ...consulta, pageSize: Number(e.target.value), pageNumber: 1 })}>{[10,20,50,100].map(n => <option key={n}>{n}</option>)}</select></label></nav>}
  </>}
 </section>;
}

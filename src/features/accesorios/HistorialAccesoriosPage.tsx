import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { SearchSelect } from '../../components/common/SearchSelect';
import { parseApiError } from '../../services/errorHandler';
import { opcionesDependencia } from '../dependencias/opcionesDependencia';
import { dependenciasService } from '../dependencias/services/dependenciasService';
import type { IDependencia } from '../../types/dependencia.types';
import { accesoriosService } from './accesoriosService';
import type { Accesorio } from './accesoriosService';
import { OPERACIONES_ACCESORIO, cambioDisponible, historialAccesoriosService, limitesDelDia, nombreOperacion } from './historialAccesoriosService';
import type { FiltrosHistorial, PaginaHistorial } from './historialAccesoriosService';
import '../../components/common/CatalogPage.css';
import '../recibos/components/Recibos.css';

const nombreAccesorio = (a: { tipoDescripcion?: string | null; marca: string | null; modelo: string | null }) =>
  [a.tipoDescripcion, a.marca, a.modelo].filter(Boolean).join(' · ');
const idDe = (texto: string | null) => { const id = Number(texto); return Number.isSafeInteger(id) && id > 0 ? String(id) : ''; };

export function HistorialAccesoriosPage() {
  const [search] = useSearchParams();
  const [accesorio, setAccesorio] = useState(() => idDe(search.get('idAccesorio')));
  const [dependencia, setDependencia] = useState(() => idDe(search.get('idDependencia')));
  const [consulta, setConsulta] = useState<FiltrosHistorial>(() => ({ pageNumber: 1, pageSize: 20, idAccesorio: Number(accesorio) || undefined, idDependencia: Number(dependencia) || undefined }));
  const [result, setResult] = useState<{ consulta: FiltrosHistorial; data?: PaginaHistorial; error?: string }>();
  const [accesorios, setAccesorios] = useState<Accesorio[]>([]);
  const [dependencias, setDependencias] = useState<IDependencia[]>([]);
  const [opcionesError, setOpcionesError] = useState('');
  const [validacion, setValidacion] = useState('');

  useEffect(() => {
    let vigente = true;
    Promise.all([accesoriosService.list(), dependenciasService.getDependencias()])
      .then(([lista, deps]) => { if (vigente) { setAccesorios(lista); setDependencias(deps); } })
      .catch(err => { if (vigente) setOpcionesError('No se pudieron cargar las listas para filtrar: ' + parseApiError(err).message); });
    return () => { vigente = false; };
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    void historialAccesoriosService.list(consulta, controller.signal).then(data => {
      if (controller.signal.aborted) return;
      if (data.totalPages > 0 && consulta.pageNumber > data.totalPages) { setConsulta({ ...consulta, pageNumber: data.totalPages }); return; }
      setResult({ consulta, data });
    }).catch(err => { if (!controller.signal.aborted) setResult({ consulta, error: parseApiError(err).message }); });
    return () => controller.abort();
  }, [consulta]);

  const cargando = result?.consulta !== consulta;
  const data = cargando ? undefined : result?.data;
  const tipoDe = (id: number) => accesorios.find(a => a.idAccesorio === id)?.tipoDescripcion ?? null;
  // Con un solo centro la columna repetiría siempre lo mismo.
  const conCentro = new Set(data?.items.map(m => m.centro).filter(Boolean)).size > 1;

  return <section className="recibos-page">
    <PageHeader title="Historial de accesorios" subtitle="Ingresos, entregas, devoluciones y QRT"
      actions={<Link className="btn btn-secondary" to="/accesorios">Volver a accesorios</Link>} />
    {opcionesError && <p role="alert" className="alert alert-error">{opcionesError}</p>}
    <form className="glass-card recibo-block recibo-inline" onSubmit={e => {
      e.preventDefault();
      const valores = new FormData(e.currentTarget);
      const desde = String(valores.get('desde') || ''); const hasta = String(valores.get('hasta') || '');
      if (desde && hasta && desde > hasta) { setValidacion('La fecha hasta debe ser igual o posterior a la fecha desde.'); return; }
      setValidacion('');
      setConsulta({ pageNumber: 1, pageSize: consulta.pageSize, idAccesorio: Number(accesorio) || undefined, idDependencia: Number(dependencia) || undefined,
        codigoTipo: String(valores.get('tipo') || '') || undefined, ...limitesDelDia(desde, hasta) });
    }} onReset={() => { setValidacion(''); setAccesorio(''); setDependencia(''); setConsulta({ pageNumber: 1, pageSize: consulta.pageSize }); }}>
      <label>Accesorio<SearchSelect value={accesorio} onChange={setAccesorio} emptyLabel="Todos" placeholder="Todos"
        options={accesorios.map(a => ({ value: String(a.idAccesorio), label: nombreAccesorio(a) + (a.activo ? '' : ' (inactivo)') }))} /></label>
      <label>Dependencia<SearchSelect value={dependencia} onChange={setDependencia} emptyLabel="Todas" placeholder="Todas" options={opcionesDependencia(dependencias)} /></label>
      <label>Operación<select className="form-select" name="tipo" defaultValue=""><option value="">Todas</option>
        {OPERACIONES_ACCESORIO.map(o => <option key={o.codigo} value={o.codigo}>{o.texto}</option>)}</select></label>
      <label>Desde<input className="form-input" name="desde" type="date" /></label>
      <label>Hasta<input className="form-input" name="hasta" type="date" /></label>
      <button className="btn btn-primary" type="submit">Buscar</button>
      <button className="btn btn-secondary" type="reset">Limpiar filtros</button>
    </form>
    {validacion && <p role="alert">{validacion}</p>}

    {cargando ? <p role="status">Cargando historial…</p>
      : result?.error ? <div className="alert alert-error" role="alert">{result.error} <button className="btn btn-secondary" onClick={() => setConsulta({ ...consulta })}>Reintentar</button></div>
      : data && <>
        <p role="status">{data.totalCount === 1 ? '1 registro' : `${data.totalCount} registros`}</p>
        {data.items.length ? <div className="glass-card catalog-tabla-contenedor"><table className="catalog-tabla">
          <thead><tr><th>Fecha</th><th>Operación</th><th>Accesorio</th><th>Cantidad</th><th>Dependencia</th>{conCentro && <th>Centro</th>}<th>Documento</th><th>Registró</th></tr></thead>
          <tbody>{data.items.map(m => <tr key={m.idMovimientoAccesorio}>
            <td data-label="Fecha">{new Date(m.fecha).toLocaleString('es-AR')}</td>
            <td data-label="Operación" className="catalog-celda-principal">{nombreOperacion(m)}</td>
            <td data-label="Accesorio">{nombreAccesorio({ ...m, tipoDescripcion: tipoDe(m.idAccesorio) }) || `Accesorio #${m.idAccesorio}`}</td>
            <td data-label="Cantidad">{cambioDisponible(m)}</td>
            <td data-label="Dependencia">{m.dependencia ?? '—'}</td>
            {conCentro && <td data-label="Centro">{m.centro ?? '—'}</td>}
            <td data-label="Documento">{m.documento ?? '—'}</td>
            <td data-label="Registró">{m.registradoPor ?? '—'}</td>
          </tr>)}</tbody>
        </table></div> : <div className="glass-card catalog-empty"><p>No hay movimientos para los filtros elegidos.</p></div>}
        <p>El signo indica cómo cambió lo disponible en el centro.</p>
        {data.totalCount > 10 && <nav className="catalog-paginacion" aria-label="Páginas del historial">
          <button className="btn btn-secondary" disabled={data.pageNumber <= 1} onClick={() => setConsulta({ ...consulta, pageNumber: data.pageNumber - 1 })}>Anterior</button>
          <span>Página {data.pageNumber} de {Math.max(1, data.totalPages)}</span>
          <button className="btn btn-secondary" disabled={data.pageNumber >= data.totalPages} onClick={() => setConsulta({ ...consulta, pageNumber: data.pageNumber + 1 })}>Siguiente</button>
          <label>Por página<select className="form-select" value={consulta.pageSize} onChange={e => setConsulta({ ...consulta, pageSize: Number(e.target.value), pageNumber: 1 })}>
            {[10, 20, 50, 100].map(n => <option key={n}>{n}</option>)}</select></label>
        </nav>}
      </>}
  </section>;
}

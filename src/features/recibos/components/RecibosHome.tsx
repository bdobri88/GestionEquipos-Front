import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../../components/common/PageHeader';
import { useAuth } from '../../../context/AuthContext';
import { OPERAN } from '../../../permisos';
import { recibosService } from '../services/recibosService';
import { claseAsset, claseEstadoRecibo, contenidoRecibo, estadosRecibo, textoAsset } from '../reciboRules';
import { parseApiError } from '../../../services/errorHandler';
import type { EstadoRecibo, FiltrosRecibos, PaginaRecibos, TipoRecibo } from '../../../types/recibo.types';
import './Recibos.css';

export function RecibosHome() {
  const { hasRole } = useAuth();
  const [consulta, setConsulta] = useState<FiltrosRecibos>({ pageNumber: 1, pageSize: 20 });
  const [result, setResult] = useState<{ consulta: FiltrosRecibos; data?: PaginaRecibos; error?: string } | null>(null);
  const [tipos, setTipos] = useState<TipoRecibo[]>([]);
  const [tiposError, setTiposError] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    void recibosService.tipos().then(data => { if (active) { setTipos(data); setTiposError(''); } })
      .catch(err => { if (active) setTiposError(parseApiError(err).message); });
    return () => { active = false; };
  }, [retry]);
  useEffect(() => {
    const controller = new AbortController();
    void recibosService.list(consulta, controller.signal).then(data => {
      if (controller.signal.aborted) return;
      if (data.totalPages > 0 && consulta.pageNumber > data.totalPages) {
        setConsulta({ ...consulta, pageNumber: data.totalPages });
        return;
      }
      setResult({ consulta, data });
    }).catch(err => { if (!controller.signal.aborted) setResult({ consulta, error: parseApiError(err).message }); });
    return () => controller.abort();
  }, [consulta]);
  const loading = result?.consulta !== consulta;
  const pagina = !loading ? result?.data : undefined;
  const error = !loading ? result?.error : undefined;
  // Asset solo existe en los completados: los dos filtros no pueden contradecirse.
  const elegirEstado = (estado?: EstadoRecibo) => setConsulta({ ...consulta, estado, pageNumber: 1, assetCargado: !estado || estado === 'Completado' ? consulta.assetCargado : undefined });
  const elegirAsset = (valor: string) => setConsulta({ ...consulta, pageNumber: 1, assetCargado: valor ? valor === 'true' : undefined, estado: valor && consulta.estado !== 'Completado' ? undefined : consulta.estado });

  return <section className="recibos-page">
    <PageHeader title="Recibos" subtitle="Preparación y seguimiento de entregas de equipos" actions={hasRole(OPERAN) && <Link className="btn btn-primary" to="/equipos/seleccion">Nuevo recibo</Link>} />
    <div className="glass-card recibo-block recibo-inline">
      <label>Estado<select className="form-select" value={consulta.estado || ''} onChange={e => elegirEstado((e.target.value || undefined) as EstadoRecibo | undefined)}><option value="">Todos</option>{Object.entries(estadosRecibo).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <label>Tipo<select className="form-select" value={consulta.idTipoRecibo || ''} onChange={e => setConsulta({ ...consulta, idTipoRecibo: e.target.value ? Number(e.target.value) : undefined, pageNumber: 1 })}><option value="">Todos</option>{tipos.map(t => <option key={t.idTipoRecibo} value={t.idTipoRecibo}>{t.codigo} · {t.descripcion}</option>)}</select></label>
      <label>Asset<select className="form-select" value={consulta.assetCargado === undefined ? '' : String(consulta.assetCargado)} onChange={e => elegirAsset(e.target.value)}><option value="">Todos</option><option value="false">Falta cargar</option><option value="true">Cargados</option></select></label>
      <button className="btn btn-secondary" onClick={() => setConsulta({ pageNumber: 1, pageSize: consulta.pageSize })}>Limpiar filtros</button>
      <button className="btn btn-secondary" disabled={loading} onClick={() => { setConsulta({ ...consulta }); setRetry(n => n + 1); }}>Actualizar</button>
    </div>
    {tiposError && <p className="alert alert-error" role="alert">No se pudieron cargar los tipos: {tiposError} <button className="btn btn-secondary" onClick={() => setRetry(n => n + 1)}>Reintentar tipos</button></p>}
    {loading ? <p role="status">Cargando recibos…</p> : error ? <div className="alert alert-error" role="alert">{error} <button className="btn btn-secondary" onClick={() => setConsulta({ ...consulta })}>Reintentar</button></div> : pagina && <>
      <p role="status">{pagina.totalCount} {pagina.totalCount === 1 ? 'recibo encontrado' : 'recibos encontrados'}</p>
      <div className="glass-card recibo-block recibo-table" tabIndex={0} role="region" aria-label="Listado de recibos">
        {pagina.items.length ? <table><thead><tr><th>Número</th><th>Recibo manual</th><th>Fecha</th><th>Tipo</th><th>Origen</th><th>Destino</th><th>Estado</th><th>Contenido</th><th>Asset</th><th>Detalle</th></tr></thead><tbody>
          {pagina.items.map(r => <tr key={r.idRecibo}><td>{r.numeroRecibo}{r.centro && !r.esDeMiCentro && <><br /><small>{r.centro}</small></>}</td><td>{r.numeroExterno?.trim() || '—'}</td><td>{new Date(r.fechaCreacion).toLocaleString('es-AR')}</td><td>{r.codigoTipoRecibo} · {r.tipoRecibo}</td><td>{r.dependenciaOrigen || 'Sin indicar'}</td><td>{r.dependenciaDestino || 'Sin indicar'}</td><td><span className={claseEstadoRecibo(r.estado)}>{estadosRecibo[r.estado] || r.estado}</span>{r.paraRecibir && <><br /><strong>Para recibir</strong></>}</td><td>{contenidoRecibo(r.cantidadEquipos, r.cantidadAccesorios)}</td><td>{r.estado === 'Completado' && r.cantidadEquipos > 0 ? <span className={claseAsset(r.equiposConAsset, r.cantidadEquipos)}>{textoAsset(r.equiposConAsset, r.cantidadEquipos)}</span> : '—'}</td><td><Link className="btn btn-secondary" aria-label={'Ver recibo ' + r.numeroRecibo} to={'/recibos/' + r.idRecibo}>Ver recibo</Link></td></tr>)}
        </tbody></table> : <p className="catalog-empty">{consulta.estado || consulta.idTipoRecibo || consulta.assetCargado !== undefined ? 'Ningún recibo coincide con los filtros elegidos.' : 'Todavía no hay recibos. Para armar uno, usá «Nuevo recibo» y elegí los equipos.'}</p>}
      </div>
      {pagina.totalCount > 10 && <nav className="catalog-paginacion" aria-label="Páginas de recibos">
        <button className="btn btn-secondary" disabled={pagina.pageNumber <= 1} onClick={() => setConsulta({ ...consulta, pageNumber: pagina.pageNumber - 1 })}>Anterior</button>
        <span>Página {pagina.pageNumber} de {Math.max(1, pagina.totalPages)}</span>
        <button className="btn btn-secondary" disabled={pagina.pageNumber >= pagina.totalPages} onClick={() => setConsulta({ ...consulta, pageNumber: pagina.pageNumber + 1 })}>Siguiente</button>
        <label>Por página<select className="form-select" value={consulta.pageSize} onChange={e => setConsulta({ ...consulta, pageNumber: 1, pageSize: Number(e.target.value) })}>{[10, 20, 50, 100].map(size => <option key={size} value={size}>{size}</option>)}</select></label>
      </nav>}
    </>}
  </section>;
}

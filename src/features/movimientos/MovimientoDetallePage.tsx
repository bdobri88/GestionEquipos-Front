import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { parseApiError } from '../../services/errorHandler';
import { cambioDeEstado, movimientosService } from './movimientosService';
import type { MovimientoDetalle } from './movimientosService';
import { fechaMovimiento } from './MovimientosPage';
export function MovimientoDetallePage() {
 const id = Number(useParams().id);
 if (!Number.isSafeInteger(id) || id <= 0) return <p role="alert">Movimiento inválido. <Link to="/movimientos">Volver a Movimientos</Link></p>;
 return <Detalle key={id} id={id} />;
}
function Detalle({ id }: { id: number }) {
 const [retry, setRetry] = useState(0);
 const [result, setResult] = useState<{ retry: number; data?: MovimientoDetalle; error?: string }>();
 useEffect(() => {
  const c = new AbortController();
  void movimientosService.get(id, c.signal).then(data => { if (!c.signal.aborted) setResult({ retry, data }); }).catch(err => { if (!c.signal.aborted) setResult({ retry, error: parseApiError(err).message }); });
  return () => c.abort();
 }, [id, retry]);
 const m = result?.retry === retry ? result.data : undefined;
 const sinDependencia = m?.idRecibo ? 'Sin indicar' : 'Sin recibo asociado';
 return <section className="recibos-page"><PageHeader title="Detalle del movimiento" subtitle="Registro del historial del equipo" actions={<Link className="btn btn-secondary" to="/movimientos">Volver a Movimientos</Link>} />
 {result?.retry !== retry ? <p role="status">Cargando movimiento…</p> : result.error ? <div className="alert alert-error" role="alert">{result.error} <button className="btn btn-secondary" onClick={() => setRetry(n => n + 1)}>Reintentar</button></div> : m && <>
 <dl className="glass-card recibo-header"><div><dt>Movimiento</dt><dd>{m.codigoTipo} · {m.tipoMovimiento}</dd></div><div><dt>Fecha</dt><dd>{fechaMovimiento(m.fecha)}</dd></div><div><dt>Origen</dt><dd>{m.dependenciaOrigen || sinDependencia}</dd></div><div><dt>Destino</dt><dd>{m.dependenciaDestino || sinDependencia}</dd></div><div><dt>Estado del equipo</dt><dd>{cambioDeEstado(m) ?? 'Sin registrar'}</dd></div>{m.estadoRetorno && <div><dt>Estado al que puede volver</dt><dd>{m.estadoRetorno}</dd></div>}<div><dt>Serie</dt><dd>{m.serie || 'Sin serie'}</dd></div><div><dt>Marca</dt><dd>{m.marca || 'Sin información'}</dd></div><div><dt>Modelo</dt><dd>{m.modelo || 'Sin información'}</dd></div><div><dt>Alias</dt><dd>{m.alias || 'Sin alias'}</dd></div><div><dt>Recibo</dt><dd>{m.idRecibo ? <Link to={'/recibos/' + m.idRecibo}>Ver recibo {m.numeroRecibo ?? ''}</Link> : 'Sin recibo asociado'}</dd></div></dl>
 {m.observaciones && <div className="glass-card recibo-block"><h2>Observaciones</h2><p style={{ whiteSpace: 'pre-wrap' }}>{m.observaciones}</p></div>}
 {(m.numeroAsset != null || m.fechaCargaAsset) && <div className="glass-card recibo-block"><h2>Carga Asset</h2><p>Número: {m.numeroAsset ?? 'Sin informar'}</p><p>Fecha: {fechaMovimiento(m.fechaCargaAsset)}</p></div>}
 <div className="glass-card recibo-block recibo-table" tabIndex={0} role="region" aria-label="Documentos asociados"><h2>Documentos asociados</h2>{m.documentos.length ? <table><thead><tr><th>Tipo</th><th>Título</th><th>Descripción</th><th>Fecha</th></tr></thead><tbody>{m.documentos.map(d => <tr key={d.idDocumento}><td>{d.codigoTipo} · {d.tipoDocumento || 'Sin tipo'}</td><td>{d.titulo || 'Sin título'}</td><td>{d.descripcion || 'Sin descripción'}</td><td>{fechaMovimiento(d.fecha)}</td></tr>)}</tbody></table> : <p>Sin documentos asociados.</p>}</div>
 <p>Los movimientos son registros inmutables.</p>
 </>}
 </section>;
}

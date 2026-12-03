import { useEffect, useState } from 'react';
import { observacionesEvents, observacionesService } from '../services/observacionesService';
import { parseApiError } from '../../../services/errorHandler';
import type { IObservacion, IObservacionCreateDto, TipoEntidadObservada } from '../../../types/observacion.types';

export function ObservacionesResumen({ tipoEntidad, entidadId }: { tipoEntidad: TipoEntidadObservada; entidadId: number }) {
  const [items, setItems] = useState<IObservacion[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let cancelled = false;
    observacionesService.list(tipoEntidad, entidadId).then(data => {
      if (!cancelled) { setItems(data); setError(''); }
    }).catch(err => { if (!cancelled) setError(parseApiError(err).message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    const onCreated = (event: Event) => {
      const dto = (event as CustomEvent<IObservacionCreateDto>).detail;
      if (dto.tipoEntidad === tipoEntidad && dto.entidadId === entidadId) setRevision(value => value + 1);
    };
    observacionesEvents.addEventListener('created', onCreated);
    return () => { cancelled = true; observacionesEvents.removeEventListener('created', onCreated); };
  }, [tipoEntidad, entidadId, revision]);
  return <section aria-label="Observaciones" className="observaciones-resumen">
    <h3>Observaciones</h3>
    {loading ? <p>Cargando observaciones…</p> : error ? <p role="alert">{error} <button type="button" className="btn btn-secondary" onClick={() => setRevision(value => value + 1)}>Reintentar</button></p> : !items.length ? <p>Sin observaciones.</p> : <>
      {items.slice(0, 3).map(item => <div key={item.idObservacion}>
        <small>{item.creadoPorNombre || `Efectivo #${item.creadoPorId}`} · {new Date(item.fechaCreacion).toLocaleString('es-AR')}</small>
        <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{item.texto}</p>
      </div>)}
      {items.length > 3 && <small>{items.length} observaciones. Abrí Observaciones para ver el historial completo.</small>}
    </>}
  </section>;
}

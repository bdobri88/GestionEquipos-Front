import { useEffect, useRef, useState } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { SearchSelect } from '../../components/common/SearchSelect';
import { parseApiError } from '../../services/errorHandler';
import type { IDependencia } from '../../types/dependencia.types';
import { dependenciasService } from '../dependencias/services/dependenciasService';
import { opcionesDependencia } from '../dependencias/opcionesDependencia';
import { situacionTaller, talleresService } from './talleresService';
import type { Taller } from './talleresService';
import '../../components/common/CatalogPage.css';
import '../recibos/components/Recibos.css';

export function TalleresPage() {
  const lock = useRef(false);
  const [talleres, setTalleres] = useState<Taller[] | null>(null);
  const [dependencias, setDependencias] = useState<IDependencia[]>([]);
  const [elegidas, setElegidas] = useState<Record<string, string>>({});
  const [reintento, setReintento] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let vigente = true;
    Promise.all([talleresService.list(), dependenciasService.getDependencias()])
      .then(([lista, deps]) => { if (vigente) { setTalleres(lista); setDependencias(deps); setElegidas({}); } })
      .catch(err => { if (vigente) { const { status, message } = parseApiError(err); setError(status === 404 ? 'La API instalada todavía no tiene los talleres.' : message); } });
    return () => { vigente = false; };
  }, [reintento]);

  async function guardar(taller: Taller, valor: string) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError(''); setNotice('');
    try {
      await talleresService.cambiar(taller.codigoIngreso, valor ? Number(valor) : null);
      setNotice(`${taller.nombre}: cambio guardado.`); setReintento(n => n + 1);
    } catch (err) { setError(parseApiError(err).message); }
    finally { lock.current = false; setBusy(false); }
  }

  return <section className="recibos-page">
    <PageHeader title="Talleres" subtitle="A dónde se mandan los equipos a reparar" />
    {notice && <p role="status">{notice}</p>}
    {error && <p role="alert" className="alert alert-error">{error} <button className="btn btn-secondary" onClick={() => { setError(''); setReintento(n => n + 1); }}>Reintentar</button></p>}
    <div className="glass-card recibo-block">
      <h2>Técnica</h2>
      <p>Es el área técnica de cada centro de despacho. No hay que indicarla: siempre es la del centro que administra el equipo.</p>
    </div>
    {talleres?.some(t => !t.puedeCambiar) && <p>Sólo puede cambiarlos quien ve todos los centros.</p>}
    {!talleres && !error && <p role="status">Cargando talleres…</p>}
    {talleres?.map(taller => {
      const actual = taller.idDependencia ? String(taller.idDependencia) : '';
      const valor = elegidas[taller.codigoIngreso] ?? actual;
      const opciones = opcionesDependencia(dependencias.filter(d => d.activo !== false || d.idDependencia === taller.idDependencia));
      return <div key={taller.codigoIngreso} className="glass-card recibo-block">
        <h2>{taller.nombre}</h2>
        <p>Área del Ministerio de Seguridad, única en la provincia: es la misma para todos los centros.{taller.codigoIngreso === '31' && ' Se llega por Suministros, que también es del Ministerio: indicá acá esa dependencia.'}</p>
        <p>Recibo {taller.codigoIngreso} · {taller.recibo}. <strong>{situacionTaller(taller)}</strong></p>
        {taller.puedeCambiar && <form className="recibo-inline" onSubmit={e => { e.preventDefault(); void guardar(taller, valor); }}>
          <label>Dependencia que recibe los equipos<SearchSelect value={valor} disabled={busy} emptyLabel="Sin indicar (se elige en cada recibo)"
            onChange={v => setElegidas(previas => ({ ...previas, [taller.codigoIngreso]: v }))} options={opciones} /></label>
          <button className="btn btn-primary" disabled={busy || valor === actual}>{busy ? 'Guardando…' : 'Guardar'}</button>
        </form>}
      </div>;
    })}
  </section>;
}

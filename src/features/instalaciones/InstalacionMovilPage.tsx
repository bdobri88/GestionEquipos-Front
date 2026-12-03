import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { useAuth } from '../../context/AuthContext';
import { parseApiError } from '../../services/errorHandler';
import { DocumentoSelector } from '../documentos/DocumentoSelector';
import { instalacionesService } from './instalacionesService';
import type { InstalacionMovil, OperacionInstalacion, PlantillaInstalacion } from './instalacionesService';
import './InstalacionMovilPage.css';

const fecha = (value: string | null) => value ? new Date(value).toLocaleString('es-AR') : 'Actual';
const accionNombre: Record<string, string> = {
  equipo_instalado: 'Equipo instalado', equipo_retirado: 'Equipo retirado',
  accesorio_instalado: 'Componente instalado', accesorio_retirado: 'Componente al centro, disponible',
  accesorio_qrt: 'Componente al centro, QRT', requisito_actualizado: 'Requisito actualizado',
};

export function InstalacionMovilPage() {
  const { id } = useParams();
  const idMovil = Number(id);
  const { hasRole } = useAuth();
  const admin = hasRole('Admin');
  const [datos, setDatos] = useState<InstalacionMovil | null>(null);
  const [plantilla, setPlantilla] = useState<PlantillaInstalacion | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [equipo, setEquipo] = useState('');
  const [accesorio, setAccesorio] = useState('');
  const [cantidad, setCantidad] = useState('1');
  const [requerida, setRequerida] = useState('1');
  const [accion, setAccion] = useState('accesorio_instalado');
  const [documento, setDocumento] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [qrtTotal, setQrtTotal] = useState<Record<number, string>>({});

  const cargar = useCallback(async () => {
    if (!Number.isSafeInteger(idMovil) || idMovil <= 0) return;
    setLoading(true); setError('');
    try {
      const instalacion = await instalacionesService.movil(idMovil);
      const modeloPlantilla = instalacion.idModeloMovil ? await instalacionesService.plantilla(instalacion.idModeloMovil) : null;
      setDatos(instalacion);
      setPlantilla(modeloPlantilla);
    } catch (e) { setError(parseApiError(e).message); }
    finally { setLoading(false); }
  }, [idMovil]);
  useEffect(() => { void cargar(); }, [cargar]);

  async function registrar(operacion: OperacionInstalacion) {
    if (busy) return;
    setBusy(true); setError(''); setNotice('');
    try {
      await instalacionesService.registrar(idMovil, operacion);
      setNotice('Operación registrada.');
      setDocumento(''); setObservaciones(''); setQrtTotal({});
      await cargar();
    } catch (e) { setError(parseApiError(e).message); }
    finally { setBusy(false); }
  }

  async function aplicarPlantilla() {
    if (busy || !plantilla?.componentes.length) return;
    if (!window.confirm('¿Aplicar la plantilla del modelo? Se reemplazarán las cantidades obligatorias configuradas en este móvil. Los equipos y componentes instalados no cambian.')) return;
    setBusy(true); setError(''); setNotice('');
    try {
      await instalacionesService.aplicarPlantilla(idMovil);
      setNotice('Plantilla aplicada. Revisá los faltantes antes de instalar componentes.');
      await cargar();
    } catch (e) { setError(parseApiError(e).message); }
    finally { setBusy(false); }
  }

  function numeroPositivo(value: string, nombre: string) {
    const n = Number(value);
    if (!Number.isSafeInteger(n) || n <= 0) throw new Error(`${nombre} debe ser un entero positivo.`);
    return n;
  }
  function nota() { return observaciones.trim() || undefined; }
  function doc(obligatorio: boolean) {
    if (!documento.trim()) {
      if (obligatorio) throw new Error('Seleccioná un documento de respaldo para retirar componentes.');
      return undefined;
    }
    return numeroPositivo(documento, 'El documento');
  }
  async function ejecutar(construir: () => OperacionInstalacion) {
    try { await registrar(construir()); } catch (e) { setError(parseApiError(e).message); }
  }
  const enviar = (e: FormEvent, construir: () => OperacionInstalacion) => { e.preventDefault(); void ejecutar(construir); };

  if (!Number.isSafeInteger(idMovil) || idMovil <= 0) return <p role="alert">ID de móvil inválido.</p>;
  const disponibles = datos?.equiposDisponibles ?? [];
  const componentesInstalados = datos?.componentes.filter(c => c.cantidadInstalada > 0) || [];
  const qrtCantidades = componentesInstalados.map(c => ({ idAccesorio: c.idAccesorio, cantidad: Number(qrtTotal[c.idAccesorio] ?? 0), instalada: c.cantidadInstalada }));
  const qrtSeleccionados = qrtCantidades.filter(c => c.cantidad > 0).map(({ idAccesorio, cantidad }) => ({ idAccesorio, cantidad }));

  return <section className="instalacion-page">
    <PageHeader title={datos?.ro != null ? `Instalación del móvil RO ${datos.ro}` : `Instalación del móvil #${idMovil}`}
      subtitle="Equipos y componentes presentes, faltantes e historial"
      actions={<Link className="btn btn-secondary" to="/moviles">Volver a móviles</Link>} />
    {error && <p role="alert" className="alert alert-error">{error}</p>}
    {notice && <p role="status" className="alert">{notice}</p>}
    {loading && !datos ? <p>Cargando instalación…</p> : datos && <>
      <div className="glass-card instalacion-block">
        <h2>Estado actual: {datos.estado === 'completa' ? 'Completa' : datos.estado === 'parcial' ? 'Parcial' : 'Sin instalar'}</h2>
        {datos.instalacionAnteriorSinConciliar && <p role="alert" className="alert alert-error">Hay componentes registrados en el esquema anterior. Verificá y cargá la instalación actual antes de usar este estado como inventario.</p>}
        <p>La instalación se considera completa cuando hay al menos un equipo y se cumplen todos los componentes obligatorios configurados.</p>
        {datos.componentes.filter(c => c.cantidadRequerida > c.cantidadInstalada).length > 0 && <p><strong>Faltan:</strong> {datos.componentes.filter(c => c.cantidadRequerida > c.cantidadInstalada).map(c => `${c.nombre} (${c.cantidadRequerida - c.cantidadInstalada})`).join(', ')}</p>}
      </div>

      {datos.idModeloMovil && <div className="glass-card instalacion-block">
        <h2>Plantilla del modelo{plantilla ? ` · ${plantilla.modelo}` : ''}</h2>
        {plantilla?.componentes.length ? <>
          <p>Requisitos preparados: {plantilla.componentes.map(c => `${c.nombre} (${c.cantidadRequerida})`).join(', ')}.</p>
          <p>Al aplicarla se actualizan las cantidades obligatorias de este móvil; no se instalan equipos ni se mueve stock.</p>
          {admin && <button className="btn btn-secondary" disabled={busy} onClick={() => void aplicarPlantilla()}>Aplicar plantilla a este móvil</button>}
        </> : <p>Este modelo todavía no tiene una plantilla configurada.</p>}
        {admin && <p><Link to={`/modelos-movil/${datos.idModeloMovil}/plantilla-instalacion`}>Editar plantilla del modelo</Link></p>}
      </div>}

      <div className="glass-card instalacion-block">
        <h2>Equipos instalados</h2>
        {datos.equiposActuales.length ? <ul>{datos.equiposActuales.map(e => <li key={e.idEquipo}>
          <strong>{e.serie}</strong> · desde {fecha(e.desde)}
          {admin && <button className="btn btn-secondary" disabled={busy} onClick={() => void ejecutar(() => ({ accion: 'equipo_retirado', idEquipo: e.idEquipo, idDocumento: doc(false), observaciones: nota() }))}>Retirar</button>}
        </li>)}</ul> : <p>No hay equipos instalados.</p>}
        {admin && <form className="instalacion-form" onSubmit={e => enviar(e, () => ({ accion: 'equipo_instalado', idEquipo: numeroPositivo(equipo, 'El equipo'), idDocumento: doc(false), observaciones: nota() }))}>
          <label>Equipo móvil disponible en custodia de la dependencia<select value={equipo} onChange={e => setEquipo(e.target.value)} required><option value="">Seleccionar equipo</option>{disponibles.map(e => <option key={e.idEquipo} value={e.idEquipo}>{e.serie} · #{e.idEquipo}</option>)}</select></label>
          <button className="btn btn-primary" disabled={busy || !equipo}>Registrar instalación</button>
        </form>}
      </div>

      <div className="glass-card instalacion-block">
        <h2>Componentes del móvil</h2>
        <div className="instalacion-scroll"><table><thead><tr><th>Componente</th><th>Obligatorios</th><th>Instalados</th><th>Libres en dependencia</th><th>QRT en centro</th><th>Situación</th></tr></thead><tbody>
          {datos.componentes.map(c => <tr key={c.idAccesorio}><td>{c.nombre}</td><td>{c.cantidadRequerida}</td><td>{c.cantidadInstalada}</td><td>{c.cantidadLibreDependencia}</td><td>{c.cantidadQrtCentro}</td><td>{c.cantidadInstalada < c.cantidadRequerida ? 'Faltante' : c.cantidadInstalada > 0 ? 'Presente' : 'Opcional ausente'}</td></tr>)}
        </tbody></table></div>
        {admin && <>
          <form className="instalacion-form" onSubmit={e => enviar(e, () => {
            const n = Number(requerida);
            if (!Number.isSafeInteger(n) || n < 0) throw new Error('La cantidad obligatoria debe ser un entero no negativo.');
            return { accion: 'requisito_actualizado', idAccesorio: numeroPositivo(accesorio, 'El componente'), cantidad: n, observaciones: nota() };
          })}>
            <label>Componente<select value={accesorio} onChange={e => { setAccesorio(e.target.value); const c = datos.componentes.find(item => item.idAccesorio === Number(e.target.value)); setRequerida(String(c?.cantidadRequerida ?? 0)); }} required><option value="">Seleccionar componente</option>{datos.componentes.map(c => <option key={c.idAccesorio} value={c.idAccesorio}>{c.nombre}</option>)}</select></label>
            <label>Cantidad obligatoria<input type="number" min="0" step="1" value={requerida} onChange={e => setRequerida(e.target.value)} required /></label>
            <button className="btn btn-secondary" disabled={busy || !accesorio}>Guardar requisito</button>
          </form>
          <form className="instalacion-form" onSubmit={e => enviar(e, () => ({ accion, idAccesorio: numeroPositivo(accesorio, 'El componente'), cantidad: numeroPositivo(cantidad, 'La cantidad'), idDocumento: doc(accion !== 'accesorio_instalado'), observaciones: nota() }))}>
            <label>Operación<select value={accion} onChange={e => setAccion(e.target.value)}><option value="accesorio_instalado">Instalar desde la dependencia</option><option value="accesorio_retirado">Retirar al centro · disponible</option><option value="accesorio_qrt">Retirar al centro · QRT</option></select></label>
            <label>Cantidad<input type="number" min="1" step="1" value={cantidad} onChange={e => setCantidad(e.target.value)} required /></label>
            <button className="btn btn-primary" disabled={busy || !accesorio}>Registrar componente</button>
          </form>
        </>}
      </div>

      {admin && <div className="glass-card instalacion-block">
        <h2>Desinstalación total</h2>
        <p>Se retiran todos los equipos y componentes. Indicá las unidades QRT; el resto vuelve disponible al centro de despacho.</p>
        {componentesInstalados.map(c => <label className="instalacion-qrt" key={c.idAccesorio}>{c.nombre} · instaladas: {c.cantidadInstalada}
          <input type="number" min="0" max={c.cantidadInstalada} step="1" value={qrtTotal[c.idAccesorio] ?? '0'} onChange={e => setQrtTotal({ ...qrtTotal, [c.idAccesorio]: e.target.value })} /> QRT
        </label>)}
        <button className="btn btn-danger" disabled={busy || (!componentesInstalados.length && !datos.equiposActuales.length)} onClick={() => {
          if (!window.confirm('¿Registrar la desinstalación total de este móvil?')) return;
          void ejecutar(() => {
          if (qrtCantidades.some(q => !Number.isSafeInteger(q.cantidad) || q.cantidad < 0 || q.cantidad > q.instalada)) throw new Error('Revisá las cantidades QRT.');
          return { accion: 'desinstalacion_total', componentesQrt: qrtSeleccionados, idDocumento: doc(componentesInstalados.length > 0), observaciones: nota() };
          });
        }}>Registrar desinstalación total</button>
      </div>}

      {admin && <div className="glass-card instalacion-block instalacion-form">
        <DocumentoSelector value={documento} onChange={setDocumento} disabled={busy} label="Documento de respaldo (obligatorio al retirar componentes)" />
        <label>Observaciones de la próxima operación<textarea value={observaciones} maxLength={2000} onChange={e => setObservaciones(e.target.value)} /></label>
      </div>}

      <div className="glass-card instalacion-block"><h2>Historial de equipos</h2>
        {datos.historialEquipos.length ? <div className="instalacion-scroll"><table><thead><tr><th>Serie</th><th>Desde</th><th>Hasta</th></tr></thead><tbody>{datos.historialEquipos.map(h => <tr key={h.idHistorialEquipo}><td>{h.serie}</td><td>{fecha(h.desde)}</td><td>{fecha(h.hasta)}</td></tr>)}</tbody></table></div> : <p>Todavía no hay equipos en el historial.</p>}
      </div>
      <div className="glass-card instalacion-block"><h2>Operaciones registradas</h2>
        {datos.eventos.length ? <div className="instalacion-scroll"><table><thead><tr><th>Fecha</th><th>Operación</th><th>Elemento</th><th>Cantidad</th><th>Destino</th><th>Documento</th><th>Responsable</th><th>Observaciones</th></tr></thead><tbody>{datos.eventos.map(ev => <tr key={ev.idEvento}><td>{fecha(ev.fecha)}</td><td>{accionNombre[ev.accion] || ev.accion}</td><td>{ev.idEquipo ? `Equipo #${ev.idEquipo}` : ev.idAccesorio ? datos.componentes.find(c => c.idAccesorio === ev.idAccesorio)?.nombre || `Accesorio #${ev.idAccesorio}` : '—'}</td><td>{ev.cantidad}</td><td>{ev.idDependenciaDestino ? `Centro #${ev.idDependenciaDestino}` : '—'}</td><td>{ev.idDocumento ?? '—'}</td><td>#{ev.creadoPor}</td><td>{ev.observaciones || '—'}</td></tr>)}</tbody></table></div> : <p>Todavía no hay operaciones.</p>}
      </div>
    </>}
  </section>;
}

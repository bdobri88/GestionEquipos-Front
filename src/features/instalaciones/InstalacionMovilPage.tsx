import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { useAuth } from '../../context/AuthContext';
import { parseApiError } from '../../services/errorHandler';
import { DocumentoSelector } from '../documentos/DocumentoSelector';
import { ADMINISTRAN, INSTALAN, OPERAN } from '../../permisos';
import { instalacionesService } from './instalacionesService';
import type { InstalacionMovil, OperacionInstalacion, PlantillaInstalacion } from './instalacionesService';
import './InstalacionMovilPage.css';

/** Un equipo cargado como fijo se puede instalar, pero hay que corregir su tipo. */
const esFijo = (e?: { tipoInstalacion: string | null }) => e?.tipoInstalacion === 'Fija';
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
  const puedeInstalar = hasRole(INSTALAN);
  const configura = hasRole(OPERAN);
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
  const [pestanaElegida, setPestana] = useState<'equipo' | 'componente' | 'retiro'>('equipo');
  const [accesorioRequisito, setAccesorioRequisito] = useState('');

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
  const elegido = disponibles.find(e => String(e.idEquipo) === equipo);
  const instala = accion === 'accesorio_instalado';
  const sinRequisitos = !!datos && !datos.componentes.some(c => c.cantidadRequerida > 0);
  const sinUnidades = !!datos && !datos.componentes.some(c => (instala ? c.cantidadLibreDependencia : c.cantidadInstalada) > 0);
  const componentesInstalados = datos?.componentes.filter(c => c.cantidadInstalada > 0) || [];
  const qrtCantidades = componentesInstalados.map(c => ({ idAccesorio: c.idAccesorio, cantidad: Number(qrtTotal[c.idAccesorio] ?? 0), instalada: c.cantidadInstalada }));
  const qrtSeleccionados = qrtCantidades.filter(c => c.cantidad > 0).map(({ idAccesorio, cantidad }) => ({ idAccesorio, cantidad }));

  const faltantes = datos?.componentes.filter(c => c.cantidadRequerida > c.cantidadInstalada) ?? [];
  // En la tabla solo los componentes que importan para este móvil: obligatorios o presentes.
  const componentesRelevantes = datos?.componentes.filter(c => c.cantidadRequerida > 0 || c.cantidadInstalada > 0) ?? [];
  const hayInstalado = !!datos && (datos.equiposActuales.length > 0 || componentesInstalados.length > 0);
  // Si se desinstaló todo, la pestaña de retiro desaparece: se vuelve a la primera.
  const pestana = pestanaElegida === 'retiro' && !hayInstalado ? 'equipo' : pestanaElegida;
  const docObligatorio = (pestana === 'componente' && accion !== 'accesorio_instalado') || (pestana === 'retiro' && componentesInstalados.length > 0);
  const estadoTexto = datos?.estado === 'completa' ? 'Completa' : datos?.estado === 'parcial' ? 'Parcial' : 'Sin instalar';
  const estadoClase = datos?.estado === 'completa' ? 'badge-operativo' : datos?.estado === 'parcial' ? 'badge-revision' : 'badge-fueraservicio';

  return <section className="instalacion-page">
    <PageHeader title={datos?.ro != null ? `Instalación del móvil RO ${datos.ro}` : `Instalación del móvil #${idMovil}`}
      subtitle="Qué tiene instalado, qué le falta y cómo registrar cambios"
      actions={<Link className="btn btn-secondary" to="/moviles">Volver a móviles</Link>} />
    {error && <p role="alert" className="alert alert-error">{error}</p>}
    {notice && <p role="status" className="alert">{notice}</p>}
    {loading && !datos ? <p>Cargando instalación…</p> : datos && <>
      {/* 1. Resumen */}
      <div className="glass-card instalacion-block instalacion-resumen">
        <div className="instalacion-resumen-estado"><span className={`badge ${estadoClase}`}>{estadoTexto}</span>
          <span>{datos.equiposActuales.length} {datos.equiposActuales.length === 1 ? 'equipo' : 'equipos'} · {componentesInstalados.length} {componentesInstalados.length === 1 ? 'tipo de componente' : 'tipos de componentes'}</span></div>
        {datos.instalacionAnteriorSinConciliar && <p role="alert" className="alert alert-error">Hay componentes registrados en el esquema anterior. Verificá y cargá la instalación actual antes de usar este estado como inventario.</p>}
        {faltantes.length > 0
          ? <p><strong>Faltan:</strong> {faltantes.map(c => `${c.nombre} (${c.cantidadRequerida - c.cantidadInstalada})`).join(', ')}</p>
          : datos.estado !== 'completa' && <p className="instalacion-ayuda">{datos.equiposActuales.length && sinRequisitos ? (configura ? 'El equipo ya quedó instalado. Para que figure Completa hay que definir los componentes obligatorios en «Configuración de la instalación», más abajo.' : 'El equipo ya quedó instalado. Para que figure Completa, Patrimonial o un administrador tiene que definir los componentes obligatorios.') : 'Queda completa con al menos un equipo y todos los componentes obligatorios.'}</p>}
      </div>

      {/* 2. Lo que tiene instalado */}
      <div className="glass-card instalacion-block">
        <h2>Instalado</h2>
        <h3>Equipos</h3>
        {datos.equiposActuales.length ? <ul className="instalacion-lista">{datos.equiposActuales.map(e => <li key={e.idEquipo}>
          <span><strong>{e.serie}</strong> · desde {fecha(e.desde)}{esFijo(e) && <> <span className="badge badge-revision">Cargado como fijo</span></>}</span>
          {puedeInstalar && <button className="catalog-accion-texto catalog-accion-peligro" disabled={busy} onClick={() => {
            if (!window.confirm(`¿Retirar el equipo ${e.serie} de este móvil?`)) return;
            void ejecutar(() => ({ accion: 'equipo_retirado', idEquipo: e.idEquipo, idDocumento: doc(false), observaciones: nota() }));
          }}>Retirar</button>}
        </li>)}</ul> : <p className="instalacion-ayuda">No tiene equipos instalados.</p>}
        {datos.equiposActuales.some(esFijo) && <p className="alert alert-warning" role="status"><span>Hay un equipo cargado como fijo instalado en este móvil. Corregí su tipo de instalación a Móvil desde <Link to="/equipos">Equipos</Link>.</span></p>}
        <h3>Componentes</h3>
        {componentesRelevantes.length ? <div className="instalacion-scroll"><table><thead><tr><th>Componente</th><th>Obligatorios</th><th>Instalados</th><th>Libres en la dependencia</th><th>Situación</th></tr></thead><tbody>
          {componentesRelevantes.map(c => <tr key={c.idAccesorio}><td>{c.nombre}</td><td>{c.cantidadRequerida}</td><td>{c.cantidadInstalada}</td><td>{c.cantidadLibreDependencia}</td>
            <td><span className={`badge ${c.cantidadInstalada < c.cantidadRequerida ? 'badge-fueraservicio' : 'badge-operativo'}`}>{c.cantidadInstalada < c.cantidadRequerida ? 'Faltante' : 'Completo'}</span></td></tr>)}
        </tbody></table></div> : <p className="instalacion-ayuda">No tiene componentes instalados ni obligatorios configurados.{configura && ' Podés definirlos en «Configuración de la instalación», más abajo.'}</p>}
      </div>

      {/* 3. Registrar un cambio: una operación a la vez */}
      {puedeInstalar && <div className="glass-card instalacion-block">
        <h2>Registrar un cambio</h2>
        <div className="instalacion-pestanas" role="tablist" aria-label="Tipo de operación">
          {([['equipo', 'Instalar equipo'], ['componente', 'Componentes'], ['retiro', 'Desinstalar todo']] as const)
            .filter(([clave]) => clave !== 'retiro' || hayInstalado)
            .map(([clave, texto]) => <button key={clave} type="button" role="tab" aria-selected={pestana === clave} className={pestana === clave ? 'activa' : ''} onClick={() => setPestana(clave)}>{texto}</button>)}
        </div>

        {pestana === 'equipo' && (disponibles.length
          ? <form className="instalacion-form" onSubmit={e => enviar(e, () => ({ accion: 'equipo_instalado', idEquipo: numeroPositivo(equipo, 'El equipo'), idDocumento: doc(false), observaciones: nota() }))}>
              <label>Equipo disponible en la dependencia del móvil<select value={equipo} onChange={e => setEquipo(e.target.value)} required><option value="">Seleccionar equipo</option>{([['Móviles', disponibles.filter(e => !esFijo(e))], ['Cargados como fijos', disponibles.filter(esFijo)]] as const).map(([titulo, lista]) => lista.length > 0 && <optgroup key={titulo} label={titulo}>{lista.map(e => <option key={e.idEquipo} value={e.idEquipo}>{e.serie}</option>)}</optgroup>)}</select></label>
              <button className="btn btn-primary" disabled={busy || !elegido}>Instalar equipo</button>
              {esFijo(elegido) && <p className="alert alert-warning instalacion-aviso" role="alert">{elegido!.serie} está cargado como equipo fijo. Lo podés instalar igual, pero después hay que corregir su tipo de instalación a Móvil desde Equipos.</p>}
            </form>
          : <p className="instalacion-ayuda">No hay equipos móviles ni fijos disponibles en custodia de la dependencia de este móvil. Primero hay que asignarle uno a esa dependencia desde Equipos.</p>)}

        {pestana === 'componente' && (datos.componentes.length
          ? <form className="instalacion-form" onSubmit={e => enviar(e, () => ({ accion, idAccesorio: numeroPositivo(accesorio, 'El componente'), cantidad: numeroPositivo(cantidad, 'La cantidad'), idDocumento: doc(accion !== 'accesorio_instalado'), observaciones: nota() }))}>
              <label>Qué hacer<select value={accion} onChange={e => { setAccion(e.target.value); setAccesorio(''); }}><option value="accesorio_instalado">Instalar · sale del stock de la dependencia</option><option value="accesorio_retirado">Retirar, sirve · vuelve disponible al centro</option><option value="accesorio_qrt">Retirar, no sirve · va al centro como QRT</option></select></label>
              <label>Componente<select value={accesorio} onChange={e => setAccesorio(e.target.value)} required><option value="">Seleccionar componente</option>{datos.componentes.map(c => { const hay = instala ? c.cantidadLibreDependencia : c.cantidadInstalada; return <option key={c.idAccesorio} value={c.idAccesorio} disabled={hay <= 0}>{c.nombre} ({instala ? 'libres' : 'instalados'}: {hay})</option>; })}</select></label>
              <label className="instalacion-corto">Cantidad<input type="number" min="1" step="1" value={cantidad} onChange={e => setCantidad(e.target.value)} required /></label>
              <button className="btn btn-primary" disabled={busy || !accesorio}>Registrar</button>
              {sinUnidades && <p className="instalacion-ayuda instalacion-aviso">{instala ? 'La dependencia de este móvil no tiene componentes libres. Primero hay que cargarle stock desde el centro de despacho. El equipo se puede instalar igual, sin componentes.' : 'Este móvil no tiene componentes instalados para retirar.'}</p>}
            </form>
          : <p className="instalacion-ayuda">No hay componentes cargados en Accesorios.</p>)}

        {pestana === 'retiro' && hayInstalado && <div>
          <p>Se retiran todos los equipos y componentes del móvil. Indicá cuántas unidades van a QRT; el resto vuelve disponible al centro de despacho.</p>
          {componentesInstalados.map(c => <label className="instalacion-qrt" key={c.idAccesorio}>{c.nombre} · instaladas: {c.cantidadInstalada}
            <input type="number" min="0" max={c.cantidadInstalada} step="1" value={qrtTotal[c.idAccesorio] ?? '0'} onChange={e => setQrtTotal({ ...qrtTotal, [c.idAccesorio]: e.target.value })} /> a QRT
          </label>)}
          <button className="btn btn-danger" disabled={busy} onClick={() => {
            if (!window.confirm('¿Registrar la desinstalación total de este móvil?')) return;
            void ejecutar(() => {
              if (qrtCantidades.some(q => !Number.isSafeInteger(q.cantidad) || q.cantidad < 0 || q.cantidad > q.instalada)) throw new Error('Revisá las cantidades QRT.');
              return { accion: 'desinstalacion_total', componentesQrt: qrtSeleccionados, idDocumento: doc(componentesInstalados.length > 0), observaciones: nota() };
            });
          }}>Desinstalar todo</button>
        </div>}

        {(pestana !== 'equipo' || disponibles.length > 0) && (pestana !== 'componente' || datos.componentes.length > 0) && <div className="instalacion-form instalacion-respaldo">
          <DocumentoSelector value={documento} onChange={setDocumento} disabled={busy} required={docObligatorio}
            label={docObligatorio ? 'Documento de respaldo (obligatorio para retirar componentes)' : 'Documento de respaldo (opcional)'} />
          <label>Observaciones (opcional)<textarea value={observaciones} maxLength={2000} rows={2} onChange={e => setObservaciones(e.target.value)} /></label>
        </div>}
      </div>}

      {/* 4. Configuración: se usa poco, queda plegada */}
      {configura && datos.modificable !== false && <details className="glass-card instalacion-block instalacion-plegable">
        <summary>Configuración de la instalación</summary>
        {datos.idModeloMovil && <>
          <h3>Plantilla del modelo{plantilla ? ` · ${plantilla.modelo}` : ''}</h3>
          {plantilla?.componentes.length ? <>
            <p>Componentes obligatorios del modelo: {plantilla.componentes.map(c => `${c.nombre} (${c.cantidadRequerida})`).join(', ')}.</p>
            <p className="instalacion-ayuda">Aplicarla copia esas cantidades a este móvil; no instala equipos ni mueve stock.</p>
            <button className="btn btn-secondary" disabled={busy} onClick={() => void aplicarPlantilla()}>Aplicar plantilla a este móvil</button>
          </> : <p className="instalacion-ayuda">Este modelo todavía no tiene una plantilla.</p>}
          <p><Link to={`/modelos-movil/${datos.idModeloMovil}/plantilla-instalacion`}>{hasRole(ADMINISTRAN) ? 'Editar' : 'Ver'} la plantilla del modelo</Link></p>
        </>}
        <h3>Cantidad obligatoria de un componente en este móvil</h3>
        <form className="instalacion-form" onSubmit={e => enviar(e, () => {
          const n = Number(requerida);
          if (!Number.isSafeInteger(n) || n < 0) throw new Error('La cantidad obligatoria debe ser un entero no negativo.');
          return { accion: 'requisito_actualizado', idAccesorio: numeroPositivo(accesorioRequisito, 'El componente'), cantidad: n, observaciones: nota() };
        })}>
          <label>Componente<select value={accesorioRequisito} onChange={e => { setAccesorioRequisito(e.target.value); const c = datos.componentes.find(item => item.idAccesorio === Number(e.target.value)); setRequerida(String(c?.cantidadRequerida ?? 0)); }} required><option value="">Seleccionar componente</option>{datos.componentes.map(c => <option key={c.idAccesorio} value={c.idAccesorio}>{c.nombre}</option>)}</select></label>
          <label className="instalacion-corto">Cantidad obligatoria<input type="number" min="0" step="1" value={requerida} onChange={e => setRequerida(e.target.value)} required /></label>
          <button className="btn btn-secondary" disabled={busy || !accesorioRequisito}>Guardar</button>
        </form>
      </details>}

      {/* 5. Historial, plegado */}
      <details className="glass-card instalacion-block instalacion-plegable">
        <summary>Historial ({datos.historialEquipos.length} {datos.historialEquipos.length === 1 ? 'equipo' : 'equipos'}, {datos.eventos.length} {datos.eventos.length === 1 ? 'operación' : 'operaciones'})</summary>
        <h3>Equipos que pasaron por el móvil</h3>
        {datos.historialEquipos.length ? <div className="instalacion-scroll"><table><thead><tr><th>Serie</th><th>Desde</th><th>Hasta</th></tr></thead><tbody>{datos.historialEquipos.map(h => <tr key={h.idHistorialEquipo}><td>{h.serie}</td><td>{fecha(h.desde)}</td><td>{fecha(h.hasta)}</td></tr>)}</tbody></table></div> : <p className="instalacion-ayuda">Todavía no hay equipos en el historial.</p>}
        <h3>Operaciones registradas</h3>
        {datos.eventos.length ? <div className="instalacion-scroll"><table><thead><tr><th>Fecha</th><th>Operación</th><th>Elemento</th><th>Cantidad</th><th>Destino</th><th>Documento</th><th>Responsable</th><th>Observaciones</th></tr></thead><tbody>{datos.eventos.map(ev => <tr key={ev.idEvento}><td>{fecha(ev.fecha)}</td><td>{accionNombre[ev.accion] || ev.accion}</td><td>{ev.idEquipo ? `Equipo #${ev.idEquipo}` : ev.idAccesorio ? datos.componentes.find(c => c.idAccesorio === ev.idAccesorio)?.nombre || `Accesorio #${ev.idAccesorio}` : '—'}</td><td>{ev.cantidad}</td><td>{ev.idDependenciaDestino ? `Centro #${ev.idDependenciaDestino}` : '—'}</td><td>{ev.idDocumento ?? '—'}</td><td>#{ev.creadoPor}</td><td>{ev.observaciones || '—'}</td></tr>)}</tbody></table></div> : <p className="instalacion-ayuda">Todavía no hay operaciones.</p>}
      </details>
    </>}
  </section>;
}

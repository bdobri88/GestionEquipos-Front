import { useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../../components/common/PageHeader';
import { SearchSelect } from '../../../components/common/SearchSelect';
import '../../../components/common/CatalogPage.css';
import { parseApiError } from '../../../services/errorHandler';
import { usuariosService } from '../services/usuariosService';
import { efectivosService } from '../../efectivos/services/efectivosService';
import { dependenciasService } from '../../dependencias/services/dependenciasService';
import { useAuth } from '../../../context/AuthContext';
import { alcanceInicial, alcanceParaRol, datosAlcance, estaLimitado, informaAlcance, opcionesAlcance, textoAlcance, TODOS_LOS_CENTROS } from '../usuarioAlcance';
import type { IDependencia } from '../../../types/dependencia.types';
import type { IUsuario } from '../../../types/usuario.types';
import type { IEfectivo } from '../../../types/efectivo.types';
import { talleresService } from '../../talleres/talleresService';
import type { Taller } from '../../talleres/talleresService';
import { ROLES, nombreRol } from '../../../permisos';

const nombre = (usuario: IUsuario) => usuario.nombreCompleto || `Usuario #${usuario.idUsuario}`;

export function UsuariosList() {
  const { user } = useAuth();
  const [usuarios, setUsuarios] = useState<IUsuario[]>([]);
  const [efectivos, setEfectivos] = useState<IEfectivo[]>([]);
  const [dependencias, setDependencias] = useState<IDependencia[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [estado, setEstado] = useState('todos');
  const [target, setTarget] = useState<IUsuario | null>(null);
  const [baja, setBaja] = useState<IUsuario | null>(null);
  const [idEfectivo, setIdEfectivo] = useState('');
  const [rol, setRol] = useState('User');
  const [alcance, setAlcance] = useState('');
  const [talleres, setTalleres] = useState<Taller[]>([]);
  const [taller, setTaller] = useState('');
  const [activo, setActivo] = useState(true);
  const [password, setPassword] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const formDialog = useRef<HTMLDialogElement>(null);
  const bajaDialog = useRef<HTMLDialogElement>(null);
  const request = useRef({ version: 0 });

  const cargar = useCallback(async () => {
    const version = ++request.current.version;
    setLoading(true);
    setError('');
    try {
      const [users, personnel, units] = await Promise.all([usuariosService.list(), efectivosService.getEfectivos(), dependenciasService.getDependencias()]);
      if (version === request.current.version) {
        setUsuarios(users);
        setEfectivos(personnel);
        setDependencias(units);
      }
    } catch (err) {
      if (version === request.current.version) setError(parseApiError(err).message);
    } finally {
      if (version === request.current.version) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const pending = request.current;
    const version = ++pending.version;
    Promise.all([usuariosService.list(), efectivosService.getEfectivos(), dependenciasService.getDependencias()]).then(([users, personnel, units]) => {
      if (version === pending.version) { setUsuarios(users); setEfectivos(personnel); setDependencias(units); }
    }).catch(err => {
      if (version === pending.version) setError(parseApiError(err).message);
    }).finally(() => {
      if (version === pending.version) setLoading(false);
    });
    return () => { pending.version++; };
  }, []);

  // Si falla, sólo no se puede asignar el rol Taller.
  useEffect(() => {
    let vigente = true;
    talleresService.list().then(lista => { if (vigente) setTalleres(lista); }).catch(() => undefined);
    return () => { vigente = false; };
  }, []);

  const yo = usuarios.find(u => u.legajo != null && u.legajo === user?.legajo);
  const esTaller = rol === 'Taller';
  const alcances = opcionesAlcance(dependencias, yo, target, rol);
  const roles = ROLES.filter(r => r.value !== 'Taller' || target?.rol === 'Taller' || (talleres.length > 0 && !estaLimitado(yo)));
  const disponibles = efectivos.filter(ef => !usuarios.some(u => u.idEfectivo === ef.idEfectivo));
  const visibles = usuarios.filter(u =>
    `${nombre(u)} ${u.legajo ?? ''} ${nombreRol(u.rol)} ${informaAlcance(u) ? textoAlcance(u) : ''}`.toLocaleLowerCase('es').includes(busqueda.trim().toLocaleLowerCase('es')) &&
    (estado === 'todos' || (estado === 'activos' ? u.activo === true : u.activo === false))
  );

  function abrir(usuario: IUsuario | null) {
    setTarget(usuario);
    setIdEfectivo('');
    setRol(usuario?.rol ?? 'User');
    setAlcance(alcanceInicial(opcionesAlcance(dependencias, yo, usuario, usuario?.rol ?? 'User'), usuario));
    setTaller(usuario?.codigoTaller ?? '');
    setActivo(usuario?.activo === true);
    setPassword('');
    setConfirmacion('');
    setFormError('');
    setNotice('');
    formDialog.current?.showModal();
  }

  function cambiarRol(nuevo: string) {
    setRol(nuevo);
    setAlcance(actual => alcanceParaRol(actual, opcionesAlcance(dependencias, yo, target, nuevo)));
  }

  function cerrar() {
    formDialog.current?.close();
    setPassword('');
    setConfirmacion('');
  }

  async function guardar(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setFormError('');
    if (!target && !disponibles.some(ef => ef.idEfectivo === Number(idEfectivo))) {
      setFormError('Seleccioná un efectivo sin cuenta asignada.');
      return;
    }
    if ((!target || password !== '') && (password.length < 12 || new Set(password).size < 5 || /^[\d\s]+$/.test(password))) {
      setFormError('La contraseña debe tener al menos 12 caracteres, sin repetir siempre los mismos y no solo números.');
      return;
    }
    if (password !== confirmacion) { setFormError('Las contraseñas no coinciden.'); return; }
    if (!roles.some(r => r.value === rol)) { setFormError('Seleccioná un rol válido.'); return; }
    if (esTaller && !taller) { setFormError('Elegí en qué taller trabaja.'); return; }
    if (!esTaller && alcances.length && !alcance) { setFormError('Elegí de qué centro ve los equipos.'); return; }
    const alcanceElegido = (usuario: IUsuario | null) => esTaller ? { codigoTaller: taller } : datosAlcance(alcance, usuario);
    setBusy(true);
    try {
      if (target) {
        await usuariosService.update(target.idUsuario, {
          idUsuario: target.idUsuario, rol: rol.trim(), activo, ...alcanceElegido(target),
          ...(password !== '' ? { nuevaContraseña: password } : {}),
        });
      } else {
        await usuariosService.create({ idEfectivo: Number(idEfectivo), rol: rol.trim(), contraseña: password, ...alcanceElegido(null) });
      }
      cerrar();
      setNotice('Usuario guardado correctamente.');
      await cargar();
    } catch (err) { setFormError(parseApiError(err).message); }
    finally { setBusy(false); }
  }

  async function desactivar() {
    if (!baja || busy) return;
    setBusy(true);
    setFormError('');
    try {
      await usuariosService.remove(baja.idUsuario);
      bajaDialog.current?.close();
      setNotice('Usuario desactivado correctamente.');
      await cargar();
    } catch (err) { setFormError(parseApiError(err).message); }
    finally { setBusy(false); }
  }

  return <section className="catalog-page">
    <PageHeader title="Usuarios" subtitle="Cuentas de acceso asociadas al personal policial" actions={
      <button className="btn btn-primary" disabled={loading || busy || !!error} onClick={() => abrir(null)}>Agregar usuario</button>
    } />
    <div className="catalog-toolbar glass-card">
      <label>Buscar<input className="form-input" value={busqueda} onChange={e => setBusqueda(e.target.value)} placeholder="Nombre, legajo, rol o centro" /></label>
      <label>Estado<select className="form-select" value={estado} onChange={e => setEstado(e.target.value)}><option value="todos">Todos</option><option value="activos">Activos</option><option value="inactivos">Inactivos</option></select></label>
      <button className="btn btn-secondary" disabled={loading || busy} onClick={() => void cargar()}>Actualizar</button>
    </div>
    {notice && <p role="status">{notice}</p>}
    {error && <div className="alert alert-error" role="alert">{error} Usá Actualizar para reintentar.</div>}
    {loading ? <p role="status">Cargando…</p> : !error && <>
      <p>{visibles.length} usuarios</p>
      {!visibles.length && <p className="glass-card catalog-empty">No hay usuarios para mostrar.</p>}
      <div className="catalog-grid">{visibles.map(u => <article className="glass-card catalog-item" key={u.idUsuario}>
        <h2>{nombre(u)}</h2>
        <span className={`badge ${u.activo === null ? '' : u.activo ? 'badge-operativo' : 'badge-fueraservicio'}`}>{u.activo === null ? 'Estado sin informar' : u.activo ? 'Activo' : 'Inactivo'}</span>
        <div className="catalog-details"><p>Legajo: {u.legajo ?? 'Sin informar'}</p><p>Rol: {nombreRol(u.rol)}</p>{informaAlcance(u) && <p>Ve equipos de: {textoAlcance(u)}</p>}</div>
        <div className="catalog-actions">
          <button className="btn btn-secondary" disabled={busy} onClick={() => abrir(u)}>Editar</button>
          {u.activo === true && <button className="btn btn-danger" disabled={busy} onClick={() => { setBaja(u); setFormError(''); setNotice(''); bajaDialog.current?.showModal(); }}><span aria-hidden="true">🗑️</span> Dar de Baja</button>}
        </div>
      </article>)}</div>
    </>}
    <dialog ref={formDialog} className="catalog-dialog" aria-labelledby="usuario-title" onCancel={e => { if (busy) e.preventDefault(); else cerrar(); }} onClose={() => { setPassword(''); setConfirmacion(''); }}>
      <h2 id="usuario-title">{target ? 'Editar usuario' : 'Agregar usuario'}</h2>
      {!target && !disponibles.length ? <>
        <p>Cada usuario se crea a partir de un efectivo, y todos los efectivos cargados ya tienen cuenta.</p>
        <p>Primero agregá a la persona en <strong>Personal policial</strong> y después volvé acá para crearle el usuario. Si la cuenta ya existe pero está inactiva, reactivala desde Editar.</p>
        <div className="catalog-actions">
          <button className="btn btn-secondary" type="button" onClick={cerrar}>Cerrar</button>
          <Link className="btn btn-primary" to="/efectivos">Ir a Personal policial</Link>
        </div>
      </> : <form onSubmit={guardar}>
        {target ? <p>{nombre(target)} · Legajo: {target.legajo ?? 'Sin informar'}</p> : <div className="form-group">
          <label className="form-label" htmlFor="usuario-efectivo">Efectivo *</label>
          <SearchSelect id="usuario-efectivo" value={idEfectivo} onChange={setIdEfectivo} required disabled={busy}
            placeholder="Buscá por legajo o apellido…"
            options={disponibles.map(ef => ({ value: String(ef.idEfectivo), label: `${ef.legajo} — ${ef.apellido}, ${ef.nombres}` }))} />
        </div>}
        <div className="form-group"><label className="form-label" htmlFor="usuario-rol">Rol *</label>
          <select id="usuario-rol" className="form-select" value={rol} onChange={e => cambiarRol(e.target.value)} required aria-describedby="usuario-rol-ayuda" disabled={busy}>{roles.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}</select>
          <p id="usuario-rol-ayuda">{roles.find(r => r.value === rol)?.ayuda}</p>
        </div>
        {esTaller && <div className="form-group"><label className="form-label" htmlFor="usuario-taller">Taller *</label>
          <select id="usuario-taller" className="form-select" value={taller} onChange={e => setTaller(e.target.value)} required disabled={busy}>
            {!taller && <option value="">Elegí un taller…</option>}
            {talleres.map(t => <option key={t.codigoIngreso} value={t.codigoIngreso}>{t.nombre}</option>)}
          </select>
        </div>}
        {!esTaller && alcances.length > 0 && <div className="form-group"><label className="form-label" htmlFor="usuario-alcance">Ve equipos de *</label>
          <select id="usuario-alcance" className="form-select" value={alcance} onChange={e => setAlcance(e.target.value)} required aria-describedby="usuario-alcance-ayuda" disabled={busy}>
            {!alcance && <option value="">Elegí un centro…</option>}
            {alcances.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <p id="usuario-alcance-ayuda">Solo va a trabajar con esos equipos.{alcances.some(o => o.value === TODOS_LOS_CENTROS) && ' «Todos los centros» es para quien controla a todos, como el Ministerio.'}</p>
        </div>}
        <div className="form-group"><label className="form-label" htmlFor="usuario-password">{target ? 'Nueva contraseña (opcional)' : 'Contraseña *'}</label>
          <input id="usuario-password" className="form-input" type="password" autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} required={!target} minLength={12} aria-describedby="usuario-password-ayuda" disabled={busy} />
          <p id="usuario-password-ayuda">12 caracteres o más, no solo números. Una frase corta sirve.</p>
          {target && <p>Dejá los campos de contraseña vacíos para conservar la actual.</p>}
        </div>
        <div className="form-group"><label className="form-label" htmlFor="usuario-confirmacion">Confirmar contraseña</label>
          <input id="usuario-confirmacion" className="form-input" type="password" autoComplete="new-password" value={confirmacion} onChange={e => setConfirmacion(e.target.value)} required={!target || !!password} disabled={busy} />
        </div>
        {target && <label><input type="checkbox" checked={activo} onChange={e => setActivo(e.target.checked)} disabled={busy} /> Activo</label>}
        {formError && <div className="alert alert-error" role="alert">{formError}</div>}
        <div className="catalog-actions"><button className="btn btn-secondary" type="button" disabled={busy} onClick={cerrar}>Cancelar</button><button className="btn btn-primary" disabled={busy}>{busy ? 'Guardando…' : 'Guardar'}</button></div>
      </form>}
    </dialog>
    <dialog ref={bajaDialog} className="catalog-dialog" aria-labelledby="usuario-baja-title" onCancel={e => { if (busy) e.preventDefault(); }}>
      <h2 id="usuario-baja-title">Dar de baja al usuario</h2>
      <p>¿Querés desactivar la cuenta de {baja && nombre(baja)}? Podrás reactivarla desde Editar.</p>
      {formError && <div className="alert alert-error" role="alert">{formError}</div>}
      <div className="catalog-actions"><button className="btn btn-secondary" disabled={busy} onClick={() => bajaDialog.current?.close()}>Cancelar</button><button className="btn btn-danger" disabled={busy} onClick={() => void desactivar()}>{busy ? 'Desactivando…' : 'Confirmar baja'}</button></div>
    </dialog>
  </section>;
}

import { useAuth } from '../../context/AuthContext';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { PageHeader } from './PageHeader';
import { SearchSelect } from './SearchSelect';

/** Desde este largo, los desplegables pasan a tener buscador. */
const MIN_OPCIONES_BUSCADOR = 12;
import { parseApiError } from '../../services/errorHandler';
import './CatalogPage.css';
import { observacionesService } from '../../features/observaciones/services/observacionesService';
import { ObservacionesResumen } from '../../features/observaciones/components/ObservacionesResumen';
import type { TipoEntidadObservada } from '../../types/observacion.types';

export interface CatalogField {
  name: string;
  label: string;
  type?: 'text' | 'date' | 'datetime-local' | 'textarea' | 'number' | 'select';
  min?: number;
  max?: number;
  options?: { value: string; label: string; disabled?: boolean }[];
  required?: boolean;
  maxLength?: number;
}
export type CatalogValues = Record<string, string>;

interface Props<T> {
  title: string;
  singular: string;
  fields: CatalogField[];
  list: () => Promise<T[]>;
  remove: (id: number) => Promise<void>;
  activate?: (id: number) => Promise<void>;
  removalMode?: 'delete' | 'deactivate';
  canEdit?: (item: T) => boolean;
  showActiveField?: boolean;
  deactivationHint?: string;
  save: (values: CatalogValues, target: T | null, activo: boolean) => Promise<void | number>;
  tipoObservaciones?: TipoEntidadObservada;
  id: (item: T) => number;
  label: (item: T) => string;
  values: (item: T | null) => CatalogValues;
  details: (item: T) => ReactNode;
  /** `reload(true)` recarga sin mostrar "Cargando…" para no desmontar diálogos abiertos. */
  extraActions?: (item: T, reload: (silent?: boolean) => Promise<void>) => ReactNode;
  searchText?: (item: T) => string;
  formHint?: string;
  belowHeader?: ReactNode;
  formReady?: boolean;
  formLoadError?: string;
  lookup?: { label: string; field: string; maxLength: number; find: (value: string) => Promise<T | null> };
  filters?: { name: string; label: string; options: { value: string; label: string }[]; value: (item: T) => string }[];
}

export function CatalogPage<T extends { activo: boolean }>(props: Props<T>) {
  const { hasRole } = useAuth();
  const canModify = hasRole('Admin');
  const deactivates = props.removalMode === 'deactivate';
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('todos');
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [target, setTarget] = useState<T | null>(null);
  const [values, setValues] = useState<CatalogValues>({});
  const [activo, setActivo] = useState(true);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<T | null>(null);
  const [observacion, setObservacion] = useState('');
  const [createdId, setCreatedId] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const deletion = useRef<HTMLDialogElement>(null);
  const request = useRef({ version: 0 });
  const [lookupValue, setLookupValue] = useState('');
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [found, setFound] = useState<T | null>(null);
  const lookupLock = useRef(false);
  const lookupInput = useRef<HTMLInputElement>(null);
  const lookupDialog = useRef<HTMLDialogElement>(null);
  const { list } = props;

  async function reload(silent = false) {
    const version = ++request.current.version;
    if (!silent) { setLoading(true); setError(''); }
    try {
      const result = await list();
      if (version === request.current.version) { setItems(result); if (silent) setError(''); }
    } catch (err) {
      if (version === request.current.version && !silent) setError(parseApiError(err).message);
    } finally {
      if (version === request.current.version && !silent) setLoading(false);
    }
  }

  useEffect(() => {
    const pending = request.current;
    void reload();
    return () => { pending.version++; };
    // The service list function is stable across renders.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list]);

  function open(item: T | null, initialValues?: CatalogValues) {
    if (!canModify) return;
    if (item && props.canEdit && !props.canEdit(item)) return;
    setCreatedId(null);
    setObservacion('');
    setTarget(item);
    setValues({ ...props.values(item), ...initialValues });
    setActivo(item?.activo ?? true);
    setFormError('');
    setNotice('');
    dialog.current?.showModal();
  }

  async function lookup(event: FormEvent) {
    event.preventDefault();
    if (!props.lookup || lookupLock.current || busy) return;
    const value = lookupValue.trim();
    if (!value) { setLookupError('Ingresá o escaneá el número de serie.'); return; }
    lookupLock.current = true;
    setLookupBusy(true);
    setLookupError('');
    try {
      const item = await props.lookup.find(value);
      setFound(item);
      if (item) lookupDialog.current?.showModal();
      else if (canModify) open(null, { [props.lookup.field]: value });
      else setLookupError('No se encontró el equipo. Un administrador puede registrarlo.');
    } catch (err) { setLookupError(parseApiError(err).message); }
    finally {
      lookupLock.current = false;
      setLookupBusy(false);
      lookupInput.current?.focus();
      lookupInput.current?.select();
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || !canModify || (props.formReady === false && createdId === null)) return;
    setFormError('');
    const trimmed = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value.trim()]));
    if (props.fields.some(field => field.required && !trimmed[field.name])) {
      setFormError('Completá los campos obligatorios.');
      return;
    }
    setBusy(true);
    try {
      const id = createdId ?? await props.save(trimmed, target, activo);
      if (!target && props.tipoObservaciones && typeof id === 'number') {
        setCreatedId(id);
        if (observacion.trim()) await observacionesService.create({ tipoEntidad: props.tipoObservaciones, entidadId: id, texto: observacion.trim() });
      }
      dialog.current?.close();
      setNotice('Registro guardado correctamente.');
      await reload();
    } catch (err) {
      setFormError(parseApiError(err).message);
    } finally { setBusy(false); }
  }

  async function confirmDelete() {
    if (!deleteTarget || busy || !canModify) return;
    setBusy(true);
    setFormError('');
    try {
      await props.remove(props.id(deleteTarget));
      deletion.current?.close();
      setNotice(deactivates ? 'Registro dado de baja correctamente.' : 'Registro eliminado correctamente.');
      await reload();
    } catch (err) { setFormError(parseApiError(err).message); }
    finally { setBusy(false); }
  }

  async function activate(item: T) {
    if (!props.activate || item.activo || busy || !canModify) return;
    setBusy(true);
    setActionError('');
    setNotice('');
    try {
      await props.activate(props.id(item));
      setNotice('Registro dado de alta correctamente.');
      await reload();
    } catch (err) { setActionError(parseApiError(err).message); }
    finally { setBusy(false); }
  }

  const filtered = items.filter(item =>
    (props.searchText?.(item) ?? Object.values(props.values(item)).join(' ')).toLocaleLowerCase('es').includes(query.trim().toLocaleLowerCase('es')) &&
    (status === 'todos' || item.activo === (status === 'activos')) &&
    (props.filters ?? []).every(filter => !filters[filter.name] || filter.value(item) === filters[filter.name])
  );

  return <section className="catalog-page">
    <PageHeader title={props.title} subtitle={`Administración de ${props.title.toLowerCase()}`} actions={
      <button className="btn btn-primary" onClick={() => open(null)} disabled={busy || !canModify}>Agregar {props.singular}</button>
    } />
    {props.belowHeader}
    {props.lookup && <form className="catalog-toolbar glass-card" onSubmit={lookup}>
      <label>{props.lookup.label}<input ref={lookupInput} className="form-input" value={lookupValue} onChange={e => setLookupValue(e.target.value)} maxLength={props.lookup.maxLength} autoComplete="off" placeholder="Escaneá la serie y presioná Enter" readOnly={lookupBusy} /></label>
      <button className="btn btn-primary" disabled={lookupBusy || busy}>{lookupBusy ? 'Buscando…' : 'Buscar serie'}</button>
      {lookupError && <p role="alert">{lookupError}</p>}
    </form>}
    <div className="catalog-toolbar glass-card">
      <label>Buscar<input className="form-input" value={query} onChange={e => setQuery(e.target.value)} placeholder={`Buscar en ${props.title.toLowerCase()}`} /></label>
      <label>Estado<select className="form-select" value={status} onChange={e => setStatus(e.target.value)}><option value="todos">Todos</option><option value="activos">Activos</option><option value="inactivos">Inactivos</option></select></label>
      <button className="btn btn-secondary" onClick={() => void reload()} disabled={loading || busy}>Actualizar</button>
    </div>
    {!!props.filters?.length && <div className="catalog-toolbar glass-card">{props.filters.map(filter => <label key={filter.name}>{filter.label}{filter.options.length > MIN_OPCIONES_BUSCADOR
      ? <SearchSelect value={filters[filter.name] || ''} onChange={v => setFilters(prev => ({ ...prev, [filter.name]: v }))} options={filter.options} emptyLabel="Todos" />
      : <select className="form-select" value={filters[filter.name] || ''} onChange={e => setFilters(prev => ({ ...prev, [filter.name]: e.target.value }))}><option value="">Todos</option>{filter.options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select>}</label>)}</div>}
    {notice && <p role="status">{notice}</p>}
    {actionError && <div className="alert alert-error" role="alert">{actionError}</div>}
    {error && <div className="alert alert-error" role="alert">{error} Usá Actualizar para reintentar.</div>}
    {loading ? <p role="status">Cargando…</p> : !error && <>
      <p>{filtered.length} registros</p>
      {!filtered.length && <p className="glass-card catalog-empty">No hay registros para mostrar.</p>}
      <div className="catalog-grid">{filtered.map(item => <article className="glass-card catalog-item" key={props.id(item)}>
        <h2>{props.label(item)}</h2>
        <span className={`badge ${item.activo ? 'badge-operativo' : 'badge-fueraservicio'}`}>{item.activo ? 'Activo' : 'Inactivo'}</span>
        <div className="catalog-details">{props.details(item)}</div>
        <div className="catalog-actions">
          {props.extraActions?.(item, reload)}
          <button className="btn btn-secondary" disabled={busy || !canModify || (props.canEdit && !props.canEdit(item))} onClick={() => open(item)}>Editar</button>
          {!item.activo && props.activate && <button className="btn btn-primary" disabled={busy || !canModify} onClick={() => void activate(item)}><span aria-hidden="true">✅</span> Dar de Alta</button>}
          {(!deactivates || item.activo) && <button className="btn btn-danger" disabled={busy || !canModify} onClick={() => { setDeleteTarget(item); setFormError(''); setNotice(''); deletion.current?.showModal(); }}>{deactivates ? <><span aria-hidden="true">🗑️</span> Dar de Baja</> : 'Eliminar'}</button>}
        </div>
      </article>)}</div>
    </>}
    <dialog ref={lookupDialog} className="catalog-dialog" aria-labelledby="catalog-found-title" onClose={() => { lookupInput.current?.focus(); lookupInput.current?.select(); }}>
      <h2 id="catalog-found-title">{found && props.label(found)}</h2>
      {found && <>
        <span className={`badge ${found.activo ? 'badge-operativo' : 'badge-fueraservicio'}`}>{found.activo ? 'Activo' : 'Inactivo'}</span>
        <div className="catalog-details">{props.details(found)}</div>
        <div className="catalog-actions">
          {props.extraActions?.(found, reload)}
          {canModify && <button className="btn btn-secondary" onClick={() => { lookupDialog.current?.close(); open(found); }}>Editar</button>}
          <button className="btn btn-secondary" onClick={() => lookupDialog.current?.close()}>Cerrar</button>
        </div>
      </>}
    </dialog>
    <dialog ref={dialog} className="catalog-dialog" aria-labelledby="catalog-form-title" onClose={() => { lookupInput.current?.focus(); lookupInput.current?.select(); }} onCancel={e => { if (busy || createdId) e.preventDefault(); }}>
      <h2 id="catalog-form-title">{target ? 'Editar' : 'Agregar'} {props.singular}</h2>
      <form onSubmit={submit}>
        {props.formLoadError && <div className="alert alert-error" role="alert">{props.formLoadError}<button type="button" className="btn btn-secondary" disabled={loading || busy} onClick={() => void reload()}>Reintentar carga</button></div>}
        {loading && props.formReady === false && <p role="status">Cargando opciones del formulario…</p>}
        {props.formHint && <p>{props.formHint}</p>}
        <fieldset disabled={busy || createdId !== null} style={{ border: 0, padding: 0, margin: 0 }}>
        {props.fields.map(field => <div className="form-group" key={field.name}>
          <label className="form-label" htmlFor={`catalog-${field.name}`}>{field.label}{field.required ? ' *' : ''}</label>
          {field.type === 'select' && (field.options?.length ?? 0) > MIN_OPCIONES_BUSCADOR ? <SearchSelect id={`catalog-${field.name}`} required={field.required} value={values[field.name] || ''} onChange={v => setValues(prev => ({ ...prev, [field.name]: v }))}
            options={(field.options ?? []).map(option => ({ ...option, disabled: option.disabled && option.value !== values[field.name] }))}
            emptyLabel={field.required ? undefined : 'Sin asignar'} />
          : field.type === 'select' ? <select id={`catalog-${field.name}`} className="form-select" required={field.required} value={values[field.name] || ''} onChange={e => setValues(prev => ({ ...prev, [field.name]: e.target.value }))}>
            <option value="">{field.options?.length ? (field.required ? 'Seleccionar…' : 'Sin asignar') : 'Sin opciones disponibles'}</option>
            {field.options?.map(option => <option key={option.value} value={option.value} disabled={option.disabled && option.value !== values[field.name]}>{option.label}</option>)}
          </select> : field.type === 'textarea' ?
            <textarea id={`catalog-${field.name}`} className="form-input" rows={3} required={field.required} maxLength={field.maxLength} value={values[field.name] || ''} onChange={e => setValues(prev => ({ ...prev, [field.name]: e.target.value }))} disabled={busy} /> :
            <input id={`catalog-${field.name}`} className="form-input" type={field.type || 'text'} min={field.min} max={field.max} step={field.type === 'datetime-local' ? 'any' : field.type === 'number' ? 1 : undefined} required={field.required} maxLength={field.maxLength} value={values[field.name] || ''} onChange={e => setValues(prev => ({ ...prev, [field.name]: e.target.value }))} disabled={busy} />}
        </div>)}
        {target && props.showActiveField !== false && <label><input type="checkbox" checked={activo} onChange={e => setActivo(e.target.checked)} disabled={busy} /> Activo</label>}
        </fieldset>
        {!target && props.tipoObservaciones && <div className="form-group">
          <label className="form-label" htmlFor="catalog-observacion">Observación inicial (opcional)</label>
          <textarea id="catalog-observacion" className="form-input" rows={3} maxLength={4000} value={observacion} onChange={e => setObservacion(e.target.value)} disabled={busy} />
        </div>}
        {target && props.tipoObservaciones && <ObservacionesResumen tipoEntidad={props.tipoObservaciones} entidadId={props.id(target)} />}
        {createdId && <p role="status">El registro ya fue creado. La observación está pendiente; al reintentar se guardará únicamente la nota.</p>}
        {formError && <div className="alert alert-error" role="alert">{formError}</div>}
        <div className="catalog-actions">
          <button className="btn btn-secondary" type="button" disabled={busy} onClick={() => { dialog.current?.close(); if (createdId) void reload(); }}>{createdId ? 'Cerrar sin guardar la observación' : 'Cancelar'}</button>
          <button className="btn btn-primary" disabled={busy || (props.formReady === false && createdId === null)}>{busy ? 'Guardando…' : 'Guardar'}</button>
        </div>
      </form>
    </dialog>
    <dialog ref={deletion} className="catalog-dialog" aria-labelledby="catalog-delete-title" onCancel={e => { if (busy) e.preventDefault(); }}>
      <h2 id="catalog-delete-title">{deactivates ? 'Dar de baja' : 'Eliminar'} {props.singular}</h2>
      <p>{deactivates ? '¿Querés dar de baja' : '¿Querés eliminar'} «{deleteTarget && props.label(deleteTarget)}»? {deactivates ? (props.deactivationHint ?? 'Se conservarán sus datos y observaciones. Podés reactivarlo desde Editar.') : 'Esta acción es permanente.'}</p>
      {formError && <div className="alert alert-error" role="alert">{formError}</div>}
      <div className="catalog-actions">
        <button className="btn btn-secondary" disabled={busy} onClick={() => deletion.current?.close()}>Cancelar</button>
        <button className="btn btn-danger" disabled={busy} onClick={() => void confirmDelete()}>{busy ? (deactivates ? 'Dando de baja…' : 'Eliminando…') : (deactivates ? 'Confirmar baja' : 'Confirmar eliminación')}</button>
      </div>
    </dialog>
  </section>;
}

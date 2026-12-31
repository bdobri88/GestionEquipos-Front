import { useAuth } from '../../context/AuthContext';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { ADMINISTRAN } from '../../permisos';
import type { UserRole } from '../../types/auth.types';
import { PageHeader } from './PageHeader';
import { SearchSelect } from './SearchSelect';
import { ListadoImpresion } from './ListadoImpresion';

/** Desde este largo, los desplegables pasan a tener buscador. */
const MIN_OPCIONES_BUSCADOR = 12;

/** Sin tildes ni mayúsculas, para que "policia" encuentre "POLICÍA". */
const normalizar = (texto: string) => texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('es');
import { parseApiError } from '../../services/errorHandler';
import { pedirTodas } from '../../services/listadoPagina';
import type { ConsultaPagina, Pagina } from '../../services/listadoPagina';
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
  /** Sólo se pide al agregar. */
  createOnly?: boolean;
  /** Si devuelve false según lo ya elegido, no se muestra ni se exige, y se guarda vacío. */
  visible?: (values: CatalogValues) => boolean;
}
export type CatalogValues = Record<string, string>;

/** Columna de la vista en tabla. Si el catálogo define columnas, se muestra como tabla en lugar de tarjetas. */
export interface CatalogColumn<T> {
  key: string;
  label: string;
  render: (item: T) => ReactNode;
  /** Valor para ordenar; si falta, la columna no se puede ordenar. */
  sortValue?: (item: T) => string | number | null | undefined;
  className?: string;
}

interface Props<T> {
  title: string;
  columns?: CatalogColumn<T>[];
  /** Ofrece imprimir todos los registros que cumplen los filtros. */
  printable?: boolean;
  singular: string;
  fields: CatalogField[];
  /** Trae todos los registros. Con `pagina`, carga sólo las opciones de los filtros y del formulario. */
  list: () => Promise<T[] | void>;
  /** Para listados grandes: el servidor busca, filtra, ordena y devuelve una página. No debe cambiar entre renders. */
  pagina?: (consulta: ConsultaPagina) => Promise<Pagina<T>>;
  /** Con `pagina`: relee el registro del detalle abierto. */
  obtener?: (id: number) => Promise<T>;
  /** Por qué algunos registros no se pueden modificar (los que la API marca con `modificable: false`). */
  avisoNoModificable?: string;
  remove: (id: number) => Promise<void>;
  activate?: (id: number, item: T) => Promise<void>;
  removalMode?: 'delete' | 'deactivate';
  /** Quiénes agregan y editan. Por defecto, solo administradores. Dar de baja o de alta es siempre de ellos. */
  permisos?: { agregar?: UserRole[]; editar?: UserRole[] };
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
  /** Acciones secundarias de la página, a la izquierda de "Agregar". */
  headerActions?: ReactNode;
  subtitle?: string;
  formReady?: boolean;
  formLoadError?: string;
  lookup?: { label: string; field: string; maxLength: number; find: (value: string) => Promise<T | null> };
  /** Filtros elegidos al abrir la página, por nombre. */
  initialFilters?: Record<string, string>;
  /** Filtros de la barra. `matches` permite que un ítem coincida por más de un campo (por ejemplo, varias dependencias). */
  filters?: { name: string; label: string; options: { value: string; label: string }[]; value?: (item: T) => string; matches?: (item: T, selected: string) => boolean }[];
}

/** Espera desde la última tecla antes de buscar en el servidor. */
const ESPERA_BUSQUEDA = 300;
const TAMANOS_PAGINA = [12, 24, 48, 96];
const TAMANOS_PAGINA_TABLA = [25, 50, 100, 200];
const comparador = new Intl.Collator('es', { numeric: true, sensitivity: 'base' });

export function CatalogPage<T extends { activo: boolean; modificable?: boolean }>(props: Props<T>) {
  const { hasRole } = useAuth();
  const canAdd = hasRole(props.permisos?.agregar ?? ADMINISTRAN);
  const canModify = hasRole(props.permisos?.editar ?? ADMINISTRAN);
  const canRemove = hasRole(ADMINISTRAN);
  // La API avisa cuáles son de otro centro de despacho o los usan todos.
  const puedeEditar = (item: T) => canModify && item.modificable !== false && (!props.canEdit || props.canEdit(item));
  const puedeDarDeBaja = (item: T) => canRemove && item.modificable !== false;
  const ajeno = (item: T) => (canModify || canRemove) && item.modificable === false;
  const avisoNoModificable = props.avisoNoModificable ?? 'Lo usan todos los centros de despacho: lo corrige quien ve todos.';
  const deactivates = props.removalMode === 'deactivate';
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');
  const [query, setQueryState] = useState('');
  const [status, setStatusState] = useState('activos');
  const [filters, setFiltersState] = useState<Record<string, string>>(props.initialFilters ?? {});
  // Con columnas definidas se puede elegir entre lista (tabla) y mosaico (tarjetas); la elección se recuerda.
  const admiteLista = !!props.columns?.length;
  const claveVista = `catalogo-vista:${props.title}`;
  const [vista, setVistaState] = useState<'lista' | 'mosaico'>(() => localStorage.getItem(claveVista) === 'mosaico' ? 'mosaico' : 'lista');
  const tabla = admiteLista && vista === 'lista';
  const tamanos = tabla ? TAMANOS_PAGINA_TABLA : TAMANOS_PAGINA;
  const [page, setPage] = useState(1);
  const [paraImprimir, setParaImprimir] = useState<T[] | null>(null);
  const [preparando, setPreparando] = useState(false);
  // Sólo con `pagina`.
  const [totalServidor, setTotalServidor] = useState(0);
  const [buscado, setBuscado] = useState('');
  const [actualizando, setActualizando] = useState(false);
  const [opcionesError, setOpcionesError] = useState('');
  const [pageSize, setPageSize] = useState(tabla ? 50 : 24);
  const setVista = (nueva: 'lista' | 'mosaico') => {
    if (nueva === vista) return;
    localStorage.setItem(claveVista, nueva);
    setVistaState(nueva);
    setPageSize(nueva === 'lista' ? 50 : 24);
    setPage(1);
  };
  const [orden, setOrden] = useState<{ key: string; asc: boolean } | null>(null);
  const ordenarPor = (key: string) => { setOrden(prev => prev?.key === key ? { key, asc: !prev.asc } : { key, asc: true }); setPage(1); };
  /** Serie escaneada o escrita que no existe: se ofrece registrarla. */
  const [lookupMissing, setLookupMissing] = useState('');
  /** Lo buscado no es una serie exacta, pero la lista muestra las que lo contienen. */
  const [lookupPartial, setLookupPartial] = useState('');
  // Cualquier cambio de búsqueda o filtro vuelve a la primera página.
  const setQuery = (value: string) => { setQueryState(value); setPage(1); setLookupMissing(''); setLookupPartial(''); setLookupError(''); };
  const setStatus = (value: string) => { setStatusState(value); setPage(1); };
  const setFilter = (name: string, value: string) => { setFiltersState(prev => ({ ...prev, [name]: value })); setPage(1); };
  const limpiarFiltros = () => { setQueryState(''); setStatusState('activos'); setFiltersState({}); setPage(1); setLookupMissing(''); setLookupPartial(''); setLookupError(''); };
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
  const pedidoPagina = useRef({ version: 0 });
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [found, setFound] = useState<T | null>(null);
  const lookupLock = useRef(false);
  const lookupInput = useRef<HTMLInputElement>(null);
  const lookupDialog = useRef<HTMLDialogElement>(null);
  const { list, pagina } = props;
  const consulta: ConsultaPagina = {
    buscar: buscado, situacion: status, orden: orden?.key, descendente: orden?.asc === false, pageNumber: page, pageSize,
    filtros: Object.fromEntries(Object.entries(filters).filter(([, valor]) => valor)),
  };
  const claveConsulta = JSON.stringify(consulta);

  async function cargarOpciones() {
    const version = ++request.current.version;
    try {
      await list();
      if (version === request.current.version) setOpcionesError('');
    } catch (err) { if (version === request.current.version) setOpcionesError(parseApiError(err).message); }
  }

  async function cargarPagina(silent = false) {
    if (!pagina) return;
    const version = ++pedidoPagina.current.version;
    if (!silent) setActualizando(true);
    try {
      const resultado = await pagina(consulta);
      if (version !== pedidoPagina.current.version) return;
      const ultima = Math.max(1, Math.ceil(resultado.totalCount / pageSize));
      // Se dieron de baja o cambiaron los últimos: esa página ya no existe.
      if (page > ultima) { setPage(ultima); return; }
      setItems(resultado.items);
      setTotalServidor(resultado.totalCount);
      setError('');
    } catch (err) {
      if (version === pedidoPagina.current.version && !silent) setError(parseApiError(err).message);
    } finally {
      if (version === pedidoPagina.current.version) { setLoading(false); setActualizando(false); }
    }
  }

  /** El panel de detalle abierto muestra los datos recién cargados (por ejemplo, tras un movimiento). */
  async function releerDetalle() {
    if (!found || !props.obtener || !lookupDialog.current?.open) return;
    const id = props.id(found);
    try {
      const actual = await props.obtener(id);
      setFound(prev => prev && props.id(prev) === id ? actual : prev);
    } catch { /* Dejó de verlo: queda lo último que se mostró. */ }
  }

  async function reload(silent = false) {
    if (pagina) {
      await Promise.all([silent ? undefined : cargarOpciones(), cargarPagina(silent), releerDetalle()]);
      return;
    }
    const version = ++request.current.version;
    if (!silent) { setLoading(true); setError(''); }
    try {
      const result = await list() ?? [];
      if (version === request.current.version) {
        setItems(result);
        // El panel de detalle abierto muestra los datos recién cargados (por ejemplo, tras un movimiento).
        setFound(prev => prev ? result.find(item => props.id(item) === props.id(prev)) ?? prev : prev);
        if (silent) setError('');
      }
    } catch (err) {
      if (version === request.current.version && !silent) setError(parseApiError(err).message);
    } finally {
      if (version === request.current.version && !silent) setLoading(false);
    }
  }

  useEffect(() => {
    const pending = request.current;
    if (pagina) void cargarOpciones(); else void reload();
    return () => { pending.version++; };
    // The service list function is stable across renders.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list]);

  useEffect(() => {
    const espera = setTimeout(() => setBuscado(query.trim()), ESPERA_BUSQUEDA);
    return () => clearTimeout(espera);
  }, [query]);

  // Después del efecto que carga las opciones: hay filtros que las necesitan.
  useEffect(() => {
    const pending = pedidoPagina.current;
    void cargarPagina();
    return () => { pending.version++; };
    // La clave reúne todo lo que cambia el resultado.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pagina, claveConsulta]);

  async function imprimir() {
    if (!pagina) { setParaImprimir(filtered); return; }
    setPreparando(true);
    setActionError('');
    try { setParaImprimir(await pedirTodas(pagina, consulta)); }
    catch (err) { setActionError('No se pudo preparar el listado: ' + parseApiError(err).message); }
    finally { setPreparando(false); }
  }

  function open(item: T | null, initialValues?: CatalogValues) {
    if (!(item ? canModify : canAdd)) return;
    if (item && !puedeEditar(item)) return;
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
    const value = query.trim();
    if (!value) { setLookupError('Ingresá o escaneá el número de serie.'); return; }
    lookupLock.current = true;
    setLookupBusy(true);
    setLookupError('');
    setLookupPartial('');
    setLookupMissing('');
    try {
      const item = await props.lookup.find(value);
      setFound(item);
      if (item) { lookupDialog.current?.showModal(); return; }
      if (loading && !pagina) { setLookupError('Todavía se está cargando la lista. Probá de nuevo en un momento.'); return; }
      // La lectora escribe y busca antes de que llegue la lista de lo que escribió.
      const parecidos = pagina ? (await pagina({ ...consulta, buscar: value, pageNumber: 1, pageSize: 1 })).totalCount : filtered.length;
      if (parecidos) setLookupPartial(value);
      else if (canAdd) setLookupMissing(value);
      else setLookupError(`No existe un ${props.singular} con la serie «${value}». Pedile a Patrimonial o a un administrador que lo registre.`);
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
    if (busy || !(target ? canModify : canAdd) || (props.formReady === false && createdId === null)) return;
    setFormError('');
    const ocultos = new Set(props.fields.filter(field => field.visible?.(values) === false).map(field => field.name));
    const trimmed = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, ocultos.has(key) ? '' : value.trim()]));
    if (props.fields.some(field => field.required && !ocultos.has(field.name) && !trimmed[field.name])) {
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
    if (!deleteTarget || busy || !puedeDarDeBaja(deleteTarget)) return;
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
    if (!props.activate || item.activo || busy || !puedeDarDeBaja(item)) return;
    setBusy(true);
    setActionError('');
    setNotice('');
    try {
      await props.activate(props.id(item), item);
      setNotice('Registro dado de alta correctamente.');
      await reload();
    } catch (err) { setActionError(parseApiError(err).message); }
    finally { setBusy(false); }
  }

  const terminos = normalizar(query).split(/\s+/).filter(Boolean);
  const filtrosVisibles = (props.filters ?? []).filter(f => f.options.length > 0);
  // Con `pagina`, el servidor ya buscó, filtró y ordenó.
  const filtered = pagina ? items : items.filter(item => {
    const texto = normalizar(props.searchText?.(item) ?? Object.values(props.values(item)).join(' '));
    return terminos.every(t => texto.includes(t)) &&
      (status === 'todos' || item.activo === (status === 'activos')) &&
      (props.filters ?? []).every(filter => {
        const elegido = filters[filter.name];
        if (!elegido) return true;
        return filter.matches ? filter.matches(item, elegido) : filter.value?.(item) === elegido;
      });
  });
  const columnaOrden = props.columns?.find(c => c.key === orden?.key && c.sortValue);
  if (columnaOrden && orden && !pagina) {
    const valor = columnaOrden.sortValue!;
    filtered.sort((a, b) => {
      const x = valor(a), y = valor(b);
      // Los vacíos siempre al final, en cualquier sentido.
      if (x == null || x === '') return y == null || y === '' ? 0 : 1;
      if (y == null || y === '') return -1;
      const r = typeof x === 'number' && typeof y === 'number' ? x - y : comparador.compare(String(x), String(y));
      return orden.asc ? r : -r;
    });
  }
  const verDetalle = (item: T) => { setFound(item); setNotice(''); setActionError(''); lookupDialog.current?.showModal(); };
  const hayFiltros = !!query.trim() || status !== 'activos' || Object.values(filters).some(Boolean);
  const criterios = [
    'Situación: ' + ({ activos: 'activos', inactivos: 'dados de baja', todos: 'todos' }[status] ?? status),
    ...filtrosVisibles.filter(f => filters[f.name]).map(f => f.label + ': ' + (f.options.find(o => o.value === filters[f.name])?.label ?? filters[f.name])),
    ...(query.trim() ? ['Búsqueda: ' + query.trim()] : []),
  ];
  const cantidad = pagina ? totalServidor : filtered.length;
  const totalPaginas = Math.max(1, Math.ceil(cantidad / pageSize));
  const paginaActual = Math.min(page, totalPaginas);
  const desde = (paginaActual - 1) * pageSize;
  const visibles = pagina ? items : filtered.slice(desde, desde + pageSize);
  const irAPagina = (n: number) => { setPage(n); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  return <section className="catalog-page">
    <PageHeader title={props.title} subtitle={props.subtitle ?? `${canModify ? 'Administración' : 'Consulta'} de ${props.title.toLowerCase()}`} actions={<>
      {props.headerActions}
      {canAdd && <button className="btn btn-primary" onClick={() => open(null)} disabled={busy}>Agregar {props.singular}</button>}
    </>} />
    {props.belowHeader}
    <form className="catalog-filtros glass-card" role="search" onSubmit={e => { if (props.lookup) void lookup(e); else e.preventDefault(); }}>
      <div className="catalog-busqueda">
        <label className="catalog-busqueda-campo">{props.lookup ? 'Buscar o escanear serie' : 'Buscar'}
          <input ref={lookupInput} type="search" className="form-input" value={query} onChange={e => setQuery(e.target.value)} readOnly={lookupBusy}
            maxLength={props.lookup?.maxLength} autoComplete="off"
            placeholder={props.lookup ? 'Serie o parte de ella, o escaneá' : `Buscar en ${props.title.toLowerCase()}`} />
        </label>
        {props.lookup && <button className="btn btn-primary" disabled={lookupBusy || busy}>{lookupBusy ? 'Buscando…' : 'Buscar'}</button>}
      </div>
      <div className="catalog-filtros-fila">
        <label>Situación<select className="form-select" value={status} onChange={e => setStatus(e.target.value)}><option value="activos">Activos</option><option value="inactivos">Dados de baja</option><option value="todos">Todos</option></select></label>
        {filtrosVisibles.map(filter => <label key={filter.name}>{filter.label}{filter.options.length > MIN_OPCIONES_BUSCADOR
          ? <SearchSelect value={filters[filter.name] || ''} onChange={v => setFilter(filter.name, v)} options={filter.options} emptyLabel="Todos" />
          : <select className="form-select" value={filters[filter.name] || ''} onChange={e => setFilter(filter.name, e.target.value)}><option value="">Todos</option>{filter.options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select>}</label>)}
        <div className="catalog-filtros-botones">
          {hayFiltros && <button type="button" className="btn btn-secondary" onClick={limpiarFiltros}>Limpiar filtros</button>}
          <button type="button" className="btn btn-secondary" onClick={() => void reload()} disabled={loading || busy}>Actualizar</button>
        </div>
      </div>
      {lookupError && <div className="alert alert-error" role="alert">{lookupError}</div>}
      {lookupPartial && buscado === query.trim() && !actualizando && !!cantidad && <p role="status">No hay una serie exacta «{lookupPartial}». {cantidad === 1 ? 'Este registro la contiene' : `Estos ${cantidad} registros la contienen`}.</p>}
      {lookupMissing && <div className="alert catalog-no-existe" role="status">No existe un {props.singular} con la serie «{lookupMissing}».
        <button type="button" className="btn btn-primary" onClick={() => { open(null, { [props.lookup!.field]: lookupMissing }); setLookupMissing(''); }}>Registrar {props.singular}</button></div>}
    </form>
    {notice && <p role="status">{notice}</p>}
    {actionError && <div className="alert alert-error" role="alert">{actionError}</div>}
    {opcionesError && <div className="alert alert-error" role="alert">No se pudieron cargar los filtros ni las opciones del formulario: {opcionesError}</div>}
    {error && <div className="alert alert-error" role="alert">{error} Usá Actualizar para reintentar.</div>}
    {loading ? <p role="status">Cargando…</p> : !error && <>
      <div className="catalog-barra-resultados">
        <p className="catalog-conteo" role="status">{cantidad === 0 ? 'Sin resultados'
          : cantidad <= pageSize ? `${cantidad} ${cantidad === 1 ? 'registro' : 'registros'}`
          : `Mostrando ${desde + 1}–${desde + visibles.length} de ${cantidad} registros`}{actualizando && ' · Actualizando…'}</p>
        {admiteLista && <div className="catalog-vista" role="group" aria-label="Forma de ver los registros">
          <button type="button" aria-pressed={vista === 'lista'} onClick={() => setVista('lista')}><span aria-hidden="true">☰</span> Lista</button>
          <button type="button" aria-pressed={vista === 'mosaico'} onClick={() => setVista('mosaico')}><span aria-hidden="true">▦</span> Mosaico</button>
        </div>}
        {props.printable && props.columns && !!cantidad && <button type="button" className="btn btn-secondary btn-sm" disabled={preparando || !!paraImprimir} onClick={() => void imprimir()}>{preparando ? 'Preparando…' : `Imprimir listado (${cantidad})`}</button>}
        {paraImprimir && <ListadoImpresion titulo={props.title} criterios={criterios} columnas={props.columns!} items={paraImprimir} id={props.id} onFin={() => setParaImprimir(null)} />}
      </div>
      {visibles.some(ajeno) && <p className="catalog-ajeno">{avisoNoModificable}</p>}
      {!cantidad && <div className="glass-card catalog-empty">{(pagina ? !hayFiltros : items.length === 0)
        ? <><p>{pagina ? 'No hay registros activos.' : `Todavía no hay ${props.title.toLowerCase()} cargados.`}</p>{canAdd && <button className="btn btn-primary" onClick={() => open(null)}>Agregar {props.singular}</button>}</>
        : <><p>Ningún registro coincide con la búsqueda y los filtros elegidos.</p><button className="btn btn-secondary" onClick={limpiarFiltros}>Limpiar filtros</button></>}</div>}
      {tabla && !!visibles.length && <div className="glass-card catalog-tabla-contenedor" aria-busy={actualizando}><table className="catalog-tabla">
        <thead><tr>{props.columns!.map(c => <th key={c.key} aria-sort={orden?.key === c.key ? (orden.asc ? 'ascending' : 'descending') : undefined}>
          {c.sortValue ? <button type="button" className="catalog-orden" onClick={() => ordenarPor(c.key)}>
            {c.label}<span aria-hidden="true">{orden?.key === c.key ? (orden.asc ? ' ↑' : ' ↓') : ''}</span>
          </button> : c.label}
        </th>)}<th className="catalog-tabla-ver"><span className="sr-only">Detalle</span></th></tr></thead>
        <tbody>{visibles.map(item => <tr key={props.id(item)} className={item.activo ? '' : 'catalog-fila-baja'} onClick={() => verDetalle(item)}>
          {props.columns!.map(c => <td key={c.key} className={c.className} data-label={c.label}>{c.render(item)}</td>)}
          <td className="catalog-tabla-ver"><button type="button" className="btn btn-secondary btn-sm" onClick={e => { e.stopPropagation(); verDetalle(item); }}
            aria-label={`Ver ${props.label(item)}`}>Ver</button></td>
        </tr>)}</tbody>
      </table></div>}
      {!tabla && <div className="catalog-grid" aria-busy={actualizando}>{visibles.map(item => <article className="glass-card catalog-item" key={props.id(item)}>
        <h2>{props.label(item)}</h2>
        <span className={`badge ${item.activo ? 'badge-operativo' : 'badge-fueraservicio'}`}>{item.activo ? 'Activo' : 'Inactivo'}</span>
        <div className="catalog-details">{props.details(item)}</div>
        <div className="catalog-actions">
          {props.extraActions?.(item, reload)}
          {puedeEditar(item) && <button className="btn btn-secondary" disabled={busy} onClick={() => open(item)}>Editar</button>}
        </div>
        {/* Alta y baja quedan aparte y discretas: no se confunden con las acciones de todos los días. */}
        {puedeDarDeBaja(item) && ((!item.activo && props.activate) || !deactivates || item.activo) && <div className="catalog-acciones-estado">
          {!item.activo && props.activate && <button className="catalog-accion-texto" disabled={busy} onClick={() => void activate(item)}>Dar de alta</button>}
          {(!deactivates || item.activo) && <button className="catalog-accion-texto catalog-accion-peligro" disabled={busy} onClick={() => { setDeleteTarget(item); setFormError(''); setNotice(''); deletion.current?.showModal(); }}>{deactivates ? 'Dar de baja' : 'Eliminar'}</button>}
        </div>}
      </article>)}</div>}
      {cantidad > tamanos[0] && <nav className="catalog-paginacion" aria-label={`Páginas de ${props.title.toLowerCase()}`}>
        <button className="btn btn-secondary" disabled={paginaActual <= 1} onClick={() => irAPagina(paginaActual - 1)}>Anterior</button>
        <span>Página {paginaActual} de {totalPaginas}</span>
        <button className="btn btn-secondary" disabled={paginaActual >= totalPaginas} onClick={() => irAPagina(paginaActual + 1)}>Siguiente</button>
        <label>Por página<select className="form-select" value={pageSize} onChange={e => { setPageSize(Number(e.target.value)); setPage(1); }}>{tamanos.map(n => <option key={n} value={n}>{n}</option>)}</select></label>
      </nav>}
    </>}
    {/* Detalle de un registro: lo abre la lectora o, en la vista de tabla, un clic en la fila (como panel lateral). */}
    <dialog ref={lookupDialog} className={`catalog-dialog${tabla ? ' catalog-panel' : ''}`} aria-labelledby="catalog-found-title"
      onClick={e => { if (e.target === e.currentTarget) lookupDialog.current?.close(); }}
      onClose={() => { if (!tabla) { lookupInput.current?.focus(); lookupInput.current?.select(); } }}>
      {found && <>
        <div className="catalog-panel-encabezado">
          <h2 id="catalog-found-title">{props.label(found)}</h2>
          <button type="button" className="catalog-panel-cerrar" aria-label="Cerrar" onClick={() => lookupDialog.current?.close()}>×</button>
        </div>
        <span className={`badge ${found.activo ? 'badge-operativo' : 'badge-fueraservicio'}`}>{found.activo ? 'Activo' : 'Dado de baja'}</span>
        {notice && <p role="status">{notice}</p>}
        {actionError && <div className="alert alert-error" role="alert">{actionError}</div>}
        <div className="catalog-details">{props.details(found)}</div>
        <div className="catalog-actions">
          {props.extraActions?.(found, reload)}
          {puedeEditar(found) && <button className="btn btn-secondary" onClick={() => { lookupDialog.current?.close(); open(found); }}>Editar</button>}
        </div>
        {ajeno(found) && <p className="catalog-ajeno">{avisoNoModificable}</p>}
        {puedeDarDeBaja(found) && ((!found.activo && props.activate) || !deactivates || found.activo) && <div className="catalog-acciones-estado">
          {!found.activo && props.activate && <button className="catalog-accion-texto" disabled={busy} onClick={() => void activate(found)}>Dar de alta</button>}
          {(!deactivates || found.activo) && <button className="catalog-accion-texto catalog-accion-peligro" disabled={busy}
            onClick={() => { lookupDialog.current?.close(); setDeleteTarget(found); setFormError(''); setNotice(''); deletion.current?.showModal(); }}>{deactivates ? 'Dar de baja' : 'Eliminar'}</button>}
        </div>}
      </>}
    </dialog>
    <dialog ref={dialog} className="catalog-dialog" aria-labelledby="catalog-form-title" onClose={() => { lookupInput.current?.focus(); lookupInput.current?.select(); }} onCancel={e => { if (busy || createdId) e.preventDefault(); }}>
      <h2 id="catalog-form-title">{target ? 'Editar' : 'Agregar'} {props.singular}</h2>
      <form onSubmit={submit}>
        {(props.formLoadError || opcionesError) && <div className="alert alert-error" role="alert">{props.formLoadError || opcionesError}<button type="button" className="btn btn-secondary" disabled={loading || busy} onClick={() => void reload()}>Reintentar carga</button></div>}
        {(loading || pagina) && props.formReady === false && !props.formLoadError && !opcionesError && <p role="status">Cargando opciones del formulario…</p>}
        {props.formHint && <p>{props.formHint}</p>}
        <fieldset disabled={busy || createdId !== null} style={{ border: 0, padding: 0, margin: 0 }}>
        {props.fields.filter(field => (!target || !field.createOnly) && field.visible?.(values) !== false).map(field => <div className="form-group" key={field.name}>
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
        {target && canRemove && props.showActiveField !== false && <label><input type="checkbox" checked={activo} onChange={e => setActivo(e.target.checked)} disabled={busy} /> Activo</label>}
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

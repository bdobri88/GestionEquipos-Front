import { useCallback, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CatalogPage } from '../../../components/common/CatalogPage';
import type { CatalogColumn, CatalogValues } from '../../../components/common/CatalogPage';
import { GRUPOS } from '../../dashboard/estadosEquipo';
import { ObservacionesButton } from '../../observaciones/components/ObservacionesButton';
import { modelosEquipoService } from '../../modelosEquipo/services/modelosEquipoService';
import { dependenciasService } from '../../dependencias/services/dependenciasService';
import { equiposService } from '../services/equiposService';
import type { FiltrosEquipos } from '../services/equiposService';
import type { ConsultaPagina } from '../../../services/listadoPagina';
import { idsDeEstado } from '../filtroEstado';
import type { IEquipo, IEquipoCreateDto, ITipoInstalacion } from '../../../types/equipo.types';
import type { IModeloEquipo } from '../../../types/modeloEquipo.types';
import type { IDependencia } from '../../../types/dependencia.types';
import { parseApiError } from '../../../services/errorHandler';
import { useAuth } from '../../../context/AuthContext';
import { INSTALAN, OPERAN, VEN_RECIBOS } from '../../../permisos';
import { AccionesEquipoButton } from '../../movimientos/AccionesEquipoButton';
import { claseEstadoEquipo } from '../estadoEquipo';
import { DocumentosTecnicosButton } from '../../documentosTecnicos/DocumentosTecnicosButton';
import { ResponsableEquipoButton } from '../../responsables/ResponsableButton';
import { categoriasDeModelos } from '../../categoriasBien/categoriasBienService';
import { accesoriosService } from '../../accesorios/accesoriosService';

const vacio = (texto: string) => <span className="catalog-celda-vacia">{texto}</span>;
const modeloDe = (item: IEquipo) => [item.marcaModelo, item.modelo].filter(Boolean).join(' ');

const COLUMNA_CATEGORIA: CatalogColumn<IEquipo> = { key: 'categoria', label: 'Categoría', sortValue: e => e.categoria, render: e => e.categoria };
const COLUMNAS: CatalogColumn<IEquipo>[] = [
  { key: 'serie', label: 'Serie', className: 'catalog-celda-mono catalog-celda-principal', sortValue: e => e.serie, render: e => e.serie || vacio('Sin serie') },
  { key: 'modelo', label: 'Modelo', sortValue: modeloDe, render: e => modeloDe(e) || vacio('Sin información') },
  { key: 'estado', label: 'Estado', sortValue: e => e.estado, render: e => <span className={'badge ' + claseEstadoEquipo(e.estado)}>{e.estado || 'Sin estado'}</span> },
  { key: 'cargo', label: 'A cargo de', sortValue: e => (e.cargo == null ? null : String(e.cargo)), render: e => e.cargo || vacio('Sin asignar') },
  { key: 'alias', label: 'Alias', sortValue: e => e.alias, render: e => e.alias || vacio('—') },
  { key: 'idLogico', label: 'ID lógico', sortValue: e => e.identiLogico ?? null, render: e => e.identiLogico ?? vacio('—') },
];

export function EquiposList() {
  const [parametros] = useSearchParams();
  const pedido = parametros.get('grupo') ?? '';
  const grupo = Object.hasOwn(GRUPOS, pedido) ? pedido : '';
  const { hasRole } = useAuth();
  const [modelos, setModelos] = useState<IModeloEquipo[]>([]);
  const [dependencias, setDependencias] = useState<IDependencia[]>([]);
  const [tipos, setTipos] = useState<(ITipoInstalacion & { disabled?: boolean })[]>([]);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [estados, setEstados] = useState<{ value: string; label: string }[]>([]);
  // Los que el usuario puede ver. Con más de uno se muestra y se elige; al resto la API le asigna el suyo.
  const [centros, setCentros] = useState<{ value: string; label: string }[]>([]);
  const [idsConEquipos, setIdsConEquipos] = useState<Set<number>>(new Set());
  // El grupo de estados se elige por nombre y se pide por id: hace falta tener los estados.
  const filtros = useRef<Promise<FiltrosEquipos> | null>(null);
  const pagina = useCallback(async (consulta: ConsultaPagina) => {
    const { grupo, estado } = consulta.filtros;
    if (!grupo) return equiposService.pagina(consulta, estado ? [Number(estado)] : undefined);
    const ids = idsDeEstado((await (filtros.current ??= equiposService.filtros())).estados, grupo, estado);
    return ids.length ? equiposService.pagina(consulta, ids) : { items: [], totalCount: 0 };
  }, []);
  const list = useCallback(async () => {
    setReady(false);
    setLoadError('');
    // Si falla, la pantalla sigue como con un solo centro.
    const centrosVisibles = accesoriosService.centros().catch(() => []);
    filtros.current = equiposService.filtros();
    const results = await Promise.allSettled([
      filtros.current, modelosEquipoService.list(), dependenciasService.getDependencias(), equiposService.getTiposInstalacion(),
    ]);
    const [filtrosResult, modelosResult, dependenciasResult, tiposResult] = results;
    const usados = filtrosResult.status === 'fulfilled' ? filtrosResult.value : { estados: [], tiposInstalacion: [], idsDependencias: [] };
    if (filtrosResult.status === 'rejected') filtros.current = null;
    const modelosList = modelosResult.status === 'fulfilled' ? modelosResult.value : [];
    const dependenciasList = dependenciasResult.status === 'fulfilled' ? dependenciasResult.value : [];
    const tiposList = tiposResult.status === 'fulfilled' ? tiposResult.value : [];
    const problems: string[] = [];
    for (const [label, result] of [['Modelos', modelosResult], ['Dependencias', dependenciasResult], ['Tipos de instalación', tiposResult]] as const) {
      if (result.status === 'rejected') problems.push(label + ': ' + parseApiError(result.reason).message);
      else if (!result.value.length) problems.push(label + ': la API devolvió una lista vacía.');
    }
    if (modelosList.length && !modelosList.some(m => m.activo)) problems.push('No hay modelos activos para registrar equipos.');
    if (dependenciasList.length && !dependenciasList.some(d => d.activo !== false)) problems.push('No hay dependencias activas para registrar equipos.');
    setCentros((await centrosVisibles).map(c => ({ value: String(c.idCentro), label: c.nombre })));
    setModelos(modelosList);
    setDependencias(dependenciasList);
    setIdsConEquipos(new Set(usados.idsDependencias));
    setEstados(usados.estados.map(e => ({ value: String(e.id), label: e.nombre || 'Sin información' })));
    setTipos([...tiposList, ...usados.tiposInstalacion.filter(u => !tiposList.some(t => t.idTipoInstalacion === u.id))
      .map(u => ({ idTipoInstalacion: u.id!, descripcion: (u.nombre || 'Tipo #' + u.id) + ' (inactivo)', disabled: true }))]);
    setLoadError(problems.join(' '));
    setReady([modelosResult, dependenciasResult, tiposResult].every(result => result.status === 'fulfilled'));
    if (filtrosResult.status === 'rejected') throw filtrosResult.reason;
  }, []);

  const categoriaDe = (idModelo?: number | null) => modelos.find(m => m.idModelo === idModelo)?.idCategoria;
  // Los datos de radio se piden salvo que el modelo elegido sea de una categoría que no los lleva.
  const conDatosDeRadio = (values: CatalogValues) => modelos.find(m => String(m.idModelo) === values.idModelo)?.usaDatosRadio !== false;

  async function save(values: CatalogValues, target: IEquipo | null, activo: boolean) {
    if (!ready) throw new Error('Actualizá el listado para cargar los modelos, tipos y dependencias antes de guardar.');
    for (const [key, label] of [['idTipoInstalacion', 'Tipo de instalación'], ['identiLogico', 'Identificador lógico'], ['idCustodia', 'Custodia'], ['idCargo', 'Cargo']] as const) {
      if (target?.[key] != null && !values[key]) throw new Error(label + ' ya tiene un valor. Por el momento puede cambiarse, pero no dejarse vacío.');
    }
    const identiLogico = values.identiLogico ? Number(values.identiLogico) : null;
    if (identiLogico !== null && (!Number.isSafeInteger(identiLogico) || identiLogico <= 0)) throw new Error('El identificador lógico debe ser un entero positivo válido.');
    const data: IEquipoCreateDto = {
      serie: values.serie, alias: values.alias, programacion: values.programacion, identiLogico,
      idModelo: Number(values.idModelo), idTipoInstalacion: values.idTipoInstalacion ? Number(values.idTipoInstalacion) : null,
      idPropietario: Number(values.idPropietario), idCustodia: values.idCustodia ? Number(values.idCustodia) : null,
      idCargo: values.idCargo ? Number(values.idCargo) : null,
    };
    if (data.idModelo !== target?.idModelo && !modelos.some(m => m.idModelo === data.idModelo && m.activo)) throw new Error('Seleccioná un modelo activo.');
    if (target && categoriaDe(target.idModelo) !== categoriaDe(data.idModelo)) throw new Error('Elegí un modelo de la misma categoría que el equipo.');
    if (data.idTipoInstalacion !== null && data.idTipoInstalacion !== target?.idTipoInstalacion && !tipos.some(t => t.idTipoInstalacion === data.idTipoInstalacion && !t.disabled)) throw new Error('Seleccioná un tipo de instalación activo.');
    for (const key of ['idPropietario', 'idCustodia', 'idCargo'] as const) {
      if (data[key] !== null && data[key] !== target?.[key] && !dependencias.some(d => d.idDependencia === data[key] && d.activo !== false)) throw new Error('Seleccioná dependencias activas para las nuevas asignaciones.');
    }
    if (target) {
      // El backend valida que el tipo sea activo solo cuando se lo envía.
      const { idTipoInstalacion, ...rest } = data;
      await equiposService.update(target.idEquipo, { ...rest, ...(idTipoInstalacion !== null && idTipoInstalacion !== target.idTipoInstalacion ? { idTipoInstalacion } : {}), idEquipo: target.idEquipo, activo });
    } else return await equiposService.create({ ...data, ...(values.idCentro ? { idCentro: Number(values.idCentro) } : {}) });
  }

  // Para filtrar, solo las dependencias que figuran en algún equipo.
  const dependenciasConEquipos = dependencias.filter(d => idsConEquipos.has(d.idDependencia))
    .map(d => ({ value: String(d.idDependencia), label: d.nombre + (d.localidad ? ` (${d.localidad})` : '') }));
  const opcionesDependencias = dependencias.map(d => ({ value: String(d.idDependencia), label: d.nombre + (d.localidad ? ` (${d.localidad})` : '') + (d.activo === false ? ' (inactiva)' : ''), disabled: d.activo === false }));
  const categorias = categoriasDeModelos(modelos);
  const variasCategorias = categorias.length > 1;
  const variosCentros = centros.length > 1;
  return <CatalogPage<IEquipo>
    permisos={{ agregar: OPERAN, editar: OPERAN }}
    headerActions={hasRole(OPERAN) && <Link className="btn btn-secondary" to="/equipos/seleccion">Seleccionar varios para un recibo</Link>}
    columns={variasCategorias ? [COLUMNAS[0], COLUMNA_CATEGORIA, ...COLUMNAS.slice(1)] : COLUMNAS}
    title="Equipos" singular="equipo" tipoObservaciones="Equipo" removalMode="deactivate"
    lookup={{ label: 'Número de serie / lectora de código de barras', field: 'serie', maxLength: 50, find: equiposService.findBySerie }}
    formReady={ready} formLoadError={loadError}
    list={list} pagina={pagina} obtener={equiposService.obtener} save={save} remove={equiposService.deactivate} activate={equiposService.activate}
    key={grupo} initialFilters={{ grupo }} printable
    id={item => item.idEquipo} label={item => item.serie || 'Equipo #' + item.idEquipo}
    filters={[
      ...(variasCategorias ? [{ name: 'categoria', label: 'Categoría', options: categorias }] : []),
      { name: 'modelo', label: 'Modelo', options: modelos.map(m => ({ value: String(m.idModelo), label: m.marca + ' ' + m.modelo })) },
      { name: 'tipo', label: 'Tipo de instalación', options: tipos.map(t => ({ value: String(t.idTipoInstalacion), label: t.descripcion })) },
      { name: 'grupo', label: 'Grupo de estados', options: Object.entries(GRUPOS).map(([value, label]) => ({ value, label })) },
      { name: 'estado', label: 'Estado del equipo', options: estados },
      { name: 'dependencia', label: 'Dependencia (propietaria, custodia o cargo)', options: dependenciasConEquipos },
      ...(variosCentros ? [{ name: 'centro', label: 'Centro de despacho', options: centros }] : []),
    ]}
    formHint="Los equipos nuevos se registran como Disponibles. El tipo de instalación, el identificador lógico, la custodia y el cargo, una vez asignados, pueden cambiarse pero por el momento no pueden vaciarse."
    fields={[
      { name: 'serie', label: 'Número de serie', required: true, maxLength: 50 },
      { name: 'idModelo', label: 'Modelo', type: 'select', required: true, options: modelos.map(m => ({ value: String(m.idModelo), label: m.marca + ' ' + m.modelo + (variasCategorias ? ` · ${m.categoria}` : '') + (m.activo ? '' : ' (inactivo)'), disabled: !m.activo })) },
      { name: 'idTipoInstalacion', label: 'Tipo de instalación (sin él no se puede instalar en un móvil)', type: 'select', visible: conDatosDeRadio, options: tipos.map(t => ({ value: String(t.idTipoInstalacion), label: t.descripcion, disabled: t.disabled })) },
      { name: 'identiLogico', label: 'Identificador lógico', type: 'number', visible: conDatosDeRadio, min: 1, max: Number.MAX_SAFE_INTEGER },
      { name: 'alias', label: 'Alias', visible: conDatosDeRadio, maxLength: 50 },
      { name: 'programacion', label: 'Programación', visible: conDatosDeRadio, maxLength: 50 },
      { name: 'idPropietario', label: 'Dependencia propietaria', type: 'select', required: true, options: opcionesDependencias },
      { name: 'idCustodia', label: 'Dependencia en custodia', type: 'select', options: opcionesDependencias },
      { name: 'idCargo', label: 'Dependencia a cargo', type: 'select', options: opcionesDependencias },
      ...(variosCentros ? [{ name: 'idCentro', label: 'Centro que lo administra (si no se elige, el de la dependencia a cargo)', type: 'select' as const, createOnly: true, options: centros }] : []),
    ]}
    values={item => ({ serie: item?.serie ?? '', idModelo: String(item?.idModelo ?? ''), idTipoInstalacion: String(item?.idTipoInstalacion ?? ''), identiLogico: String(item?.identiLogico ?? ''), alias: item?.alias ?? '', programacion: item?.programacion ?? '', idPropietario: String(item?.idPropietario ?? ''), idCustodia: String(item?.idCustodia ?? ''), idCargo: String(item?.idCargo ?? '') })}
    details={item => <>
      <p><strong>Modelo:</strong> {[item.marcaModelo, item.modelo].filter(Boolean).join(' ') || 'Sin información'}</p>
      {variasCategorias && <p><strong>Categoría:</strong> {item.categoria}</p>}
      {item.usaDatosRadio !== false && <p><strong>Instalación:</strong> {item.tipoInstalacion || 'Sin información'}</p>}
      <p><strong>Estado:</strong> {item.estado || 'Sin información'}</p>
      {item.usaDatosRadio !== false && <>
        <p><strong>ID lógico:</strong> {item.identiLogico ?? 'Sin cargar'}</p>
        <p><strong>Alias:</strong> {item.alias || 'Sin cargar'}</p>
        <p><strong>Programación:</strong> {item.programacion || 'Sin cargar'}</p>
      </>}
      <p><strong>Propietario:</strong> {item.propietario || 'Sin información'}</p>
      <p><strong>Custodia:</strong> {item.custodia || 'Sin asignar'}</p>
      <p><strong>Cargo:</strong> {item.cargo || 'Sin asignar'}</p>
      {item.llevaResponsable && <p><strong>Responsable:</strong> {item.responsable || 'Sin asignar'}</p>}
      {variosCentros && <p><strong>Centro de despacho:</strong> {item.centro || 'Sin información'}</p>}
    </>}
    extraActions={(item, reload) => <>{item.llevaResponsable && <><ResponsableEquipoButton idEquipo={item.idEquipo} nombre={item.serie || 'Equipo #' + item.idEquipo} admiteCambio={item.activo} onCambio={() => void reload(true)} /> </>}<Link className="btn btn-secondary" to={`/equipos/${item.idEquipo}/historial-moviles`}>Historial de móviles</Link> <Link className="btn btn-secondary" to={`/reparaciones?idEquipo=${item.idEquipo}`}>Reparaciones</Link> {item.idModelo && <><DocumentosTecnicosButton idModelo={item.idModelo} modelo={modeloDe(item)} /> </>}{hasRole(VEN_RECIBOS) && <Link className="btn btn-secondary" to={`/movimientos?idEquipo=${item.idEquipo}`}>Movimientos</Link>} <ObservacionesButton tipoEntidad="Equipo" entidadId={item.idEquipo} nombre={item.serie || 'Equipo #' + item.idEquipo} />{hasRole(INSTALAN) && <> <AccionesEquipoButton onRegistrado={() => void reload(true)} idEquipo={item.idEquipo} nombre={item.serie || 'Equipo #' + item.idEquipo} /></>}</>}
  />;
}

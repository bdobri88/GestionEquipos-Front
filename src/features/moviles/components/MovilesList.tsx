import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { CatalogPage } from '../../../components/common/CatalogPage';
import type { CatalogColumn, CatalogValues } from '../../../components/common/CatalogPage';
import { ObservacionesButton } from '../../observaciones/components/ObservacionesButton';
import { modelosMovilService } from '../../modelosMovil/services/modelosMovilService';
import { dependenciasService } from '../../dependencias/services/dependenciasService';
import { OPERAN } from '../../../permisos';
import { movilesService } from '../services/movilesService';
import type { IMovil } from '../../../types/movil.types';
import type { IMovilCreateDto } from '../../../types/movil.types';
import type { IModeloMovil } from '../../../types/modeloMovil.types';
import type { IDependencia } from '../../../types/dependencia.types';

function nombre(movil: IMovil) {
  return movil.numeroPloteado ? `Móvil ${movil.numeroPloteado}` : movil.ro != null ? `RO ${movil.ro}` : `Móvil #${movil.id}`;
}

function numero(value: string, label: string): number | null {
  if (!value) return null;
  const result = Number(value);
  if (!Number.isSafeInteger(result) || result <= 0 || result > 2147483647) throw new Error(`${label} debe ser un entero entre 1 y 2147483647.`);
  return result;
}

/** Solo las opciones que tienen al menos un móvil, con la cantidad entre paréntesis. */
function conMoviles(opciones: { value: string; label: string }[], ids: (number | null | undefined)[]) {
  const cuenta = new Map<string, number>();
  for (const id of ids) if (id != null) cuenta.set(String(id), (cuenta.get(String(id)) ?? 0) + 1);
  return opciones.filter(o => cuenta.has(o.value)).map(o => ({ ...o, label: `${o.label} · ${cuenta.get(o.value)}` }));
}

const vacio = (texto: string) => <span className="catalog-celda-vacia">{texto}</span>;
const modeloDe = (item: IMovil) => [item.marcaModelo, item.modelo].filter(Boolean).join(' ');

const COLUMNAS: CatalogColumn<IMovil>[] = [
  { key: 'movil', label: 'Móvil', className: 'catalog-celda-principal', sortValue: m => m.numeroPloteado, render: m => nombre(m) },
  { key: 'dominio', label: 'Dominio', className: 'catalog-celda-mono', sortValue: m => m.dominio, render: m => m.dominio || vacio('Sin cargar') },
  { key: 'ro', label: 'RO', sortValue: m => m.ro ?? null, render: m => m.ro ?? vacio('—') },
  { key: 'modelo', label: 'Modelo', sortValue: modeloDe, render: m => modeloDe(m) || vacio('Sin asignar') },
  { key: 'dependencia', label: 'Dependencia', sortValue: m => m.dependenciaNombre, render: m => m.dependenciaNombre || vacio('Sin asignar') },
];

export function MovilesList() {
  const [modelos, setModelos] = useState<IModeloMovil[]>([]);
  const [dependencias, setDependencias] = useState<IDependencia[]>([]);
  const [ready, setReady] = useState(false);
  const [cargados, setCargados] = useState<IMovil[]>([]);
  const list = useCallback(async () => {
    setReady(false);
    const [moviles, modelosList, dependenciasList] = await Promise.all([
      movilesService.list(), modelosMovilService.list(), dependenciasService.getDependencias(),
    ]);
    setModelos(modelosList);
    setDependencias(dependenciasList);
    setCargados(moviles);
    setReady(true);
    return moviles;
  }, []);

  async function save(values: CatalogValues, target: IMovil | null, activo: boolean) {
    if (!ready) throw new Error('Actualizá el listado para cargar los modelos y las dependencias antes de guardar.');
    for (const [key, label] of [['ro', 'RO'], ['ni', 'NI'], ['idModelo', 'Modelo'], ['idDependencia', 'Dependencia']] as const) {
      if (target?.[key] != null && !values[key]) throw new Error(`${label} ya está asignado. Por el momento puede cambiarse, pero no dejarse vacío.`);
    }
    const data: IMovilCreateDto = {
      ro: numero(values.ro, 'RO'), ni: numero(values.ni, 'NI'),
      numeroPloteado: values.numeroPloteado || null,
      dominio: values.dominio.toLocaleUpperCase('es'),
      idModelo: values.idModelo ? Number(values.idModelo) : null,
      idDependencia: values.idDependencia ? Number(values.idDependencia) : null,
      estado: values.estado === 'OPERATIVO' ? 'OPERATIVO' : null,
    };
    if (data.idModelo !== target?.idModelo && data.idModelo !== null && !modelos.some(m => m.idModeloMovil === data.idModelo && m.activo)) throw new Error('Seleccioná un modelo activo.');
    if (data.idDependencia !== target?.idDependencia && data.idDependencia !== null && !dependencias.some(d => d.idDependencia === data.idDependencia && d.activo !== false)) throw new Error('Seleccioná una dependencia activa.');
    if (target) await movilesService.update(target.id, { ...data, id: target.id, activo });
    else return await movilesService.create(data);
  }

  return <CatalogPage<IMovil>
    permisos={{ agregar: OPERAN, editar: OPERAN }}
    columns={COLUMNAS}
    title="Móviles" singular="móvil" tipoObservaciones="Movil" removalMode="deactivate"
    list={list} remove={movilesService.deactivate} activate={movilesService.activate} save={save}
    id={item => item.id} label={nombre}
    filters={[
      { name: 'dependencia', label: 'Dependencia', options: conMoviles(dependencias.map(d => ({ value: String(d.idDependencia), label: d.nombre + (d.localidad ? ` (${d.localidad})` : '') })), cargados.map(m => m.idDependencia)), value: item => String(item.idDependencia ?? '') },
      { name: 'modelo', label: 'Modelo', options: conMoviles(modelos.map(m => ({ value: String(m.idModeloMovil), label: `${m.marca} ${m.modelo}` })), cargados.map(m => m.idModelo)), value: item => String(item.idModelo ?? '') },
    ]}
    formHint="El número ploteado identifica lo que figura en el móvil y puede diferir de RO o NI. RO y NI son opcionales."
    fields={[
      { name: 'numeroPloteado', label: 'Número ploteado', maxLength: 30 },
      { name: 'ro', label: 'RO', type: 'number', min: 1, max: 2147483647 },
      { name: 'ni', label: 'NI', type: 'number', min: 1, max: 2147483647 },
      { name: 'dominio', label: 'Dominio', maxLength: 20 },
      { name: 'idModelo', label: 'Modelo', type: 'select', options: modelos.map(m => ({ value: String(m.idModeloMovil), label: `${m.marca} ${m.modelo}${m.activo ? '' : ' (inactivo)'}`, disabled: !m.activo })) },
      { name: 'idDependencia', label: 'Dependencia', type: 'select', options: dependencias.map(d => ({ value: String(d.idDependencia), label: `${d.nombre}${d.localidad ? ` (${d.localidad})` : ''}${d.activo === false ? ' (inactiva)' : ''}`, disabled: d.activo === false })) },
      { name: 'estado', label: 'Estado', type: 'select', options: [{ value: 'OPERATIVO', label: 'Operativo' }] },
    ]}
    values={item => ({ numeroPloteado: item?.numeroPloteado ?? '', ro: item?.ro?.toString() ?? '', ni: item?.ni?.toString() ?? '', dominio: item?.dominio ?? '', idModelo: item?.idModelo?.toString() ?? '', idDependencia: item?.idDependencia?.toString() ?? '', estado: item?.estado ?? 'OPERATIVO' })}
    searchText={item => [nombre(item), item.numeroPloteado, item.dominio, item.ro, item.ni, item.estado, item.marcaModelo, item.modelo, item.dependenciaNombre].join(' ')}
    details={item => <>
      <p><strong>Modelo:</strong> {[item.marcaModelo, item.modelo].filter(Boolean).join(' ') || 'Sin asignar'}</p>
      <p><strong>RO:</strong> {item.ro ?? 'Sin cargar'} · <strong>NI:</strong> {item.ni ?? 'Sin cargar'}</p>
      <p><strong>Número ploteado:</strong> {item.numeroPloteado || 'Sin cargar'}</p>
      <p><strong>Dominio:</strong> {item.dominio || 'Sin cargar'}</p>
      <p><strong>Dependencia:</strong> {item.dependenciaNombre || 'Sin asignar'}</p>
      <p><strong>Estado:</strong> {item.estado || 'Sin cargar'}</p>
    </>}
    extraActions={item => <><Link className="btn btn-secondary" to={`/moviles/${item.id}/instalacion`}>Gestionar instalación</Link> <ObservacionesButton tipoEntidad="Movil" entidadId={item.id} nombre={nombre(item)} /></>}
  />;
}

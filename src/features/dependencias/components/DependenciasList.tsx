import { useCallback, useRef, useState } from 'react';
import { CatalogPage } from '../../../components/common/CatalogPage';
import type { CatalogColumn, CatalogValues } from '../../../components/common/CatalogPage';
import { ObservacionesButton } from '../../observaciones/components/ObservacionesButton';
import { AccesoriosDependenciaButton } from '../../accesorios/AccesoriosDependenciaButton';
import { SOLO_PROPIOS } from '../../../services/filtrosListado';
import { dependenciasService } from '../services/dependenciasService';
import type { IDependencia, IDependenciaCreateDto } from '../../../types/dependencia.types';
import type { ILocalidad } from '../../../types/localidad.types';

/** El componente común necesita `activo` siempre definido; la API puede omitirlo. */
type Dep = IDependencia & { activo: boolean };

const vacio = (texto: string) => <span className="catalog-celda-vacia">{texto}</span>;
const direccion = (d: IDependencia) => [d.calle, d.numero].filter(Boolean).join(' ');

/** Solo las opciones que tienen al menos una dependencia, con la cantidad. */
function conDependencias(opciones: { value: string; label: string }[], valores: string[]) {
  const cuenta = new Map<string, number>();
  for (const v of valores) if (v) cuenta.set(v, (cuenta.get(v) ?? 0) + 1);
  return opciones.filter(o => cuenta.has(o.value)).map(o => ({ ...o, label: `${o.label} · ${cuenta.get(o.value)}` }));
}

export function DependenciasList() {
  const [cargadas, setCargadas] = useState<Dep[]>([]);
  const [localidades, setLocalidades] = useState<ILocalidad[]>([]);
  const [ready, setReady] = useState(false);
  // La reactivación reenvía el registro completo (PUT), así que se busca por id entre las cargadas.
  const porId = useRef(new Map<number, Dep>());

  const list = useCallback(async () => {
    setReady(false);
    const [lista, locs] = await Promise.all([dependenciasService.getDependencias(), dependenciasService.getLocalidades()]);
    const deps: Dep[] = lista.map(d => ({ ...d, activo: d.activo !== false }));
    porId.current = new Map(deps.map(d => [d.idDependencia, d]));
    setLocalidades(locs);
    setCargadas(deps);
    setReady(true);
    return deps;
  }, []);

  const nombreDe = (id?: number | null) => (id != null ? porId.current.get(id)?.nombre : undefined);

  const columnas: CatalogColumn<Dep>[] = [
    { key: 'nombre', label: 'Nombre', className: 'catalog-celda-principal', sortValue: d => d.nombre, render: d => d.nombre },
    { key: 'localidad', label: 'Localidad', sortValue: d => d.localidad, render: d => d.localidad || vacio('Sin cargar') },
    { key: 'partido', label: 'Partido', sortValue: d => d.partido, render: d => d.partido || vacio('Sin cargar') },
    { key: 'direccion', label: 'Dirección', sortValue: direccion, render: d => direccion(d) || vacio('Sin cargar') },
    { key: 'superior', label: 'Superintendencia', sortValue: d => nombreDe(d.idSuperintendencia), render: d => nombreDe(d.idSuperintendencia) || vacio('—') },
  ];

  async function save(values: CatalogValues, target: Dep | null, activo: boolean) {
    if (!ready) throw new Error('Actualizá el listado para cargar las localidades antes de guardar.');
    const idLocalidad = Number(values.idLocalidad);
    if (!idLocalidad) throw new Error('Seleccioná una localidad.');
    const idSuperintendencia = values.idSuperintendencia ? Number(values.idSuperintendencia) : null;
    if (target && idSuperintendencia === target.idDependencia) throw new Error('Una dependencia no puede ser su propia superintendencia.');
    const data: IDependenciaCreateDto = {
      nombre: values.nombre.trim(),
      calle: values.calle.trim(),
      numero: values.numero.trim(),
      idLocalidad, idSuperintendencia,
    };
    if (!data.nombre || !data.calle || !data.numero) throw new Error('El nombre, la calle y el número son obligatorios.');
    if (target) await dependenciasService.updateDependencia(target.idDependencia, { ...data, idDependencia: target.idDependencia, activo });
    else return await dependenciasService.createDependencia(data);
  }

  async function activate(id: number) {
    const d = porId.current.get(id);
    if (!d) throw new Error('Actualizá el listado e intentá de nuevo.');
    await dependenciasService.activarDependencia(id, d);
  }

  const etiqueta = (d: IDependencia) => d.nombre + (d.localidad ? ` (${d.localidad})` : '');
  const superiores = conDependencias(cargadas.map(d => ({ value: String(d.idDependencia), label: etiqueta(d) })), cargadas.map(d => String(d.idSuperintendencia ?? '')));

  return <CatalogPage<Dep>
    columns={columnas}
    title="Dependencias" subtitle="Comisarías, comandos, DDI y demás dependencias policiales"
    singular="dependencia" tipoObservaciones="Dependencia" removalMode="deactivate"
    list={list} remove={dependenciasService.deleteDependencia} activate={activate} save={save}
    id={d => d.idDependencia} label={d => d.nombre}
    avisoNoModificable="A las dependencias de otro centro de despacho las modifica ese centro o quien ve todos."
    filters={[
      ...(cargadas.some(d => d.modificable === false) ? [{ ...SOLO_PROPIOS, matches: (d: Dep) => d.modificable !== false }] : []),
      { name: 'localidad', label: 'Localidad', options: conDependencias(localidades.map(l => ({ value: String(l.idLocalidad), label: `${l.nombre} (${l.partido})` })), cargadas.map(d => String(d.idLocalidad))), value: d => String(d.idLocalidad) },
      { name: 'superior', label: 'Superintendencia', options: superiores, value: d => String(d.idSuperintendencia ?? '') },
    ]}
    fields={[
      { name: 'nombre', label: 'Nombre', maxLength: 80, required: true },
      { name: 'calle', label: 'Calle', maxLength: 50, required: true },
      { name: 'numero', label: 'Número o altura', maxLength: 50, required: true },
      { name: 'idLocalidad', label: 'Localidad', type: 'select', required: true, options: localidades.map(l => ({ value: String(l.idLocalidad), label: `${l.nombre} (${l.partido})${l.activo === false ? ' (inactiva)' : ''}` })) },
      { name: 'idSuperintendencia', label: 'Superintendencia o dependencia superior', type: 'select', options: cargadas.map(d => ({ value: String(d.idDependencia), label: etiqueta(d) + (d.activo === false ? ' (inactiva)' : '') })) },
    ]}
    values={d => ({ nombre: d?.nombre ?? '', calle: d?.calle ?? '', numero: d?.numero ?? '', idLocalidad: d?.idLocalidad ? String(d.idLocalidad) : '', idSuperintendencia: d?.idSuperintendencia != null ? String(d.idSuperintendencia) : '' })}
    searchText={d => [d.nombre, d.localidad, d.partido, direccion(d), nombreDe(d.idSuperintendencia)].join(' ')}
    details={d => <>
      <p><strong>Localidad:</strong> {d.localidad || 'Sin cargar'}{d.partido ? ` · Partido de ${d.partido}` : ''}</p>
      <p><strong>Dirección:</strong> {direccion(d) || 'Sin cargar'}</p>
      <p><strong>Superintendencia:</strong> {nombreDe(d.idSuperintendencia) || 'Sin dependencia superior'}</p>
      {(d.esCentroDespacho || d.idCentro !== undefined) && <p><strong>Centro de despacho:</strong> {d.esCentroDespacho ? 'Es un centro' : d.centro || 'Sin asignar'}</p>}
    </>}
    extraActions={d => <><AccesoriosDependenciaButton idDependencia={d.idDependencia} nombre={d.nombre} /> <ObservacionesButton tipoEntidad="Dependencia" entidadId={d.idDependencia} nombre={d.nombre} /></>}
  />;
}

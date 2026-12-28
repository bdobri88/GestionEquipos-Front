import { useCallback, useRef, useState } from 'react';
import { CatalogPage } from '../../../components/common/CatalogPage';
import type { CatalogColumn, CatalogValues } from '../../../components/common/CatalogPage';
import { efectivosService, JERARQUIAS_PBA } from '../services/efectivosService';
import { OPERAN } from '../../../permisos';
import { dependenciasService } from '../../dependencias/services/dependenciasService';
import { categoriasBienService } from '../../categoriasBien/categoriasBienService';
import { BienesEfectivoButton } from '../../responsables/ResponsableButton';
import type { IEfectivo, IEfectivoCreateDto } from '../../../types/efectivo.types';
import type { IDependencia } from '../../../types/dependencia.types';

const nombreCompleto = (ef: IEfectivo) => `${ef.apellido}, ${ef.nombres}`;
const vacio = (texto: string) => <span className="catalog-celda-vacia">{texto}</span>;

const COLUMNAS: CatalogColumn<IEfectivo>[] = [
  { key: 'legajo', label: 'Legajo', className: 'catalog-celda-mono', sortValue: ef => ef.legajo, render: ef => ef.legajo },
  { key: 'nombre', label: 'Apellido y nombres', className: 'catalog-celda-principal', sortValue: nombreCompleto, render: nombreCompleto },
  { key: 'jerarquia', label: 'Jerarquía', sortValue: ef => ef.jerarquia, render: ef => ef.jerarquia || vacio('Sin cargar') },
  { key: 'cargo', label: 'Cargo', sortValue: ef => ef.cargo, render: ef => ef.cargo || vacio('Sin cargar') },
  { key: 'dependencia', label: 'Dependencia', sortValue: ef => ef.dependenciaNombre, render: ef => ef.dependenciaNombre || vacio('Sin asignar') },
];

/** Solo las opciones que tienen al menos un efectivo, con la cantidad. */
function conEfectivos(opciones: { value: string; label: string }[], valores: string[]) {
  const cuenta = new Map<string, number>();
  for (const v of valores) if (v) cuenta.set(v, (cuenta.get(v) ?? 0) + 1);
  return opciones.filter(o => cuenta.has(o.value)).map(o => ({ ...o, label: `${o.label} · ${cuenta.get(o.value)}` }));
}

export function EfectivosList() {
  const [dependencias, setDependencias] = useState<IDependencia[]>([]);
  const [cargados, setCargados] = useState<IEfectivo[]>([]);
  const [ready, setReady] = useState(false);
  // Sólo si alguna categoría de bienes lleva responsable; con una API anterior, no.
  const [conBienes, setConBienes] = useState(false);
  // La reactivación reenvía el registro completo (PUT), así que se busca por id entre los cargados.
  const porId = useRef(new Map<number, IEfectivo>());

  const list = useCallback(async () => {
    setReady(false);
    void categoriasBienService.list().then(lista => setConBienes(lista.some(c => c.llevaResponsable))).catch(() => setConBienes(false));
    const [efectivos, deps] = await Promise.all([efectivosService.getEfectivos(), dependenciasService.getDependencias()]);
    porId.current = new Map(efectivos.map(ef => [ef.idEfectivo, ef]));
    setDependencias(deps);
    setCargados(efectivos);
    setReady(true);
    return efectivos;
  }, []);

  async function save(values: CatalogValues, target: IEfectivo | null, activo: boolean) {
    if (!ready) throw new Error('Actualizá el listado para cargar las dependencias antes de guardar.');
    const legajo = Number(values.legajo);
    if (!Number.isSafeInteger(legajo) || legajo <= 0) throw new Error('El legajo debe ser un número mayor a 0.');
    const idDependencia = Number(values.idDependencia);
    if (!idDependencia) throw new Error('Seleccioná la dependencia de destino.');
    if (idDependencia !== target?.idDependencia && !dependencias.some(d => d.idDependencia === idDependencia && d.activo !== false)) throw new Error('Seleccioná una dependencia activa.');
    const data: IEfectivoCreateDto = {
      legajo, idDependencia,
      jerarquia: values.jerarquia,
      apellido: values.apellido.trim(),
      nombres: values.nombres.trim(),
      cargo: values.cargo.trim(),
    };
    if (!data.apellido || !data.nombres) throw new Error('El apellido y los nombres son obligatorios.');
    if (target) await efectivosService.updateEfectivo(target.idEfectivo, { ...data, idEfectivo: target.idEfectivo, activo });
    else await efectivosService.createEfectivo(data);
  }

  async function activate(id: number) {
    const ef = porId.current.get(id);
    if (!ef) throw new Error('Actualizá el listado e intentá de nuevo.');
    await efectivosService.activarEfectivo(id, ef);
  }

  // Si un efectivo tiene una jerarquía que no está en la lista oficial, se agrega para no perderla al editar.
  const jerarquias = [...JERARQUIAS_PBA, ...new Set(cargados.map(ef => ef.jerarquia).filter(j => j && !JERARQUIAS_PBA.includes(j)))];

  return <CatalogPage<IEfectivo>
    permisos={{ agregar: OPERAN }}
    columns={COLUMNAS}
    title="Personal policial" subtitle="Efectivos, jerarquías y dependencia asignada"
    singular="efectivo" removalMode="deactivate"
    list={list} remove={efectivosService.deleteEfectivo} activate={activate} save={save}
    id={ef => ef.idEfectivo} label={ef => `${nombreCompleto(ef)} · Legajo ${ef.legajo}`}
    filters={[
      { name: 'jerarquia', label: 'Jerarquía', options: conEfectivos(jerarquias.map(j => ({ value: j, label: j })), cargados.map(ef => ef.jerarquia)), value: ef => ef.jerarquia },
      { name: 'dependencia', label: 'Dependencia', options: conEfectivos(dependencias.map(d => ({ value: String(d.idDependencia), label: d.nombre + (d.localidad ? ` (${d.localidad})` : '') })), cargados.map(ef => String(ef.idDependencia))), value: ef => String(ef.idDependencia) },
    ]}
    fields={[
      { name: 'legajo', label: 'Legajo', type: 'number', min: 1, max: 2147483647, required: true },
      { name: 'jerarquia', label: 'Jerarquía', type: 'select', required: true, options: jerarquias.map(j => ({ value: j, label: j })) },
      { name: 'apellido', label: 'Apellido', maxLength: 100, required: true },
      { name: 'nombres', label: 'Nombres', maxLength: 100, required: true },
      { name: 'cargo', label: 'Cargo o función', maxLength: 100 },
      { name: 'idDependencia', label: 'Dependencia', type: 'select', required: true, options: dependencias.map(d => ({ value: String(d.idDependencia), label: `${d.nombre}${d.localidad ? ` (${d.localidad})` : ''}${d.activo === false ? ' (inactiva)' : ''}`, disabled: d.activo === false })) },
    ]}
    values={ef => ({ legajo: ef?.legajo?.toString() ?? '', jerarquia: ef?.jerarquia ?? '', apellido: ef?.apellido ?? '', nombres: ef?.nombres ?? '', cargo: ef?.cargo ?? '', idDependencia: ef?.idDependencia?.toString() ?? '' })}
    searchText={ef => [ef.legajo, ef.apellido, ef.nombres, ef.jerarquia, ef.cargo, ef.dependenciaNombre].join(' ')}
    details={ef => <>
      <p><strong>Legajo:</strong> {ef.legajo}</p>
      <p><strong>Jerarquía:</strong> {ef.jerarquia || 'Sin cargar'}</p>
      <p><strong>Cargo:</strong> {ef.cargo || 'Sin cargar'}</p>
      <p><strong>Dependencia:</strong> {ef.dependenciaNombre || 'Sin asignar'}</p>
    </>}
    extraActions={conBienes ? ef => <BienesEfectivoButton idEfectivo={ef.idEfectivo} nombre={nombreCompleto(ef)} /> : undefined}
  />;
}

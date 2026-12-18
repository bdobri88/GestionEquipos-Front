import { ObservacionesButton } from '../../observaciones/components/ObservacionesButton';
import { CatalogPage } from '../../../components/common/CatalogPage';
import type { CatalogColumn } from '../../../components/common/CatalogPage';
import { modelosMovilService } from '../services/modelosMovilService';
import type { IModeloMovil } from '../../../types/modeloMovil.types';
import { Link } from 'react-router-dom';

const TIPOS: Record<string, string> = { AUTO: 'Auto', CAMIONETA: 'Camioneta', CAMION: 'Camión' };

const COLUMNAS: CatalogColumn<IModeloMovil>[] = [
  { key: 'marca', label: 'Marca', sortValue: m => m.marca, render: m => m.marca },
  { key: 'modelo', label: 'Modelo', className: 'catalog-celda-principal', sortValue: m => m.modelo, render: m => m.modelo },
  { key: 'tipo', label: 'Tipo', sortValue: m => m.tipo, render: m => (m.tipo && TIPOS[m.tipo]) || m.tipo || <span className="catalog-celda-vacia">Sin especificar</span> },
];

export function ModelosMovilList() {
  return <CatalogPage<IModeloMovil>
    title="Modelos de móviles" singular="modelo de móvil"
    tipoObservaciones="ModeloMovil"
    removalMode="deactivate"
    columns={COLUMNAS}
    fields={[
      { name: 'marca', label: 'Marca', required: true, maxLength: 20 },
      { name: 'modelo', label: 'Modelo', required: true, maxLength: 50 },
      { name: 'tipo', label: 'Tipo', type: 'select', required: true, options: [
        { value: 'AUTO', label: 'Auto' },
        { value: 'CAMIONETA', label: 'Camioneta' },
        { value: 'CAMION', label: 'Camión' },
      ] },
    ]}
    list={modelosMovilService.list} remove={modelosMovilService.deactivate}
    id={item => item.idModeloMovil} label={item => `${item.marca} ${item.modelo}`}
    values={item => ({ marca: item?.marca || '', modelo: item?.modelo || '', tipo: item?.tipo || '' })}
    details={item => <p><strong>Tipo:</strong> {item.tipo || 'Sin especificar'}</p>}
    extraActions={item => <><Link className="btn btn-secondary" to={`/modelos-movil/${item.idModeloMovil}/plantilla-instalacion`}>Plantilla de instalación</Link><ObservacionesButton tipoEntidad="ModeloMovil" entidadId={item.idModeloMovil} nombre={item.marca + ' ' + item.modelo} /></>}
    save={async (values, target, activo) => {
      const data = { marca: values.marca, modelo: values.modelo, tipo: values.tipo };
      if (target) await modelosMovilService.update(target.idModeloMovil, { ...data, idModeloMovil: target.idModeloMovil, activo });
      else return await modelosMovilService.create(data);
    }}
  />;
}

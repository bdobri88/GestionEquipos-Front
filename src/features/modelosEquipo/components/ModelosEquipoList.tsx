import { ObservacionesButton } from '../../observaciones/components/ObservacionesButton';
import { CatalogPage } from '../../../components/common/CatalogPage';
import { modelosEquipoService } from '../services/modelosEquipoService';
import type { IModeloEquipo } from '../../../types/modeloEquipo.types';

export function ModelosEquipoList() {
  return <CatalogPage<IModeloEquipo>
    title="Modelos de equipos" singular="modelo de equipo"
    tipoObservaciones="ModeloEquipo"
    removalMode="deactivate"
    fields={[
      { name: 'marca', label: 'Marca', required: true, maxLength: 50 },
      { name: 'modelo', label: 'Modelo', required: true, maxLength: 50 },
      { name: 'tipo', label: 'Tipo', maxLength: 50 },
      { name: 'descripcion', label: 'Descripción', type: 'textarea', maxLength: 50 },
    ]}
    list={modelosEquipoService.list} remove={modelosEquipoService.deactivate}
    id={item => item.idModelo} label={item => `${item.marca} ${item.modelo}`}
    values={item => ({ marca: item?.marca || '', modelo: item?.modelo || '', tipo: item?.tipo || '', descripcion: item?.descripcion || '' })}
    details={item => <><p>Tipo: {item.tipo || 'Sin especificar'}</p><p style={{ whiteSpace: 'pre-wrap' }}>{item.descripcion || 'Sin descripción'}</p></>}
    extraActions={item => <ObservacionesButton tipoEntidad="ModeloEquipo" entidadId={item.idModelo} nombre={item.marca + ' ' + item.modelo} />}
    save={async (values, target, activo) => {
      const data = { marca: values.marca, modelo: values.modelo, tipo: values.tipo, descripcion: values.descripcion };
      if (target) await modelosEquipoService.update(target.idModelo, { ...data, idModelo: target.idModelo, activo });
      else return await modelosEquipoService.create(data);
    }}
  />;
}

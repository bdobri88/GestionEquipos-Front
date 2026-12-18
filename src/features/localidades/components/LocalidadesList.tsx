import { CatalogPage } from '../../../components/common/CatalogPage';
import type { CatalogColumn } from '../../../components/common/CatalogPage';
import { localidadesService } from '../services/localidadesService';
import type { ILocalidad } from '../../../types/localidad.types';

const COLUMNAS: CatalogColumn<ILocalidad>[] = [
  { key: 'nombre', label: 'Nombre', className: 'catalog-celda-principal', sortValue: l => l.nombre, render: l => l.nombre },
  { key: 'partido', label: 'Partido', sortValue: l => l.partido, render: l => l.partido },
];

export function LocalidadesList() {
  return <CatalogPage<ILocalidad>
    title="Localidades" singular="localidad"
    removalMode="deactivate"
    columns={COLUMNAS}
    fields={[
      { name: 'nombre', label: 'Nombre', required: true, maxLength: 50 },
      { name: 'partido', label: 'Partido', required: true, maxLength: 50 },
    ]}
    list={localidadesService.list} remove={localidadesService.deactivate}
    id={item => item.idLocalidad} label={item => item.nombre}
    values={item => ({ nombre: item?.nombre || '', partido: item?.partido || '' })}
    details={item => <p>Partido: {item.partido}</p>}
    save={async (values, target, activo) => {
      const data = { nombre: values.nombre, partido: values.partido };
      if (target) await localidadesService.update(target.idLocalidad, { ...data, idLocalidad: target.idLocalidad, activo });
      else await localidadesService.create(data);
    }}
  />;
}

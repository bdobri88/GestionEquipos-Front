import { CatalogPage } from '../../components/common/CatalogPage';
import type { CatalogColumn } from '../../components/common/CatalogPage';
import { categoriasBienService } from './categoriasBienService';
import type { CategoriaBien } from './categoriasBienService';

const COLUMNAS: CatalogColumn<CategoriaBien>[] = [
  { key: 'nombre', label: 'Categoría', className: 'catalog-celda-principal', sortValue: c => c.nombre, render: c => c.nombre },
  { key: 'radio', label: 'Datos de radio', render: c => c.usaDatosRadio ? 'Sí' : 'No' },
  { key: 'responsable', label: 'Responsable persona', render: c => c.llevaResponsable ? 'Sí' : 'No' },
  { key: 'modelos', label: 'Modelos activos', sortValue: c => c.modelos, render: c => c.modelos },
];

const SI_NO = [{ value: 'no', label: 'No' }, { value: 'si', label: 'Sí' }];

export function CategoriasBienPage() {
  return <CatalogPage<CategoriaBien>
    title="Categorías de bienes" singular="categoría de bien" subtitle="Qué clases de bienes se registran. Cada modelo pertenece a una."
    columns={COLUMNAS} removalMode="deactivate"
    list={categoriasBienService.list} remove={id => categoriasBienService.update(id, { activo: false })}
    formHint="El número de serie no se puede repetir dentro de una categoría. Los datos de radio son alias, identificador lógico, programación y tipo de instalación; no se pueden cambiar cuando la categoría ya tiene bienes."
    fields={[
      { name: 'nombre', label: 'Nombre', required: true, maxLength: 50 },
      { name: 'usaDatosRadio', label: '¿Lleva datos de radio?', type: 'select', required: true, options: SI_NO },
      { name: 'llevaResponsable', label: '¿Cada bien queda a nombre de un efectivo?', type: 'select', required: true, options: SI_NO },
    ]}
    id={c => c.idCategoria} label={c => c.nombre}
    values={c => ({ nombre: c?.nombre ?? '', usaDatosRadio: c?.usaDatosRadio ? 'si' : 'no', llevaResponsable: c?.llevaResponsable ? 'si' : 'no' })}
    details={c => <><p>Datos de radio: {c.usaDatosRadio ? 'Sí' : 'No'}</p><p>Responsable persona: {c.llevaResponsable ? 'Sí' : 'No'}</p><p>Modelos activos: {c.modelos}</p></>}
    save={async (values, target, activo) => {
      const datos = { nombre: values.nombre, usaDatosRadio: values.usaDatosRadio === 'si', llevaResponsable: values.llevaResponsable === 'si' };
      if (target) await categoriasBienService.update(target.idCategoria, { ...datos, activo });
      else return await categoriasBienService.create(datos);
    }}
  />;
}

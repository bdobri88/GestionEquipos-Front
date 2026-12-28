import { useCallback, useState } from 'react';
import { categoriasBienService } from '../../categoriasBien/categoriasBienService';
import type { CategoriaBien } from '../../categoriasBien/categoriasBienService';
import { DocumentosTecnicosButton } from '../../documentosTecnicos/DocumentosTecnicosButton';
import { ObservacionesButton } from '../../observaciones/components/ObservacionesButton';
import { CatalogPage } from '../../../components/common/CatalogPage';
import type { CatalogColumn } from '../../../components/common/CatalogPage';
import { modelosEquipoService } from '../services/modelosEquipoService';
import type { IModeloEquipo } from '../../../types/modeloEquipo.types';

const vacio = (texto: string) => <span className="catalog-celda-vacia">{texto}</span>;

const COLUMNAS: CatalogColumn<IModeloEquipo>[] = [
  { key: 'marca', label: 'Marca', sortValue: m => m.marca, render: m => m.marca },
  { key: 'modelo', label: 'Modelo', className: 'catalog-celda-principal', sortValue: m => m.modelo, render: m => m.modelo },
  { key: 'tipo', label: 'Tipo', sortValue: m => m.tipo, render: m => m.tipo || vacio('Sin especificar') },
  { key: 'descripcion', label: 'Descripción', render: m => m.descripcion || vacio('Sin descripción') },
];

const COLUMNA_CATEGORIA: CatalogColumn<IModeloEquipo> = { key: 'categoria', label: 'Categoría', sortValue: m => m.categoria, render: m => m.categoria };

export function ModelosEquipoList() {
  const [categorias, setCategorias] = useState<CategoriaBien[]>([]);
  const list = useCallback(async () => {
    // Con una API anterior a las categorías, la pantalla sigue igual que antes.
    const [modelos, disponibles] = await Promise.all([modelosEquipoService.list(), categoriasBienService.list().catch(() => [])]);
    setCategorias(disponibles);
    return modelos;
  }, []);
  // Con una sola categoría no hay nada que elegir: la API usa la inicial.
  const varias = categorias.length > 1;
  const opciones = categorias.map(c => ({ value: String(c.idCategoria), label: c.nombre + (c.activo ? '' : ' (inactiva)'), disabled: !c.activo }));
  return <CatalogPage<IModeloEquipo>
    title="Modelos de equipos" singular="modelo de equipo"
    tipoObservaciones="ModeloEquipo"
    removalMode="deactivate"
    columns={varias ? [...COLUMNAS.slice(0, 2), COLUMNA_CATEGORIA, ...COLUMNAS.slice(2)] : COLUMNAS}
    filters={varias ? [{ name: 'categoria', label: 'Categoría', options: opciones, value: m => String(m.idCategoria ?? '') }] : undefined}
    fields={[
      ...(varias ? [{ name: 'idCategoria', label: 'Categoría', type: 'select' as const, required: true, options: opciones }] : []),
      { name: 'marca', label: 'Marca', required: true, maxLength: 50 },
      { name: 'modelo', label: 'Modelo', required: true, maxLength: 50 },
      { name: 'tipo', label: 'Tipo', maxLength: 50 },
      { name: 'descripcion', label: 'Descripción', type: 'textarea', maxLength: 50 },
    ]}
    list={list} remove={modelosEquipoService.deactivate}
    id={item => item.idModelo} label={item => `${item.marca} ${item.modelo}`}
    values={item => ({ idCategoria: String(item?.idCategoria ?? ''), marca: item?.marca || '', modelo: item?.modelo || '', tipo: item?.tipo || '', descripcion: item?.descripcion || '' })}
    details={item => <>{varias && <p>Categoría: {item.categoria}</p>}<p>Tipo: {item.tipo || 'Sin especificar'}</p><p style={{ whiteSpace: 'pre-wrap' }}>{item.descripcion || 'Sin descripción'}</p></>}
    extraActions={item => <><DocumentosTecnicosButton idModelo={item.idModelo} modelo={item.marca + ' ' + item.modelo} admiteCarga={item.activo} /> <ObservacionesButton tipoEntidad="ModeloEquipo" entidadId={item.idModelo} nombre={item.marca + ' ' + item.modelo} /></>}
    save={async (values, target, activo) => {
      const data = { marca: values.marca, modelo: values.modelo, tipo: values.tipo, descripcion: values.descripcion, ...(varias ? { idCategoria: Number(values.idCategoria) } : {}) };
      if (target) await modelosEquipoService.update(target.idModelo, { ...data, idModelo: target.idModelo, activo });
      else return await modelosEquipoService.create(data);
    }}
  />;
}

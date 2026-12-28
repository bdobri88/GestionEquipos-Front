import { createCatalogService } from '../../services/catalogService';

export interface CategoriaBien {
  idCategoria: number; nombre: string; activo: boolean;
  /** Lleva alias, identificador lógico, programación y tipo de instalación. */
  usaDatosRadio: boolean;
  /** Modelos activos. */
  modelos: number;
}
type Datos = Partial<Pick<CategoriaBien, 'nombre' | 'usaDatosRadio' | 'activo'>>;

export const categoriasBienService = createCatalogService<CategoriaBien, Datos, Datos>('/categoriasbien');

/** Las que figuran en los modelos: con una sola, las pantallas no muestran la categoría. */
export function categoriasDeModelos(modelos: { idCategoria?: number; categoria?: string | null }[]) {
  const nombres = new Map(modelos.filter(m => m.idCategoria).map(m => [String(m.idCategoria), m.categoria || 'Categoría #' + m.idCategoria]));
  return Array.from(nombres, ([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label, 'es'));
}

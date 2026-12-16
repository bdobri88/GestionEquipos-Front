import type { IDependencia } from '../../types/dependencia.types';
import type { SearchSelectOption } from '../../components/common/SearchSelect';

/** Opciones para SearchSelect: "NOMBRE (Localidad)", así se distinguen dependencias homónimas y se puede buscar por localidad. */
export const opcionesDependencia = (dependencias: IDependencia[]): SearchSelectOption[] =>
  dependencias.map(d => ({
    value: String(d.idDependencia),
    label: d.localidad ? `${d.nombre} (${d.localidad})` : d.nombre,
  }));

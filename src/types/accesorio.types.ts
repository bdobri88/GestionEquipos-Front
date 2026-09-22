/**
 * Interfaces para Accesorios policiales y asignación a dependencias
 * Mapeadas con las tablas PostgreSQL "accesorios", "accesorios_dependencia" y "tipos_accesorio"
 */

export interface IAccesorio {
  idAccesorio: number;
  tipo: number;
  marca?: string | null;
  modelo?: string | null;
  detalle?: string | null;
  cantidadTotal: number;
  cantidadOperativa: number;
  cantidadDisponible: number;
  cantidadQrt: number;
  cantidadSumariado: number;
  cantidadBaja: number;
  activo: boolean;
  fechaCreacion?: string;
  fechaModificacion?: string | null;
  creadoPor?: number | null;
  modificadoPor?: number | null;
}

export interface IAccesorioDependencia {
  idAccesorioDependencia: number;
  idDependencia: number;
  idAccesorio: number;
  cantidadOperativa: number;
  cantidadQrt: number;
  cantidadSumariada: number;
  cantidadEventos: number;
}

export interface ITipoAccesorio {
  idTipo: number;
  descripcion: string;
  activo: boolean;
}

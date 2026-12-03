export interface IMovilCreateDto {
  ro: number | null;
  ni: number | null;
  numeroPloteado: string | null;
  dominio: string | null;
  idModelo: number | null;
  idDependencia: number | null;
  estado: 'OPERATIVO' | null;
}

export interface IMovil extends IMovilCreateDto {
  id: number;
  marcaModelo: string | null;
  modelo: string | null;
  dependenciaNombre: string | null;
  activo: boolean;
}

export interface IMovilUpdateDto extends IMovilCreateDto {
  id: number;
  activo: boolean;
}

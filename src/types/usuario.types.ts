export interface IUsuario {
  idUsuario: number;
  idEfectivo: number | null;
  legajo: number | null;
  nombreCompleto: string | null;
  rol: string | null;
  activo: boolean | null;
}

export interface IUsuarioCreateDto {
  idEfectivo: number;
  contraseña: string;
  rol: string;
}

export interface IUsuarioUpdateDto {
  idUsuario: number;
  nuevaContraseña?: string;
  rol?: string;
  activo?: boolean;
}

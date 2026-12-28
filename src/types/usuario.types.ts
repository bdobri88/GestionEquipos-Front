export interface IUsuario {
  idUsuario: number;
  idEfectivo: number | null;
  legajo: number | null;
  nombreCompleto: string | null;
  rol: string | null;
  activo: boolean | null;
  /** Centro de despacho cuyos equipos ve; null si ve todos. */
  idCentro?: number | null;
  centro?: string | null;
  veTodosLosCentros?: boolean;
  /** Sólo con el rol Taller: área de reparación en la que trabaja. */
  codigoTaller?: string | null;
  taller?: string | null;
}

export interface IUsuarioCreateDto {
  idEfectivo: number;
  contraseña: string;
  rol: string;
  idCentro?: number;
  veTodosLosCentros?: boolean;
  codigoTaller?: string;
}

export interface IUsuarioUpdateDto {
  idUsuario: number;
  nuevaContraseña?: string;
  rol?: string;
  activo?: boolean;
  idCentro?: number;
  veTodosLosCentros?: boolean;
  codigoTaller?: string;
}

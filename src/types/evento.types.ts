/**
 * Interfaces para Eventos / Operativos policiales
 * Mapeadas con Evento.cs, EventoDto.cs y EventosController.cs del backend .NET
 */

export interface IEvento {
  idEvento: number;
  descripcion: string;
  desde?: string | null;
  hasta?: string | null;
  activo: boolean;
  fechaCreacion?: string;
  fechaModificacion?: string | null;
}

export interface IEventoCreateDto {
  descripcion: string;
  desde?: string | null;
  hasta?: string | null;
}

export interface IEventoUpdateDto {
  idEvento: number;
  descripcion?: string;
  desde?: string | null;
  hasta?: string | null;
  activo?: boolean;
}

export interface IEquipoEvento {
  idEquipo: number;
  serie: string | null;
  alias: string | null;
  idMovimiento: number;
  idRecibo: number | null;
  numeroSistemaRecibo: number | null;
  tipoRecibo: string | null;
  dependencia: string | null;
  desde: string;
  hasta: string;
  vigenciaVencida: boolean;
}

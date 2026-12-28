import type { IDependencia } from '../../types/dependencia.types';
import type { IUsuario } from '../../types/usuario.types';
import { DE_UN_CENTRO } from '../../permisos';

/** Valor del desplegable para quien ve los equipos de todos los centros de despacho. */
export const TODOS_LOS_CENTROS = 'todos';

export interface OpcionAlcance { value: string; label: string }

/** La API anterior a los permisos por centro no informa el alcance: ahí no se muestra nada. */
export const informaAlcance = (usuario: IUsuario) => typeof usuario.veTodosLosCentros === 'boolean';

/** Alcance actual como valor del desplegable; vacío si todavía no tiene uno. */
export const valorAlcance = (usuario: IUsuario | null) =>
  !usuario ? '' : usuario.veTodosLosCentros ? TODOS_LOS_CENTROS : usuario.idCentro ? String(usuario.idCentro) : '';

export function textoAlcance(usuario: IUsuario): string {
  if (usuario.codigoTaller) return `Los que están en reparación en ${usuario.taller || 'su taller'}`;
  if (usuario.veTodosLosCentros) return 'Todos los centros';
  return usuario.idCentro ? usuario.centro || `Centro #${usuario.idCentro}` : 'Ninguno: falta asignarle un centro';
}

/** Quien usa la pantalla administra un solo centro: no puede asignar talleres ni «Todos». */
export const estaLimitado = (yo: IUsuario | undefined) => !!yo && informaAlcance(yo) && !yo.veTodosLosCentros;

/**
 * Qué alcances puede asignar quien usa la pantalla: si está limitado a un centro, sólo el suyo.
 * Incluye el que ya tiene el usuario, aunque ese centro esté dado de baja.
 */
export function opcionesAlcance(dependencias: IDependencia[], yo: IUsuario | undefined, usuario: IUsuario | null, rol = 'User'): OpcionAlcance[] {
  const limitado = estaLimitado(yo);
  const opciones = dependencias
    .filter(d => d.esCentroDespacho && d.activo !== false && (!limitado || d.idDependencia === yo?.idCentro))
    .map(d => ({ value: String(d.idDependencia), label: d.nombre }));
  if (!opciones.length) return [];
  if (!limitado && !DE_UN_CENTRO.includes(rol)) opciones.push({ value: TODOS_LOS_CENTROS, label: 'Todos los centros' });
  const actual = valorAlcance(usuario);
  if (usuario && actual && !(actual === TODOS_LOS_CENTROS && DE_UN_CENTRO.includes(rol)) && !opciones.some(o => o.value === actual)) opciones.unshift({ value: actual, label: textoAlcance(usuario) });
  return opciones;
}

/** En un alta con una sola respuesta posible (un centro), viene elegida. "Todos" siempre se elige a mano. */
export function alcanceInicial(opciones: OpcionAlcance[], usuario: IUsuario | null): string {
  if (usuario) return valorAlcance(usuario);
  const centros = opciones.filter(o => o.value !== TODOS_LOS_CENTROS);
  return centros.length === 1 ? centros[0].value : '';
}

/** Lo que se envía a la API: nada si no cambió o si la pantalla no ofrece alcances. */
export function datosAlcance(alcance: string, usuario: IUsuario | null): { idCentro?: number; veTodosLosCentros?: boolean } {
  if (!alcance || alcance === valorAlcance(usuario)) return {};
  return alcance === TODOS_LOS_CENTROS ? { veTodosLosCentros: true } : { idCentro: Number(alcance) };
}

/** Al cambiar el rol: conserva el alcance elegido si el rol nuevo lo admite. */
export function alcanceParaRol(alcance: string, opciones: OpcionAlcance[]): string {
  return opciones.some(o => o.value === alcance) ? alcance : alcanceInicial(opciones, null);
}

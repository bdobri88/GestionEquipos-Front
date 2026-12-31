import { efectivosService } from './services/efectivosService';
import type { IEfectivo } from '../../types/efectivo.types';

const opcion = (e: IEfectivo) => ({ value: String(e.idEfectivo), label: `${e.apellido}, ${e.nombres} · ${e.legajo}` });

/** Para `buscar` de SearchSelect: personal activo por nombre, legajo, jerarquía o dependencia. */
export const buscarEfectivo = async (texto: string) => (await efectivosService.buscar(texto)).map(opcion);
/** Sólo quienes todavía no tienen usuario. */
export const buscarSinUsuario = async (texto: string) => (await efectivosService.buscar(texto, true)).map(opcion);

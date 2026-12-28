import { useEffect, useState } from 'react';
import { parseApiError } from '../../services/errorHandler';
import { efectivosService } from '../efectivos/services/efectivosService';

/** Efectivos activos para elegir como técnico. Se cargan recién cuando hacen falta. */
export function useOpcionesTecnico(necesario: boolean) {
  const [lista, setLista] = useState<{ value: string; label: string }[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!necesario || lista) return;
    let vigente = true;
    efectivosService.getEfectivos().then(todos => { if (vigente) { setError(''); setLista(todos.filter(e => e.activo).map(e => ({ value: String(e.idEfectivo), label: `${e.apellido}, ${e.nombres} · ${e.legajo}` }))); } })
      .catch(err => { if (vigente) setError('No se pudieron cargar los técnicos: ' + parseApiError(err).message); });
    return () => { vigente = false; };
  }, [necesario, lista]);
  return { opciones: lista ?? [], cargando: necesario && !lista && !error, error };
}

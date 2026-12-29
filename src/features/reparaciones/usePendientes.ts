import { useEffect, useRef, useState } from 'react';
import { reparacionesService } from './reparacionesService';

const EVENTO = 'reparaciones:cambio';
const VIGENCIA = 30_000;
/** Avisa al menú que se recibió un equipo o se abrió una ficha. */
export const avisarCambioReparaciones = () => window.dispatchEvent(new Event(EVENTO));

/** Equipos que esperan en el área del usuario. Se actualiza al navegar y al volver a la pestaña. */
export function usePendientes(activo: boolean, ruta: string): number {
  const [cantidad, setCantidad] = useState(0);
  const [pedido, setPedido] = useState(0);
  const ultimo = useRef({ momento: 0, pedido: -1 });
  useEffect(() => {
    if (!activo) return;
    const pedir = () => setPedido(n => n + 1);
    const alVolver = () => { if (document.visibilityState === 'visible') pedir(); };
    window.addEventListener(EVENTO, pedir);
    document.addEventListener('visibilitychange', alVolver);
    return () => { window.removeEventListener(EVENTO, pedir); document.removeEventListener('visibilitychange', alVolver); };
  }, [activo]);
  useEffect(() => {
    if (!activo || (ultimo.current.pedido === pedido && Date.now() - ultimo.current.momento < VIGENCIA)) return;
    const este = { momento: Date.now(), pedido };
    ultimo.current = este;
    // Es sólo un aviso: si falla, o la API es anterior, no se muestra.
    reparacionesService.pendientes().then(p => p.porRecibir + p.sinFicha).catch(() => 0)
      .then(total => { if (ultimo.current === este) setCantidad(total); });
  }, [activo, pedido, ruta]);
  return activo ? cantidad : 0;
}

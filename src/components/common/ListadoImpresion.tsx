import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import './ListadoImpresion.css';

interface Props<T> {
  titulo: string;
  /** Búsqueda y filtros elegidos, ya en texto. */
  criterios: string[];
  columnas: { key: string; label: string; render: (item: T) => ReactNode }[];
  items: T[];
  id: (item: T) => number;
  onFin: () => void;
}

/** Listado completo para papel. Al montarse abre la impresión y avisa cuando terminó. */
export function ListadoImpresion<T>({ titulo, criterios, columnas, items, id, onFin }: Props<T>) {
  useEffect(() => {
    window.addEventListener('afterprint', onFin);
    // El retardo evita imprimir dos veces cuando React monta dos veces en desarrollo.
    const espera = setTimeout(() => window.print());
    return () => { clearTimeout(espera); window.removeEventListener('afterprint', onFin); };
    // Se imprime una sola vez, al montarse.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return createPortal(<article className="listado-impresion">
    <header>
      <p>Gestión de Equipos · {new Date().toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' })}</p>
      <h1>{titulo}: {items.length} {items.length === 1 ? 'registro' : 'registros'}</h1>
      <p>{criterios.join(' · ')}</p>
    </header>
    <table>
      <thead><tr><th>N.º</th>{columnas.map(c => <th key={c.key}>{c.label}</th>)}</tr></thead>
      <tbody>{items.map((item, i) => <tr key={id(item)}><td>{i + 1}</td>{columnas.map(c => <td key={c.key}>{c.render(item)}</td>)}</tr>)}</tbody>
    </table>
  </article>, document.body);
}

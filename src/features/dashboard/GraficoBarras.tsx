import { Link } from 'react-router-dom';
import './GraficoBarras.css';
import { agrupar } from './graficoDatos';
import type { DatoBarra } from './graficoDatos';

interface Props {
  titulo: string;
  /** Texto corto bajo el título: qué se cuenta. */
  detalle?: string;
  datos: DatoBarra[];
  /** Cuántas barras mostrar; el resto se suma en "Otros". */
  maximo?: number;
  cargando?: boolean;
  vacio: string;
  enlace?: { to: string; texto: string };
}

/**
 * Barras horizontales de una sola serie. Cada fila muestra el nombre y el número,
 * así que se lee sin depender del color ni del tooltip.
 */
export function GraficoBarras({ titulo, detalle, datos, maximo = 8, cargando, vacio, enlace }: Props) {
  const filas = agrupar(datos, maximo);
  const total = datos.reduce((s, d) => s + d.valor, 0);
  // La escala la marcan las barras con nombre: "Otros" suma muchas y aplastaría al resto, así que va sin barra.
  const mayor = Math.max(1, ...filas.filter(f => !f.otros).map(f => f.valor));
  return <figure className="glass-card grafico">
    <figcaption className="grafico-encabezado">
      <span className="grafico-titulo">{titulo}</span>
      {detalle && <span className="grafico-detalle">{detalle}</span>}
    </figcaption>
    {cargando ? <p className="grafico-vacio">Cargando…</p>
      : !filas.length ? <p className="grafico-vacio">{vacio}</p>
      : <ul className="grafico-filas">
          {filas.map(f => {
            const pct = total ? Math.round((f.valor / total) * 100) : 0;
            return <li key={f.etiqueta} className={f.otros ? 'grafico-otros' : undefined} title={`${f.etiqueta}: ${f.valor} (${pct}%)`}>
              <span className="grafico-etiqueta">{f.etiqueta}</span>
              <span className="grafico-pista" aria-hidden="true">{!f.otros && <span className="grafico-barra" style={{ width: `${Math.max(2, (f.valor / mayor) * 100)}%` }} />}</span>
              <span className="grafico-valor">{f.valor.toLocaleString('es-AR')}<small> · {pct}%</small></span>
            </li>;
          })}
        </ul>}
    {enlace && !cargando && <Link className="grafico-enlace" to={enlace.to}>{enlace.texto} →</Link>}
  </figure>;
}

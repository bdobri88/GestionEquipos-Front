export interface DatoBarra { etiqueta: string; valor: number }

/** Agrupa todo lo que pasa del máximo en una sola barra "Otros", siempre al final. */
export function agrupar(datos: DatoBarra[], maximo: number): (DatoBarra & { otros?: boolean })[] {
  const ordenados = [...datos].filter(d => d.valor > 0).sort((a, b) => b.valor - a.valor || a.etiqueta.localeCompare(b.etiqueta, 'es'));
  if (ordenados.length <= maximo) return ordenados;
  const resto = ordenados.slice(maximo - 1);
  return [...ordenados.slice(0, maximo - 1), { etiqueta: `Otros (${resto.length})`, valor: resto.reduce((s, d) => s + d.valor, 0), otros: true }];
}

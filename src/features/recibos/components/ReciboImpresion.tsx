import { createPortal } from 'react-dom';
import type { ReciboDetalle } from '../../../types/recibo.types';
import { estadosRecibo } from '../reciboRules';

export function ReciboImpresion({ recibo, entrega, recibe }: { recibo: ReciboDetalle; entrega: string; recibe: string }) {
  return createPortal(<article className="recibo-impresion">
    <header><p>Gestión de Equipos · Comunicaciones</p><h1>Recibo N.º {recibo.numeroRecibo}</h1><p><strong>Estado:</strong> {estadosRecibo[recibo.estado] || recibo.estado}</p>{recibo.estado === 'Anulado' ? <p><strong>Recibo anulado, sin validez.</strong></p> : recibo.estado !== 'Completado' && <p>Este recibo todavía no tiene movimientos aplicados.</p>}</header>
    <dl>
      <div><dt>Tipo</dt><dd>{recibo.codigoTipoRecibo} · {recibo.tipoRecibo}</dd></div>
      <div><dt>Fecha de creación</dt><dd>{new Date(recibo.fechaCreacion).toLocaleString('es-AR')}</dd></div>
      {recibo.numeroExterno?.trim() && <div><dt>Recibo manual</dt><dd>{recibo.numeroExterno.trim()}</dd></div>}
      <div><dt>Origen</dt><dd>{recibo.dependenciaOrigen || `Dependencia ID ${recibo.idDependenciaOrigen ?? 'sin indicar'}`}</dd></div>
      <div><dt>Destino</dt><dd>{recibo.dependenciaDestino || `Dependencia ID ${recibo.idDependenciaDestino ?? 'sin indicar'}`}</dd></div>
      <div><dt>Entrega</dt><dd>{entrega}</dd></div><div><dt>Recibe</dt><dd>{recibe}</dd></div>
    </dl>
    <h2>Equipos incluidos ({recibo.equipos.length})</h2>
    <table><thead><tr><th>N.º</th><th>Serie</th><th>Marca</th><th>Modelo</th><th>Alias</th><th>ID lógico</th></tr></thead><tbody>{recibo.equipos.map((e, i) => <tr key={e.idEquipo}><td>{i + 1}</td><td>{e.serie || 'Sin serie'}</td><td>{e.marca || 'Sin información'}</td><td>{e.modelo || 'Sin información'}</td><td>{e.alias || 'Sin alias'}</td><td>{e.identiLogico ?? (e.datosNoDisponibles ? 'No disponible' : 'Sin asignar')}</td></tr>)}</tbody></table>
    {!recibo.equipos.length && <p>Sin equipos incluidos.</p>}
    <footer>ID del recibo: {recibo.idRecibo} · Documento: {recibo.idDocumento}</footer>
  </article>, document.body);
}

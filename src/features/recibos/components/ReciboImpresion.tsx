import { createPortal } from 'react-dom';
import type { ReciboDetalle } from '../../../types/recibo.types';
import { CODIGO_TRANSFERENCIA, estadosRecibo, nombreAccesorio, textoAlias, textoIdLogico, textoInstalacion } from '../reciboRules';

export function ReciboImpresion({ recibo, entrega, recibe }: { recibo: ReciboDetalle; entrega: string; recibe: string }) {
  const conDatosDeRadio = recibo.equipos.some(e => e.usaDatosRadio !== false);
  return createPortal(<article className="recibo-impresion">
    <header><p>Gestión de Equipos · Comunicaciones</p><h1>Recibo N.º {recibo.numeroRecibo}</h1>{recibo.centro && <p><strong>Emitido por:</strong> {recibo.centro}</p>}<p><strong>Estado:</strong> {estadosRecibo[recibo.estado] || recibo.estado}</p>{recibo.estado === 'Anulado' ? <p><strong>Recibo anulado, sin validez.</strong></p> : recibo.estado !== 'Completado' && <p>Este recibo todavía no tiene movimientos aplicados.</p>}</header>
    <dl>
      <div><dt>Tipo</dt><dd>{recibo.codigoTipoRecibo} · {recibo.tipoRecibo}</dd></div>
      <div><dt>Fecha de creación</dt><dd>{new Date(recibo.fechaCreacion).toLocaleString('es-AR')}</dd></div>
      {recibo.numeroExterno?.trim() && <div><dt>Recibo manual</dt><dd>{recibo.numeroExterno.trim()}</dd></div>}
      <div><dt>Origen</dt><dd>{recibo.dependenciaOrigen || `Dependencia ID ${recibo.idDependenciaOrigen ?? 'sin indicar'}`}</dd></div>
      <div><dt>Destino</dt><dd>{recibo.dependenciaDestino || `Dependencia ID ${recibo.idDependenciaDestino ?? 'sin indicar'}`}</dd></div>
      <div><dt>Entrega</dt><dd>{entrega}</dd></div><div><dt>Recibe</dt><dd>{recibe}</dd></div>
    </dl>
    <h2>Equipos incluidos ({recibo.equipos.length})</h2>
    {recibo.equipos.length > 0 && <table><thead><tr><th>N.º</th><th>Serie</th><th>Marca</th><th>Modelo</th>{conDatosDeRadio && <><th>Alias</th><th>ID lógico</th></>}</tr></thead><tbody>{recibo.equipos.map((e, i) => <tr key={e.idEquipo}><td>{i + 1}</td><td>{e.serie || 'Sin serie'}</td><td>{e.marca || 'Sin información'}</td><td>{e.modelo || 'Sin información'}</td>{conDatosDeRadio && <><td>{textoAlias(e)}</td><td>{textoIdLogico(e)}</td></>}</tr>)}</tbody></table>}
    {!recibo.equipos.length && <p>Sin equipos incluidos.</p>}
    {recibo.equipos.some(e => e.instalacion) && <>
      <h2>Instalación</h2>
      <table className="recibo-instalacion"><thead><tr><th>Equipo</th><th>Dónde se instala</th></tr></thead><tbody>{recibo.equipos.filter(e => e.instalacion).map(e => <tr key={e.idEquipo}><td>{e.serie || 'Sin serie'}</td><td>{e.instalacion === 'MOVIL'
        ? <>En un móvil<br />RO: {e.ro ?? <span className="recibo-a-mano" />}<br />Vehículo: {e.vehiculo || <span className="recibo-a-mano" />}</>
        : textoInstalacion(e)}</td></tr>)}</tbody></table>
    </>}
    {(!!recibo.accesorios?.length || recibo.codigoTipoRecibo === CODIGO_TRANSFERENCIA) && <>
      <h2>Accesorios incluidos ({(recibo.accesorios ?? []).reduce((suma, a) => suma + a.cantidad, 0)})</h2>
      {recibo.accesorios?.length ? <table className="recibo-accesorios"><thead><tr><th>Accesorio</th><th>Cantidad</th></tr></thead><tbody>{recibo.accesorios.map(a => <tr key={a.idAccesorio}><td>{nombreAccesorio(a)}</td><td>{a.cantidad}</td></tr>)}</tbody></table> : <p>Sin accesorios incluidos.</p>}
    </>}
    <footer>ID del recibo: {recibo.idRecibo} · Documento: {recibo.idDocumento}</footer>
  </article>, document.body);
}

import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { parseApiError } from '../../../services/errorHandler';
import type { Instalacion, ReciboDetalle } from '../../../types/recibo.types';
import type { IMovil } from '../../../types/movil.types';
import { SearchSelect } from '../../../components/common/SearchSelect';
import { movilesService } from '../../moviles/services/movilesService';
import { accesoriosService } from '../../accesorios/accesoriosService';
import type { Accesorio } from '../../accesorios/accesoriosService';
import { avisoInstalacion, esInstalable, nombreAccesorio, textoInstalacion } from '../reciboRules';
import { recibosService } from '../services/recibosService';
import { CrearMovilRecibo } from './CrearMovilRecibo';

const esEntero = (texto: string) => /^\d+$/.test(texto.trim()) && Number(texto) > 0 && Number(texto) <= 2147483647;

interface Fila { instalacion: Instalacion | ''; ro: string; vehiculo: string }
interface Linea { idAccesorio: number; nombre: string; cantidad: string; disponible: number }

/** Si cada equipo se instala, en qué vehículo, y qué accesorios se entregan. Todo es opcional. */
export function EntregaRecibo({ recibo, editable, disabled, onSaved }: { recibo: ReciboDetalle; editable: boolean; disabled: boolean; onSaved: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const version = useRef(0);
  const [filas, setFilas] = useState<Record<number, Fila>>({});
  const [lineas, setLineas] = useState<Linea[]>([]);
  /** Por RO, a medida que se escriben. Null: no hay un móvil con ese RO. */
  const [moviles, setMoviles] = useState<Record<number, IMovil | null>>({});
  const [creando, setCreando] = useState<number | null>(null); // equipo cuyo móvil se está creando
  const [catalogo, setCatalogo] = useState<Accesorio[]>([]);
  const [cargando, setCargando] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const accesorios = recibo.accesorios ?? [];
  const indicados = recibo.equipos.filter(e => e.instalacion);

  const porBuscar = [...new Set(Object.values(filas).filter(f => f.instalacion === 'MOVIL' && esEntero(f.ro)).map(f => Number(f.ro)))].filter(ro => !(ro in moviles)).join();
  useEffect(() => {
    if (!porBuscar) return;
    let vigente = true;
    const espera = setTimeout(() => {
      Promise.all(porBuscar.split(',').map(async ro => [ro, await movilesService.porRo(Number(ro))] as const))
        .then(nuevos => { if (vigente) setMoviles(actual => ({ ...actual, ...Object.fromEntries(nuevos) })); })
        .catch(err => { if (vigente) setError('No se pudo buscar el móvil: ' + parseApiError(err).message); });
    }, 300);
    return () => { vigente = false; clearTimeout(espera); };
  }, [porBuscar]);

  if (!recibo.admiteInstalacion || (!editable && !indicados.length && !accesorios.length)) return null;

  function abrir() {
    const actual = ++version.current;
    setFilas(Object.fromEntries(recibo.equipos.map(e => [e.idEquipo, { instalacion: e.instalacion ?? '', ro: e.ro?.toString() ?? '', vehiculo: e.vehiculo ?? '' }])));
    setLineas(accesorios.map(a => ({ idAccesorio: a.idAccesorio, nombre: nombreAccesorio(a), cantidad: String(a.cantidad), disponible: a.cantidadDisponible })));
    setError(''); setCreando(null); setMoviles({}); setCargando(true);
    dialog.current?.showModal();
    void (recibo.admiteAccesorios ? accesoriosService.list(recibo.idDependenciaOrigen ?? undefined) : Promise.resolve([])).then(a => {
      if (actual === version.current) setCatalogo(a.filter(x => x.activo));
    }).catch(err => { if (actual === version.current) setError('No se pudieron cargar los accesorios: ' + parseApiError(err).message); })
      .finally(() => { if (actual === version.current) setCargando(false); });
  }
  const cambiar = (id: number, cambio: Partial<Fila>) => setFilas(actual => ({ ...actual, [id]: { ...actual[id], ...cambio } }));
  const conRo = (ro: string) => esEntero(ro) ? moviles[Number(ro)] : undefined;

  async function guardar(event: FormEvent) {
    event.preventDefault();
    if (busy || cargando) return;
    if (creando !== null) { setError('Terminá de crear el móvil o elegí «No crear» antes de guardar.'); return; }
    const equipos = recibo.equipos.filter(e => filas[e.idEquipo]?.instalacion);
    const malRo = equipos.find(e => filas[e.idEquipo].instalacion === 'MOVIL' && filas[e.idEquipo].ro.trim() && !esEntero(filas[e.idEquipo].ro));
    if (malRo) { setError(`El RO de ${malRo.serie ?? 'un equipo'} lleva solo dígitos.`); return; }
    const malCantidad = lineas.find(l => !esEntero(l.cantidad));
    if (malCantidad) { setError(`Indicá cuántas unidades de ${malCantidad.nombre} se entregan.`); return; }
    setBusy(true); setError('');
    try {
      await recibosService.cargarEntrega(recibo.idRecibo, {
        equipos: equipos.map(e => {
          const fila = filas[e.idEquipo];
          const movil = fila.instalacion === 'MOVIL';
          return { idEquipo: e.idEquipo, instalacion: fila.instalacion as Instalacion, ro: movil && fila.ro.trim() ? Number(fila.ro) : null, vehiculo: movil && fila.vehiculo.trim() ? fila.vehiculo.trim() : null };
        }),
        accesorios: lineas.map(l => ({ idAccesorio: l.idAccesorio, cantidad: Number(l.cantidad) })),
      });
      dialog.current?.close();
      onSaved();
    } catch (err) { setError(parseApiError(err).message); }
    finally { setBusy(false); }
  }

  const libres = catalogo.filter(a => !lineas.some(l => l.idAccesorio === a.idAccesorio));
  return <div className="glass-card recibo-block recibo-entrega">
    <h2>Instalación y accesorios</h2>
    {indicados.length > 0 && <ul>{indicados.map(e => <li key={e.idEquipo}><strong>{e.serie || 'Equipo ' + e.idEquipo}</strong>: {textoInstalacion(e)}</li>)}</ul>}
    {accesorios.length > 0 && <p><strong>Accesorios:</strong> {accesorios.map(a => `${a.cantidad} × ${nombreAccesorio(a)}`).join(', ')}</p>}
    {!indicados.length && !accesorios.length && <p>Todavía no se indicó si los equipos se instalan ni qué accesorios llevan. Es opcional.</p>}
    {editable && <div><button className="btn btn-secondary" disabled={disabled || !recibo.equipos.length} onClick={abrir}>{indicados.length || accesorios.length ? 'Modificar instalación y accesorios' : 'Cargar instalación y accesorios'}</button></div>}
    <dialog ref={dialog} className="catalog-dialog recibo-modal" aria-labelledby="entrega-title" onCancel={e => { if (busy) e.preventDefault(); }} onClose={() => { version.current++; }}>
      <form className="recibo-fields" onSubmit={guardar}>
        <h2 id="entrega-title">Instalación y accesorios del recibo N.º {recibo.numeroRecibo}</h2>
        {cargando && <p role="status">Cargando accesorios…</p>}
        {recibo.equipos.map(e => {
          const fila = filas[e.idEquipo];
          if (!fila) return null;
          const existente = conRo(fila.ro);
          const movil = existente?.activo ? existente : undefined;
          const aviso = avisoInstalacion(e.tipoInstalacion, fila.instalacion);
          const otra = movil && movil.idDependencia !== null && movil.idDependencia !== recibo.idDependenciaDestino;
          const serie = e.serie || 'equipo ' + e.idEquipo;
          return <fieldset key={e.idEquipo} className="recibo-entrega-equipo" disabled={busy || cargando}>
            <legend>{serie}{e.tipoInstalacion ? ` · ${e.tipoInstalacion}` : ''}</legend>
            <label>¿Se instala?<select className="form-select" value={fila.instalacion} onChange={ev => { if (creando === e.idEquipo) setCreando(null); cambiar(e.idEquipo, { instalacion: ev.target.value as Fila['instalacion'] }); setError(''); }}>
              <option value="">Sin indicar</option><option value="NO">No se instala</option>
              {esInstalable(e) && <><option value="MOVIL">En un móvil</option><option value="FIJA">Fijo en la dependencia</option></>}
            </select></label>
            {fila.instalacion === 'MOVIL' && <>
              <label>RO del móvil (opcional)<input className="form-input" inputMode="numeric" autoComplete="off" maxLength={10} value={fila.ro} onChange={ev => { if (creando === e.idEquipo) setCreando(null); cambiar(e.idEquipo, { ro: ev.target.value, ...(movil ? { vehiculo: '' } : {}) }); }} /></label>
              {movil
                ? <p role="status">Móvil registrado: {[movil.marcaModelo, movil.modelo, movil.dominio && 'dominio ' + movil.dominio, movil.dependenciaNombre].filter(Boolean).join(' · ')}</p>
                : creando !== e.idEquipo && <label>Marca y modelo del vehículo (opcional)<input className="form-input" autoComplete="off" maxLength={150} value={fila.vehiculo} onChange={ev => cambiar(e.idEquipo, { vehiculo: ev.target.value })} /></label>}
              {existente && !movil && <p className="alert alert-warning" role="status"><span>El móvil con ese RO está dado de baja. Podés guardarlo igual o reactivarlo desde <Link to="/moviles">Móviles</Link>.</span></p>}
              {existente === null && (creando === e.idEquipo
                ? <CrearMovilRecibo ro={Number(fila.ro)} idDependencia={recibo.idDependenciaDestino!} dependencia={recibo.dependenciaDestino || 'la dependencia de destino'} disabled={busy} onCancelar={() => setCreando(null)}
                  onCreado={async () => { const ro = Number(fila.ro), nuevo = await movilesService.porRo(ro); setMoviles(m => ({ ...m, [ro]: nuevo })); setCreando(null); setError(''); }} />
                : <div className="recibo-entrega-linea"><p role="status">No hay un móvil registrado con ese RO. Podés guardarlo igual o registrarlo ahora.</p>
                  <button type="button" className="btn btn-secondary" disabled={creando !== null || !recibo.idDependenciaDestino} onClick={() => setCreando(e.idEquipo)}>Crear el móvil</button></div>)}
              {!fila.ro.trim() && !fila.vehiculo.trim() && <p>Si lo dejás vacío, en el recibo impreso queda el espacio para que lo complete el técnico.</p>}
              {otra && <p className="alert alert-warning" role="status">Ese móvil figura en {movil.dependenciaNombre || 'otra dependencia'}, no en {recibo.dependenciaDestino}.</p>}
            </>}
            {aviso && <p className="alert alert-warning" role="status">{aviso}</p>}
          </fieldset>;
        })}
        {recibo.admiteAccesorios
          ? <fieldset className="recibo-entrega-equipo" disabled={busy || cargando}>
            <legend>Accesorios que se entregan</legend>
            {lineas.map(l => <div key={l.idAccesorio} className="recibo-entrega-linea">
              <label>{l.nombre} · hay {l.disponible}<input className="form-input" type="number" min="1" step="1" required value={l.cantidad} onChange={ev => setLineas(lineas.map(x => x.idAccesorio === l.idAccesorio ? { ...x, cantidad: ev.target.value } : x))} /></label>
              <button type="button" className="btn btn-secondary" aria-label={`Quitar ${l.nombre}`} onClick={() => setLineas(lineas.filter(x => x.idAccesorio !== l.idAccesorio))}>Quitar</button>
              {Number(l.cantidad) > l.disponible && <p className="alert alert-warning" role="status">En {recibo.dependenciaOrigen || 'el centro'} hay {l.disponible}. Podés guardarlo, pero para completar el recibo hay que cargar el ingreso en Accesorios.</p>}
            </div>)}
            {libres.length > 0 && <label>Agregar accesorio<SearchSelect value="" disabled={busy || cargando} onChange={valor => {
              const a = catalogo.find(x => String(x.idAccesorio) === valor);
              if (a) setLineas([...lineas, { idAccesorio: a.idAccesorio, nombre: nombreAccesorio({ ...a, tipo: a.tipoDescripcion }), cantidad: '1', disponible: a.cantidadDisponible }]);
            }} options={libres.map(a => ({ value: String(a.idAccesorio), label: `${nombreAccesorio({ ...a, tipo: a.tipoDescripcion })} · hay ${a.cantidadDisponible}` }))} /></label>}
            {!cargando && !catalogo.length && <p>No hay accesorios cargados. Se cargan desde <Link to="/accesorios">Accesorios</Link>.</p>}
            <p>Se descuentan del stock de {recibo.dependenciaOrigen || 'el centro de despacho'} y pasan a la dependencia cuando se completa el recibo.</p>
          </fieldset>
          : <p>Los accesorios se cargan solo cuando el recibo va de un centro de despacho a una dependencia.</p>}
        {error && <p className="alert alert-error" role="alert">{error}</p>}
        <div className="catalog-actions"><button type="button" className="btn btn-secondary" disabled={busy} onClick={() => dialog.current?.close()}>Cancelar</button><button className="btn btn-primary" disabled={busy || cargando}>{busy ? 'Guardando…' : 'Guardar'}</button></div>
      </form>
    </dialog>
  </div>;
}

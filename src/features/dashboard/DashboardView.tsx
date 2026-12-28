import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { PageHeader } from '../../components/common/PageHeader';
import { parseApiError } from '../../services/errorHandler';
import { equiposService } from '../equipos/services/equiposService';
import { movilesService } from '../moviles/services/movilesService';
import { recibosService } from '../recibos/services/recibosService';
import { accesoriosService } from '../accesorios/accesoriosService';
import { estadosRecibo } from '../recibos/reciboRules';
import type { EstadoRecibo } from '../../types/recibo.types';
import type { IEquipo } from '../../types/equipo.types';
import type { IMovil } from '../../types/movil.types';
import { GraficoBarras } from './GraficoBarras';
import { contar } from './graficoDatos';
import type { DatoBarra } from './graficoDatos';
import { contarPorGrupo, GRUPOS } from './estadosEquipo';
import type { GrupoEstado } from './estadosEquipo';
import './DashboardView.css';
import { OPERAN, VEN_RECIBOS } from '../../permisos';

interface Resumen {
  equipos: Record<GrupoEstado, number> & { total: number };
  moviles: number;
  /** null cuando el rol no puede ver recibos. */
  recibosAbiertos: number | null;
  equiposActivos: IEquipo[];
  movilesActivos: IMovil[];
  /** null si no se pudo leer o el rol no lo ve. */
  recibosPorEstado: DatoBarra[] | null;
  accesorios: DatoBarra[] | null;
}

const ESTADOS: { grupo: GrupoEstado; descripcion: string; tono: string }[] = [
  { grupo: 'operativo', descripcion: 'En servicio', tono: 'ok' },
  { grupo: 'reparacion', descripcion: 'QRT y reparados', tono: 'alerta' },
  { grupo: 'laboratorio', descripcion: 'En revisión técnica', tono: 'info' },
  { grupo: 'baja', descripcion: 'Fuera de servicio', tono: 'baja' },
  { grupo: 'otro', descripcion: 'Disponibles, en trámite, etc.', tono: 'neutro' },
];

export const DashboardView: React.FC = () => {
  const { user, hasRole } = useAuth();
  const puedeOperar = hasRole(OPERAN);
  const veRecibos = hasRole(VEN_RECIBOS);
  const [resumen, setResumen] = useState<Resumen | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelado = false;
    // Recibos: un pedido por estado, pidiendo solo el total.
    const contarRecibos = async (): Promise<DatoBarra[] | null> => {
      if (!veRecibos) return null;
      const estados = Object.keys(estadosRecibo) as EstadoRecibo[];
      const paginas = await Promise.all(estados.map(estado => recibosService.list({ estado, pageNumber: 1, pageSize: 1 })));
      return estados.map((estado, i) => ({ etiqueta: estadosRecibo[estado], valor: paginas[i].totalCount }));
    };
    // Accesorios: unidades por situación, sumando todos los accesorios activos.
    const contarAccesorios = async (): Promise<DatoBarra[]> => {
      const lista = (await accesoriosService.list()).filter(a => a.activo !== false);
      const suma = (campo: 'cantidadDisponible' | 'cantidadOperativa' | 'cantidadQrt' | 'cantidadSumariado' | 'cantidadBaja') => lista.reduce((s, a) => s + (a[campo] ?? 0), 0);
      return [
        { etiqueta: 'Disponibles', valor: suma('cantidadDisponible') }, { etiqueta: 'En uso', valor: suma('cantidadOperativa') },
        { etiqueta: 'En QRT', valor: suma('cantidadQrt') }, { etiqueta: 'Sumariados', valor: suma('cantidadSumariado') }, { etiqueta: 'De baja', valor: suma('cantidadBaja') },
      ];
    };
    Promise.all([equiposService.list(), movilesService.list(), contarRecibos().catch(() => null), contarAccesorios().catch(() => null)])
      .then(([equipos, moviles, recibosPorEstado, accesorios]) => {
        if (cancelado) return;
        const activos = equipos.filter(e => e.activo !== false);
        const movilesActivos = moviles.filter(m => m.activo !== false);
        const abiertos = recibosPorEstado?.filter(r => r.etiqueta === estadosRecibo.Pendiente || r.etiqueta === estadosRecibo.EnProceso).reduce((s, r) => s + r.valor, 0) ?? null;
        setResumen({
          equipos: { ...contarPorGrupo(activos), total: activos.length },
          moviles: movilesActivos.length,
          recibosAbiertos: abiertos,
          equiposActivos: activos, movilesActivos, recibosPorEstado, accesorios,
        });
      })
      .catch(err => { if (!cancelado) setError(parseApiError(err).message); });
    return () => { cancelado = true; };
  }, [veRecibos]);

  const cargando = !resumen && !error;
  const valor = (n: number | undefined) => (cargando ? '…' : n ?? 0);
  const sinEquipos = resumen?.equipos.total === 0;
  const modelo = (marca?: string | null, nombre?: string | null) => [marca, nombre].filter(Boolean).join(' ') || null;

  return (
    <div className="inicio">
      <PageHeader
        title="Inicio"
        subtitle={user?.nombre ? `Hola, ${user.nombre}. Este es el estado actual del inventario.` : 'Estado actual del inventario.'}
      />

      {error && <div className="alert alert-error" role="alert">No se pudo cargar el resumen: {error}</div>}

      <section className="inicio-accesos" aria-label="Accesos rápidos">
        <Link to="/equipos" className="inicio-acceso glass-card">
          <span className="inicio-acceso-titulo">Buscar equipo</span>
          <span className="inicio-acceso-texto">Por serie, lector o filtros</span>
        </Link>
        {puedeOperar && (
          <Link to="/equipos/seleccion" className="inicio-acceso glass-card">
            <span className="inicio-acceso-titulo">Nuevo recibo</span>
            <span className="inicio-acceso-texto">Elegí los equipos a entregar</span>
          </Link>
        )}
        <Link to="/moviles" className="inicio-acceso glass-card">
          <span className="inicio-acceso-titulo">Instalación en móvil</span>
          <span className="inicio-acceso-texto">Equipos y componentes de cada móvil</span>
        </Link>
        {veRecibos && (
          <Link to="/movimientos" className="inicio-acceso glass-card">
            <span className="inicio-acceso-titulo">Historial</span>
            <span className="inicio-acceso-texto">Movimientos de equipos</span>
          </Link>
        )}
      </section>

      <h2 className="inicio-seccion">Equipos</h2>
      {sinEquipos ? (
        <div className="glass-card inicio-vacio">
          <p>Todavía no hay equipos cargados.</p>
          {hasRole(OPERAN) && <Link to="/equipos" className="btn btn-primary">Registrar el primer equipo</Link>}
        </div>
      ) : (
        <section className="inicio-numeros" aria-busy={cargando}>
          <Link to="/equipos" className="inicio-numero glass-card inicio-total">
            <span className="inicio-numero-label">Total activos</span>
            <span className="inicio-numero-valor">{valor(resumen?.equipos.total)}</span>
            <span className="inicio-numero-desc">Ver inventario</span>
          </Link>
          {ESTADOS.map(e => (
            <Link key={e.grupo} to={'/equipos?grupo=' + e.grupo} className={`inicio-numero glass-card tono-${e.tono}`}>
              <span className="inicio-numero-label">{GRUPOS[e.grupo]}</span>
              <span className="inicio-numero-valor">{valor(resumen?.equipos[e.grupo])}</span>
              <span className="inicio-numero-desc">{e.descripcion}</span>
            </Link>
          ))}
        </section>
      )}

      <h2 className="inicio-seccion">Operación</h2>
      <section className="inicio-numeros">
        {veRecibos && (
          <Link to="/recibos" className="inicio-numero glass-card tono-info">
            <span className="inicio-numero-label">Recibos abiertos</span>
            <span className="inicio-numero-valor">{valor(resumen?.recibosAbiertos ?? undefined)}</span>
            <span className="inicio-numero-desc">Pendientes o en proceso</span>
          </Link>
        )}
        <Link to="/moviles" className="inicio-numero glass-card">
          <span className="inicio-numero-label">Móviles activos</span>
          <span className="inicio-numero-valor">{valor(resumen?.moviles)}</span>
          <span className="inicio-numero-desc">Ver móviles</span>
        </Link>
      </section>

      <h2 className="inicio-seccion">Gráficos</h2>
      <section className="inicio-graficos" aria-busy={cargando}>
        <GraficoBarras titulo="Equipos por estado" detalle="Equipos activos" cargando={cargando}
          datos={ESTADOS.map(e => ({ etiqueta: GRUPOS[e.grupo], valor: resumen?.equipos[e.grupo] ?? 0 }))}
          vacio="Todavía no hay equipos cargados." enlace={{ to: '/equipos', texto: 'Ver equipos' }} />
        <GraficoBarras titulo="Equipos por modelo" detalle="Los modelos con más equipos activos" cargando={cargando}
          datos={contar(resumen?.equiposActivos ?? [], e => modelo(e.marcaModelo, e.modelo))}
          vacio="Todavía no hay equipos cargados." enlace={{ to: '/equipos', texto: 'Ver equipos' }} />
        <GraficoBarras titulo="Móviles por dependencia" detalle="Las dependencias con más móviles activos" maximo={10} cargando={cargando}
          datos={contar(resumen?.movilesActivos ?? [], m => m.dependenciaNombre, 'Sin dependencia')}
          vacio="Todavía no hay móviles cargados." enlace={{ to: '/moviles', texto: 'Ver móviles' }} />
        <GraficoBarras titulo="Móviles por modelo" detalle="Móviles activos" cargando={cargando}
          datos={contar(resumen?.movilesActivos ?? [], m => modelo(m.marcaModelo, m.modelo), 'Sin modelo')}
          vacio="Todavía no hay móviles cargados." enlace={{ to: '/moviles', texto: 'Ver móviles' }} />
        {veRecibos && <GraficoBarras titulo="Recibos por estado" cargando={cargando}
          datos={resumen?.recibosPorEstado ?? []}
          vacio={resumen && !resumen.recibosPorEstado ? 'No se pudieron leer los recibos.' : 'Todavía no hay recibos.'} enlace={{ to: '/recibos', texto: 'Ver recibos' }} />}
        <GraficoBarras titulo="Accesorios por situación" detalle="Unidades de todos los accesorios activos" cargando={cargando}
          datos={resumen?.accesorios ?? []}
          vacio={resumen && !resumen.accesorios ? 'No se pudieron leer los accesorios.' : 'Todavía no hay unidades de accesorios cargadas.'} enlace={{ to: '/accesorios', texto: 'Ver accesorios' }} />
      </section>
    </div>
  );
};

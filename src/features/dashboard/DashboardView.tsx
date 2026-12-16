import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { PageHeader } from '../../components/common/PageHeader';
import { parseApiError } from '../../services/errorHandler';
import { equiposService } from '../equipos/services/equiposService';
import { movilesService } from '../moviles/services/movilesService';
import { recibosService } from '../recibos/services/recibosService';
import { contarPorGrupo } from './estadosEquipo';
import type { GrupoEstado } from './estadosEquipo';
import './DashboardView.css';

interface Resumen {
  equipos: Record<GrupoEstado, number> & { total: number };
  moviles: number;
  /** null cuando el rol no puede ver recibos. */
  recibosAbiertos: number | null;
}

const ESTADOS: { grupo: GrupoEstado; label: string; descripcion: string; tono: string }[] = [
  { grupo: 'operativo', label: 'Operativos', descripcion: 'En servicio', tono: 'ok' },
  { grupo: 'reparacion', label: 'En reparación', descripcion: 'QRT y reparados', tono: 'alerta' },
  { grupo: 'laboratorio', label: 'En laboratorio', descripcion: 'En revisión técnica', tono: 'info' },
  { grupo: 'baja', label: 'Bajas', descripcion: 'Fuera de servicio', tono: 'baja' },
  { grupo: 'otro', label: 'Otros estados', descripcion: 'Disponibles, en trámite, etc.', tono: 'neutro' },
];

export const DashboardView: React.FC = () => {
  const { user, hasRole } = useAuth();
  const isAdmin = hasRole(['Admin']);
  const [resumen, setResumen] = useState<Resumen | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelado = false;
    const contarRecibos = async () => {
      if (!isAdmin) return null;
      const [pendientes, enProceso] = await Promise.all([
        recibosService.list({ estado: 'Pendiente', pageNumber: 1, pageSize: 1 }),
        recibosService.list({ estado: 'EnProceso', pageNumber: 1, pageSize: 1 }),
      ]);
      return pendientes.totalCount + enProceso.totalCount;
    };
    Promise.all([equiposService.list(), movilesService.list(), contarRecibos()])
      .then(([equipos, moviles, recibosAbiertos]) => {
        if (cancelado) return;
        const activos = equipos.filter(e => e.activo !== false);
        setResumen({
          equipos: { ...contarPorGrupo(activos), total: activos.length },
          moviles: moviles.filter(m => m.activo !== false).length,
          recibosAbiertos,
        });
      })
      .catch(err => { if (!cancelado) setError(parseApiError(err).message); });
    return () => { cancelado = true; };
  }, [isAdmin]);

  const cargando = !resumen && !error;
  const valor = (n: number | undefined) => (cargando ? '…' : n ?? 0);
  const sinEquipos = resumen?.equipos.total === 0;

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
        {isAdmin && (
          <Link to="/equipos/seleccion" className="inicio-acceso glass-card">
            <span className="inicio-acceso-titulo">Nuevo recibo</span>
            <span className="inicio-acceso-texto">Elegí los equipos a entregar</span>
          </Link>
        )}
        <Link to="/moviles" className="inicio-acceso glass-card">
          <span className="inicio-acceso-titulo">Instalación en móvil</span>
          <span className="inicio-acceso-texto">Equipos y componentes de cada móvil</span>
        </Link>
        {isAdmin && (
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
          <Link to="/equipos" className="btn btn-primary">Registrar el primer equipo</Link>
        </div>
      ) : (
        <section className="inicio-numeros" aria-busy={cargando}>
          <Link to="/equipos" className="inicio-numero glass-card inicio-total">
            <span className="inicio-numero-label">Total activos</span>
            <span className="inicio-numero-valor">{valor(resumen?.equipos.total)}</span>
            <span className="inicio-numero-desc">Ver inventario</span>
          </Link>
          {ESTADOS.map(e => (
            <Link key={e.grupo} to="/equipos" className={`inicio-numero glass-card tono-${e.tono}`}>
              <span className="inicio-numero-label">{e.label}</span>
              <span className="inicio-numero-valor">{valor(resumen?.equipos[e.grupo])}</span>
              <span className="inicio-numero-desc">{e.descripcion}</span>
            </Link>
          ))}
        </section>
      )}

      <h2 className="inicio-seccion">Operación</h2>
      <section className="inicio-numeros">
        {isAdmin && (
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
    </div>
  );
};

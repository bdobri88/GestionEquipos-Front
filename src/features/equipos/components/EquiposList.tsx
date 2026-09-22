import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../../context/AuthContext';
import {
  equiposService,
  MODELOS_MOTOROLA,
  ESTADOS_EQUIPO,
  TIPOS_INSTALACION,
} from '../services/equiposService';
import { PageHeader } from '../../../components/common/PageHeader';
import type { IEquipo } from '../../../types/equipo.types';
import './EquiposList.css';

export const EquiposList: React.FC = () => {
  const { hasRole } = useAuth();
  const [equipos, setEquipos] = useState<IEquipo[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [busqueda, setBusqueda] = useState<string>('');
  const [filtroModelo, setFiltroModelo] = useState<number | 'Todos'>('Todos');
  const [filtroTipo, setFiltroTipo] = useState<number | 'Todos'>('Todos');
  const [filtroEstado, setFiltroEstado] = useState<number | 'Todos'>('Todos');
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const canModify = hasRole(['Admin', 'Tecnico']);

  const cargarEquipos = useCallback(async () => {
    setLoading(true);
    try {
      const data = await equiposService.getEquipos({
        busqueda,
        idModelo: filtroModelo,
        tipoInst: filtroTipo,
        idEstado: filtroEstado,
      });
      setEquipos(data);
    } finally {
      setLoading(false);
    }
  }, [busqueda, filtroModelo, filtroTipo, filtroEstado]);

  useEffect(() => {
    cargarEquipos();
  }, [cargarEquipos]);

  const handleCambiarEstado = async (idEquipo: number, nuevoIdEstado: number) => {
    if (!canModify) return;
    setUpdatingId(idEquipo);
    try {
      const updated = await equiposService.updateEstado(idEquipo, nuevoIdEstado);
      setEquipos((prev) => prev.map((e) => (e.idEquipo === updated.idEquipo ? updated : e)));
    } finally {
      setUpdatingId(null);
    }
  };

  const getStatusBadgeClass = (idEstado?: number | null) => {
    switch (idEstado) {
      case 1:
        return 'badge-operativo';
      case 2:
        return 'badge-mantenimiento';
      case 3:
        return 'badge-fueraservicio';
      case 4:
        return 'badge-revision';
      default:
        return '';
    }
  };

  return (
    <div className="equipos-container">
      {/* Encabezado Estándar Institucional */}
      <PageHeader
        title="INVENTARIO DE RADIOCOMUNICACIÓN POLICIAL"
        subtitle="Registro de Handys Motorola (APX/XTS), Bases Móviles (XTL) y Fijas · Red P25 Digital PBA"
        actions={
          <button
            className="btn btn-primary"
            onClick={() => alert('Formulario de alta listo para vincular con endpoint POST /api/equipos (.NET)')}
          >
            + Registrar Equipo Motorola
          </button>
        }
      />

      {/* Barra de Filtros para Equipos de Comunicación */}
      <div className="glass-card filtros-bar">
        <div className="filtro-busqueda">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            className="form-input search-input"
            placeholder="Buscar por N° Serie, ID Lógico, Alias, Codeplug o Custodia..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>

        <div className="filtros-selects">
          {/* Filtro por Modelo Motorola */}
          <div className="filtro-select-group">
            <label className="filtro-label">Modelo:</label>
            <select
              className="form-select"
              value={filtroModelo}
              onChange={(e) =>
                setFiltroModelo(e.target.value === 'Todos' ? 'Todos' : Number(e.target.value))
              }
            >
              <option value="Todos">Todos los Modelos</option>
              {Object.values(MODELOS_MOTOROLA).map((m) => (
                <option key={m.idModelo} value={m.idModelo}>
                  {m.modelo || m.nombre} ({m.marca})
                </option>
              ))}
            </select>
          </div>

          {/* Filtro por Tipo de Instalación */}
          <div className="filtro-select-group">
            <label className="filtro-label">Tipo:</label>
            <select
              className="form-select"
              value={filtroTipo}
              onChange={(e) =>
                setFiltroTipo(e.target.value === 'Todos' ? 'Todos' : Number(e.target.value))
              }
            >
              <option value="Todos">Todos los Tipos</option>
              <option value="1">Handy / Portátil</option>
              <option value="2">Base Móvil (Patrullero)</option>
              <option value="3">Base Fija (Comisaría)</option>
            </select>
          </div>

          {/* Filtro por Estado */}
          <div className="filtro-select-group">
            <label className="filtro-label">Estado:</label>
            <select
              className="form-select"
              value={filtroEstado}
              onChange={(e) =>
                setFiltroEstado(e.target.value === 'Todos' ? 'Todos' : Number(e.target.value))
              }
            >
              <option value="Todos">Todos los Estados</option>
              {Object.values(ESTADOS_EQUIPO).map((est) => (
                <option key={est.idEstadoEquipo || est.idEstado} value={est.idEstadoEquipo || est.idEstado}>
                  {est.descripcion || est.nombre}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Grilla Oficial de Radios y Handys */}
      <div className="glass-card table-wrapper">
        {loading ? (
          <div className="table-loading">
            <div className="spinner"></div>
            <p>Sincronizando flota de comunicaciones...</p>
          </div>
        ) : equipos.length === 0 ? (
          <div className="table-empty">
            <span style={{ fontSize: '2.5rem' }}>📻</span>
            <h3>No se encontraron equipos de comunicación</h3>
            <p>Ajusta los filtros de búsqueda o consulta la base central de radiocomunicaciones.</p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>N° Serie / ID</th>
                  <th>Modelo & Marca</th>
                  <th>Tipo Instalación</th>
                  <th>Alias / Asignación</th>
                  <th>Programación (Codeplug)</th>
                  <th>Custodia / Cargo</th>
                  <th>Estado</th>
                  <th>Acción Rápida</th>
                </tr>
              </thead>
              <tbody>
                {equipos.map((equipo) => {
                  const modelo =
                    equipo.idModeloNavigation ||
                    (equipo.idModelo ? MODELOS_MOTOROLA[equipo.idModelo] : null);
                  const estado =
                    equipo.idEstadoNavigation ||
                    (equipo.idEstado ? ESTADOS_EQUIPO[equipo.idEstado] : null);
                  const tipoNombre =
                    equipo.tipoInst && TIPOS_INSTALACION[equipo.tipoInst]
                      ? TIPOS_INSTALACION[equipo.tipoInst]
                      : 'No especificado';
                  const idLogico = equipo.identiLogico ?? equipo.idLog;
                  const custodiaNombre = equipo.idCustodiaNavigation?.nombre || equipo.custodia || 'En Parque';
                  const cargoNum = equipo.cargo ?? equipo.idCargo;

                  return (
                    <tr key={equipo.idEquipo}>
                      <td>
                        <strong className="codigo-tag">{equipo.serie || 'S/N'}</strong>
                        <div className="serie-text">
                          ID: #{equipo.idEquipo}
                          {idLogico ? ` · Lógico: ${idLogico}` : ''}
                        </div>
                      </td>
                      <td>
                        <div className="equipo-nombre">
                          {modelo ? `${modelo.marca || 'Motorola'} ${modelo.modelo || modelo.nombre}` : 'Motorola'}
                        </div>
                        <div className="equipo-marca">{modelo?.tipo || 'Radiocomunicación'}</div>
                      </td>
                      <td>
                        <span className="categoria-pill">{tipoNombre}</span>
                      </td>
                      <td>
                        <strong style={{ color: 'var(--text-primary)', fontSize: '0.88rem' }}>
                          {equipo.alias || 'Sin alias'}
                        </strong>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {equipo.propietario || 'Ministerio de Seguridad PBA'}
                        </div>
                      </td>
                      <td>
                        <span className="codeplug-tag">{equipo.programacion || 'P25 Estándar'}</span>
                      </td>
                      <td>
                        <div className="ubicacion-text">{custodiaNombre}</div>
                        {cargoNum && (
                          <div className="serie-text">Cargo: #{cargoNum}</div>
                        )}
                      </td>
                      <td>
                        <span className={`badge ${getStatusBadgeClass(equipo.idEstado)}`}>
                          {estado?.descripcion || estado?.nombre || 'Desconocido'}
                        </span>
                      </td>
                      <td>
                        <select
                          className="form-select accion-estado-select"
                          value={equipo.idEstado || 1}
                          disabled={updatingId === equipo.idEquipo}
                          onChange={(e) =>
                            handleCambiarEstado(equipo.idEquipo, Number(e.target.value))
                          }
                        >
                          <option value={1}>Operativo</option>
                          <option value={2}>Mantenimiento</option>
                          <option value={3}>Fuera de Servicio</option>
                          <option value={4}>Calibración / Taller</option>
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

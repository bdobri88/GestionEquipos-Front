import { useAuth } from '../../../context/AuthContext';
import { parseApiError } from '../../../services/errorHandler';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { PageHeader } from '../../../components/common/PageHeader';
import { EfectivoModal } from './EfectivoModal';
import { efectivosService, JERARQUIAS_PBA } from '../services/efectivosService';
import { dependenciasService } from '../../dependencias/services/dependenciasService';
import type { IEfectivo, IEfectivoCreateDto } from '../../../types/efectivo.types';
import type { IDependencia } from '../../../types/dependencia.types';
import './EfectivosList.css';

export const EfectivosList: React.FC = () => {
  const { hasRole } = useAuth();
  const canModify = hasRole('Admin');
  const [efectivos, setEfectivos] = useState<IEfectivo[]>([]);
  const [dependencias, setDependencias] = useState<IDependencia[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busquedaInput, setBusquedaInput] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [filtroJerarquia, setFiltroJerarquia] = useState<string>('Todas');
  const [filtroDependencia, setFiltroDependencia] = useState<number | 'Todas'>('Todas');

  const [modalOpen, setModalOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<IEfectivo | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [reactivatingId, setReactivatingId] = useState<number | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const cargarDependencias = useCallback(async () => {
    try {
      const data = await dependenciasService.getDependencias();
      setDependencias(data);
    } catch {
      setError('No se pudieron cargar las dependencias.');
    }
  }, []);

  const cargarEfectivos = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const data = await efectivosService.getEfectivos({
        busqueda,
        jerarquia: filtroJerarquia,
        idDependencia: filtroDependencia,
      });

      // Filtrado cliente como respaldo (por si el backend devuelve sin filtrar)
      let result = data;

      if (busqueda.trim()) {
        const q = busqueda.toLowerCase().trim();
        result = result.filter(
          (ef) =>
            ef.apellido.toLowerCase().includes(q) ||
            ef.nombres.toLowerCase().includes(q) ||
            ef.jerarquia.toLowerCase().includes(q) ||
            (ef.cargo || '').toLowerCase().includes(q) ||
            (ef.dependenciaNombre || '').toLowerCase().includes(q) ||
            String(ef.legajo).includes(q)
        );
      }

      if (filtroJerarquia && filtroJerarquia !== 'Todas') {
        result = result.filter((ef) => ef.jerarquia === filtroJerarquia);
      }

      if (filtroDependencia && filtroDependencia !== 'Todas') {
        result = result.filter((ef) => ef.idDependencia === filtroDependencia);
      }

      setEfectivos(result);
    } finally {
      setLoading(false);
    }
  }, [busqueda, filtroJerarquia, filtroDependencia]);

  useEffect(() => {
    cargarDependencias();
  }, [cargarDependencias]);

  useEffect(() => {
    cargarEfectivos();
  }, [cargarEfectivos]);

  const handleOpenCreate = () => {
    if (!canModify) return;
    setEditTarget(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (ef: IEfectivo) => {
    if (!canModify) return;
    setEditTarget(ef);
    setModalOpen(true);
  };

  const handleModalSubmit = async (dto: IEfectivoCreateDto) => {
    if (!canModify) throw new Error('No tenés permisos para modificar registros.');
    if (editTarget) {
      await efectivosService.updateEfectivo(editTarget.idEfectivo, {
        ...dto,
        idEfectivo: editTarget.idEfectivo,
      });
      showToast(`Efectivo ${dto.apellido} (Legajo ${dto.legajo}) actualizado.`);
    } else {
      await efectivosService.createEfectivo(dto);
      showToast(`Efectivo ${dto.apellido} (Legajo ${dto.legajo}) registrado exitosamente.`);
    }
    await cargarEfectivos();
  };

  const handleReactivar = async (ef: IEfectivo) => {
    if (!canModify) throw new Error('No tenés permisos para modificar registros.');
    setReactivatingId(ef.idEfectivo);
    try {
      await efectivosService.activarEfectivo(ef.idEfectivo, ef);
      await cargarEfectivos();
      showToast(`Efectivo ${ef.apellido} (Legajo ${ef.legajo}) reactivado con éxito.`);
    } catch {
      showToast('Error al reactivar el efectivo policial.');
    } finally {
      setReactivatingId(null);
    }
  };

  const handleDelete = async (id: number) => {
    if (!canModify) throw new Error('No tenés permisos para modificar registros.');
    setDeleting(true);
    try {
      await efectivosService.deleteEfectivo(id);
      setDeleteConfirmId(null);
      await cargarEfectivos();
      showToast('Efectivo dado de baja del sistema central.');
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="efectivos-container">
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      <PageHeader
        title="NÓMINA DE EFECTIVOS POLICIALES"
        subtitle="Registro de legajos oficiales, jerarquías y oficiales a cargo del equipamiento tecnológico de la Policía PBA"
        actions={
          <button className="btn btn-primary" disabled={!canModify} onClick={handleOpenCreate}>
            + Nuevo Efectivo Policial
          </button>
        }
      />

      {/* Barra de Filtros */}
      <div className="glass-card filtros-bar">
        <div className="filtro-busqueda">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            className="form-input search-input"
            placeholder="Buscar por Legajo, Apellido, Nombre, Cargo o Dependencia..."
            value={busquedaInput}
            onChange={(e) => {
              const val = e.target.value;
              setBusquedaInput(val);
              if (debounceRef.current) clearTimeout(debounceRef.current);
              debounceRef.current = setTimeout(() => setBusqueda(val), 350);
            }}
          />
        </div>

        <div className="filtros-selects">
          <div className="filtro-select-group">
            <label className="filtro-label">Jerarquía:</label>
            <select
              className="form-select"
              value={filtroJerarquia}
              onChange={(e) => setFiltroJerarquia(e.target.value)}
            >
              <option value="Todas">Todas las Jerarquías</option>
              {JERARQUIAS_PBA.map((j) => (
                <option key={j} value={j}>
                  {j}
                </option>
              ))}
            </select>
          </div>

          <div className="filtro-select-group">
            <label className="filtro-label">Dependencia:</label>
            <select
              className="form-select"
              value={filtroDependencia}
              onChange={(e) =>
                setFiltroDependencia(e.target.value === 'Todas' ? 'Todas' : Number(e.target.value))
              }
            >
              <option value="Todas">Todas las Dependencias</option>
              {dependencias.map((d) => (
                <option key={d.idDependencia} value={d.idDependencia}>
                  {d.nombre}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Tabla de Efectivos */}
      <div className="glass-card table-wrapper">
        {loading ? (
          <div className="table-loading">
            <div className="spinner"></div>
            <p>Consultando nómina de efectivos...</p>
          </div>
        ) : efectivos.length === 0 ? (
          <div className="table-empty">
            <span style={{ fontSize: '2.5rem' }}>👮‍♂️</span>
            <h3>No se encontraron efectivos policiales</h3>
            <p>Ajusta los filtros de búsqueda o da de alta un nuevo legajo.</p>
            <button className="btn btn-primary" disabled={!canModify} onClick={handleOpenCreate}>
              + Registrar Primer Efectivo
            </button>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Legajo / ID</th>
                  <th>Apellido y Nombres</th>
                  <th>Jerarquía Policial</th>
                  <th>Cargo / Función</th>
                  <th>Dependencia Asignada</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {efectivos.map((ef) => {
                  const isActivo = ef.activo !== false;
                  const depNombre =
                    ef.dependenciaNombre ||
                    dependencias.find((d) => d.idDependencia === ef.idDependencia)?.nombre ||
                    `Dependencia #${ef.idDependencia}`;

                  return (
                    <tr key={ef.idEfectivo}>
                      <td>
                        <strong className="codigo-tag">Legajo: {ef.legajo}</strong>
                        <div className="serie-text">ID #{ef.idEfectivo}</div>
                      </td>
                      <td>
                        <strong style={{ color: 'var(--text-primary)', fontSize: '0.92rem' }}>
                          {ef.apellido}, {ef.nombres}
                        </strong>
                      </td>
                      <td>
                        <span className="jerarquia-badge">{ef.jerarquia}</span>
                      </td>
                      <td>
                        <span style={{ color: 'var(--text-secondary)', fontSize: '0.86rem' }}>
                          {ef.cargo}
                        </span>
                      </td>
                      <td>
                        <div className="ubicacion-text">{depNombre}</div>
                      </td>
                      <td>
                        <span className={`badge ${ef.activo === false ? 'badge-fueraservicio' : 'badge-operativo'}`}>
                          {ef.activo === false ? 'Inactivo' : 'Activo'}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <button
                            className="btn btn-secondary btn-sm"
                            disabled={!canModify}
                            onClick={() => handleOpenEdit(ef)}
                          >
                            ✏️ Editar
                          </button>

                          {!isActivo ? (
                            <button
                              className="btn btn-success btn-sm"
                              onClick={() => handleReactivar(ef)}
                              disabled={!canModify || reactivatingId === ef.idEfectivo}
                            >
                              {reactivatingId === ef.idEfectivo ? '...' : '✅ Alta'}
                            </button>
                          ) : deleteConfirmId === ef.idEfectivo ? (
                            <div className="delete-confirm-inline">
                              <button
                                className="btn btn-danger btn-sm"
                                onClick={() => handleDelete(ef.idEfectivo)}
                                disabled={!canModify || deleting}
                              >
                                {deleting ? '...' : 'Sí, baja'}
                              </button>
                              <button
                                className="btn btn-secondary btn-sm"
                                onClick={() => setDeleteConfirmId(null)}
                              >
                                Cancelar
                              </button>
                            </div>
                          ) : (
                            <button
                              className="btn btn-danger btn-sm"
                              disabled={!canModify}
                              onClick={() => setDeleteConfirmId(ef.idEfectivo)}
                            >
                              🗑️ Baja
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal de Alta / Edición */}
      <EfectivoModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleModalSubmit}
        efectivoToEdit={editTarget}
        dependencias={dependencias}
      />

      {/* Toast de confirmación */}
      {toastMsg && (
        <div className="dep-toast">
          <span>✅</span>
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
};

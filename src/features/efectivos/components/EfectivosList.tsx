import React, { useState, useEffect, useCallback } from 'react';
import { PageHeader } from '../../../components/common/PageHeader';
import { EfectivoModal } from './EfectivoModal';
import { efectivosService, JERARQUIAS_PBA } from '../services/efectivosService';
import { dependenciasService } from '../../dependencias/services/dependenciasService';
import type { IEfectivo, IEfectivoCreateDto } from '../../../types/efectivo.types';
import type { IDependencia } from '../../../types/dependencia.types';
import './EfectivosList.css';

export const EfectivosList: React.FC = () => {
  const [efectivos, setEfectivos] = useState<IEfectivo[]>([]);
  const [dependencias, setDependencias] = useState<IDependencia[]>([]);
  const [loading, setLoading] = useState(true);
  const [busqueda, setBusqueda] = useState('');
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
      // Ignorar fallback
    }
  }, []);

  const cargarEfectivos = useCallback(async () => {
    setLoading(true);
    try {
      const data = await efectivosService.getEfectivos({
        busqueda,
        jerarquia: filtroJerarquia,
        idDependencia: filtroDependencia,
      });
      setEfectivos(data);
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
    setEditTarget(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (ef: IEfectivo) => {
    setEditTarget(ef);
    setModalOpen(true);
  };

  const handleModalSubmit = async (dto: IEfectivoCreateDto) => {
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
    setDeleting(true);
    try {
      await efectivosService.deleteEfectivo(id);
      setDeleteConfirmId(null);
      await cargarEfectivos();
      showToast('Efectivo dado de baja del sistema central.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="efectivos-container">
      <PageHeader
        title="NÓMINA DE EFECTIVOS POLICIALES"
        subtitle="Registro de legajos oficiales, jerarquías y oficiales a cargo del equipamiento tecnológico de la Policía PBA"
        actions={
          <button className="btn btn-primary" onClick={handleOpenCreate}>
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
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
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
            <button className="btn btn-primary" onClick={handleOpenCreate}>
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
                            onClick={() => handleOpenEdit(ef)}
                          >
                            ✏️ Editar
                          </button>

                          {!isActivo ? (
                            <button
                              className="btn btn-success btn-sm"
                              onClick={() => handleReactivar(ef)}
                              disabled={reactivatingId === ef.idEfectivo}
                            >
                              {reactivatingId === ef.idEfectivo ? '...' : '✅ Alta'}
                            </button>
                          ) : deleteConfirmId === ef.idEfectivo ? (
                            <div className="delete-confirm-inline">
                              <button
                                className="btn btn-danger btn-sm"
                                onClick={() => handleDelete(ef.idEfectivo)}
                                disabled={deleting}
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

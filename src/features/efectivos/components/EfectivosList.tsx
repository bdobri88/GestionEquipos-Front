import { useAuth } from '../../../context/AuthContext';
import { parseApiError } from '../../../services/errorHandler';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { PageHeader } from '../../../components/common/PageHeader';
import { EfectivoModal } from './EfectivoModal';
import { efectivosService, JERARQUIAS_PBA } from '../services/efectivosService';
import { dependenciasService } from '../../dependencias/services/dependenciasService';
import type { IEfectivo, IEfectivoCreateDto } from '../../../types/efectivo.types';
import type { IDependencia } from '../../../types/dependencia.types';
import { SearchSelect } from '../../../components/common/SearchSelect';
import { opcionesDependencia } from '../../dependencias/opcionesDependencia';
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
        title="Personal policial"
        subtitle="Efectivos, jerarquías y dependencia asignada"
        actions={canModify && (
          <button className="btn btn-primary" onClick={handleOpenCreate}>
            Agregar efectivo
          </button>
        )}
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
            <label className="filtro-label">Jerarquía</label>
            <select
              className="form-select"
              value={filtroJerarquia}
              onChange={(e) => setFiltroJerarquia(e.target.value)}
            >
              <option value="Todas">Todas</option>
              {JERARQUIAS_PBA.map((j) => (
                <option key={j} value={j}>
                  {j}
                </option>
              ))}
            </select>
          </div>

          <div className="filtro-select-group">
            <label className="filtro-label">Dependencia</label>
            <SearchSelect
              aria-label="Filtrar por dependencia"
              value={filtroDependencia === 'Todas' ? '' : String(filtroDependencia)}
              onChange={(v) => setFiltroDependencia(v === '' ? 'Todas' : Number(v))}
              options={opcionesDependencia(dependencias)}
              emptyLabel="Todas"
            />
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
            <h3>Ningún efectivo coincide con la búsqueda y los filtros</h3>
            <p>Probá con otro legajo o apellido, o cambiá la jerarquía o la dependencia.</p>
            {canModify && <button className="btn btn-primary" onClick={handleOpenCreate}>Agregar efectivo</button>}
          </div>
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Legajo</th>
                  <th>Apellido y Nombres</th>
                  <th>Jerarquía</th>
                  <th>Cargo</th>
                  <th>Dependencia</th>
                  <th>Estado</th>
                  <th><span className="sr-only">Acciones</span></th>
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
                      <td data-label="Legajo">
                        <strong className="codigo-tag">{ef.legajo}</strong>
                      </td>
                      <td data-label="Apellido y nombres">
                        <strong style={{ color: 'var(--text-primary)', fontSize: '0.92rem' }}>
                          {ef.apellido}, {ef.nombres}
                        </strong>
                      </td>
                      <td data-label="Jerarquía">
                        <span className="jerarquia-badge">{ef.jerarquia}</span>
                      </td>
                      <td data-label="Cargo">
                        <span style={{ color: 'var(--text-secondary)', fontSize: '0.86rem' }}>
                          {ef.cargo}
                        </span>
                      </td>
                      <td data-label="Dependencia">
                        <div className="ubicacion-text">{depNombre}</div>
                      </td>
                      <td data-label="Estado">
                        <span className={`badge ${ef.activo === false ? 'badge-fueraservicio' : 'badge-operativo'}`}>
                          {ef.activo === false ? 'Inactivo' : 'Activo'}
                        </span>
                      </td>
                      <td className="efectivo-acciones">
                        {canModify && <div className="efectivo-acciones-fila">
                          <button className="btn btn-secondary btn-sm" onClick={() => handleOpenEdit(ef)}>Editar</button>
                          {!isActivo ? (
                            <button className="catalog-accion-texto" onClick={() => handleReactivar(ef)} disabled={reactivatingId === ef.idEfectivo}>
                              {reactivatingId === ef.idEfectivo ? 'Dando de alta…' : 'Dar de alta'}
                            </button>
                          ) : deleteConfirmId === ef.idEfectivo ? (
                            <span className="delete-confirm-inline">
                              <button className="btn btn-danger btn-sm" onClick={() => handleDelete(ef.idEfectivo)} disabled={deleting}>{deleting ? 'Dando de baja…' : 'Confirmar baja'}</button>
                              <button className="btn btn-secondary btn-sm" onClick={() => setDeleteConfirmId(null)}>Cancelar</button>
                            </span>
                          ) : (
                            <button className="catalog-accion-texto catalog-accion-peligro" onClick={() => setDeleteConfirmId(ef.idEfectivo)}>Dar de baja</button>
                          )}
                        </div>}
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

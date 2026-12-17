import { useAuth } from '../../../context/AuthContext';
import { ObservacionesButton } from '../../observaciones/components/ObservacionesButton';
import { parseApiError } from '../../../services/errorHandler';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { PageHeader } from '../../../components/common/PageHeader';
import { DependenciaModal } from './DependenciaModal';
import { dependenciasService } from '../services/dependenciasService';
import type { IDependencia, IDependenciaCreateDto, IDependenciaFiltros } from '../../../types/dependencia.types';
import './DependenciasList.css';

export const DependenciasList: React.FC = () => {
  const { hasRole } = useAuth();
  const canModify = hasRole('Admin');
  const [dependencias, setDependencias] = useState<IDependencia[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busquedaInput, setBusquedaInput] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [nombres, setNombres] = useState<Map<number, string>>(new Map());
  const [pagina, setPagina] = useState(1);
  const POR_PAGINA = 24;
  const [modalOpen, setModalOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<IDependencia | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const cargar = useCallback(async (filtros?: IDependenciaFiltros) => {
    setError(null);
    setLoading(true);
    try {
      const data = await dependenciasService.getDependencias(filtros);
      setDependencias(data);
      if (!filtros?.busqueda) setNombres(new Map(data.map(d => [d.idDependencia, d.nombre])));
      setPagina(1);
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargar({ busqueda });
  }, [busqueda, cargar]);

  const [reactivatingId, setReactivatingId] = useState<number | null>(null);

  const handleReactivar = async (dep: IDependencia) => {
    if (!canModify) throw new Error('No tenés permisos para modificar registros.');
    setReactivatingId(dep.idDependencia);
    try {
      await dependenciasService.activarDependencia(dep.idDependencia, dep);
      await cargar({ busqueda });
      showToast(`Dependencia "${dep.nombre}" dada de alta y reactivada con éxito.`);
    } catch {
      showToast(`Error al reactivar la dependencia.`);
    } finally {
      setReactivatingId(null);
    }
  };

  const handleOpenCreate = () => {
    if (!canModify) return;
    setEditTarget(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (dep: IDependencia) => {
    if (!canModify) return;
    setEditTarget(dep);
    setModalOpen(true);
  };

  const handleModalSubmit = async (dto: IDependenciaCreateDto) => {
    if (!canModify) throw new Error('No tenés permisos para modificar registros.');
    let savedId = editTarget?.idDependencia;
    if (editTarget) {
      await dependenciasService.updateDependencia(editTarget.idDependencia, {
        ...dto,
        idDependencia: editTarget.idDependencia,
      });
      showToast(`Dependencia "${dto.nombre}" actualizada correctamente.`);
    } else {
      savedId = await dependenciasService.createDependencia(dto);
      showToast(`Dependencia "${dto.nombre}" creada correctamente.`);
    }
    await cargar({ busqueda });
    return savedId!;
  };

  const handleDelete = async (id: number) => {
    if (!canModify) throw new Error('No tenés permisos para modificar registros.');
    setDeleting(true);
    try {
      await dependenciasService.deleteDependencia(id);
      setDeleteConfirmId(null);
      await cargar({ busqueda });
      showToast('Dependencia dada de baja en el sistema.');
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="dependencias-container">
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      <PageHeader
        title="Dependencias"
        subtitle="Comisarías, comandos, DDI y demás dependencias policiales"
        actions={canModify && (
          <button className="btn btn-primary" onClick={handleOpenCreate}>
            Agregar dependencia
          </button>
        )}
      />

      {/* Barra de búsqueda */}
      <div className="glass-card filtros-bar">
        <div className="filtro-busqueda">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            className="form-input search-input"
            placeholder="Buscar por nombre, código, calle, localidad o partido..."
            value={busquedaInput}
            onChange={(e) => {
              const val = e.target.value;
              setBusquedaInput(val);
              if (debounceRef.current) clearTimeout(debounceRef.current);
              debounceRef.current = setTimeout(() => setBusqueda(val), 350);
            }}
          />
        </div>
        <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
          {dependencias.length} dependencia{dependencias.length !== 1 ? 's' : ''}
        </div>
      </div>

      {/* Grilla de tarjetas de dependencias */}
      {loading ? (
        <div className="dep-loading">
          <div className="spinner"></div>
          <p>Consultando dependencias...</p>
        </div>
      ) : dependencias.length === 0 ? (
        <div className="dep-empty">
          <span style={{ fontSize: '2.5rem' }}>🏛️</span>
          <h3>{busqueda ? 'Ninguna dependencia coincide con la búsqueda' : 'Todavía no hay dependencias cargadas'}</h3>
          {busqueda
            ? <button className="btn btn-secondary" onClick={() => { setBusquedaInput(''); setBusqueda(''); }}>Limpiar búsqueda</button>
            : canModify && <button className="btn btn-primary" onClick={handleOpenCreate}>Agregar dependencia</button>}
        </div>
      ) : (
        <div className="dep-grid">
          {dependencias.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA).map((dep) => {
            const isActivo = dep.activo !== false && dep.estado !== false;
            const direccionDisplay =
              dep.calle && dep.numero
                ? `${dep.calle} N° ${dep.numero}`
                : dep.direccion || 'Dirección no especificada';

            return (
              <div key={dep.idDependencia} className="glass-card dep-card">
                <div className="dep-card-header">
                  <div>
                    <span className="dep-code">{dep.codigo || `#${dep.idDependencia}`}</span>
                    <h3 className="dep-nombre">{dep.nombre}</h3>
                  </div>
                  <span className={`badge ${!isActivo ? 'badge-fueraservicio' : 'badge-operativo'}`}>
                    {!isActivo ? 'Inactiva' : 'Activa'}
                  </span>
                </div>

                <div className="dep-card-body">
                  <div className="dep-info-row">
                    <span className="dep-info-icon">📍</span>
                    <span>
                      {dep.localidad || 'Buenos Aires'}
                      {dep.partido ? ` · Partido de ${dep.partido}` : ''}
                    </span>
                  </div>

                  <div className="dep-info-row">
                    <span className="dep-info-icon">🏢</span>
                    <span>{direccionDisplay}</span>
                  </div>

                  {dep.telefono && (
                    <div className="dep-info-row">
                      <span className="dep-info-icon">📞</span>
                      <span>{dep.telefono}</span>
                    </div>
                  )}

                  {(dep.departamentoOJurisdiccion || dep.idSuperintendencia) && (
                    <div className="dep-info-row dep-jurisdiccion">
                      <span className="dep-info-icon">🏛️</span>
                      <span>
                        {dep.departamentoOJurisdiccion || `Superintendencia: ${nombres.get(dep.idSuperintendencia!) ?? 'sin datos'}`}
                      </span>
                    </div>
                  )}

                </div>

                <div className="dep-card-actions">
                  <ObservacionesButton tipoEntidad="Dependencia" entidadId={dep.idDependencia} nombre={dep.nombre} />
                  {canModify && <button className="btn btn-secondary" onClick={() => handleOpenEdit(dep)}>Editar</button>}
                </div>
                {canModify && (
                  <div className="catalog-acciones-estado">
                    {!isActivo ? (
                      <button className="catalog-accion-texto" onClick={() => handleReactivar(dep)} disabled={reactivatingId === dep.idDependencia}>
                        {reactivatingId === dep.idDependencia ? 'Dando de alta…' : 'Dar de alta'}
                      </button>
                    ) : deleteConfirmId === dep.idDependencia ? (
                      <div className="delete-confirm-inline">
                        <span>¿Dar de baja «{dep.nombre}»?</span>
                        <button className="btn btn-danger" onClick={() => handleDelete(dep.idDependencia)} disabled={deleting}>{deleting ? 'Dando de baja…' : 'Confirmar baja'}</button>
                        <button className="btn btn-secondary" onClick={() => setDeleteConfirmId(null)}>Cancelar</button>
                      </div>
                    ) : (
                      <button className="catalog-accion-texto catalog-accion-peligro" onClick={() => setDeleteConfirmId(dep.idDependencia)}>Dar de baja</button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      {!loading && dependencias.length > POR_PAGINA && (
        <nav className="catalog-paginacion" aria-label="Páginas de dependencias">
          <button className="btn btn-secondary" disabled={pagina <= 1} onClick={() => { setPagina(pagina - 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Anterior</button>
          <span>Página {pagina} de {Math.ceil(dependencias.length / POR_PAGINA)}</span>
          <button className="btn btn-secondary" disabled={pagina >= Math.ceil(dependencias.length / POR_PAGINA)} onClick={() => { setPagina(pagina + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Siguiente</button>
        </nav>
      )}

      {/* Modal de Alta / Edición */}
      <DependenciaModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleModalSubmit}
        dependenciaToEdit={editTarget}
        dependenciasDisponibles={dependencias}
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

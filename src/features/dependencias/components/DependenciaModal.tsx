import React, { useState, useEffect } from 'react';
import type { IDependencia, IDependenciaCreateDto } from '../../../types/dependencia.types';
import { LOCALIDADES_PBA, type ILocalidad } from '../../../types/localidad.types';
import { dependenciasService } from '../services/dependenciasService';
import './DependenciaModal.css';

interface DependenciaModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: IDependenciaCreateDto) => Promise<void>;
  dependenciaToEdit?: IDependencia | null;
  dependenciasDisponibles?: IDependencia[];
}

export const DependenciaModal: React.FC<DependenciaModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  dependenciaToEdit,
  dependenciasDisponibles = [],
}) => {
  const [localidades, setLocalidades] = useState<ILocalidad[]>(LOCALIDADES_PBA);
  const [formData, setFormData] = useState<IDependenciaCreateDto>({
    nombre: '',
    calle: '',
    numero: '',
    idLocalidad: 1,
    idSuperintendencia: null,
    codigo: '',
    telefono: '',
    departamentoOJurisdiccion: '',
    observaciones: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Cargar localidades disponibles
    dependenciasService.getLocalidades().then(setLocalidades).catch(() => setLocalidades(LOCALIDADES_PBA));
  }, []);

  useEffect(() => {
    if (dependenciaToEdit) {
      setFormData({
        nombre: dependenciaToEdit.nombre || '',
        calle: dependenciaToEdit.calle || (dependenciaToEdit.direccion ? dependenciaToEdit.direccion.split('N°')[0]?.trim() : ''),
        numero: dependenciaToEdit.numero || (dependenciaToEdit.direccion ? dependenciaToEdit.direccion.split('N°')[1]?.trim() : ''),
        idLocalidad: dependenciaToEdit.idLocalidad || 1,
        idSuperintendencia: dependenciaToEdit.idSuperintendencia ?? null,
        codigo: dependenciaToEdit.codigo || '',
        telefono: dependenciaToEdit.telefono || '',
        departamentoOJurisdiccion: dependenciaToEdit.departamentoOJurisdiccion || '',
        observaciones: dependenciaToEdit.observaciones || '',
      });
    } else {
      setFormData({
        nombre: '',
        calle: '',
        numero: '',
        idLocalidad: 1,
        idSuperintendencia: null,
        codigo: '',
        telefono: '',
        departamentoOJurisdiccion: '',
        observaciones: '',
      });
    }
    setError(null);
  }, [dependenciaToEdit, isOpen]);

  if (!isOpen) return null;

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    if (name === 'idLocalidad') {
      setFormData((prev) => ({ ...prev, idLocalidad: Number(value) }));
    } else if (name === 'idSuperintendencia') {
      setFormData((prev) => ({
        ...prev,
        idSuperintendencia: value === '' ? null : Number(value),
      }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!formData.nombre.trim()) {
      setError('El nombre de la dependencia es obligatorio.');
      return;
    }
    if (!formData.calle.trim()) {
      setError('La calle de la dependencia es obligatoria.');
      return;
    }
    if (!formData.numero.trim()) {
      setError('El número o altura de la dirección es obligatorio.');
      return;
    }
    if (!formData.idLocalidad || formData.idLocalidad <= 0) {
      setError('Debe seleccionar una localidad válida.');
      return;
    }

    setLoading(true);
    try {
      await onSubmit(formData);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar la dependencia.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card glass-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">
              {dependenciaToEdit ? 'Editar Dependencia' : 'Nueva Dependencia Policial'}
            </h2>
            <p className="modal-subtitle">
              {dependenciaToEdit
                ? `Actualizar datos de ${dependenciaToEdit.nombre}`
                : 'Registrar una nueva dependencia en el esquema central (PBA)'}
            </p>
          </div>
          <button className="modal-close-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        {error && (
          <div className="alert alert-error">
            <span>⚠️</span>
            <div>{error}</div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="modal-form">
          {/* Fila 1: Nombre y Código */}
          <div className="form-row">
            <div className="form-group flex-2">
              <label className="form-label" htmlFor="nombre">
                Nombre de la Dependencia *
              </label>
              <input
                id="nombre"
                name="nombre"
                type="text"
                maxLength={80}
                className="form-input"
                placeholder="ej: Comisaría 1ra La Plata"
                value={formData.nombre}
                onChange={handleChange}
                disabled={loading}
                required
              />
            </div>

            <div className="form-group flex-1">
              <label className="form-label" htmlFor="codigo">
                Código Interno
              </label>
              <input
                id="codigo"
                name="codigo"
                type="text"
                className="form-input"
                placeholder="ej: DEP-LP-01"
                value={formData.codigo || ''}
                onChange={handleChange}
                disabled={loading}
              />
            </div>
          </div>

          {/* Fila 2: Calle y Número (Esquema PostgreSQL) */}
          <div className="form-row">
            <div className="form-group flex-2">
              <label className="form-label" htmlFor="calle">
                Calle / Avenida *
              </label>
              <input
                id="calle"
                name="calle"
                type="text"
                maxLength={50}
                className="form-input"
                placeholder="ej: Calle 53 o Av. Ricardo Balbín"
                value={formData.calle}
                onChange={handleChange}
                disabled={loading}
                required
              />
            </div>

            <div className="form-group flex-1">
              <label className="form-label" htmlFor="numero">
                Número / Altura *
              </label>
              <input
                id="numero"
                name="numero"
                type="text"
                maxLength={50}
                className="form-input"
                placeholder="ej: 420 o S/N"
                value={formData.numero}
                onChange={handleChange}
                disabled={loading}
                required
              />
            </div>
          </div>

          {/* Fila 3: Localidad (FK tabla localidades) y Teléfono */}
          <div className="form-row">
            <div className="form-group flex-1">
              <label className="form-label" htmlFor="idLocalidad">
                Localidad & Partido (PBA) *
              </label>
              <select
                id="idLocalidad"
                name="idLocalidad"
                className="form-select"
                value={formData.idLocalidad}
                onChange={handleChange}
                disabled={loading}
                required
              >
                {localidades.map((loc) => (
                  <option key={loc.idLocalidad} value={loc.idLocalidad}>
                    {loc.nombre} — ({loc.partido})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group flex-1">
              <label className="form-label" htmlFor="telefono">
                Teléfono de Contacto
              </label>
              <input
                id="telefono"
                name="telefono"
                type="text"
                className="form-input"
                placeholder="ej: 0221 429-3000"
                value={formData.telefono || ''}
                onChange={handleChange}
                disabled={loading}
              />
            </div>
          </div>

          {/* Fila 4: Dependencia Superior / Superintendencia */}
          <div className="form-group">
            <label className="form-label" htmlFor="idSuperintendencia">
              Superintendencia / Dependencia Superior
            </label>
            <select
              id="idSuperintendencia"
              name="idSuperintendencia"
              className="form-select"
              value={formData.idSuperintendencia ?? ''}
              onChange={handleChange}
              disabled={loading}
            >
              <option value="">-- Sin dependencia superior (Jefatura Central) --</option>
              {dependenciasDisponibles
                .filter((d) => !dependenciaToEdit || d.idDependencia !== dependenciaToEdit.idDependencia)
                .map((dep) => (
                  <option key={dep.idDependencia} value={dep.idDependencia}>
                    {dep.nombre} {dep.localidad ? `(${dep.localidad})` : ''}
                  </option>
                ))}
            </select>
          </div>

          {/* Fila 5: Observaciones */}
          <div className="form-group">
            <label className="form-label" htmlFor="observaciones">
              Observaciones
            </label>
            <textarea
              id="observaciones"
              name="observaciones"
              className="form-input"
              rows={3}
              placeholder="Notas o asignaciones operativas..."
              value={formData.observaciones || ''}
              onChange={handleChange}
              disabled={loading}
            />
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={loading}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? (
                <>
                  <div className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }}></div>
                  <span>Guardando...</span>
                </>
              ) : dependenciaToEdit ? (
                'Guardar Cambios'
              ) : (
                'Crear Dependencia'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

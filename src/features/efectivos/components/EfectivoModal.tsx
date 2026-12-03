import { parseApiError } from '../../../services/errorHandler';
import React, { useState, useEffect } from 'react';
import type { IEfectivo, IEfectivoCreateDto } from '../../../types/efectivo.types';
import type { IDependencia } from '../../../types/dependencia.types';
import { JERARQUIAS_PBA } from '../services/efectivosService';
import './EfectivoModal.css';

interface EfectivoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: IEfectivoCreateDto) => Promise<void>;
  efectivoToEdit?: IEfectivo | null;
  dependencias: IDependencia[];
}

export const EfectivoModal: React.FC<EfectivoModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  efectivoToEdit,
  dependencias,
}) => {
  const [formData, setFormData] = useState<IEfectivoCreateDto>({
    legajo: 0,
    jerarquia: '',
    cargo: '',
    apellido: '',
    nombres: '',
    idDependencia: dependencias[0]?.idDependencia || 0,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    if (efectivoToEdit) {
      setFormData({
        legajo: Number(efectivoToEdit.legajo) || 0,
        jerarquia: efectivoToEdit.jerarquia || '',
        cargo: efectivoToEdit.cargo || '',
        apellido: efectivoToEdit.apellido || '',
        nombres: efectivoToEdit.nombres || '',
        idDependencia: Number(efectivoToEdit.idDependencia) || dependencias[0]?.idDependencia || 0,
      });
    } else {
      setFormData({
        legajo: 0,
        jerarquia: '',
        cargo: '',
        apellido: '',
        nombres: '',
        idDependencia: dependencias[0]?.idDependencia || 0,
      });
    }
    setError(null);
  }, [efectivoToEdit, isOpen, dependencias]);

  if (!isOpen) return null;

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    if (name === 'legajo') {
      setFormData((prev) => ({ ...prev, legajo: Number(value) }));
    } else if (name === 'idDependencia') {
      setFormData((prev) => ({ ...prev, idDependencia: Number(value) }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const legajo = Number(formData.legajo);
    const apellido = (formData.apellido || '').trim();
    const nombres = (formData.nombres || '').trim();
    const cargo = (formData.cargo || '').trim();
    const idDependencia = Number(formData.idDependencia);

    if (!legajo || legajo <= 0) {
      setError('El legajo debe ser un número mayor a 0.');
      return;
    }
    if (!apellido) {
      setError('El apellido es obligatorio.');
      return;
    }
    if (!nombres) {
      setError('Los nombres son obligatorios.');
      return;
    }
    if (!idDependencia || idDependencia <= 0) {
      setError('Debe seleccionar una dependencia de destino válida.');
      return;
    }

    setLoading(true);
    try {
      await onSubmit({
        ...formData,
        legajo,
        apellido,
        nombres,
        cargo,
        idDependencia,
      });
      onClose();
    } catch (err) {
      setError(parseApiError(err).message);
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
              {efectivoToEdit ? 'Editar Efectivo Policial' : 'Nuevo Efectivo Policial'}
            </h2>
            <p className="modal-subtitle">
              {efectivoToEdit
                ? `Actualizar datos del legajo N° ${efectivoToEdit.legajo}`
                : 'Registrar personal para asignación de equipos y acceso'}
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
          {/* Fila 1: Legajo y Jerarquía */}
          <div className="form-row">
            <div className="form-group flex-1">
              <label className="form-label" htmlFor="legajo">
                N° de Legajo *
              </label>
              <input
                id="legajo"
                name="legajo"
                type="number"
                min="1"
                className="form-input"
                placeholder="ej: 54890"
                value={formData.legajo || ''}
                onChange={handleChange}
                disabled={loading}
                required
              />
            </div>

            <div className="form-group flex-2">
              <label className="form-label" htmlFor="jerarquia">
                Jerarquía Policial (PBA) *
              </label>
              <select
                id="jerarquia"
                name="jerarquia"
                className="form-select"
                value={formData.jerarquia}
                onChange={handleChange}
                disabled={loading}
                required
              >
                <option value="">Seleccioná una jerarquía</option>
                {JERARQUIAS_PBA.map((j) => (
                  <option key={j} value={j}>
                    {j}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Fila 2: Apellido y Nombres */}
          <div className="form-row">
            <div className="form-group flex-1">
              <label className="form-label" htmlFor="apellido">
                Apellido *
              </label>
              <input
                id="apellido"
                name="apellido"
                type="text"
                maxLength={50}
                className="form-input"
                placeholder="ej: Gómez"
                value={formData.apellido}
                onChange={handleChange}
                disabled={loading}
                required
              />
            </div>

            <div className="form-group flex-1">
              <label className="form-label" htmlFor="nombres">
                Nombres *
              </label>
              <input
                id="nombres"
                name="nombres"
                type="text"
                maxLength={50}
                className="form-input"
                placeholder="ej: Carlos Alberto"
                value={formData.nombres}
                onChange={handleChange}
                disabled={loading}
                required
              />
            </div>
          </div>

          {/* Fila 3: Cargo y Dependencia de Destino */}
          <div className="form-group">
            <label className="form-label" htmlFor="cargo">
              Cargo / Función
            </label>
            <input
              id="cargo"
              name="cargo"
              type="text"
              maxLength={50}
              className="form-input"
              placeholder="ej: Jefe de Guardia / Encargado de Radios (opcional)"
              value={formData.cargo}
              onChange={handleChange}
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="idDependencia">
              Dependencia de Destino / Asignación *
            </label>
            <select
              id="idDependencia"
              name="idDependencia"
              className="form-select"
              value={formData.idDependencia}
              onChange={handleChange}
              disabled={loading}
              required
            >
              <option value="0">Seleccioná una dependencia</option>
                {dependencias.map((d) => (
                <option key={d.idDependencia} value={d.idDependencia}>
                  {d.nombre} {d.localidad ? `(${d.localidad})` : ''}
                </option>
              ))}
            </select>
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
              ) : efectivoToEdit ? (
                'Guardar Cambios'
              ) : (
                'Registrar Efectivo'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

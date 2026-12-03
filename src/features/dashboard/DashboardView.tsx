import { parseApiError } from '../../services/errorHandler';
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { equiposService } from '../equipos/services/equiposService';
import { PageHeader } from '../../components/common/PageHeader';
import type { IEquipo } from '../../types/equipo.types';
import './DashboardView.css';

export const DashboardView: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [equipos, setEquipos] = useState<IEquipo[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const data = await equiposService.getEquipos();
        setEquipos(data);
      } catch (err) {
        setError(parseApiError(err).message);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  if (error) return <div className="alert alert-error" role="alert">{error}</div>;

  const total = equipos.length;
  const operativos = equipos.filter((e) => e.idEstado === 1).length;
  const enMantenimiento = equipos.filter((e) => e.idEstado === 2).length;
  const fueraServicio = equipos.filter((e) => e.idEstado === 3).length;
  const enCalibracion = equipos.filter((e) => e.idEstado === 4).length;
  const handys = equipos.filter((e) => e.tipoInst === 1).length;
  const bases = equipos.filter((e) => e.tipoInst === 2 || e.tipoInst === 3).length;
  const porcentajeOperatividad = total > 0 ? Math.round((operativos / total) * 100) : 0;

  return (
    <div className="dashboard-container">
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {/* Encabezado Estándar Institucional */}
      <PageHeader
        title="PANEL DE CONTROL DE RADIOCOMUNICACIÓN POLICIAL"
        subtitle={`Operador: ${user?.nombre} (${user?.email}) · Parque Activo de Handys y Bases Motorola P25`}
        actions={
          <>
            <button className="btn btn-secondary" onClick={() => navigate('/equipos')}>
              📻 Ver Grilla de Radios
            </button>
            <button className="btn btn-primary" onClick={() => navigate('/equipos')}>
              + Registrar Handy / Base
            </button>
          </>
        }
      />

      {/* Banners Destacados Estilo Institucional PBA */}
      <section className="pba-featured-grid">
        <div className="pba-banner-card">
          <div className="pba-banner-left">
            <div>
              <span className="pba-tag-white">RED DIGITAL APCO P25 FASE II</span>
              <h3>Flota de Comunicaciones Motorola</h3>
              <p>
                Monitoreo de Handys APX 2000/3000, Bases móviles para patrullas XTL 1500 y terminales XTS 2500 en dependencias policiales.
              </p>
            </div>
            <div className="pba-banner-footer-brand">
              <small>DIRECCIÓN GENERAL DE COMUNICACIONES · MINISTERIO DE SEGURIDAD</small>
            </div>
          </div>
          <div className="pba-banner-right">
            <div className="metric-highlight">
              <span className="metric-number">{porcentajeOperatividad}%</span>
              <span className="metric-text">Operatividad en Frecuencia</span>
            </div>
            <button
              className="btn btn-secondary"
              style={{ marginTop: '1rem', width: '100%' }}
              onClick={() => navigate('/equipos')}
            >
              Consultar Flota ({total} Unidades)
            </button>
          </div>
        </div>

        <div className="pba-banner-card">
          <div className="pba-banner-left" style={{ background: 'var(--pba-teal-header)' }}>
            <div>
              <span className="pba-tag-white">DISTRIBUCIÓN POR TIPO DE INSTALACIÓN</span>
              <h3>Handys Portátiles vs Bases Móviles</h3>
              <p>
                Control de terminales individuales para oficiales en calle y estaciones fijas/móviles para móviles policiales.
              </p>
            </div>
            <div className="pba-banner-footer-brand">
              <small>SUBSECRETARÍA DE TECNOLOGÍAS APLICADAS A LA SEGURIDAD</small>
            </div>
          </div>
          <div className="pba-banner-right">
            <div style={{ display: 'flex', gap: '1.25rem', justifyContent: 'center', textAlign: 'center' }}>
              <div>
                <div style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--pba-teal-primary)' }}>
                  {handys}
                </div>
                <small style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontWeight: 700 }}>
                  HANDYS (APX/XTS)
                </small>
              </div>
              <div style={{ borderLeft: '1px solid var(--border-subtle)' }}></div>
              <div>
                <div style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--pba-teal-dark)' }}>
                  {bases}
                </div>
                <small style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontWeight: 700 }}>
                  BASES (XTL 1500)
                </small>
              </div>
            </div>
            <button
              className="btn btn-primary"
              style={{ marginTop: '1rem', width: '100%' }}
              onClick={() => navigate('/equipos')}
            >
              Filtrar por Instalación
            </button>
          </div>
        </div>
      </section>

      {/* Título de Sección estilo Oficial */}
      <h2 className="section-title-pba">ESTADO TÉCNICO DE EQUIPOS MOTOROLA</h2>

      {/* Tarjetas KPI con Cinta Institucional Inferior */}
      <section className="pba-kpi-grid">
        <div className="glass-card pba-stat-card">
          <div className="stat-card-body">
            <span className="stat-label">Total Radios Registradas</span>
            <div className="stat-number">{loading ? '...' : total}</div>
            <span className="stat-desc">APX 2000, 3000, XTL y XTS</span>
          </div>
          <div className="pba-ribbon">
            <span className="pba-ribbon-icon">📻</span>
            <span>PARQUE GENERAL DE RADIOCOMUNICACIÓN</span>
          </div>
        </div>

        <div className="glass-card pba-stat-card">
          <div className="stat-card-body">
            <span className="stat-label">Radios Operativas en Calle</span>
            <div className="stat-number" style={{ color: 'var(--status-operativo)' }}>
              {loading ? '...' : operativos}
            </div>
            <span className="badge badge-operativo">Transmisión Activa</span>
          </div>
          <div className="pba-ribbon">
            <span className="pba-ribbon-icon">🛡️</span>
            <span>EN SERVICIO · COMANDO Y PATRULLAS</span>
          </div>
        </div>

        <div className="glass-card pba-stat-card">
          <div className="stat-card-body">
            <span className="stat-label">En Mantenimiento Técnico</span>
            <div className="stat-number" style={{ color: 'var(--status-mantenimiento)' }}>
              {loading ? '...' : enMantenimiento}
            </div>
            <span className="badge badge-mantenimiento">Reparación / Repuesto</span>
          </div>
          <div className="pba-ribbon">
            <span className="pba-ribbon-icon">🛠️</span>
            <span>TALLER CENTRAL DE RADIOS</span>
          </div>
        </div>

        <div className="glass-card pba-stat-card">
          <div className="stat-card-body">
            <span className="stat-label">Calibración / Laboratorio</span>
            <div className="stat-number" style={{ color: 'var(--status-revision)' }}>
              {loading ? '...' : enCalibracion + fueraServicio}
            </div>
            <span className="badge badge-revision">
              {enCalibracion} Calibrando · {fueraServicio} Bajas
            </span>
          </div>
          <div className="pba-ribbon">
            <span className="pba-ribbon-icon">🔬</span>
            <span>LABORATORIO DE FRECUENCIAS</span>
          </div>
        </div>
      </section>
    </div>
  );
};

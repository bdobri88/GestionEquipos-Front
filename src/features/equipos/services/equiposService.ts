import { apiClient } from '../../../services/apiClient';
import { API_CONFIG } from '../../../config/api.config';
import type { IEquipo, IEquipoFiltros, ModeloEquipo, EstadoEquipoNet } from '../../../types/equipo.types';

// Modelos oficiales de Radiocomunicación Motorola compatibles con PostgreSQL (id_modelo, marca, modelo, tipo)
export const MODELOS_MOTOROLA: Record<number, ModeloEquipo> = {
  1: { idModelo: 1, modelo: 'APX 2000', nombre: 'APX 2000', marca: 'Motorola', tipo: 'Handy / Portátil', activo: true },
  2: { idModelo: 2, modelo: 'APX 3000', nombre: 'APX 3000', marca: 'Motorola', tipo: 'Handy Táctico Encubierto', activo: true },
  3: { idModelo: 3, modelo: 'XTL 1500', nombre: 'XTL 1500', marca: 'Motorola', tipo: 'Base Móvil (Patrulla)', activo: true },
  4: { idModelo: 4, modelo: 'XTS 2500', nombre: 'XTS 2500', marca: 'Motorola', tipo: 'Handy / Portátil', activo: true },
};

// Estados oficiales de operatividad técnica compatibles con PostgreSQL (id_estado_equipo, descripcion)
export const ESTADOS_EQUIPO: Record<number, EstadoEquipoNet> = {
  1: { idEstadoEquipo: 1, idEstado: 1, descripcion: 'Operativo', nombre: 'Operativo', color: 'var(--status-operativo)', activo: true },
  2: { idEstadoEquipo: 2, idEstado: 2, descripcion: 'En Mantenimiento', nombre: 'En Mantenimiento', color: 'var(--status-mantenimiento)', activo: true },
  3: { idEstadoEquipo: 3, idEstado: 3, descripcion: 'Fuera de Servicio', nombre: 'Fuera de Servicio', color: 'var(--status-fueraservicio)', activo: true },
  4: { idEstadoEquipo: 4, idEstado: 4, descripcion: 'En Calibración / Taller', nombre: 'En Calibración / Taller', color: 'var(--status-revision)', activo: true },
};

// Tipos de Instalación Policial
export const TIPOS_INSTALACION: Record<number, string> = {
  1: 'Handy / Portátil',
  2: 'Base Móvil (Patrullero)',
  3: 'Base Fija (Comisaría / Central)',
};

// Equipos de prueba compatibles con PostgreSQL (identi_logico, id_custodia, id_cargo, id_propietario, activo)
const MOCK_EQUIPOS_COMUNICACION: IEquipo[] = [
  {
    idEquipo: 101,
    serie: '781CKL9901',
    idModelo: 1,
    idModeloNavigation: MODELOS_MOTOROLA[1],
    alias: 'Móvil Patrulla 204 - La Plata',
    programacion: 'P25 Fase II - Flota AMBA v14.2',
    tipoInst: 1,
    idEstado: 1,
    idEstadoNavigation: ESTADOS_EQUIPO[1],
    idPropietario: 1,
    propietario: 'Ministerio de Seguridad PBA',
    idCustodia: 1,
    custodia: 'Comisaría 1ra La Plata',
    idCargo: 1,
    cargo: 48921,
    identiLogico: 1001,
    idLog: 1001,
    activo: true,
  },
  {
    idEquipo: 102,
    serie: '781CKL9902',
    idModelo: 1,
    idModeloNavigation: MODELOS_MOTOROLA[1],
    alias: 'Oficial de Guardia - San Martín',
    programacion: 'P25 Fase II - ZONA NORTE',
    tipoInst: 1,
    idEstado: 1,
    idEstadoNavigation: ESTADOS_EQUIPO[1],
    idPropietario: 1,
    propietario: 'Ministerio de Seguridad PBA',
    idCustodia: 2,
    custodia: 'Comando de Patrullas San Martín',
    idCargo: 2,
    cargo: 48922,
    identiLogico: 1002,
    idLog: 1002,
    activo: true,
  },
  {
    idEquipo: 103,
    serie: '920FGH4412',
    idModelo: 2,
    idModeloNavigation: MODELOS_MOTOROLA[2],
    alias: 'Equipo Táctico UTOI - Escuadrón Bravo',
    programacion: 'Troncalizado APCO 25 Cifrado AES-256',
    tipoInst: 1,
    idEstado: 1,
    idEstadoNavigation: ESTADOS_EQUIPO[1],
    idPropietario: 1,
    propietario: 'Ministerio de Seguridad PBA',
    idCustodia: 3,
    custodia: 'Unidad Táctica de Operaciones Inmediatas (U.T.O.I.)',
    idCargo: 3,
    cargo: 51204,
    identiLogico: 1003,
    idLog: 1003,
    activo: true,
  },
  {
    idEquipo: 104,
    serie: '554BTV1109',
    idModelo: 3,
    idModeloNavigation: MODELOS_MOTOROLA[3],
    alias: 'Móvil Policial RO-3490 (Toyota Hilux)',
    programacion: 'Flota Departamental Conurbano Sur',
    tipoInst: 2,
    idEstado: 2,
    idEstadoNavigation: ESTADOS_EQUIPO[2],
    idPropietario: 1,
    propietario: 'Ministerio de Seguridad PBA',
    idCustodia: 4,
    custodia: 'DDI Quilmes',
    idCargo: 4,
    cargo: 38810,
    identiLogico: 1004,
    idLog: 1004,
    activo: true,
  },
  {
    idEquipo: 105,
    serie: '554BTV1110',
    idModelo: 3,
    idModeloNavigation: MODELOS_MOTOROLA[3],
    alias: 'Móvil Policial RO-3491 (Ford Ranger)',
    programacion: 'Flota Departamental Conurbano Sur',
    tipoInst: 2,
    idEstado: 1,
    idEstadoNavigation: ESTADOS_EQUIPO[1],
    idPropietario: 1,
    propietario: 'Ministerio de Seguridad PBA',
    idCustodia: 4,
    custodia: 'DDI Quilmes',
    idCargo: 4,
    cargo: 38811,
    identiLogico: 1005,
    idLog: 1005,
    activo: true,
  },
  {
    idEquipo: 106,
    serie: '312XTS8821',
    idModelo: 4,
    idModeloNavigation: MODELOS_MOTOROLA[4],
    alias: 'Base Fija Central Despacho 911',
    programacion: 'P25 Convencional & Troncalizado 800 MHz',
    tipoInst: 3,
    idEstado: 1,
    idEstadoNavigation: ESTADOS_EQUIPO[1],
    idPropietario: 1,
    propietario: 'Ministerio de Seguridad PBA',
    idCustodia: 1,
    custodia: 'Centro de Despacho y Emergencias 911',
    idCargo: 1,
    cargo: 22091,
    identiLogico: 1006,
    idLog: 1006,
    activo: true,
  },
  {
    idEquipo: 107,
    serie: '312XTS8822',
    idModelo: 4,
    idModeloNavigation: MODELOS_MOTOROLA[4],
    alias: 'Handy Reserva Operativa La Matanza',
    programacion: 'Canal General Seguridad Matanza',
    tipoInst: 1,
    idEstado: 3,
    idEstadoNavigation: ESTADOS_EQUIPO[3],
    idPropietario: 1,
    propietario: 'Ministerio de Seguridad PBA',
    idCustodia: 3,
    custodia: 'Jefatura Departamental La Matanza',
    idCargo: 3,
    cargo: 22092,
    identiLogico: 1007,
    idLog: 1007,
    activo: true,
  },
  {
    idEquipo: 108,
    serie: '781CKL9905',
    idModelo: 1,
    idModeloNavigation: MODELOS_MOTOROLA[1],
    alias: 'Handy Destacamento Vial Brandsen',
    programacion: 'Corredores Viales Ruta 2 / Ruta 215',
    tipoInst: 1,
    idEstado: 4,
    idEstadoNavigation: ESTADOS_EQUIPO[4],
    idPropietario: 1,
    propietario: 'Ministerio de Seguridad PBA',
    idCustodia: 5,
    custodia: 'Policía de Seguridad Vial Brandsen',
    idCargo: 5,
    cargo: 49015,
    identiLogico: 1008,
    idLog: 1008,
    activo: true,
  },
];

let localEquipos = [...MOCK_EQUIPOS_COMUNICACION];

export const equiposService = {
  async getEquipos(filtros?: IEquipoFiltros): Promise<IEquipo[]> {
    try {
      const response = await apiClient.get<IEquipo[] | { data: IEquipo[] }>(
        API_CONFIG.ENDPOINTS.EQUIPOS.BASE,
        { params: filtros }
      );
      const rawData = response.data;
      const list = Array.isArray(rawData)
        ? rawData
        : rawData && typeof rawData === 'object' && 'data' in rawData && Array.isArray((rawData as { data: IEquipo[] }).data)
        ? (rawData as { data: IEquipo[] }).data
        : [];
      return list;
    } catch {
      // Filtrado local inteligente con datos de Motorola y nuevo esquema
      let result = [...localEquipos];

      if (filtros?.busqueda) {
        const q = filtros.busqueda.toLowerCase().trim();
        result = result.filter((e) => {
          const serie = (e.serie || '').toLowerCase();
          const alias = (e.alias || '').toLowerCase();
          const prog = (e.programacion || '').toLowerCase();
          const custodia = (String(e.custodia || e.idCustodiaNavigation?.nombre || '')).toLowerCase();
          const modelo = (e.idModeloNavigation?.modelo || e.idModeloNavigation?.nombre || '').toLowerCase();
          const idLogico = String(e.identiLogico ?? e.idLog ?? '');
          return (
            serie.includes(q) ||
            alias.includes(q) ||
            prog.includes(q) ||
            custodia.includes(q) ||
            modelo.includes(q) ||
            idLogico.includes(q)
          );
        });
      }

      if (filtros?.idModelo && filtros.idModelo !== 'Todos') {
        result = result.filter((e) => e.idModelo === filtros.idModelo);
      }

      if (filtros?.tipoInst && filtros.tipoInst !== 'Todos') {
        result = result.filter((e) => e.tipoInst === filtros.tipoInst);
      }

      if (filtros?.idEstado && filtros.idEstado !== 'Todos') {
        result = result.filter((e) => e.idEstado === filtros.idEstado);
      }

      return result;
    }
  },

  async updateEstado(idEquipo: number, nuevoIdEstado: number): Promise<IEquipo> {
    try {
      const response = await apiClient.patch<IEquipo>(`${API_CONFIG.ENDPOINTS.EQUIPOS.BASE}/${idEquipo}/estado`, {
        idEstado: nuevoIdEstado,
      });
      return response.data;
    } catch {
      // Actualización local
      localEquipos = localEquipos.map((eq) => {
        if (eq.idEquipo === idEquipo) {
          return {
            ...eq,
            idEstado: nuevoIdEstado,
            idEstadoNavigation: ESTADOS_EQUIPO[nuevoIdEstado] || eq.idEstadoNavigation,
          };
        }
        return eq;
      });
      const updated = localEquipos.find((e) => e.idEquipo === idEquipo);
      if (!updated) throw new Error('Equipo no encontrado');
      return updated;
    }
  },
};

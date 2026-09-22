import { apiClient } from '../../../services/apiClient';
import { API_CONFIG } from '../../../config/api.config';
import type {
  IEfectivo,
  IEfectivoCreateDto,
  IEfectivoUpdateDto,
  IEfectivoFiltros,
} from '../../../types/efectivo.types';

// Jerarquías policiales oficiales de la Policía de la Provincia de Buenos Aires
export const JERARQUIAS_PBA = [
  'Comisario General',
  'Comisario Mayor',
  'Comisario Inspector',
  'Comisario',
  'Subcomisario',
  'Oficial Principal',
  'Oficial Inspector',
  'Oficial Subinspector',
  'Oficial Ayudante',
  'Oficial Subayudante',
  'Mayor',
  'Capitán',
  'Teniente 1ro',
  'Teniente',
  'Subteniente',
  'Sargento',
  'Oficial',
];

// Datos iniciales de demostración para Efectivos Policiales
const MOCK_EFECTIVOS: IEfectivo[] = [
  {
    idEfectivo: 1,
    legajo: 1001,
    jerarquia: 'Comisario Mayor',
    cargo: 'Director General de Comunicaciones',
    apellido: 'Gómez',
    nombres: 'Carlos Alberto',
    idDependencia: 1,
    dependenciaNombre: 'Comisaría 1ra La Plata',
    activo: true,
  },
  {
    idEfectivo: 2,
    legajo: 1002,
    jerarquia: 'Oficial Inspector',
    cargo: 'Jefe Técnico de Taller',
    apellido: 'Morales',
    nombres: 'Lucía Elena',
    idDependencia: 2,
    dependenciaNombre: 'Comando de Patrullas San Martín',
    activo: true,
  },
  {
    idEfectivo: 3,
    legajo: 1003,
    jerarquia: 'Sargento',
    cargo: 'Operador de Despacho 911',
    apellido: 'Benítez',
    nombres: 'Martín Andrés',
    idDependencia: 3,
    dependenciaNombre: 'Unidad Táctica de Operaciones Inmediatas (U.T.O.I.)',
    activo: true,
  },
  {
    idEfectivo: 4,
    legajo: 1004,
    jerarquia: 'Oficial Principal',
    cargo: 'Encargado de Custodia y Parque',
    apellido: 'Rodríguez',
    nombres: 'Mariano Javier',
    idDependencia: 4,
    dependenciaNombre: 'DDI Quilmes',
    activo: true,
  },
  {
    idEfectivo: 5,
    legajo: 1005,
    jerarquia: 'Subteniente',
    cargo: 'Operador de Radiocomunicaciones',
    apellido: 'Alonso',
    nombres: 'Valeria Soledad',
    idDependencia: 5,
    dependenciaNombre: 'Destacamento Vial Brandsen',
    activo: true,
  },
];

let localEfectivos = [...MOCK_EFECTIVOS];

export const efectivosService = {
  async getEfectivos(filtros?: IEfectivoFiltros): Promise<IEfectivo[]> {
    try {
      const response = await apiClient.get<IEfectivo[] | { data: IEfectivo[] }>(
        API_CONFIG.ENDPOINTS.EFECTIVOS.BASE,
        { params: filtros }
      );
      const rawData = response.data;
      if (rawData && typeof rawData === 'object' && 'data' in rawData && Array.isArray((rawData as { data: IEfectivo[] }).data)) {
        return (rawData as { data: IEfectivo[] }).data;
      }
      return Array.isArray(rawData) ? rawData : [];
    } catch {
      // Fallback local con filtro inteligente
      let result = [...localEfectivos];

      if (filtros?.busqueda) {
        const q = filtros.busqueda.toLowerCase().trim();
        result = result.filter(
          (ef) =>
            ef.apellido.toLowerCase().includes(q) ||
            ef.nombres.toLowerCase().includes(q) ||
            ef.jerarquia.toLowerCase().includes(q) ||
            ef.cargo.toLowerCase().includes(q) ||
            (ef.dependenciaNombre || '').toLowerCase().includes(q) ||
            String(ef.legajo).includes(q)
        );
      }

      if (filtros?.jerarquia && filtros.jerarquia !== 'Todas') {
        result = result.filter((ef) => ef.jerarquia === filtros.jerarquia);
      }

      if (filtros?.idDependencia && filtros.idDependencia !== 'Todas') {
        result = result.filter((ef) => ef.idDependencia === filtros.idDependencia);
      }

      return result;
    }
  },

  async getEfectivoById(id: number): Promise<IEfectivo> {
    try {
      const response = await apiClient.get<IEfectivo | { data: IEfectivo }>(
        API_CONFIG.ENDPOINTS.EFECTIVOS.BY_ID(id)
      );
      const rawData = response.data;
      if (rawData && typeof rawData === 'object' && 'data' in rawData) {
        return (rawData as { data: IEfectivo }).data;
      }
      return rawData as IEfectivo;
    } catch {
      const ef = localEfectivos.find((e) => e.idEfectivo === id);
      if (!ef) throw new Error('Efectivo no encontrado');
      return ef;
    }
  },

  async createEfectivo(dto: IEfectivoCreateDto): Promise<IEfectivo> {
    try {
      const response = await apiClient.post<{ data: number } | IEfectivo>(
        API_CONFIG.ENDPOINTS.EFECTIVOS.BASE,
        dto
      );
      const resData = response.data;
      const newId = typeof resData === 'object' && 'data' in resData ? Number(resData.data) : (resData as IEfectivo).idEfectivo;

      const created: IEfectivo = {
        idEfectivo: newId || Date.now(),
        ...dto,
        activo: true,
      };
      localEfectivos = [created, ...localEfectivos];
      return created;
    } catch {
      const created: IEfectivo = {
        idEfectivo: Math.max(...localEfectivos.map((e) => e.idEfectivo), 0) + 1,
        ...dto,
        activo: true,
      };
      localEfectivos = [created, ...localEfectivos];
      return created;
    }
  },

  async updateEfectivo(id: number, dto: IEfectivoUpdateDto): Promise<IEfectivo> {
    try {
      const response = await apiClient.put<IEfectivo | { data: IEfectivo }>(
        API_CONFIG.ENDPOINTS.EFECTIVOS.BY_ID(id),
        { ...dto, idEfectivo: id }
      );
      const resData = response.data;
      const updated =
        resData && typeof resData === 'object' && 'data' in resData && resData.data
          ? (resData as { data: IEfectivo }).data
          : (resData as IEfectivo);
      return updated;
    } catch {
      localEfectivos = localEfectivos.map((e) => (e.idEfectivo === id ? { ...e, ...dto } : e));
      const updated = localEfectivos.find((e) => e.idEfectivo === id);
      if (!updated) throw new Error('Efectivo no encontrado');
      return updated;
    }
  },

  async activarEfectivo(id: number, ef?: IEfectivo): Promise<IEfectivo> {
    try {
      const response = await apiClient.put<IEfectivo>(
        API_CONFIG.ENDPOINTS.EFECTIVOS.BY_ID(id),
        {
          ...(ef || {}),
          idEfectivo: id,
          activo: true,
        }
      );
      return response.data;
    } catch {
      localEfectivos = localEfectivos.map((e) =>
        e.idEfectivo === id ? { ...e, activo: true } : e
      );
      const updated = localEfectivos.find((e) => e.idEfectivo === id);
      if (!updated) throw new Error('Efectivo no encontrado');
      return updated;
    }
  },

  async deleteEfectivo(id: number): Promise<void> {
    try {
      await apiClient.delete(API_CONFIG.ENDPOINTS.EFECTIVOS.BY_ID(id));
    } catch {
      // Baja lógica en memoria para fallback
      localEfectivos = localEfectivos.map((e) =>
        e.idEfectivo === id ? { ...e, activo: false } : e
      );
    }
  },
};

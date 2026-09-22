import { apiClient } from '../../../services/apiClient';
import { API_CONFIG } from '../../../config/api.config';
import type {
  IDependencia,
  IDependenciaCreateDto,
  IDependenciaUpdateDto,
  IDependenciaFiltros,
} from '../../../types/dependencia.types';
import { LOCALIDADES_PBA, type ILocalidad } from '../../../types/localidad.types';

// Datos iniciales de demostración compatibles con PostgreSQL (calle, numero, idLocalidad, partido, activo)
const MOCK_DEPENDENCIAS: IDependencia[] = [
  {
    idDependencia: 1,
    codigo: 'DEP-LP-01',
    nombre: 'Comisaría 1ra La Plata',
    calle: 'Calle 53',
    numero: '420',
    direccion: 'Calle 53 N° 420',
    idLocalidad: 1,
    localidad: 'La Plata',
    partido: 'La Plata',
    idSuperintendencia: null,
    telefono: '0221 429-3000',
    departamentoOJurisdiccion: 'Jefatura Departamental La Plata',
    activo: true,
    estado: true,
    observaciones: 'Centro de custodia de equipos de la Región Capital',
  },
  {
    idDependencia: 2,
    codigo: 'DEP-CP-SM',
    nombre: 'Comando de Patrullas San Martín',
    calle: 'Av. Ricardo Balbín',
    numero: '1850',
    direccion: 'Av. Ricardo Balbín 1850',
    idLocalidad: 2,
    localidad: 'San Martín',
    partido: 'General San Martín',
    idSuperintendencia: null,
    telefono: '011 4755-2210',
    departamentoOJurisdiccion: 'Superintendencia de Seguridad Conurbano Norte',
    activo: true,
    estado: true,
    observaciones: 'Asignación de bases móviles XTL 1500',
  },
  {
    idDependencia: 3,
    codigo: 'DEP-UTOI-01',
    nombre: 'Unidad Táctica de Operaciones Inmediatas (U.T.O.I.)',
    calle: 'Ruta 4 y Camino de Cintura',
    numero: 'S/N',
    direccion: 'Ruta 4 y Camino de Cintura S/N',
    idLocalidad: 3,
    localidad: 'San Justo',
    partido: 'La Matanza',
    idSuperintendencia: null,
    telefono: '011 4480-9900',
    departamentoOJurisdiccion: 'Subsecretaría de Formación y Desarrollo',
    activo: true,
    estado: true,
    observaciones: 'Asignación de Handys portátiles cifrados APX 3000',
  },
  {
    idDependencia: 4,
    codigo: 'DEP-DDI-QL',
    nombre: 'DDI - Dirección Dptal. de Investigaciones Quilmes',
    calle: 'Av. Mitre',
    numero: '342',
    direccion: 'Av. Mitre 342',
    idLocalidad: 4,
    localidad: 'Quilmes',
    partido: 'Quilmes',
    idSuperintendencia: null,
    telefono: '011 4253-1120',
    departamentoOJurisdiccion: 'Superintendencia de Investigaciones en Función Judicial',
    activo: true,
    estado: true,
  },
  {
    idDependencia: 5,
    codigo: 'DEP-VIAL-BR',
    nombre: 'Destacamento de Policía de Seguridad Vial Brandsen',
    calle: 'Ruta Provincial 215',
    numero: 'Km 41.5',
    direccion: 'Ruta Provincial 215 Km 41.5',
    idLocalidad: 5,
    localidad: 'Brandsen',
    partido: 'Brandsen',
    idSuperintendencia: null,
    telefono: '02223 442-105',
    departamentoOJurisdiccion: 'Superintendencia de Seguridad Vial',
    activo: true,
    estado: true,
  },
];

let localDependencias = [...MOCK_DEPENDENCIAS];
let cacheDependencias: IDependencia[] | null = null;
let inFlightPromise: Promise<IDependencia[]> | null = null;

let cacheLocalidades: ILocalidad[] | null = null;
let inFlightLocalidades: Promise<ILocalidad[]> | null = null;

const CACHE_DEP_KEY = 'gestion_equipos_cache_dependencias';

function getPersistedCache(): IDependencia[] | null {
  try {
    const raw = sessionStorage.getItem(CACHE_DEP_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function setPersistedCache(data: IDependencia[]): void {
  try {
    sessionStorage.setItem(CACHE_DEP_KEY, JSON.stringify(data));
  } catch {
    // Ignorar si sessionStorage no está disponible
  }
}

function clearPersistedCache(): void {
  try {
    sessionStorage.removeItem(CACHE_DEP_KEY);
  } catch {
    // Ignorar
  }
}

function filterDependencias(list: IDependencia[], filtros?: IDependenciaFiltros): IDependencia[] {
  let result = [...list];
  if (filtros?.busqueda) {
    const q = filtros.busqueda.toLowerCase().trim();
    result = result.filter(
      (d) =>
        (d.nombre || '').toLowerCase().includes(q) ||
        (d.codigo || '').toLowerCase().includes(q) ||
        (d.calle || '').toLowerCase().includes(q) ||
        (d.localidad || '').toLowerCase().includes(q) ||
        (d.partido || '').toLowerCase().includes(q) ||
        (d.departamentoOJurisdiccion || '').toLowerCase().includes(q)
    );
  }
  if (filtros?.localidad && filtros.localidad !== 'Todas') {
    result = result.filter((d) => d.localidad === filtros.localidad);
  }
  if (filtros?.idLocalidad && filtros.idLocalidad !== 'Todas') {
    result = result.filter((d) => d.idLocalidad === filtros.idLocalidad);
  }
  return result;
}

export const dependenciasService = {
  /**
   * Invalida la caché en memoria y sesión para obligar a una recarga desde la API
   */
  invalidateCache(): void {
    cacheDependencias = null;
    clearPersistedCache();
  },

  async getDependencias(filtros?: IDependenciaFiltros, forceRefresh = false): Promise<IDependencia[]> {
    if (forceRefresh) {
      cacheDependencias = null;
      clearPersistedCache();
    }

    // 1. Si no está en variable en memoria, intentar recuperar de sessionStorage (sobrevive a F5 y recargas)
    if (!cacheDependencias) {
      cacheDependencias = getPersistedCache();
    }

    // 2. Si ya tenemos los datos en caché, devolverlos filtrados instantáneamente (0ms)
    if (cacheDependencias) {
      return filterDependencias(cacheDependencias, filtros);
    }

    // 3. Si ya hay una petición HTTP en vuelo, reutilizar la misma promesa
    if (inFlightPromise) {
      const data = await inFlightPromise;
      return filterDependencias(data, filtros);
    }

    // 4. Iniciar la petición HTTP única
    inFlightPromise = (async () => {
      try {
        const response = await apiClient.get<IDependencia[] | { data: IDependencia[] }>(
          API_CONFIG.ENDPOINTS.DEPENDENCIAS.BASE
        );
        const rawData = response.data;
        let list: IDependencia[] = [];
        if (rawData && typeof rawData === 'object' && 'data' in rawData && Array.isArray((rawData as { data: IDependencia[] }).data)) {
          list = (rawData as { data: IDependencia[] }).data;
        } else if (Array.isArray(rawData)) {
          list = rawData;
        }
        cacheDependencias = list;
        setPersistedCache(list);
        return list;
      } catch {
        cacheDependencias = [...localDependencias];
        setPersistedCache(cacheDependencias);
        return cacheDependencias;
      } finally {
        inFlightPromise = null;
      }
    })();

    const data = await inFlightPromise;
    return filterDependencias(data, filtros);
  },

  async getDependenciaById(id: number): Promise<IDependencia> {
    try {
      const response = await apiClient.get<IDependencia | { data: IDependencia }>(
        API_CONFIG.ENDPOINTS.DEPENDENCIAS.BY_ID(id)
      );
      const rawData = response.data;
      if (rawData && typeof rawData === 'object' && 'data' in rawData) {
        return (rawData as { data: IDependencia }).data;
      }
      return rawData as IDependencia;
    } catch {
      const dep = localDependencias.find((d) => d.idDependencia === id);
      if (!dep) throw new Error('Dependencia no encontrada');
      return dep;
    }
  },

  async createDependencia(dto: IDependenciaCreateDto): Promise<IDependencia> {
    cacheDependencias = null;
    clearPersistedCache();
    try {
      const response = await apiClient.post<{ data: number } | IDependencia>(
        API_CONFIG.ENDPOINTS.DEPENDENCIAS.BASE,
        {
          nombre: dto.nombre,
          idSuperintendencia: dto.idSuperintendencia || null,
          calle: dto.calle,
          numero: dto.numero,
          idLocalidad: dto.idLocalidad,
        }
      );
      // Si el backend devuelve BaseResponse<long> con el ID creado
      const resData = response.data;
      const newId = typeof resData === 'object' && 'data' in resData ? Number(resData.data) : (resData as IDependencia).idDependencia;
      
      const loc = LOCALIDADES_PBA.find((l) => l.idLocalidad === dto.idLocalidad);
      return {
        idDependencia: newId || Date.now(),
        ...dto,
        localidad: loc?.nombre || dto.localidad,
        partido: loc?.partido || dto.partido,
        direccion: `${dto.calle} ${dto.numero}`,
        activo: true,
        estado: true,
      };
    } catch {
      const loc = LOCALIDADES_PBA.find((l) => l.idLocalidad === dto.idLocalidad);
      const newDep: IDependencia = {
        idDependencia: Math.max(...localDependencias.map((d) => d.idDependencia), 0) + 1,
        ...dto,
        localidad: loc?.nombre || dto.localidad || 'Buenos Aires',
        partido: loc?.partido || dto.partido || 'PBA',
        direccion: `${dto.calle} ${dto.numero}`,
        activo: true,
        estado: true,
      };
      localDependencias = [newDep, ...localDependencias];
      return newDep;
    }
  },

  async updateDependencia(id: number, dto: IDependenciaUpdateDto): Promise<IDependencia> {
    cacheDependencias = null;
    clearPersistedCache();
    try {
      const response = await apiClient.put<IDependencia>(API_CONFIG.ENDPOINTS.DEPENDENCIAS.BY_ID(id), {
        idDependencia: id,
        nombre: dto.nombre,
        idSuperintendencia: dto.idSuperintendencia || null,
        calle: dto.calle,
        numero: dto.numero,
        idLocalidad: dto.idLocalidad,
      });
      return response.data;
    } catch {
      const loc = dto.idLocalidad ? LOCALIDADES_PBA.find((l) => l.idLocalidad === dto.idLocalidad) : undefined;
      localDependencias = localDependencias.map((d) => {
        if (d.idDependencia === id) {
          return {
            ...d,
            ...dto,
            localidad: loc ? loc.nombre : d.localidad,
            partido: loc ? loc.partido : d.partido,
            direccion: dto.calle && dto.numero ? `${dto.calle} ${dto.numero}` : d.direccion,
          };
        }
        return d;
      });
      const updated = localDependencias.find((d) => d.idDependencia === id);
      if (!updated) throw new Error('Dependencia no encontrada');
      return updated;
    }
  },

  async activarDependencia(id: number, dep?: IDependencia): Promise<IDependencia> {
    cacheDependencias = null;
    clearPersistedCache();
    try {
      const response = await apiClient.put<IDependencia>(
        API_CONFIG.ENDPOINTS.DEPENDENCIAS.BY_ID(id),
        {
          idDependencia: id,
          nombre: dep?.nombre,
          idSuperintendencia: dep?.idSuperintendencia || null,
          calle: dep?.calle,
          numero: dep?.numero,
          idLocalidad: dep?.idLocalidad || 1,
          activo: true,
          estado: true,
        }
      );
      return response.data;
    } catch {
      localDependencias = localDependencias.map((d) =>
        d.idDependencia === id ? { ...d, activo: true, estado: true } : d
      );
      const updated = localDependencias.find((d) => d.idDependencia === id);
      if (!updated) throw new Error('Dependencia no encontrada');
      return updated;
    }
  },

  async deleteDependencia(id: number): Promise<void> {
    cacheDependencias = null;
    clearPersistedCache();
    try {
      await apiClient.delete(API_CONFIG.ENDPOINTS.DEPENDENCIAS.BY_ID(id));
    } catch {
      // Baja lógica en memoria para fallback
      localDependencias = localDependencias.map((d) =>
        d.idDependencia === id ? { ...d, activo: false, estado: false } : d
      );
    }
  },

  async getLocalidades(forceRefresh = false): Promise<ILocalidad[]> {
    if (!forceRefresh && cacheLocalidades) {
      return cacheLocalidades;
    }
    if (inFlightLocalidades) {
      return inFlightLocalidades;
    }
    inFlightLocalidades = (async () => {
      try {
        const response = await apiClient.get<ILocalidad[] | { data: ILocalidad[] }>('/localidades');
        const rawData = response.data;
        let list: ILocalidad[] = LOCALIDADES_PBA;
        if (rawData && typeof rawData === 'object' && 'data' in rawData && Array.isArray((rawData as { data: ILocalidad[] }).data)) {
          list = (rawData as { data: ILocalidad[] }).data;
        } else if (Array.isArray(rawData)) {
          list = rawData;
        }
        cacheLocalidades = list;
        return list;
      } catch {
        cacheLocalidades = LOCALIDADES_PBA;
        return cacheLocalidades;
      } finally {
        inFlightLocalidades = null;
      }
    })();
    return inFlightLocalidades;
  },
};

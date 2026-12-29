import type { Operacion, RegistroAuditoria, Valores } from './auditoriaService';

/** Nombre para mostrar de cada tabla; las que no están se muestran a partir de su nombre. */
const TABLAS: Record<string, string> = {
  accesorios: 'Accesorios',
  accesorios_centro: 'Stock de accesorios por centro',
  accesorios_dependencia: 'Accesorios por dependencia',
  cambios_alias: 'Cambios de alias',
  cargas_asset: 'Cargas de Asset',
  cargas_asset_pendiente: 'Cargas de Asset pendientes',
  centros_dependencias: 'Dependencias de cada centro',
  dependencias: 'Dependencias',
  documentos: 'Documentos',
  documentos_tecnicos: 'Documentación técnica',
  efectivos: 'Personal policial',
  equipos: 'Equipos',
  equipos_evento: 'Equipos en eventos',
  estados_equipo: 'Estados de equipo',
  eventos: 'Eventos',
  historial_equipos_dependencia: 'Historial de equipos por dependencia',
  historial_movil_equipo: 'Historial de equipos en móviles',
  instalaciones_movil: 'Instalaciones en móviles',
  instalaciones_movil_componentes: 'Componentes instalados en móviles',
  instalaciones_movil_eventos: 'Operaciones de instalación',
  localidades: 'Localidades',
  modelos_equipo: 'Modelos de equipos',
  historial_responsables: 'Responsables de bienes',
  categorias_bien: 'Categorías de bienes',
  modelos_movil: 'Modelos de móviles',
  moviles: 'Móviles',
  movimientos_accesorios: 'Movimientos de accesorios',
  movimientos_equipo: 'Movimientos de equipos',
  movimientos_equipo_documentos: 'Documentos de movimientos',
  movimientos_movil: 'Movimientos de móviles',
  observaciones: 'Observaciones',
  plantillas_instalacion_componentes: 'Plantillas de instalación',
  recibo_accesorios: 'Accesorios en recibos',
  recibo_equipos: 'Equipos en recibos',
  recibos: 'Recibos',
  reparaciones: 'Fichas de reparación',
  reparaciones_recepciones: 'Recepción en reparación',
  reparaciones_repuestos: 'Repuestos de reparaciones',
  talleres: 'Talleres',
  tipos_accesorio: 'Tipos de accesorio',
  tipos_documento: 'Tipos de documento',
  tipos_instalacion: 'Tipos de instalación',
  tipos_movimiento_equipo: 'Tipos de movimiento de equipo',
  tipos_movimiento_movil: 'Tipos de movimiento de móvil',
  tipos_recibo: 'Tipos de recibo',
  transiciones_estado_equipo: 'Transiciones de estado',
  usuarios: 'Usuarios',
};

export const OPERACIONES: { value: Operacion; label: string }[] = [
  { value: 'INSERT', label: 'Alta' },
  { value: 'UPDATE', label: 'Modificación' },
  { value: 'DELETE', label: 'Eliminación' },
  { value: 'INGRESO', label: 'Ingreso al sistema' },
  { value: 'INGRESO_FALLIDO', label: 'Ingreso fallido' },
  { value: 'INGRESO_BLOQUEADO', label: 'Ingreso bloqueado' },
];

const capitalizar = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);

export const nombreTabla = (tabla: string) => TABLAS[tabla] ?? capitalizar(tabla.replace(/_/g, ' '));

const CAMPOS: Record<string, string> = {
  password_hash: 'Contraseña',
  fecha_creacion: 'Fecha de creación',
  fecha_modificacion: 'Fecha de modificación',
  creado_por: 'Creado por',
  modificado_por: 'Modificado por',
  descripcion: 'Descripción',
  numero: 'Número',
  numero_recibo: 'Número de recibo',
  numero_asset: 'Número de Asset',
  fecha_carga: 'Fecha de carga',
  jerarquia: 'Jerarquía',
  ro: 'RO',
};

export const nombreCampo = (campo: string) => CAMPOS[campo] ?? capitalizar(campo.replace(/^id_/, 'N° de ').replace(/_/g, ' '));

/** Qué pasó, en palabras: una modificación que sólo cambia "activo" es una baja o un alta lógica. */
export function accion(r: RegistroAuditoria): { texto: string; badge: string } {
  if (r.operacion === 'UPDATE' && r.despues && 'activo' in r.despues) {
    return r.despues.activo === false ? { texto: 'Baja', badge: 'badge-fueraservicio' } : { texto: 'Reactivación', badge: 'badge-operativo' };
  }
  switch (r.operacion) {
    case 'INSERT': return { texto: 'Alta', badge: 'badge-operativo' };
    case 'UPDATE': return { texto: 'Modificación', badge: 'badge-revision' };
    case 'DELETE': return { texto: 'Eliminación', badge: 'badge-fueraservicio' };
    case 'INGRESO': return { texto: 'Ingreso', badge: 'badge-neutro' };
    case 'INGRESO_FALLIDO': return { texto: 'Ingreso fallido', badge: 'badge-mantenimiento' };
    case 'INGRESO_BLOQUEADO': return { texto: 'Ingreso bloqueado', badge: 'badge-fueraservicio' };
    default: return { texto: r.operacion, badge: 'badge-neutro' };
  }
}

export function valorTexto(valor: unknown): string {
  if (valor === null || valor === undefined || valor === '') return '—';
  if (typeof valor === 'boolean') return valor ? 'Sí' : 'No';
  if (typeof valor === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(valor)) {
    const fecha = new Date(valor);
    if (!Number.isNaN(fecha.getTime())) return fecha.toLocaleString('es-AR');
  }
  if (typeof valor === 'object') return JSON.stringify(valor);
  return String(valor);
}

/** Campos a mostrar en el detalle, en el orden en que llegan. */
export function campos(r: RegistroAuditoria): string[] {
  const claves = new Set<string>([...Object.keys(r.antes ?? {}), ...Object.keys(r.despues ?? {})]);
  return [...claves];
}

/** Resumen corto para la tabla: qué campos cambiaron, o el dato que identifica al registro. */
export function resumen(r: RegistroAuditoria): string {
  if (r.operacion.startsWith('INGRESO')) {
    const legajo = (r.despues as Valores | null)?.legajo;
    return legajo != null ? `Legajo ${String(legajo)}` : '';
  }
  if (r.operacion === 'UPDATE') return campos(r).map(nombreCampo).join(', ');
  const fila = r.despues ?? r.antes ?? {};
  for (const clave of ['nombre', 'descripcion', 'serie', 'apellido', 'dominio', 'titulo', 'modelo']) {
    if (typeof fila[clave] === 'string' && fila[clave]) return String(fila[clave]);
  }
  return '';
}

export const fechaHora = (valor: string) => new Date(valor).toLocaleString('es-AR');

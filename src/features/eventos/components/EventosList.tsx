import { CatalogPage } from '../../../components/common/CatalogPage';
import type { CatalogColumn } from '../../../components/common/CatalogPage';
import { OPERAN } from '../../../permisos';
import { eventosService } from '../services/eventosService';
import { EquiposEventoButton } from './EquiposEventoButton';
import type { IEvento } from '../../../types/evento.types';

// Calendar dates must not be shifted by the browser's timezone.
function calendarDate(value?: string | null): string {
  return value?.slice(0, 10) || '';
}

function displayDate(value?: string | null): string {
  const date = calendarDate(value);
  if (!date) return 'Sin fecha definida';
  const [year, month, day] = date.split('-');
  return day + '/' + month + '/' + year;
}

const COLUMNAS: CatalogColumn<IEvento>[] = [
  { key: 'descripcion', label: 'Descripción', className: 'catalog-celda-principal', sortValue: e => e.descripcion, render: e => e.descripcion },
  { key: 'desde', label: 'Inicio', sortValue: e => calendarDate(e.desde), render: e => displayDate(e.desde) },
  { key: 'hasta', label: 'Finalización', sortValue: e => calendarDate(e.hasta) || null, render: e => e.hasta ? displayDate(e.hasta) : <span className="catalog-celda-vacia">Sin definir</span> },
];

export function EventosList() {
  return <CatalogPage<IEvento>
    title="Eventos" singular="evento"
    removalMode="deactivate"
    avisoNoModificable="Los eventos los usan todos los centros de despacho. Cada uno lo modifica el centro que lo cargó o quien ve todos."
    permisos={{ agregar: OPERAN, editar: OPERAN }}
    columns={COLUMNAS}
    fields={[
      { name: 'descripcion', label: 'Descripción', required: true, maxLength: 255 },
      { name: 'desde', label: 'Fecha de inicio', type: 'date', required: true },
      { name: 'hasta', label: 'Fecha de finalización (opcional)', type: 'date' },
    ]}
    extraActions={item => <EquiposEventoButton idEvento={item.idEvento} nombre={item.descripcion} />}
    list={eventosService.list} remove={eventosService.deactivate}
    id={item => item.idEvento} label={item => item.descripcion}
    values={item => ({ descripcion: item?.descripcion || '', desde: calendarDate(item?.desde), hasta: calendarDate(item?.hasta) })}
    details={item => <><p>Inicio: {displayDate(item.desde)}</p><p>Finalización: {item.hasta ? displayDate(item.hasta) : 'Sin fecha de finalización'}</p>{item.centro && <p>Lo cargó: {item.centro}</p>}</>}
    save={async (values, target, activo) => {
      const desde = new Date(values.desde);
      const hasta = values.hasta ? new Date(values.hasta) : null;
      if (Number.isNaN(desde.getTime()) || (hasta && Number.isNaN(hasta.getTime()))) {
        throw new Error('Ingresá fechas válidas.');
      }
      if (hasta && hasta < desde) throw new Error('La fecha de finalización debe ser mayor o igual a la fecha de inicio.');
      if (target?.hasta && !hasta) throw new Error('La API no permite quitar una fecha de finalización ya guardada. Podés modificarla.');
      const data = { descripcion: values.descripcion, desde: values.desde + 'T00:00:00', hasta: values.hasta ? values.hasta + 'T00:00:00' : null };
      if (target) await eventosService.update(target.idEvento, { ...data, idEvento: target.idEvento, activo });
      else await eventosService.create(data);
    }}
  />;
}

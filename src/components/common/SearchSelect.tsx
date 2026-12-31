import React, { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { parseApiError } from '../../services/errorHandler';
import './SearchSelect.css';

export interface SearchSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

interface SearchSelectProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  /** Con `buscar`, sólo hace falta la elegida, para mostrar su nombre. */
  options: SearchSelectOption[];
  /** Para listas que no conviene bajar enteras: devuelve las que tienen el texto. No debe cambiar entre renders. */
  buscar?: (texto: string) => Promise<SearchSelectOption[]>;
  /** Texto cuando no hay nada elegido. */
  placeholder?: string;
  /** Si se indica, agrega al principio una opción con valor "" (por ejemplo "Todas"). */
  emptyLabel?: string;
  required?: boolean;
  disabled?: boolean;
  /** Ordena alfabéticamente. Por defecto, sí. */
  sort?: boolean;
  'aria-label'?: string;
}

/** Quita tildes y mayúsculas para que "policia" encuentre "POLICÍA". */
const normalizar = (texto: string) => texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('es');

const coincide = (label: string, terminos: string[]) => {
  const texto = normalizar(label);
  return terminos.every(t => texto.includes(t));
};

/**
 * Desplegable con buscador: se escribe para filtrar y se elige con el mouse o con las flechas y Enter.
 * Pensado para listas largas (dependencias, modelos, efectivos).
 */
export const SearchSelect: React.FC<SearchSelectProps> = ({
  id, value, onChange, options, buscar, placeholder = 'Seleccionar…', emptyLabel, required, disabled, sort = true, ...rest
}) => {
  const autoId = useId();
  const inputId = id ?? `ss-${autoId}`;
  const listId = `${inputId}-lista`;
  const wrapper = useRef<HTMLDivElement>(null);
  const lista = useRef<HTMLUListElement>(null);
  const [abierto, setAbierto] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const [activo, setActivo] = useState(0);

  const [encontradas, setEncontradas] = useState<{ texto: string; opciones: SearchSelectOption[]; error?: string } | null>(null);
  const [elegida, setElegida] = useState<SearchSelectOption | null>(null);
  useEffect(() => {
    if (!buscar || !abierto) return;
    let vigente = true;
    const espera = setTimeout(() => {
      buscar(busqueda.trim()).then(opciones => { if (vigente) setEncontradas({ texto: busqueda, opciones }); })
        .catch(err => { if (vigente) setEncontradas({ texto: busqueda, opciones: [], error: parseApiError(err).message }); });
    }, busqueda ? 250 : 0);
    return () => { vigente = false; clearTimeout(espera); };
  }, [buscar, abierto, busqueda]);
  // Mientras se busca no se ofrece lo anterior: Enter elegiría a otra persona.
  const buscando = !!buscar && encontradas?.texto !== busqueda;

  const ordenadas = useMemo(() => {
    if (buscar) {
      const base = buscando ? [] : encontradas!.opciones;
      return emptyLabel !== undefined && !busqueda.trim() ? [{ value: '', label: emptyLabel }, ...base] : base;
    }
    const base = sort ? [...options].sort((a, b) => a.label.localeCompare(b.label, 'es', { sensitivity: 'base', numeric: true })) : options;
    return emptyLabel !== undefined ? [{ value: '', label: emptyLabel }, ...base] : base;
  }, [options, sort, emptyLabel, buscar, buscando, encontradas, busqueda]);

  const seleccionada = buscar && value ? (elegida?.value === value ? elegida : options.find(o => o.value === value))
    : buscar && emptyLabel !== undefined ? { value: '', label: emptyLabel }
    : ordenadas.find(o => o.value === value && (o.value !== '' || emptyLabel !== undefined));

  const filtradas = useMemo(() => {
    if (buscar) return ordenadas;
    const terminos = normalizar(busqueda).split(/\s+/).filter(Boolean);
    return terminos.length ? ordenadas.filter(o => coincide(o.label, terminos)) : ordenadas;
  }, [ordenadas, busqueda, buscar]);

  useEffect(() => {
    if (!abierto) return;
    const cerrarAfuera = (e: MouseEvent) => {
      if (!wrapper.current?.contains(e.target as Node)) { setAbierto(false); setBusqueda(''); }
    };
    document.addEventListener('mousedown', cerrarAfuera);
    return () => document.removeEventListener('mousedown', cerrarAfuera);
  }, [abierto]);

  // La lista se posiciona respecto de la pantalla para que no la recorte un formulario con scroll.
  useLayoutEffect(() => {
    if (!abierto) return;
    const ubicar = () => {
      const r = wrapper.current?.getBoundingClientRect();
      const ul = lista.current;
      if (!r || !ul) return;
      const abajo = window.innerHeight - r.bottom - 8;
      const arriba = r.top - 8;
      const haciaArriba = abajo < 200 && arriba > abajo;
      ul.style.left = `${r.left}px`;
      ul.style.width = `${r.width}px`;
      ul.style.maxHeight = `${Math.max(120, Math.min(280, haciaArriba ? arriba : abajo))}px`;
      ul.style.top = haciaArriba ? '' : `${r.bottom + 4}px`;
      ul.style.bottom = haciaArriba ? `${window.innerHeight - r.top + 4}px` : '';
    };
    ubicar();
    window.addEventListener('resize', ubicar);
    window.addEventListener('scroll', ubicar, true);
    return () => { window.removeEventListener('resize', ubicar); window.removeEventListener('scroll', ubicar, true); };
  }, [abierto]);

  useEffect(() => {
    lista.current?.querySelector<HTMLElement>(`[data-indice="${activo}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [activo, abierto]);

  const abrir = () => {
    if (disabled) return;
    setBusqueda('');
    const actual = ordenadas.findIndex(o => o.value === value);
    setActivo(actual >= 0 ? actual : 0);
    setAbierto(true);
  };

  const cerrar = () => { setAbierto(false); setBusqueda(''); };

  const elegir = (opcion?: SearchSelectOption) => {
    if (!opcion || opcion.disabled) return;
    setElegida(opcion);
    onChange(opcion.value);
    cerrar();
  };

  const mover = (delta: number) => {
    if (!filtradas.length) return;
    let i = activo;
    for (let paso = 0; paso < filtradas.length; paso++) {
      i = (i + delta + filtradas.length) % filtradas.length;
      if (!filtradas[i].disabled) break;
    }
    setActivo(i);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (abierto) mover(1); else abrir(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (abierto) mover(-1); else abrir(); }
    else if (e.key === 'Enter') { if (abierto) { e.preventDefault(); elegir(filtradas[activo]); } }
    else if (e.key === 'Escape') { if (abierto) { e.preventDefault(); e.stopPropagation(); cerrar(); } }
    else if (e.key === 'Tab') cerrar();
  };

  return (
    <div className={`ss ${abierto ? 'ss-abierto' : ''} ${disabled ? 'ss-deshabilitado' : ''}`} ref={wrapper}>
      <input
        id={inputId}
        className="form-select ss-input"
        role="combobox"
        aria-expanded={abierto}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={abierto && filtradas[activo] ? `${listId}-${activo}` : undefined}
        aria-label={rest['aria-label']}
        autoComplete="off"
        disabled={disabled}
        placeholder={abierto ? 'Escribí para buscar…' : placeholder}
        value={abierto ? busqueda : (seleccionada?.label ?? '')}
        onFocus={abrir}
        onClick={() => { if (!abierto) abrir(); }}
        onChange={e => { setBusqueda(e.target.value); setActivo(0); if (!abierto) setAbierto(true); }}
        onKeyDown={onKeyDown}
      />
      {/* Campo oculto para que el formulario respete "required" con el aviso nativo del navegador. */}
      {required && <input className="ss-validacion" tabIndex={-1} aria-hidden="true" required value={value} onChange={() => undefined}
        onInvalid={e => (e.target as HTMLInputElement).setCustomValidity(value ? '' : 'Elegí una opción de la lista.')}
        onFocus={() => document.getElementById(inputId)?.focus()} />}
      {abierto && <ul className="ss-lista" id={listId} role="listbox" ref={lista}>
        {buscando ? <li className="ss-vacio">Buscando…</li> : encontradas?.error ? <li className="ss-vacio">{encontradas.error}</li>
          : filtradas.length === 0 && <li className="ss-vacio">Sin resultados{busqueda && ` para “${busqueda}”`}</li>}
        {filtradas.map((o, i) => (
          <li
            key={o.value || '__vacio'}
            id={`${listId}-${i}`}
            data-indice={i}
            role="option"
            aria-selected={o.value === value}
            aria-disabled={o.disabled || undefined}
            className={`ss-opcion ${i === activo ? 'ss-activa' : ''} ${o.value === value ? 'ss-elegida' : ''} ${o.disabled ? 'ss-opcion-deshabilitada' : ''}`}
            onMouseDown={e => e.preventDefault()}
            onMouseEnter={() => setActivo(i)}
            // preventDefault: si el desplegable está dentro de un <label>, el navegador reenvía
            // el clic al campo y lo vuelve a abrir apenas se eligió la opción.
            onClick={e => { e.preventDefault(); elegir(o); }}
          >
            {o.label}
          </li>
        ))}
      </ul>}
    </div>
  );
};

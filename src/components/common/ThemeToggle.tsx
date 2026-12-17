import { useState } from 'react';

type Tema = 'light' | 'dark';
const CLAVE = 'tema';

/** Tema actual: el que eligió el usuario o, si nunca eligió, el del sistema operativo. index.html lo aplica antes de pintar. */
function temaActual(): Tema {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

/** Botón del encabezado para pasar entre modo día y modo noche. La elección queda guardada en este navegador. */
export function ThemeToggle({ className }: { className?: string }) {
  const [tema, setTema] = useState<Tema>(temaActual);
  const noche = tema === 'dark';

  function cambiar() {
    const nuevo: Tema = noche ? 'light' : 'dark';
    document.documentElement.dataset.theme = nuevo;
    localStorage.setItem(CLAVE, nuevo);
    setTema(nuevo);
  }

  return <button type="button" className={className} onClick={cambiar} aria-pressed={noche}
    title={noche ? 'Pasar a modo día' : 'Pasar a modo noche'} aria-label={noche ? 'Pasar a modo día' : 'Pasar a modo noche'}>
    <span aria-hidden="true">{noche ? '☀' : '☾'}</span><span className="tema-texto" aria-hidden="true"> {noche ? 'Modo día' : 'Modo noche'}</span>
  </button>;
}

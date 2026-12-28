interface Props { dependencia: string; centro: string; confirmado: boolean; onChange: (confirmado: boolean) => void; disabled?: boolean }

/** Se muestra al entregar a una dependencia que administra otro centro de despacho. */
export function AvisoOtroCentro({ dependencia, centro, confirmado, onChange, disabled }: Props) {
  return <div className="alert" role="alert">
    <p>{dependencia} depende de <strong>{centro}</strong>, que es otro centro de despacho. Lo habitual es entregarle por medio de su centro.</p>
    <label><input type="checkbox" checked={confirmado} disabled={disabled} onChange={e => onChange(e.target.checked)} /> Entregar igual</label>
  </div>;
}

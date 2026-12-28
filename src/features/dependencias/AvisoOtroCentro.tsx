interface Props { dependencia: string; centro: string; confirmado: boolean; onChange: (confirmado: boolean) => void; disabled?: boolean }

/** Se muestra al entregar a una dependencia que administra otro centro de despacho. */
export function AvisoOtroCentro({ dependencia, centro, confirmado, onChange, disabled }: Props) {
  return <div className="alert alert-warning" style={{ display: 'block' }} role="alert">
    <p style={{ margin: '0 0 0.5rem' }}>{dependencia} depende de <strong>{centro}</strong>, que es otro centro de despacho. Lo habitual es entregarle por medio de su centro.</p>
    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><input type="checkbox" checked={confirmado} disabled={disabled} onChange={e => onChange(e.target.checked)} /> Entregar igual</label>
  </div>;
}

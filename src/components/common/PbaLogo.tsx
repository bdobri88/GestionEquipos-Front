import React from 'react';

interface PbaLogoProps {
  variant?: 'white' | 'teal';
  subtitle?: string;
  /** Versión para la barra superior: escudo más chico y textos en un solo renglón. */
  compact?: boolean;
}

export const PbaLogo: React.FC<PbaLogoProps> = ({ variant = 'white', subtitle = 'GESTIÓN DE EQUIPOS', compact = false }) => {
  const isWhite = variant === 'white';
  const primaryColor = isWhite ? '#ffffff' : '#007485';
  const secondaryColor = isWhite ? 'rgba(255, 255, 255, 0.85)' : '#475569';
  const accentColor = isWhite ? '#7dd3fc' : '#00a5bc';

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', userSelect: 'none' }}>
      {/* Escudo de la Superintendencia de Comunicaciones */}
      <img
        src="/logo-escudo.jpeg"
        alt="Escudo Superintendencia de Comunicaciones - Policía de la Provincia de Buenos Aires"
        style={{
          width: compact ? '40px' : '46px',
          height: compact ? '40px' : '46px',
          borderRadius: '50%',
          objectFit: 'cover',
          border: isWhite ? '2px solid rgba(255,255,255,0.3)' : '2px solid #007485',
          boxShadow: isWhite
            ? '0 2px 8px rgba(0,0,0,0.3)'
            : '0 2px 6px rgba(0,0,0,0.15)',
        }}
      />

      <div className="pba-logo-texto" style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.1, whiteSpace: compact ? 'nowrap' : undefined }}>
        <span className="pba-logo-ministerio"
          style={{
            fontSize: '0.68rem',
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            color: secondaryColor,
            fontWeight: 700,
          }}
        >
          Ministerio de Seguridad
        </span>
        <span className="pba-logo-gobierno"
          style={{
            fontSize: compact ? '0.82rem' : '0.92rem',
            letterSpacing: '0.03em',
            textTransform: 'uppercase',
            color: primaryColor,
            fontWeight: 800,
          }}
        >
          Gobierno de la Provincia de Buenos Aires
        </span>
        {subtitle && (
          <span
            style={{
              fontSize: '0.72rem',
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              color: accentColor,
              fontWeight: 700,
              marginTop: '0.15rem',
            }}
          >
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
};

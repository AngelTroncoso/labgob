import React from 'react';

interface LabGobLogoProps {
  variant?: 'compact' | 'institutional';
  className?: string;
}

export const LabGobLogo: React.FC<LabGobLogoProps> = ({
  variant = 'institutional',
  className = '',
}) => {
  if (variant === 'compact') {
    return (
      <span className={`inline-flex items-center gap-2.5 ${className}`}>
        <svg
          width="32"
          height="24"
          viewBox="0 0 32 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className="shrink-0"
        >
          <rect x="0" y="0" width="14" height="6" fill="#0033A0" />
          <rect x="14" y="0" width="18" height="6" fill="#D52B1E" />
          <rect x="0" y="8" width="6" height="16" fill="#0033A0" />
          <rect x="8" y="8" width="10" height="8" fill="#0F69B4" />
          <rect x="8" y="18" width="24" height="6" fill="#0F172A" />
        </svg>
        <span className="font-display font-bold text-sm tracking-tight text-slate-900 whitespace-nowrap">
          LabGob Chile
        </span>
      </span>
    );
  }

  return (
    <div className={`inline-flex items-center gap-3.5 ${className}`}>
      <svg
        width="54"
        height="40"
        viewBox="0 0 54 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Emblema Laboratorio de Gobierno Estado de Chile"
        className="shrink-0"
      >
        {/* Franja institucional Gobierno de Chile */}
        <rect x="0" y="0" width="24" height="8" fill="#0033A0" />
        <rect x="24" y="0" width="30" height="8" fill="#D52B1E" />
        {/* Bloque arquitectónico Laboratorio */}
        <rect x="0" y="12" width="10" height="28" fill="#0033A0" />
        <rect x="14" y="12" width="16" height="12" fill="#0F69B4" />
        <rect x="34" y="12" width="20" height="12" fill="#E2E8F0" />
        <rect x="14" y="28" width="40" height="12" fill="#0F172A" />
      </svg>
      <div className="leading-tight">
        <div className="font-display font-bold text-sm sm:text-base tracking-tight text-slate-900">
          Laboratorio de Gobierno
        </div>
        <div className="text-xs font-medium text-slate-600">
          Estado de Chile · Innovación Pública e IA
        </div>
      </div>
    </div>
  );
};

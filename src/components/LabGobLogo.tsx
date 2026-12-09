import React from 'react';

interface LabGobLogoProps {
  variant?: 'compact' | 'institutional';
  className?: string;
}

const LABGOB_LOGO_SRC = '/assets/aistudio/OIP_0ed73dae.jpg';

export const LabGobLogo: React.FC<LabGobLogoProps> = ({
  variant = 'institutional',
  className = '',
}) => {
  if (variant === 'compact') {
    return (
      <span className={`inline-flex items-center ${className}`}>
        <img
          src={LABGOB_LOGO_SRC}
          alt="Laboratorio de Gobierno · Estado de Chile"
          className="h-11 w-auto object-contain mix-blend-multiply shrink-0"
        />
      </span>
    );
  }

  return (
    <div className={`inline-flex items-center gap-3 ${className}`}>
      <img
        src={LABGOB_LOGO_SRC}
        alt="Laboratorio de Gobierno · Estado de Chile"
        className="h-12 sm:h-14 w-auto object-contain mix-blend-multiply shrink-0"
      />
      <div className="hidden sm:block text-xs font-medium text-slate-600 leading-tight border-l border-slate-200 pl-3">
        <div>Estado de Chile</div>
        <div>Innovación Pública e IA</div>
      </div>
    </div>
  );
};

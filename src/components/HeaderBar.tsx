import React from 'react';
import { LabGobLogo } from './LabGobLogo';

export type ActiveTab = 'workspace' | 'recommendations' | 'guide' | 'compliance';

interface HeaderBarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenMobileRag: () => void;
  onGenerateRecommendations: () => void;
  answeredCount: number;
  totalQuestions: number;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  activeTab,
  onSelectTab,
  onOpenMobileRag,
  onGenerateRecommendations,
  answeredCount,
  totalQuestions,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200 no-print">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('workspace')}
          className="text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F4C81] rounded whitespace-nowrap shrink-0 cursor-pointer"
        >
          <LabGobLogo variant="compact" />
        </button>

        {/* Zone 2: 4 concise single-line navigation links */}
        <nav
          aria-label="Navegación principal"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          <button
            type="button"
            onClick={() => onSelectTab('workspace')}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'workspace'
                ? 'border-[#0F4C81] text-[#0F4C81] font-semibold'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Ruta 10 Pasos
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('recommendations')}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'recommendations'
                ? 'border-[#0F4C81] text-[#0F4C81] font-semibold'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            7 Recomendaciones
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('guide')}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'guide'
                ? 'border-[#0F4C81] text-[#0F4C81] font-semibold'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Guía CEPAL
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('compliance')}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'compliance'
                ? 'border-[#0F4C81] text-[#0F4C81] font-semibold'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Calidad Web
          </button>
          <button
            type="button"
            onClick={onOpenMobileRag}
            className="xl:hidden py-1 border-b-2 border-transparent text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Asistente RAG
          </button>
        </nav>

        {/* Zone 3: 1 primary CTA */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onGenerateRecommendations}
            className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#0F4C81] hover:bg-[#0A3A63] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F4C81]"
            title={`Progreso actual: ${answeredCount} de ${totalQuestions} respuestas`}
          >
            Finalizar y Recomendar
          </button>
        </div>
      </div>

      {/* Mobile navigation strip */}
      <nav
        aria-label="Navegación móvil"
        className="md:hidden border-t border-slate-100 px-3 py-2 flex items-center justify-between gap-2 overflow-x-auto text-[11px] sm:text-xs font-medium"
      >
        <button
          type="button"
          onClick={() => onSelectTab('workspace')}
          className={`py-1 border-b-2 whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'workspace'
              ? 'border-[#0F4C81] text-[#0F4C81] font-semibold'
              : 'border-transparent text-slate-600'
          }`}
        >
          Ruta 10 Pasos
        </button>
        <button
          type="button"
          onClick={() => onSelectTab('recommendations')}
          className={`py-1 border-b-2 whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'recommendations'
              ? 'border-[#0F4C81] text-[#0F4C81] font-semibold'
              : 'border-transparent text-slate-600'
          }`}
        >
          7 Recomendaciones
        </button>
        <button
          type="button"
          onClick={() => onSelectTab('guide')}
          className={`py-1 border-b-2 whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'guide'
              ? 'border-[#0F4C81] text-[#0F4C81] font-semibold'
              : 'border-transparent text-slate-600'
          }`}
        >
          Guía CEPAL
        </button>
        <button
          type="button"
          onClick={() => onSelectTab('compliance')}
          className={`py-1 border-b-2 whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'compliance'
              ? 'border-[#0F4C81] text-[#0F4C81] font-semibold'
              : 'border-transparent text-slate-600'
          }`}
        >
          Calidad Web
        </button>
      </nav>
    </header>
  );
};

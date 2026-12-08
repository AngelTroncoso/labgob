import React from 'react';
import { Check, Search } from 'lucide-react';
import {
  GUIDE_PHASES,
  type AnswersMap,
  type GuideStep,
  type PhaseId,
} from '../data/guideData';
import {
  computeProgressMetrics,
  groupStepsByPhase,
  type StepCompletionFilter,
} from '../utils/rag';

interface StepSidebarProps {
  allSteps: GuideStep[];
  filteredSteps: GuideStep[];
  activeStepNumber: number;
  onSelectStep: (stepNumber: number) => void;
  phaseFilter: PhaseId | 'all';
  onChangePhaseFilter: (phase: PhaseId | 'all') => void;
  completionFilter: StepCompletionFilter;
  onChangeCompletionFilter: (filter: StepCompletionFilter) => void;
  searchQuery: string;
  onChangeSearchQuery: (query: string) => void;
  answers: AnswersMap;
}

export const StepSidebar: React.FC<StepSidebarProps> = ({
  allSteps,
  filteredSteps,
  activeStepNumber,
  onSelectStep,
  phaseFilter,
  onChangePhaseFilter,
  completionFilter,
  onChangeCompletionFilter,
  searchQuery,
  onChangeSearchQuery,
  answers,
}) => {
  const metrics = computeProgressMetrics(allSteps, answers);
  const grouped = groupStepsByPhase(filteredSteps, GUIDE_PHASES);

  return (
    <aside
      aria-label="Filtro y navegación de los 10 pasos"
      className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col gap-4 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto"
    >
      <div>
        <div className="flex items-baseline justify-between gap-2 mb-1.5">
          <h2 className="font-display text-sm font-semibold text-slate-900">
            Ruta de 10 pasos
          </h2>
          <span className="font-mono text-xs tabular-nums text-slate-600">
            {metrics.answeredCount}/{metrics.totalQuestions} resp.
          </span>
        </div>
        <div
          className="w-full h-1.5 bg-slate-100 rounded-sm overflow-hidden"
          role="progressbar"
          aria-valuenow={metrics.completionPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Progreso total de la matriz"
        >
          <div
            className="h-full bg-[#0F4C81] transition-all duration-200"
            style={{ width: `${metrics.completionPercent}%` }}
          />
        </div>
      </div>

      {/* Search */}
      <div>
        <label htmlFor="step-search" className="sr-only">
          Buscar paso o criterio
        </label>
        <div className="relative">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="step-search"
            type="search"
            value={searchQuery}
            onChange={(e) => onChangeSearchQuery(e.target.value)}
            placeholder="Filtrar paso o concepto..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#0F4C81]"
          />
        </div>
      </div>

      {/* Phase Segmented Filter */}
      <div>
        <div className="text-xs font-medium text-slate-500 mb-1.5">
          Filtrar por fase (3 grupos)
        </div>
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => onChangePhaseFilter('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md border flex items-center justify-between transition-colors cursor-pointer whitespace-nowrap ${
              phaseFilter === 'all'
                ? 'bg-[#0F4C81] text-white border-[#0F4C81]'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <span>Todas las fases</span>
            <span className="font-mono tabular-nums opacity-85">10 pasos</span>
          </button>
          {GUIDE_PHASES.map((phase) => {
            const isSelected = phaseFilter === phase.id;
            return (
              <button
                key={phase.id}
                type="button"
                onClick={() => onChangePhaseFilter(phase.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md border flex items-center justify-between transition-colors cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? 'bg-[#0F4C81] text-white border-[#0F4C81]'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <span>
                  {phase.code}: {phase.title}
                </span>
                <span className="font-mono tabular-nums opacity-85">
                  {phase.stepNumbers.length} {phase.stepNumbers.length === 1 ? 'paso' : 'pasos'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Status Filter */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
        {(
          [
            { id: 'all', label: 'Todos' },
            { id: 'pending', label: 'Pendientes' },
            { id: 'completed', label: 'Completos' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onChangeCompletionFilter(item.id)}
            className={`flex-1 py-1.5 px-2 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
              completionFilter === item.id
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Grouped Steps */}
      <div className="flex flex-col gap-4 border-t border-slate-100 pt-3">
        {grouped.length === 0 ? (
          <div className="py-6 text-center text-xs text-slate-500">
            No hay pasos que coincidan con el filtro aplicado.
          </div>
        ) : (
          grouped.map(({ phase, steps }) => {
            const phaseStats = metrics.byPhase[phase.id];
            return (
              <div key={phase.id} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2 px-1">
                  <div className="text-xs font-semibold text-slate-800">
                    {phase.code} · {phase.title}
                  </div>
                  <div className="font-mono text-[11px] tabular-nums text-slate-500">
                    {phase.trlRange} · {phaseStats.answered}/{phaseStats.total}
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  {steps.map((step) => {
                    const stats = metrics.byStep[step.number];
                    const isActive = step.number === activeStepNumber;
                    const isDone = stats.answered >= stats.total && stats.total > 0;
                    return (
                      <button
                        key={step.id}
                        type="button"
                        onClick={() => onSelectStep(step.number)}
                        aria-current={isActive ? 'step' : undefined}
                        className={`w-full text-left px-3 py-2.5 rounded-md border transition-colors cursor-pointer flex items-start justify-between gap-2 ${
                          isActive
                            ? 'bg-[#0F4C81]/6 border-[#0F4C81] text-slate-900'
                            : 'bg-white border-slate-200/80 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span
                              className={`font-mono text-xs font-semibold tabular-nums ${
                                isActive ? 'text-[#0F4C81]' : 'text-slate-500'
                              }`}
                            >
                              {String(step.number).padStart(2, '0')}
                            </span>
                            <span className="text-xs sm:text-[13px] font-medium leading-snug line-clamp-2">
                              {step.shortTitle}
                            </span>
                          </div>
                        </div>
                        <div className="shrink-0 flex items-center gap-1.5 pt-0.5">
                          <span className="font-mono text-[11px] tabular-nums text-slate-500">
                            {stats.answered}/{stats.total}
                          </span>
                          {isDone && (
                            <Check
                              className="w-3.5 h-3.5 text-emerald-700"
                              aria-label="Completado"
                            />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
};

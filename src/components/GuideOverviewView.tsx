import React from 'react';
import { ArrowRight } from 'lucide-react';
import { GUIDE_PHASES, GUIDE_STEPS } from '../data/guideData';

interface GuideOverviewViewProps {
  onSelectStep: (stepNumber: number) => void;
}

const EXPLORATION_CHECKLIST = [
  'Problema y valor público definidos.',
  'Patrocinio directivo y roles claros.',
  'Métrica primaria de éxito y criterios Go/NoGo acordados.',
  'Inventario de datos con base legal/legitimidad y calidad mínima viable.',
  'Principios y límites de uso (privacidad, equidad, seguridad, propósito).',
  'Mapa de riesgos y mitigaciones iniciales.',
  'Plan de experimentación (hipótesis, alcance, recursos).',
  'Equipo multidisciplinario conformado y calendario de trabajo.',
];

export const GuideOverviewView: React.FC<GuideOverviewViewProps> = ({
  onSelectStep,
}) => {
  return (
    <div className="max-w-5xl mx-auto flex flex-col gap-6">
      <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8">
        <div className="text-xs font-medium text-slate-500 mb-2">
          CEPAL · Laboratorio de Transformación Digital · Cooperación Alemana (GIZ) · 2026
        </div>
        <h1 className="font-display text-2xl font-bold text-slate-900 mb-2.5 [text-wrap:balance]">
          Guía de implementación de proyectos de inteligencia artificial en el sector público
        </h1>
        <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed max-w-3xl">
          Esta ruta práctica traduce principios éticos y marcos internacionales (NIST AI RMF, OECD, UNESCO, ISO/IEC 22989) en 3 fases alineadas con Niveles de Madurez Tecnológica (TRL 1–9) y 10 pasos operativos orientados al valor público.
        </p>
      </div>

      {/* 3 Phases & 10 Steps */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {GUIDE_PHASES.map((phase) => {
          const steps = GUIDE_STEPS.filter((s) => s.phaseId === phase.id);
          return (
            <div
              key={phase.id}
              className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                  <span className="font-semibold text-[#0F4C81]">
                    {phase.code}
                  </span>
                  <span className="font-mono tabular-nums">{phase.trlRange}</span>
                </div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  {phase.title}
                </h2>
                <p className="text-xs font-medium text-slate-500 mb-2">
                  {phase.subtitle}
                </p>
                <p className="text-xs text-slate-600 leading-relaxed mb-4">
                  {phase.description}
                </p>

                <div className="divide-y divide-slate-100 border-t border-slate-100">
                  {steps.map((step) => (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => onSelectStep(step.number)}
                      className="w-full py-2.5 flex items-center justify-between gap-2 text-left hover:text-[#0F4C81] transition-colors cursor-pointer group"
                    >
                      <span className="text-xs font-medium text-slate-800 group-hover:text-[#0F4C81]">
                        <span className="font-mono tabular-nums text-slate-500 mr-1.5">
                          {String(step.number).padStart(2, '0')}.
                        </span>
                        {step.shortTitle}
                      </span>
                      <ArrowRight
                        className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#0F4C81] shrink-0"
                        aria-hidden="true"
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Checklist rápido Exploración (Pág. 7) */}
      <div className="bg-white border border-slate-200 rounded-lg p-6">
        <h2 className="font-display text-base font-semibold text-slate-900 mb-1">
          Lista de chequeo rápido de Exploración (Puerta a Fase II)
        </h2>
        <p className="text-xs text-slate-600 mb-4">
          Antes de escalar un prototipo o iniciar desarrollo técnico intensivo, la guía recomienda verificar estas ocho condiciones mínimas (Pág. 7):
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {EXPLORATION_CHECKLIST.map((item, idx) => (
            <div
              key={item}
              className="text-xs sm:text-sm text-slate-700 bg-slate-50 border border-slate-200/80 rounded-md px-3.5 py-2.5 flex items-start gap-2.5"
            >
              <span className="font-mono text-xs font-semibold text-[#0F4C81] tabular-nums">
                0{idx + 1}
              </span>
              <span>{item}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

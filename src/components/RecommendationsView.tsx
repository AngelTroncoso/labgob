import React, { useState } from 'react';
import {
  Copy,
  Check,
  Printer,
  Sparkles,
  ArrowLeft,
} from 'lucide-react';
import {
  GUIDE_PHASES,
  GUIDE_STEPS,
  type AnswersMap,
  type FinalRecommendation,
} from '../data/guideData';
import { computeProgressMetrics } from '../utils/rag';
import { LabGobLogo } from './LabGobLogo';

interface RecommendationsViewProps {
  answers: AnswersMap;
  recommendations: FinalRecommendation[] | null;
  isLoading: boolean;
  error: string | null;
  onGenerate: () => void;
  onBackToMatrix: (stepNumber?: number) => void;
}

export const RecommendationsView: React.FC<RecommendationsViewProps> = ({
  answers,
  recommendations,
  isLoading,
  error,
  onGenerate,
  onBackToMatrix,
}) => {
  const [copied, setCopied] = useState(false);
  const metrics = computeProgressMetrics(GUIDE_STEPS, answers);

  const unansweredSteps = GUIDE_STEPS.filter(
    (s) => (metrics.byStep[s.number]?.answered ?? 0) === 0
  );

  function handleCopyReport() {
    if (!recommendations) return;
    const lines = [
      'LABORATORIO DE GOBIERNO — ESTADO DE CHILE',
      'Informe de Implementación IA Sector Público (Guía CEPAL / GIZ)',
      `Avance total: ${metrics.answeredCount}/${metrics.totalQuestions} respuestas (${metrics.completionPercent}%)`,
      '',
      '7 RECOMENDACIONES ESTRATÉGICAS Y OPERATIVAS',
      ...recommendations.map(
        (r) =>
          `\n${r.number}. ${r.title} [${r.priority} · ${r.category}]\nFundamento: ${r.rationale}\nAcción inmediata: ${r.actionStep}\nReferencia: ${r.guideReference}`
      ),
    ];
    void navigator.clipboard.writeText(lines.join('\n')).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  }

  return (
    <div className="max-w-5xl mx-auto flex flex-col gap-6">
      {/* Header summary card */}
      <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
          <LabGobLogo variant="institutional" />
          <div className="flex flex-wrap items-center gap-2 no-print">
            <button
              type="button"
              onClick={() => onBackToMatrix()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Volver a matrices</span>
            </button>
            {recommendations && (
              <>
                <button
                  type="button"
                  onClick={handleCopyReport}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md cursor-pointer"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{copied ? 'Copiado' : 'Copiar resumen'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Imprimir / PDF</span>
                </button>
              </>
            )}
          </div>
        </div>

        <div className="pt-6">
          <h1 className="font-display text-2xl font-bold text-slate-900 mb-2">
            7 Recomendaciones para la Implementación del Proyecto IA
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed max-w-3xl">
            Síntesis técnica, ética y de gobernanza generada a partir de las respuestas registradas en los 10 pasos y contrastada con la Guía de Implementación de Proyectos de IA en el Sector Público (CEPAL).
          </p>

          {/* 3-phase coverage strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
            {GUIDE_PHASES.map((phase) => {
              const pStats = metrics.byPhase[phase.id];
              return (
                <div
                  key={phase.id}
                  className="border border-slate-200 rounded-md p-4 bg-slate-50/50"
                >
                  <div className="text-xs text-slate-500 font-medium">
                    {phase.code} · {phase.trlRange}
                  </div>
                  <div className="font-display text-sm font-semibold text-slate-900 mt-0.5">
                    {phase.title}
                  </div>
                  <div className="mt-2 flex items-baseline justify-between font-mono text-xs tabular-nums text-slate-700">
                    <span>
                      {pStats.answered}/{pStats.total} preguntas
                    </span>
                    <span className="font-semibold text-[#0F4C81]">
                      {pStats.percent}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {unansweredSteps.length > 0 && (
            <div className="mt-4 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-md px-4 py-3 flex flex-wrap items-center justify-between gap-2">
              <span>
                Pasos aún sin respuestas:{' '}
                {unansweredSteps
                  .map((s) => `Paso ${s.number} (${s.shortTitle})`)
                  .join(', ')}
                .
              </span>
              <button
                type="button"
                onClick={() => onBackToMatrix(unansweredSteps[0].number)}
                className="font-semibold underline cursor-pointer no-print"
              >
                Ir al Paso {unansweredSteps[0].number}
              </button>
            </div>
          )}

          <div className="mt-6 flex items-center gap-3 no-print">
            <button
              type="button"
              onClick={onGenerate}
              disabled={isLoading || metrics.answeredCount === 0}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0F4C81] hover:bg-[#0A3A63] disabled:bg-slate-300 rounded-md transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>
                {isLoading
                  ? 'Analizando matriz y redactando 7 recomendaciones...'
                  : recommendations
                  ? 'Regenerar 7 recomendaciones'
                  : 'Generar 7 recomendaciones'}
              </span>
            </button>
            {metrics.answeredCount === 0 && (
              <span className="text-xs text-slate-500">
                Responde al menos una pregunta de la matriz para habilitar el análisis.
              </span>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 text-red-800 rounded-md px-4 py-3 text-sm"
        >
          {error}
        </div>
      )}

      {/* Loading skeleton */}
      {isLoading && (
        <div className="space-y-3" aria-busy="true">
          {[1, 2, 3, 4, 5, 6, 7].map((n) => (
            <div
              key={n}
              className="bg-white border border-slate-200 rounded-lg p-5 animate-pulse"
            >
              <div className="h-4 w-1/3 bg-slate-200 rounded mb-3" />
              <div className="h-3 w-full bg-slate-100 rounded mb-2" />
              <div className="h-3 w-4/5 bg-slate-100 rounded" />
            </div>
          ))}
        </div>
      )}

      {/* Empty state before generation */}
      {!isLoading && !recommendations && !error && (
        <div className="bg-white border border-slate-200 rounded-lg p-8 text-center">
          <h2 className="font-display text-base font-semibold text-slate-900 mb-1.5">
            Listo para emitir las 7 recomendaciones
          </h2>
          <p className="text-sm text-slate-600 max-w-xl mx-auto">
            Presiona «Generar 7 recomendaciones» para que el sistema evalúe tus respuestas actuales, detecte brechas críticas y proponga siete acciones priorizadas según la Guía CEPAL.
          </p>
        </div>
      )}

      {/* 7 Recommendations List */}
      {!isLoading && recommendations && (
        <ol className="space-y-4">
          {recommendations.map((rec) => (
            <li
              key={rec.number}
              className="bg-white border border-slate-200 rounded-lg p-6"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
                <div className="flex items-baseline gap-2.5">
                  <span className="font-mono text-sm font-bold tabular-nums text-[#0F4C81]">
                    0{rec.number}.
                  </span>
                  <h2 className="font-display text-base sm:text-lg font-semibold text-slate-900">
                    {rec.title}
                  </h2>
                </div>
                <div className="text-xs text-slate-600 flex items-center gap-2">
                  <span className="font-semibold text-slate-800">
                    Prioridad {rec.priority}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{rec.category}</span>
                </div>
              </div>

              <p className="text-sm text-slate-700 leading-relaxed mb-3">
                {rec.rationale}
              </p>

              <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="text-slate-800">
                  <span className="font-semibold text-[#0F4C81]">
                    Acción sugerida:{' '}
                  </span>
                  <span>{rec.actionStep}</span>
                </div>
                <div className="text-slate-500 shrink-0">
                  Ref.: {rec.guideReference}
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
};

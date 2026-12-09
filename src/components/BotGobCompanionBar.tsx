import React from 'react';
import { ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';
import type { GuideStep } from '../data/guideData';
import {
  getBotGobGreeting,
  type MissingQuestionTarget,
} from '../utils/botGob';

interface BotGobCompanionBarProps {
  step: GuideStep;
  answeredInStep: number;
  totalInStep: number;
  totalAnswered: number;
  totalQuestions: number;
  nextTarget: MissingQuestionTarget | null;
  botGobEnabled: boolean;
  onToggleBotGob: () => void;
  onJumpToTarget: (target: MissingQuestionTarget) => void;
  onFinishAndRecommend: () => void;
}

export const BotGobCompanionBar: React.FC<BotGobCompanionBarProps> = ({
  step,
  answeredInStep,
  totalInStep,
  totalAnswered,
  totalQuestions,
  nextTarget,
  botGobEnabled,
  onToggleBotGob,
  onJumpToTarget,
  onFinishAndRecommend,
}) => {
  const remainingInStep = Math.max(0, totalInStep - answeredInStep);
  const totalRemaining = Math.max(0, totalQuestions - totalAnswered);
  const greeting = getBotGobGreeting(
    step,
    remainingInStep,
    totalRemaining,
    nextTarget
  );

  return (
    <div
      role="region"
      aria-label="Asesor paso a paso BotGob"
      className="bg-white border border-[#0F4C81]/25 rounded-lg p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,76,129,0.05)]"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          {/* Crisp institutional BotGob emblem */}
          <div
            className="w-10 h-10 rounded-lg bg-[#0F4C81] text-white flex items-center justify-center shrink-0"
            aria-hidden="true"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <rect
                x="4"
                y="6"
                width="16"
                height="13"
                rx="3"
                stroke="currentColor"
                strokeWidth="1.8"
              />
              <path
                d="M12 3V6"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <circle cx="9.5" cy="12" r="1.4" fill="currentColor" />
              <circle cx="14.5" cy="12" r="1.4" fill="currentColor" />
              <path
                d="M9 15.5C9.8 16.3 10.9 16.6 12 16.6C13.1 16.6 14.2 16.3 15 15.5"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </div>

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span className="font-display text-sm font-bold text-slate-900">
                BotGob · Tu asesor paso a paso
              </span>
              <span className="font-mono text-[11px] tabular-nums text-[#0F4C81] font-semibold">
                {totalAnswered}/{totalQuestions} completados
              </span>
              {remainingInStep === 0 && totalRemaining > 0 && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Paso {step.number} listo</span>
                </span>
              )}
            </div>
            <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">
              {greeting}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            aria-pressed={botGobEnabled}
            onClick={onToggleBotGob}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
              botGobEnabled
                ? 'bg-[#0F4C81]/8 text-[#0F4C81] border-[#0F4C81]/30 hover:bg-[#0F4C81]/14'
                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {botGobEnabled
                ? 'Autocompletado al clic: Activo'
                : 'Autocompletado al clic: Pausado'}
            </span>
          </button>

          {nextTarget ? (
            <button
              type="button"
              onClick={() => onJumpToTarget(nextTarget)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0F4C81] hover:bg-[#0A3A63] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>
                {nextTarget.step.number === step.number
                  ? `Ir al campo pendiente (${nextTarget.question.code})`
                  : `Seguir al Paso ${nextTarget.step.number} (${nextTarget.question.code})`}
              </span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onFinishAndRecommend}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Obtener 7 recomendaciones</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

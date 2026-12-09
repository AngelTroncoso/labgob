import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Sparkles,
  CheckCircle2,
  CircleDashed,
  RotateCcw,
  ShieldAlert,
  CornerDownLeft,
  ArrowRight,
  X,
} from 'lucide-react';
import {
  GUIDE_PHASES,
  type AnswersMap,
  type GuideStep,
  type MatrixQuestion,
  type MatrixSection,
} from '../data/guideData';
import { anonymizePII, detectPotentialPII } from '../utils/selfCompliance';
import type { CustomRagChunk } from '../utils/customRag';
import { postJson } from '../utils/apiClient';
import {
  buildInstantBotGobDraft,
  findNextMissingQuestion,
} from '../utils/botGob';
import { BotGobCompanionBar } from './BotGobCompanionBar';

interface QuestionMatrixProps {
  step: GuideStep;
  allSteps: GuideStep[];
  answers: AnswersMap;
  customChunks: CustomRagChunk[];
  totalAnswered: number;
  totalQuestions: number;
  pendingFocusQuestionId: string | null;
  onClearPendingFocus: () => void;
  onJumpToMissingQuestion: (stepNumber: number, questionId: string) => void;
  onChangeAnswer: (questionId: string, text: string, source: 'user' | 'ai') => void;
  onClearAnswer: (questionId: string) => void;
  onSelectStep: (stepNumber: number) => void;
  onFinishAndRecommend: () => void;
  totalSteps: number;
}

interface ProposalState {
  text: string;
  tip: string;
  sourceLabel: string;
  isAiRefined: boolean;
  contextKey: string;
}

const MATURITY_GRID = [
  {
    product: 'Entorno real (TRL 7–9)',
    cells: [
      {
        label: 'Despliegue imprudente',
        value: 'Inmaduro · Despliegue Imprudente',
        tone: 'text-red-700 bg-red-50/70 border-red-200',
      },
      {
        label: 'Despliegue cauteloso',
        value: 'Madurez media · Despliegue Cauteloso',
        tone: 'text-amber-800 bg-amber-50/70 border-amber-200',
      },
      {
        label: 'Valor público a escala',
        value: 'Maduro · Valor Público a Escala',
        tone: 'text-emerald-800 bg-emerald-50/70 border-emerald-200',
      },
    ],
  },
  {
    product: 'Desarrollo (TRL 4–6)',
    cells: [
      {
        label: 'Construcción en aislamiento',
        value: 'Inmaduro · Construcción en Aislamiento',
        tone: 'text-red-700 bg-red-50/70 border-red-200',
      },
      {
        label: 'Desarrollo gobernado',
        value: 'Madurez media · Desarrollo Gobernado',
        tone: 'text-amber-800 bg-amber-50/70 border-amber-200',
      },
      {
        label: 'Desarrollo integrado',
        value: 'Maduro · Desarrollo Integrado',
        tone: 'text-emerald-800 bg-emerald-50/70 border-emerald-200',
      },
    ],
  },
  {
    product: 'Exploración (TRL 1–3)',
    cells: [
      {
        label: 'Exploración desordenada',
        value: 'Inmaduro · Exploración Desordenada',
        tone: 'text-red-700 bg-red-50/70 border-red-200',
      },
      {
        label: 'Piloto encauzado',
        value: 'Madurez media · Piloto Encauzado',
        tone: 'text-amber-800 bg-amber-50/70 border-amber-200',
      },
      {
        label: 'Piloto orquestado',
        value: 'Maduro · Piloto Orquestado',
        tone: 'text-emerald-800 bg-emerald-50/70 border-emerald-200',
      },
    ],
  },
];

export const QuestionMatrix: React.FC<QuestionMatrixProps> = ({
  step,
  allSteps,
  answers,
  customChunks,
  totalAnswered,
  totalQuestions,
  pendingFocusQuestionId,
  onClearPendingFocus,
  onJumpToMissingQuestion,
  onChangeAnswer,
  onClearAnswer,
  onSelectStep,
  onFinishAndRecommend,
  totalSteps,
}) => {
  const [loadingQuestionIds, setLoadingQuestionIds] = useState<
    Record<string, boolean>
  >({});
  const [bulkLoading, setBulkLoading] = useState(false);
  const [suggestionError, setSuggestionError] = useState<string | null>(null);

  // BotGob interactive step-by-step focus & Enter autocomplete state
  const [botGobEnabled, setBotGobEnabled] = useState(true);
  const [focusedQuestionId, setFocusedQuestionId] = useState<string | null>(
    null
  );
  const [dismissedQuestionId, setDismissedQuestionId] = useState<string | null>(
    null
  );
  const [lastAcceptedId, setLastAcceptedId] = useState<string | null>(null);
  const [aiRefiningId, setAiRefiningId] = useState<string | null>(null);
  const [proposals, setProposals] = useState<Record<string, ProposalState>>({});

  const focusedIdRef = useRef<string | null>(null);
  focusedIdRef.current = focusedQuestionId;
  const aiDebounceTimerRef = useRef<number | null>(null);

  const phase = GUIDE_PHASES.find((p) => p.id === step.phaseId);

  const allQuestions = step.matrixSections.flatMap((s) => s.questions);
  const answeredInStep = allQuestions.filter(
    (q) => (answers[q.id]?.text ?? '').trim().length > 0
  ).length;
  const emptyQuestions = allQuestions.filter(
    (q) => (answers[q.id]?.text ?? '').trim().length === 0
  );

  const contextFingerprint = useMemo(
    () => `${totalAnswered}:${customChunks.length}`,
    [totalAnswered, customChunks.length]
  );

  const nextTarget = useMemo(
    () =>
      findNextMissingQuestion(
        allSteps,
        answers,
        step.number,
        focusedQuestionId ?? lastAcceptedId ?? undefined
      ),
    [allSteps, answers, step.number, focusedQuestionId, lastAcceptedId]
  );

  // Focus & scroll to pending target question when navigating via BotGob
  useEffect(() => {
    if (!pendingFocusQuestionId) return;
    const timer = window.setTimeout(() => {
      const el = document.getElementById(
        `field-${pendingFocusQuestionId}`
      ) as HTMLTextAreaElement | null;
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.focus();
      }
      onClearPendingFocus();
    }, 60);
    return () => window.clearTimeout(timer);
  }, [pendingFocusQuestionId, step.number, onClearPendingFocus]);

  // Cleanup debounce timer on unmount or step change
  useEffect(() => {
    return () => {
      if (aiDebounceTimerRef.current !== null) {
        window.clearTimeout(aiDebounceTimerRef.current);
      }
    };
  }, [step.number]);

  function ensureProposalForField(
    section: MatrixSection,
    question: MatrixQuestion
  ): ProposalState {
    const existing = proposals[question.id];
    if (existing && existing.contextKey === contextFingerprint) {
      return existing;
    }
    const instant = buildInstantBotGobDraft(
      step,
      section,
      question,
      answers,
      customChunks
    );
    const created: ProposalState = {
      text: instant.draftText,
      tip: instant.friendlyTip,
      sourceLabel: instant.sourceLabel,
      isAiRefined: false,
      contextKey: contextFingerprint,
    };
    setProposals((prev) => ({ ...prev, [question.id]: created }));
    return created;
  }

  async function refineProposalWithGemini(
    question: MatrixQuestion,
    currentAnswers: AnswersMap,
    surfaceErrors: boolean
  ) {
    setAiRefiningId(question.id);
    if (surfaceErrors) {
      setSuggestionError(null);
    }
    try {
      const data = await postJson<{ suggestedText: string }>(
        '/api/suggest-answer',
        {
          stepNumber: step.number,
          questionId: question.id,
          answers: currentAnswers,
          customChunks,
        }
      );
      setProposals((prev) => {
        const current = prev[question.id];
        return {
          ...prev,
          [question.id]: {
            text: data.suggestedText,
            tip: current?.tip ?? `Para completar «${question.code} ${question.label}»: ${question.hint}`,
            sourceLabel: 'Propuesta BotGob IA · Gemini + Guía CEPAL',
            isAiRefined: true,
            contextKey: contextFingerprint,
          },
        };
      });
    } catch (err) {
      if (surfaceErrors) {
        setSuggestionError(
          err instanceof Error
            ? err.message
            : 'No fue posible consultar otra idea a Gemini en este momento.'
        );
      }
    } finally {
      setAiRefiningId((prev) => (prev === question.id ? null : prev));
    }
  }

  function handleFieldFocus(
    section: MatrixSection,
    question: MatrixQuestion,
    isFilled: boolean
  ) {
    setFocusedQuestionId(question.id);
    if (dismissedQuestionId === question.id) {
      setDismissedQuestionId(null);
    }
    if (!botGobEnabled || isFilled) return;

    const existing = ensureProposalForField(section, question);

    if (aiDebounceTimerRef.current !== null) {
      window.clearTimeout(aiDebounceTimerRef.current);
    }

    const hasContextForAi = totalAnswered > 0 || customChunks.length > 0;
    if (hasContextForAi && !existing.isAiRefined) {
      aiDebounceTimerRef.current = window.setTimeout(() => {
        if (
          focusedIdRef.current === question.id &&
          (answers[question.id]?.text ?? '').trim().length === 0
        ) {
          void refineProposalWithGemini(question, answers, false);
        }
      }, 650);
    }
  }

  function acceptBotGobProposal(
    question: MatrixQuestion,
    proposal: ProposalState,
    advanceToNext: boolean
  ) {
    const nextAnswers: AnswersMap = {
      ...answers,
      [question.id]: {
        text: proposal.text,
        source: 'ai',
        updatedAt: new Date().toISOString(),
      },
    };
    onChangeAnswer(question.id, proposal.text, 'ai');
    setLastAcceptedId(question.id);
    setDismissedQuestionId(null);

    if (advanceToNext) {
      const nextAfter = findNextMissingQuestion(
        allSteps,
        nextAnswers,
        step.number,
        question.id
      );
      if (nextAfter) {
        onJumpToMissingQuestion(nextAfter.step.number, nextAfter.question.id);
      }
    }
  }

  async function requestSuggestion(
    question: MatrixQuestion,
    currentAnswers: AnswersMap
  ): Promise<string | null> {
    setSuggestionError(null);
    setLoadingQuestionIds((prev) => ({ ...prev, [question.id]: true }));

    try {
      const data = await postJson<{ suggestedText: string }>(
        '/api/suggest-answer',
        {
          stepNumber: step.number,
          questionId: question.id,
          answers: currentAnswers,
          customChunks,
        }
      );
      onChangeAnswer(question.id, data.suggestedText, 'ai');
      return data.suggestedText;
    } catch (err) {
      setSuggestionError(
        err instanceof Error
          ? err.message
          : 'Error al generar respuesta sugerida.'
      );
      return null;
    } finally {
      setLoadingQuestionIds((prev) => ({ ...prev, [question.id]: false }));
    }
  }

  async function handleFillEmptyInStep() {
    if (emptyQuestions.length === 0 || bulkLoading) return;
    setBulkLoading(true);
    setSuggestionError(null);

    let rollingAnswers: AnswersMap = { ...answers };
    for (const q of emptyQuestions) {
      const generated = await requestSuggestion(q, rollingAnswers);
      if (!generated) {
        break;
      }
      rollingAnswers = {
        ...rollingAnswers,
        [q.id]: {
          text: generated,
          source: 'ai',
          updatedAt: new Date().toISOString(),
        },
      };
    }
    setBulkLoading(false);
  }

  function handleQuickOption(questionId: string, option: string) {
    const existing = answers[questionId]?.text?.trim() ?? '';
    const updated = existing
      ? existing.includes(option)
        ? existing
        : `${existing}\n• ${option}`
      : option;
    onChangeAnswer(questionId, updated, 'user');
  }

  return (
    <section
      aria-label={`Paso ${step.number}: ${step.title}`}
      className="flex flex-col gap-6"
    >
      {/* BotGob Step-by-Step Companion Bar */}
      <BotGobCompanionBar
        step={step}
        answeredInStep={answeredInStep}
        totalInStep={allQuestions.length}
        totalAnswered={totalAnswered}
        totalQuestions={totalQuestions}
        nextTarget={nextTarget}
        botGobEnabled={botGobEnabled}
        onToggleBotGob={() => setBotGobEnabled((prev) => !prev)}
        onJumpToTarget={(target) =>
          onJumpToMissingQuestion(target.step.number, target.question.id)
        }
        onFinishAndRecommend={onFinishAndRecommend}
      />

      {/* Step Header Card */}
      <div className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-semibold text-[#0F4C81]">
              {phase?.code} · {phase?.title}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              Paso {step.number} de {totalSteps}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{step.trl}</span>
            <span aria-hidden="true">·</span>
            <span>{step.sourceRef}</span>
          </div>
          <div className="font-mono text-xs tabular-nums text-slate-600">
            {answeredInStep}/{allQuestions.length} respondidas
          </div>
        </div>

        <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 leading-tight mb-2.5 [text-wrap:balance]">
          {String(step.number).padStart(2, '0')}. {step.title}
        </h1>
        <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed max-w-3xl">
          {step.summary}
        </p>

        {/* Deliverables + Bulk AI Action */}
        <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-slate-700">
              Entregables mínimos de este paso
            </div>
            <ul className="text-xs text-slate-600 space-y-1">
              {step.deliverables.map((d) => (
                <li key={d} className="flex items-start gap-2">
                  <span className="text-[#0F4C81] font-bold" aria-hidden="true">
                    ·
                  </span>
                  <span>{d}</span>
                </li>
              ))}
            </ul>
          </div>

          {emptyQuestions.length > 0 && (
            <button
              type="button"
              onClick={() => void handleFillEmptyInStep()}
              disabled={bulkLoading}
              className="self-start lg:self-center inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#0F4C81] bg-[#0F4C81]/8 hover:bg-[#0F4C81]/14 border border-[#0F4C81]/30 rounded-md transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {bulkLoading
                  ? 'Generando sugerencias...'
                  : `Completar ${emptyQuestions.length} campos vacíos con IA`}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Special Interactive Matrix Reference for Step 3 */}
      {step.number === 3 && (
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="mb-3">
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Matriz de Madurez Organizacional vs. Producto IA (Diagrama 4 · Cuadro 1)
            </h2>
            <p className="text-xs text-slate-600">
              Haz clic en el cuadrante que mejor representa la situación actual de tu institución para registrarlo en el punto 3.1.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse min-w-[540px]">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="text-left py-2 pr-3 font-medium">
                    Nivel del producto
                  </th>
                  <th className="text-left py-2 px-2 font-medium">Inmaduro</th>
                  <th className="text-left py-2 px-2 font-medium">Madurez media</th>
                  <th className="text-left py-2 px-2 font-medium">Maduro</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {MATURITY_GRID.map((row) => (
                  <tr key={row.product}>
                    <td className="py-2.5 pr-3 font-medium text-slate-800 whitespace-nowrap">
                      {row.product}
                    </td>
                    {row.cells.map((cell) => {
                      const isSelected = (answers['p3_q1_nivel_org']?.text ?? '').includes(
                        cell.value
                      );
                      return (
                        <td key={cell.value} className="p-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              handleQuickOption('p3_q1_nivel_org', cell.value)
                            }
                            className={`w-full text-left px-3 py-2 rounded-md border text-xs font-medium transition-colors cursor-pointer ${
                              isSelected
                                ? 'border-[#0F4C81] ring-1 ring-[#0F4C81] ' + cell.tone
                                : cell.tone + ' hover:opacity-90'
                            }`}
                          >
                            {cell.label}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {suggestionError && (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 text-red-800 rounded-md px-4 py-3 text-xs sm:text-sm"
        >
          {suggestionError}
        </div>
      )}

      {/* Matrix Sections */}
      {step.matrixSections.map((section) => (
        <div
          key={section.id}
          className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200"
        >
          <div className="p-5 sm:p-6">
            <h2 className="font-display text-base font-semibold text-slate-900">
              {section.title}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              {section.subtitle}
            </p>
          </div>

          {section.questions.map((q) => {
            const entry = answers[q.id];
            const textValue = entry?.text ?? '';
            const isFilled = textValue.trim().length > 0;
            const isSuggesting = Boolean(loadingQuestionIds[q.id]);
            const piiFindings = detectPotentialPII(textValue);

            const activeProposal = proposals[q.id];
            const showBotGobProposal =
              botGobEnabled &&
              !isFilled &&
              focusedQuestionId === q.id &&
              dismissedQuestionId !== q.id &&
              Boolean(activeProposal?.text);
            const isRefiningThisField = aiRefiningId === q.id;
            const showNextNudge =
              isFilled && lastAcceptedId === q.id && nextTarget !== null;

            return (
              <div key={q.id} className="p-5 sm:p-6 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor={`field-${q.id}`}
                    className="flex items-baseline gap-2 cursor-pointer"
                  >
                    <span className="font-mono text-xs font-semibold tabular-nums text-[#0F4C81]">
                      {q.code}
                    </span>
                    <span className="font-display text-sm sm:text-[15px] font-semibold text-slate-900">
                      {q.label}
                    </span>
                  </label>

                  {/* Unboxed semantic status label */}
                  <div className="flex items-center gap-3 text-xs">
                    {isFilled ? (
                      entry?.source === 'ai' ? (
                        <span className="inline-flex items-center gap-1 text-[#0F4C81] font-medium">
                          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Sugerida por BotGob / IA</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Respondida</span>
                        </span>
                      )
                    ) : (
                      <span className="inline-flex items-center gap-1 text-slate-500">
                        <CircleDashed className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Sin respuesta</span>
                      </span>
                    )}
                  </div>
                </div>

                <p className="text-sm text-slate-800 leading-relaxed">
                  {q.prompt}
                </p>
                <p className="text-xs text-slate-500">{q.hint}</p>

                {q.quickOptions && q.quickOptions.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {q.quickOptions.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => handleQuickOption(q.id, opt)}
                        className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded border border-slate-200 transition-colors cursor-pointer"
                      >
                        + {opt}
                      </button>
                    ))}
                  </div>
                )}

                <textarea
                  id={`field-${q.id}`}
                  rows={3}
                  value={textValue}
                  onFocus={() => handleFieldFocus(section, q, isFilled)}
                  onChange={(e) => onChangeAnswer(q.id, e.target.value, 'user')}
                  onKeyDown={(e) => {
                    if (!showBotGobProposal || !activeProposal) return;
                    if (
                      (e.key === 'Enter' && !e.shiftKey) ||
                      (e.key === 'Tab' && !e.shiftKey)
                    ) {
                      e.preventDefault();
                      acceptBotGobProposal(
                        q,
                        activeProposal,
                        e.key === 'Tab'
                      );
                    } else if (e.key === 'Escape') {
                      e.preventDefault();
                      setDismissedQuestionId(q.id);
                    }
                  }}
                  placeholder={
                    botGobEnabled && !isFilled
                      ? `Haz clic aquí para que BotGob proponga un borrador (Enter para aceptar)...`
                      : q.placeholder
                  }
                  className={`w-full text-sm text-slate-900 border rounded-md px-3.5 py-2.5 leading-relaxed placeholder:text-slate-400 focus:outline-none focus:bg-white transition-colors ${
                    showBotGobProposal
                      ? 'bg-white border-[#0F4C81] ring-2 ring-[#0F4C81]/10'
                      : 'bg-slate-50/70 border-slate-200 focus:border-[#0F4C81]'
                  }`}
                />

                {/* BotGob Inline Focus Proposal Box */}
                {showBotGobProposal && activeProposal && (
                  <div
                    role="region"
                    aria-label={`Propuesta de BotGob para ${q.code}`}
                    className="bg-[#0F4C81]/[0.035] border border-[#0F4C81]/25 rounded-md p-3.5 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#0F4C81]">
                        <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{activeProposal.sourceLabel}</span>
                        {isRefiningThisField && (
                          <span className="font-normal text-slate-500">
                            · Afinando con Gemini...
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setDismissedQuestionId(q.id)}
                        aria-label={`Ocultar propuesta de BotGob para ${q.code}`}
                        className="text-[11px] text-slate-500 hover:text-slate-800 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3 h-3" aria-hidden="true" />
                        <span>Ocultar (Esc)</span>
                      </button>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">
                      {activeProposal.tip}
                    </p>

                    <div className="bg-white border border-slate-200 rounded px-3 py-2 text-xs sm:text-[13px] text-slate-800 leading-relaxed whitespace-pre-line">
                      {activeProposal.text}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            acceptBotGobProposal(q, activeProposal, false)
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F4C81] hover:bg-[#0A3A63] rounded-md transition-colors cursor-pointer"
                        >
                          <CornerDownLeft className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Autocompletar (Enter)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            acceptBotGobProposal(q, activeProposal, true)
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F4C81] bg-white hover:bg-slate-50 border border-[#0F4C81]/30 rounded-md transition-colors cursor-pointer"
                        >
                          <span>Aceptar y seguir</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      {(totalAnswered > 0 || customChunks.length > 0) && (
                        <button
                          type="button"
                          disabled={isRefiningThisField}
                          onClick={() =>
                            void refineProposalWithGemini(q, answers, true)
                          }
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#0F4C81] hover:underline cursor-pointer disabled:opacity-50"
                        >
                          <Sparkles className="w-3 h-3" aria-hidden="true" />
                          <span>
                            {isRefiningThisField
                              ? 'Generando idea...'
                              : 'Pedir otra idea IA'}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {showNextNudge && nextTarget && (
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-emerald-50/70 border border-emerald-200 rounded-md px-3 py-2 text-xs text-emerald-900">
                    <span>
                      BotGob aplicó el borrador. Puedes ajustarlo arriba o seguir al siguiente campo pendiente.
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onJumpToMissingQuestion(
                          nextTarget.step.number,
                          nextTarget.question.id
                        )
                      }
                      className="inline-flex items-center gap-1 font-semibold text-[#0F4C81] hover:underline cursor-pointer whitespace-nowrap"
                    >
                      <span>
                        {nextTarget.step.number === step.number
                          ? `Ir a ${nextTarget.question.code} ${nextTarget.question.label}`
                          : `Seguir al Paso ${nextTarget.step.number} (${nextTarget.question.code})`}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}

                {piiFindings.length > 0 && (
                  <div
                    role="status"
                    className="flex flex-wrap items-center justify-between gap-2 bg-amber-50 border border-amber-200 text-amber-950 rounded-md px-3 py-2 text-xs"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldAlert className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
                      <span>
                        Resguardo Paso 4 (Privacidad): se detectó posible dato personal ({piiFindings.map((f) => f.label).join(', ')}). Evita enviar datos identificables a la IA.
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeAnswer(
                          q.id,
                          anonymizePII(textValue),
                          entry?.source ?? 'user'
                        )
                      }
                      className="font-semibold text-[#0F4C81] hover:underline cursor-pointer shrink-0"
                    >
                      Anonimizar automáticamente
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  {!isFilled ? (
                    <button
                      type="button"
                      onClick={() => void requestSuggestion(q, answers)}
                      disabled={isSuggesting || bulkLoading}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F4C81] bg-[#0F4C81]/8 hover:bg-[#0F4C81]/14 border border-[#0F4C81]/25 rounded-md transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {isSuggesting
                          ? 'Generando sugerencia con IA...'
                          : 'Sugerir respuesta con IA'}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void requestSuggestion(q, answers)}
                      disabled={isSuggesting || bulkLoading}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-[#0F4C81] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Sparkles className="w-3 h-3" aria-hidden="true" />
                      <span>
                        {isSuggesting
                          ? 'Refinando...'
                          : 'Regenerar sugerencia con IA'}
                      </span>
                    </button>
                  )}

                  {isFilled && (
                    <button
                      type="button"
                      onClick={() => onClearAnswer(q.id)}
                      className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-red-700 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" aria-hidden="true" />
                      <span>Limpiar campo</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ))}

      {/* Bottom Step Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <button
          type="button"
          onClick={() => onSelectStep(Math.max(1, step.number - 1))}
          disabled={step.number === 1}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          <span>Paso anterior</span>
        </button>

        {step.number < totalSteps ? (
          <button
            type="button"
            onClick={() => onSelectStep(step.number + 1)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#0F4C81] hover:bg-[#0A3A63] rounded-md transition-colors cursor-pointer"
          >
            <span>Siguiente paso ({step.number + 1})</span>
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onFinishAndRecommend}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0F4C81] hover:bg-[#0A3A63] rounded-md transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>Finalizar y obtener 7 recomendaciones</span>
          </button>
        )}
      </div>
    </section>
  );
};

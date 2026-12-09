import { useState, useMemo } from 'react';
import {
  FileDown,
  RotateCcw,
  Sparkles,
  MessageSquare,
  ShieldCheck,
} from 'lucide-react';
import {
  GUIDE_STEPS,
  SAMPLE_PROJECT_ANSWERS,
  type AnswersMap,
  type FinalRecommendation,
  type PhaseId,
} from './data/guideData';
import {
  computeProgressMetrics,
  filterSteps,
  type StepCompletionFilter,
} from './utils/rag';
import {
  buildAttachedDocument,
  type AttachedDocument,
} from './utils/customRag';
import { anonymizePII, type RagFeedbackEntry } from './utils/selfCompliance';
import { postJson } from './utils/apiClient';
import { HeaderBar, type ActiveTab } from './components/HeaderBar';
import { LabGobLogo } from './components/LabGobLogo';
import { StepSidebar } from './components/StepSidebar';
import { QuestionMatrix } from './components/QuestionMatrix';
import { RagAssistantPanel } from './components/RagAssistantPanel';
import { RecommendationsView } from './components/RecommendationsView';
import { GuideOverviewView } from './components/GuideOverviewView';
import { QualityComplianceView } from './components/QualityComplianceView';
import { PrivacyNoticeModal } from './components/PrivacyNoticeModal';

export default function App() {
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>('workspace');
  const [activeStepNumber, setActiveStepNumber] = useState<number>(() => {
    const params = new URLSearchParams(window.location.search);
    const stepParam = Number(params.get('step'));
    return stepParam >= 1 && stepParam <= 10 ? stepParam : 1;
  });

  const [phaseFilter, setPhaseFilter] = useState<PhaseId | 'all'>('all');
  const [completionFilter, setCompletionFilter] =
    useState<StepCompletionFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Zero-retention ephemeral state: lives strictly in volatile memory and disappears on close/reload.
  const [answers, setAnswers] = useState<AnswersMap>({});
  const [attachedDocs, setAttachedDocs] = useState<AttachedDocument[]>([]);
  const [recommendations, setRecommendations] = useState<
    FinalRecommendation[] | null
  >(null);
  const [recsLoading, setRecsLoading] = useState(false);
  const [recsError, setRecsError] = useState<string | null>(null);
  const [mobileRagOpen, setMobileRagOpen] = useState(false);
  const [ragFeedback, setRagFeedback] = useState<RagFeedbackEntry[]>([]);
  const [manualChecks, setManualChecks] = useState<Record<string, boolean>>({});
  const [pendingFocusQuestionId, setPendingFocusQuestionId] = useState<
    string | null
  >(null);

  const customChunks = useMemo(
    () => attachedDocs.flatMap((doc) => doc.chunks),
    [attachedDocs]
  );

  const filteredSteps = useMemo(
    () =>
      filterSteps(
        GUIDE_STEPS,
        phaseFilter,
        searchQuery,
        completionFilter,
        answers
      ),
    [phaseFilter, searchQuery, completionFilter, answers]
  );

  const effectiveStepNumber =
    filteredSteps.length > 0 &&
    !filteredSteps.some((s) => s.number === activeStepNumber)
      ? filteredSteps[0].number
      : activeStepNumber;

  const activeStep =
    GUIDE_STEPS.find((s) => s.number === effectiveStepNumber) ?? GUIDE_STEPS[0];

  const metrics = useMemo(
    () => computeProgressMetrics(GUIDE_STEPS, answers),
    [answers]
  );

  function handleChangeAnswer(
    questionId: string,
    text: string,
    source: 'user' | 'ai'
  ) {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: {
        text,
        source,
        updatedAt: new Date().toISOString(),
      },
    }));
  }

  function handleClearAnswer(questionId: string) {
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[questionId];
      return next;
    });
  }

  function handleLoadSampleCase() {
    setAnswers(SAMPLE_PROJECT_ANSWERS);
    setRecommendations(null);
    setRecsError(null);
    setActiveStepNumber(1);
    setActiveTab('workspace');
  }

  function handleClearSession() {
    setAnswers({});
    setAttachedDocs([]);
    setRecommendations(null);
    setRecsError(null);
    setRagFeedback([]);
    setManualChecks({});
  }

  function handleAddDocument(doc: AttachedDocument) {
    setAttachedDocs((prev) => [...prev, doc]);
  }

  function handleRemoveDocument(docId: string) {
    setAttachedDocs((prev) => prev.filter((d) => d.id !== docId));
  }

  function handleAnonymizeDocument(docId: string) {
    setAttachedDocs((prev) =>
      prev.map((doc) => {
        if (doc.id !== docId) return doc;
        const combinedText = doc.chunks
          .map((c) => anonymizePII(c.content))
          .join('\n\n');
        return buildAttachedDocument(
          doc.id,
          doc.name,
          doc.sourceKind,
          combinedText
        );
      })
    );
  }

  function handleRateRagMessage(
    messageId: string,
    rating: 'helpful' | 'issue'
  ) {
    setRagFeedback((prev) => {
      const filtered = prev.filter((item) => item.messageId !== messageId);
      return [
        ...filtered,
        { messageId, rating, timestamp: new Date().toISOString() },
      ];
    });
  }

  function handleToggleManualCheck(criterionId: string) {
    setManualChecks((prev) => ({
      ...prev,
      [criterionId]: !prev[criterionId],
    }));
  }

  function handleExportJson() {
    const payload = {
      institucion: 'Laboratorio de Gobierno · Estado de Chile',
      guia: 'Guía de implementación de proyectos de inteligencia artificial en el sector público (CEPAL)',
      avisoPrivacidad:
        'Sesión efímera sin almacenamiento en servidor ni navegador.',
      fechaExportacion: new Date().toISOString(),
      progreso: metrics,
      documentosAdjuntosCruce: attachedDocs.map((d) => ({
        nombre: d.name,
        secciones: d.chunkCount,
      })),
      respuestas: answers,
      recomendaciones: recommendations,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ficha-proyecto-ia-labgob.json';
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleGenerateRecommendations() {
    setActiveTab('recommendations');
    setRecsError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (metrics.answeredCount === 0) {
      return;
    }

    setRecsLoading(true);
    try {
      const data = await postJson<{ recommendations: FinalRecommendation[] }>(
        '/api/recommendations',
        { answers, customChunks }
      );
      setRecommendations(data.recommendations);
    } catch (err) {
      setRecsError(
        err instanceof Error
          ? err.message
          : 'Error inesperado al generar las recomendaciones.'
      );
    } finally {
      setRecsLoading(false);
    }
  }

  function handleSelectTab(tab: ActiveTab) {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleSelectStep(stepNumber: number) {
    setActiveStepNumber(stepNumber);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleJumpToStep(stepNumber: number) {
    setPhaseFilter('all');
    setCompletionFilter('all');
    setSearchQuery('');
    setActiveStepNumber(stepNumber);
    setActiveTab('workspace');
    setMobileRagOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleJumpToMissingQuestion(
    stepNumber: number,
    questionId: string
  ) {
    setPhaseFilter('all');
    setCompletionFilter('all');
    setSearchQuery('');
    setActiveStepNumber(stepNumber);
    setActiveTab('workspace');
    setMobileRagOpen(false);
    setPendingFocusQuestionId(questionId);
  }

  const hasSessionData =
    metrics.answeredCount > 0 ||
    attachedDocs.length > 0 ||
    recommendations !== null;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FA] text-slate-900">
      <PrivacyNoticeModal
        isOpen={!privacyAccepted}
        onAccept={() => setPrivacyAccepted(true)}
      />

      <HeaderBar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onOpenMobileRag={() => setMobileRagOpen(true)}
        onGenerateRecommendations={() => void handleGenerateRecommendations()}
        answeredCount={metrics.answeredCount}
        totalQuestions={metrics.totalQuestions}
      />

      {/* Institutional Banner & Workspace Controls */}
      <div className="bg-white border-b border-slate-200 no-print">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
            <LabGobLogo variant="institutional" />
            <div
              className="hidden sm:block h-8 w-px bg-slate-200"
              aria-hidden="true"
            />
            <div>
              <div className="text-sm font-semibold text-slate-900">
                Guía de Implementación de Proyectos de IA de Valor Público
              </div>
              <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span>
                  Uso libre · Sin recopilación ni almacenamiento de datos (se borra al salir)
                </span>
                <button
                  type="button"
                  onClick={() => setPrivacyAccepted(false)}
                  className="inline-flex items-center gap-1 text-[#0F4C81] font-medium hover:underline cursor-pointer"
                >
                  <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                  <span>Ver aviso</span>
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleLoadSampleCase}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#0F4C81]" aria-hidden="true" />
              <span>Cargar caso ejemplo</span>
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Exportar ficha</span>
            </button>
            {hasSessionData && (
              <button
                type="button"
                onClick={handleClearSession}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-red-700 bg-white hover:bg-red-50/50 border border-slate-200 rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Finalizar y borrar sesión</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setMobileRagOpen(true)}
              className="xl:hidden inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F4C81] bg-[#0F4C81]/8 border border-[#0F4C81]/30 rounded-md cursor-pointer whitespace-nowrap"
            >
              <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {attachedDocs.length > 0
                  ? `Bot RAG (${attachedDocs.length} doc)`
                  : 'Bot RAG'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 max-w-[1600px] w-full mx-auto px-4 sm:px-6 py-6">
        {activeTab === 'workspace' && (
          <div className="grid grid-cols-1 lg:grid-cols-[290px_minmax(0,1fr)] xl:grid-cols-[290px_minmax(0,1fr)_390px] gap-6 items-start">
            <div className="lg:sticky lg:top-20">
              <StepSidebar
                allSteps={GUIDE_STEPS}
                filteredSteps={filteredSteps}
                activeStepNumber={activeStep.number}
                onSelectStep={handleSelectStep}
                phaseFilter={phaseFilter}
                onChangePhaseFilter={setPhaseFilter}
                completionFilter={completionFilter}
                onChangeCompletionFilter={setCompletionFilter}
                searchQuery={searchQuery}
                onChangeSearchQuery={setSearchQuery}
                answers={answers}
              />
            </div>

            <QuestionMatrix
              step={activeStep}
              allSteps={GUIDE_STEPS}
              answers={answers}
              customChunks={customChunks}
              totalAnswered={metrics.answeredCount}
              totalQuestions={metrics.totalQuestions}
              pendingFocusQuestionId={pendingFocusQuestionId}
              onClearPendingFocus={() => setPendingFocusQuestionId(null)}
              onJumpToMissingQuestion={handleJumpToMissingQuestion}
              onChangeAnswer={handleChangeAnswer}
              onClearAnswer={handleClearAnswer}
              onSelectStep={handleSelectStep}
              onFinishAndRecommend={() => void handleGenerateRecommendations()}
              totalSteps={GUIDE_STEPS.length}
            />

            <RagAssistantPanel
              activeStep={activeStep}
              answers={answers}
              attachedDocs={attachedDocs}
              customChunks={customChunks}
              onAddDocument={handleAddDocument}
              onRemoveDocument={handleRemoveDocument}
              onAnonymizeDocument={handleAnonymizeDocument}
              onJumpToStep={handleJumpToStep}
              ragFeedback={ragFeedback}
              onRateMessage={handleRateRagMessage}
              isDrawerOpen={mobileRagOpen}
              onCloseDrawer={() => setMobileRagOpen(false)}
            />
          </div>
        )}

        {activeTab === 'recommendations' && (
          <RecommendationsView
            answers={answers}
            recommendations={recommendations}
            isLoading={recsLoading}
            error={recsError}
            onGenerate={() => void handleGenerateRecommendations()}
            onBackToMatrix={(stepNum) => {
              if (stepNum) setActiveStepNumber(stepNum);
              setActiveTab('workspace');
            }}
          />
        )}

        {activeTab === 'guide' && (
          <GuideOverviewView onSelectStep={handleJumpToStep} />
        )}

        {activeTab === 'compliance' && (
          <QualityComplianceView
            answers={answers}
            attachedDocsCount={attachedDocs.length}
            ragFeedback={ragFeedback}
            manualChecks={manualChecks}
            onToggleManualCheck={handleToggleManualCheck}
            onBackToMatrix={(stepNum) => {
              if (stepNum) setActiveStepNumber(stepNum);
              setActiveTab('workspace');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 mt-auto no-print">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <div>
            Laboratorio de Gobierno · Estado de Chile — Uso libre y sesión efímera sin almacenamiento de datos
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => handleSelectTab('guide')}
              className="hover:text-slate-800 cursor-pointer"
            >
              Ver mapa de 10 pasos
            </button>
            <button
              type="button"
              onClick={() => handleSelectTab('recommendations')}
              className="hover:text-slate-800 cursor-pointer"
            >
              7 Recomendaciones
            </button>
            <button
              type="button"
              onClick={() => handleSelectTab('compliance')}
              className="hover:text-slate-800 cursor-pointer"
            >
              Calidad y Ética IA
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

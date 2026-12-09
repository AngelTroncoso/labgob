import type {
  AnswersMap,
  GuidePhase,
  GuideStep,
  PhaseId,
  RagChunk,
} from '../data/guideData.js';

const SPANISH_STOPWORDS = new Set([
  'de',
  'la',
  'el',
  'los',
  'las',
  'un',
  'una',
  'unos',
  'unas',
  'y',
  'o',
  'en',
  'a',
  'al',
  'del',
  'con',
  'por',
  'para',
  'que',
  'se',
  'su',
  'sus',
  'como',
  'es',
  'son',
  'si',
  'no',
  'lo',
  'le',
  'les',
  'mas',
  'este',
  'esta',
  'estos',
  'estas',
  'sobre',
  'entre',
  'cuando',
  'cual',
  'cuales',
  'donde',
  'quien',
  'quienes',
  'qué',
  'cómo',
  'cuál',
  'cuáles',
  'dónde',
]);

export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokenize(input: string): string[] {
  const norm = normalizeText(input);
  if (!norm) return [];
  return norm
    .split(' ')
    .filter((token) => token.length > 1 && !SPANISH_STOPWORDS.has(token));
}

export interface RetrievedChunk {
  chunk: RagChunk;
  score: number;
}

export function retrieveRelevantChunks(
  query: string,
  chunks: RagChunk[],
  topK = 4,
  activeStepNumber?: number
): RetrievedChunk[] {
  const queryTokens = tokenize(query);
  const normalizedQuery = normalizeText(query);

  const scored: RetrievedChunk[] = chunks.map((chunk) => {
    const titleNorm = normalizeText(chunk.title);
    const contentNorm = normalizeText(chunk.content);
    const keywordsNorm = chunk.keywords.map(normalizeText);

    let score = 0;

    for (const token of queryTokens) {
      if (titleNorm.includes(token)) {
        score += 4.5;
      }
      if (keywordsNorm.some((kw) => kw.includes(token) || token.includes(kw))) {
        score += 5.5;
      }
      const occurrences = contentNorm.split(token).length - 1;
      if (occurrences > 0) {
        score += Math.min(occurrences, 4) * 1.8;
      }
    }

    if (normalizedQuery && titleNorm.includes(normalizedQuery)) {
      score += 8;
    }

    if (
      activeStepNumber !== undefined &&
      chunk.stepNumber === activeStepNumber
    ) {
      score += 2.2;
    }

    return { chunk, score };
  });

  scored.sort((a, b) => b.score - a.score);

  const nonZero = scored.filter((item) => item.score > 0);
  if (nonZero.length === 0) {
    if (activeStepNumber !== undefined) {
      const stepMatched = scored.filter(
        (item) => item.chunk.stepNumber === activeStepNumber
      );
      if (stepMatched.length > 0) {
        return stepMatched.slice(0, topK);
      }
    }
    return scored.slice(0, topK);
  }

  return nonZero.slice(0, topK);
}

export interface ProgressMetrics {
  totalQuestions: number;
  answeredCount: number;
  userAnsweredCount: number;
  aiSuggestedCount: number;
  pendingCount: number;
  completionPercent: number;
  byPhase: Record<
    PhaseId,
    { total: number; answered: number; percent: number }
  >;
  byStep: Record<
    number,
    { total: number; answered: number; userCount: number; aiCount: number }
  >;
}

export function computeProgressMetrics(
  steps: GuideStep[],
  answers: AnswersMap
): ProgressMetrics {
  let totalQuestions = 0;
  let userAnsweredCount = 0;
  let aiSuggestedCount = 0;

  const byPhase: Record<
    PhaseId,
    { total: number; answered: number; percent: number }
  > = {
    explorar: { total: 0, answered: 0, percent: 0 },
    desarrollar: { total: 0, answered: 0, percent: 0 },
    'entorno-real': { total: 0, answered: 0, percent: 0 },
  };

  const byStep: Record<
    number,
    { total: number; answered: number; userCount: number; aiCount: number }
  > = {};

  for (const step of steps) {
    let stepTotal = 0;
    let stepAnswered = 0;
    let stepUser = 0;
    let stepAi = 0;

    for (const section of step.matrixSections) {
      for (const question of section.questions) {
        stepTotal += 1;
        totalQuestions += 1;
        byPhase[step.phaseId].total += 1;

        const entry = answers[question.id];
        if (entry && entry.text.trim().length > 0) {
          stepAnswered += 1;
          byPhase[step.phaseId].answered += 1;
          if (entry.source === 'ai') {
            aiSuggestedCount += 1;
            stepAi += 1;
          } else {
            userAnsweredCount += 1;
            stepUser += 1;
          }
        }
      }
    }

    byStep[step.number] = {
      total: stepTotal,
      answered: stepAnswered,
      userCount: stepUser,
      aiCount: stepAi,
    };
  }

  for (const phaseId of Object.keys(byPhase) as PhaseId[]) {
    const p = byPhase[phaseId];
    p.percent = p.total > 0 ? Math.round((p.answered / p.total) * 100) : 0;
  }

  const answeredCount = userAnsweredCount + aiSuggestedCount;
  const pendingCount = totalQuestions - answeredCount;
  const completionPercent =
    totalQuestions > 0
      ? Math.round((answeredCount / totalQuestions) * 100)
      : 0;

  return {
    totalQuestions,
    answeredCount,
    userAnsweredCount,
    aiSuggestedCount,
    pendingCount,
    completionPercent,
    byPhase,
    byStep,
  };
}

export type StepCompletionFilter = 'all' | 'pending' | 'completed';

export function filterSteps(
  steps: GuideStep[],
  phaseFilter: PhaseId | 'all',
  searchQuery: string,
  completionFilter: StepCompletionFilter = 'all',
  answers: AnswersMap = {}
): GuideStep[] {
  const qNorm = normalizeText(searchQuery);
  const progress = computeProgressMetrics(steps, answers);

  return steps.filter((step) => {
    if (phaseFilter !== 'all' && step.phaseId !== phaseFilter) {
      return false;
    }

    const stepStats = progress.byStep[step.number];
    if (completionFilter === 'completed') {
      if (!stepStats || stepStats.answered < stepStats.total) {
        return false;
      }
    } else if (completionFilter === 'pending') {
      if (stepStats && stepStats.answered >= stepStats.total) {
        return false;
      }
    }

    if (!qNorm) return true;

    const haystack = normalizeText(
      [
        `paso ${step.number}`,
        step.title,
        step.shortTitle,
        step.summary,
        ...step.deliverables,
        ...step.matrixSections.flatMap((sec) => [
          sec.title,
          ...sec.questions.map((q) => `${q.label} ${q.prompt}`),
        ]),
      ].join(' ')
    );

    return haystack.includes(qNorm);
  });
}

export function groupStepsByPhase(
  steps: GuideStep[],
  phases: GuidePhase[]
): Array<{ phase: GuidePhase; steps: GuideStep[] }> {
  return phases
    .map((phase) => ({
      phase,
      steps: steps.filter((s) => s.phaseId === phase.id),
    }))
    .filter((group) => group.steps.length > 0);
}

export function buildUserContextSummary(
  steps: GuideStep[],
  answers: AnswersMap,
  excludeQuestionId?: string
): string {
  const lines: string[] = [];

  for (const step of steps) {
    const stepLines: string[] = [];
    for (const section of step.matrixSections) {
      for (const question of section.questions) {
        if (question.id === excludeQuestionId) continue;
        const entry = answers[question.id];
        if (entry && entry.text.trim().length > 0) {
          stepLines.push(
            `- [${question.code} ${question.label}] (${entry.source === 'ai' ? 'Sugerida/validada' : 'Usuario'}): ${entry.text.trim()}`
          );
        }
      }
    }
    if (stepLines.length > 0) {
      lines.push(`### Paso ${step.number}: ${step.shortTitle}`);
      lines.push(...stepLines);
    }
  }

  return lines.join('\n');
}

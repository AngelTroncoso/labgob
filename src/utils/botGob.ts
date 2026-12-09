import type {
  AnswersMap,
  GuideStep,
  MatrixQuestion,
  MatrixSection,
} from '../data/guideData.js';
import { retrieveCustomChunks, type CustomRagChunk } from './customRag.js';

export interface MissingQuestionTarget {
  step: GuideStep;
  section: MatrixSection;
  question: MatrixQuestion;
  remainingInStep: number;
  totalRemaining: number;
}

export interface BotGobDraft {
  draftText: string;
  friendlyTip: string;
  sourceLabel: string;
}

export function findNextMissingQuestion(
  steps: GuideStep[],
  answers: AnswersMap,
  activeStepNumber: number,
  afterQuestionId?: string
): MissingQuestionTarget | null {
  const allEntries: Array<{
    step: GuideStep;
    section: MatrixSection;
    question: MatrixQuestion;
    isEmpty: boolean;
  }> = [];

  for (const step of steps) {
    for (const section of step.matrixSections) {
      for (const question of section.questions) {
        const text = answers[question.id]?.text?.trim() ?? '';
        allEntries.push({
          step,
          section,
          question,
          isEmpty: text.length === 0,
        });
      }
    }
  }

  const totalRemaining = allEntries.filter((e) => e.isEmpty).length;
  if (totalRemaining === 0) {
    return null;
  }

  const inActiveStep = allEntries.filter(
    (e) => e.step.number === activeStepNumber
  );
  const missingInStep = inActiveStep.filter((e) => e.isEmpty);
  const remainingInStep = missingInStep.length;

  if (missingInStep.length > 0) {
    if (afterQuestionId) {
      const anchorIdx = inActiveStep.findIndex(
        (e) => e.question.id === afterQuestionId
      );
      if (anchorIdx !== -1) {
        const afterAnchor = inActiveStep
          .slice(anchorIdx + 1)
          .find((e) => e.isEmpty);
        if (afterAnchor) {
          return {
            step: afterAnchor.step,
            section: afterAnchor.section,
            question: afterAnchor.question,
            remainingInStep,
            totalRemaining,
          };
        }
      }
    }

    const firstStepMissing = missingInStep[0];
    return {
      step: firstStepMissing.step,
      section: firstStepMissing.section,
      question: firstStepMissing.question,
      remainingInStep,
      totalRemaining,
    };
  }

  // Active step is complete; look forward from activeStepNumber, then wrap around
  const forwardMissing =
    allEntries.find(
      (e) => e.isEmpty && e.step.number > activeStepNumber
    ) ?? allEntries.find((e) => e.isEmpty);

  if (!forwardMissing) {
    return null;
  }

  const nextStepRemaining = allEntries.filter(
    (e) => e.isEmpty && e.step.number === forwardMissing.step.number
  ).length;

  return {
    step: forwardMissing.step,
    section: forwardMissing.section,
    question: forwardMissing.question,
    remainingInStep: nextStepRemaining,
    totalRemaining,
  };
}

function cleanPlaceholder(placeholder: string): string {
  return placeholder
    .replace(/^Ej\.\s*/i, '')
    .replace(/\.{3}\s*$/, '')
    .trim();
}

export function buildInstantBotGobDraft(
  step: GuideStep,
  section: MatrixSection,
  question: MatrixQuestion,
  answers: AnswersMap,
  customChunks: CustomRagChunk[] = []
): BotGobDraft {
  const retoText = answers['p1_q1_reto']?.text?.trim() ?? '';
  const alcanceText = answers['p1_q2_alcance']?.text?.trim() ?? '';
  const modeloText = answers['p1_q7_modelo']?.text?.trim() ?? '';

  const baseExample = cleanPlaceholder(question.placeholder);
  const matchingDocs =
    customChunks.length > 0
      ? retrieveCustomChunks(
          `${step.shortTitle} ${question.label} ${question.prompt}`,
          customChunks,
          1
        )
      : [];

  const parts: string[] = [];

  if (question.quickOptions && question.quickOptions.length > 0 && !baseExample) {
    parts.push(`Aplicaremos el enfoque de ${question.quickOptions[0]}.`);
  } else if (baseExample) {
    const normalized =
      baseExample.endsWith('.') ? baseExample : `${baseExample}.`;
    parts.push(normalized);
  }

  if (retoText && question.id !== 'p1_q1_reto') {
    const shortReto =
      retoText.length > 110 ? `${retoText.slice(0, 107).trim()}...` : retoText;
    parts.push(
      `Esto se alinea directamente con el reto definido (${shortReto})`
    );
  } else if (alcanceText && question.id !== 'p1_q2_alcance') {
    const shortAlcance =
      alcanceText.length > 90
        ? `${alcanceText.slice(0, 87).trim()}...`
        : alcanceText;
    parts.push(`Acotado al alcance territorial/funcional (${shortAlcance}).`);
  }

  if (modeloText && step.number >= 4 && question.id !== 'p1_q7_modelo') {
    const shortModelo =
      modeloText.length > 85
        ? `${modeloText.slice(0, 82).trim()}...`
        : modeloText;
    parts.push(`Considerando la arquitectura prevista (${shortModelo}).`);
  }

  if (matchingDocs.length > 0) {
    const doc = matchingDocs[0];
    const snippet = doc.content.replace(/\s+/g, ' ').trim();
    const shortSnippet =
      snippet.length > 120 ? `${snippet.slice(0, 117).trim()}...` : snippet;
    parts.push(
      `Respaldado según "${doc.docName}" (${doc.pageRef}): ${shortSnippet}`
    );
  }

  const draftText = parts.join(' ').trim();
  const friendlyTip = `Para completar «${question.code} ${question.label}» (${section.title}): ${question.hint}`;

  const sourceLabel =
    matchingDocs.length > 0
      ? `Propuesta BotGob · Guía + ${matchingDocs[0].docName}`
      : retoText
        ? 'Propuesta BotGob · Según tu proyecto'
        : `Propuesta BotGob · Guía Paso ${step.number}`;

  return {
    draftText,
    friendlyTip,
    sourceLabel,
  };
}

export function getBotGobGreeting(
  step: GuideStep,
  remainingInStep: number,
  totalRemaining: number,
  nextTarget: MissingQuestionTarget | null
): string {
  if (totalRemaining === 0) {
    return '¡Felicitaciones! Completaste los 62 campos de la Guía CEPAL. Ya puedes generar tus 7 recomendaciones finales.';
  }
  if (remainingInStep === 0 && nextTarget) {
    return `¡Excelente! Terminaste todos los campos del Paso ${step.number}. Podemos avanzar juntos al Paso ${nextTarget.step.number} (${nextTarget.step.shortTitle}).`;
  }
  if (nextTarget && nextTarget.step.number === step.number) {
    return `Te acompaño en el Paso ${step.number}: te faltan ${remainingInStep} campos. Haz clic en cualquier espacio vacío (o sigue con «${nextTarget.question.code} ${nextTarget.question.label}») y presiona Enter para autocompletar.`;
  }
  return `Estoy contigo paso a paso. Haz clic en un campo vacío y presiona Enter para aceptar mi borrador sugerido o editarlo a tu medida.`;
}

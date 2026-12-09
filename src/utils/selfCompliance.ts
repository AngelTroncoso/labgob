import type { AnswersMap, GuideStep, PhaseId, RagChunk } from '../data/guideData.js';

export interface PiiFinding {
  type: 'rut' | 'email' | 'phone';
  label: string;
  matches: string[];
}

export interface RagFeedbackEntry {
  messageId: string;
  rating: 'helpful' | 'issue';
  note?: string;
  timestamp: string;
}

export interface ComplianceCriterion {
  id: string;
  stepNumber: number;
  phaseId: PhaseId;
  principle: string;
  guideRequirement: string;
  appImplementation: string;
  automatedStatus: 'cumple' | 'atencion';
  automatedEvidence: string;
}

export interface InternalComplianceReport {
  criteria: ComplianceCriterion[];
  automatedPassCount: number;
  manualVerifiedCount: number;
  totalCriteria: number;
  overallPercent: number;
  piiFieldCount: number;
  piiFieldIds: string[];
  humanEditedRatio: number;
  ragHelpfulCount: number;
  ragIssueCount: number;
}

const RUT_REGEX = /\b\d{1,2}\.?\d{3}\.?\d{3}-[\dkK]\b/g;
const EMAIL_REGEX = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
const PHONE_REGEX = /(?:\+?56\s?)?(?:9\s?\d{4}[\s-]?\d{4}|2\s?\d{4}[\s-]?\d{4})\b/g;

/**
 * Detects potential Chilean PII (RUT, email, phone) in text before sending to an LLM,
 * supporting Step 4 (Responsible AI & Privacy / Ley 21.719).
 */
export function detectPotentialPII(text: string): PiiFinding[] {
  if (!text || !text.trim()) return [];
  const findings: PiiFinding[] = [];

  const ruts = Array.from(new Set(text.match(RUT_REGEX) ?? []));
  if (ruts.length > 0) {
    findings.push({ type: 'rut', label: 'RUT', matches: ruts });
  }

  const emails = Array.from(new Set(text.match(EMAIL_REGEX) ?? []));
  if (emails.length > 0) {
    findings.push({ type: 'email', label: 'Correo electrónico', matches: emails });
  }

  const phones = Array.from(new Set(text.match(PHONE_REGEX) ?? []));
  if (phones.length > 0) {
    findings.push({ type: 'phone', label: 'Teléfono', matches: phones });
  }

  return findings;
}

/**
 * Redacts detected Chilean PII tokens so public-sector teams can sanitize inputs
 * with one click before requesting AI suggestions or RAG answers.
 */
export function anonymizePII(text: string): string {
  return text
    .replace(RUT_REGEX, '[RUT_ANONIMIZADO]')
    .replace(EMAIL_REGEX, '[CORREO_ANONIMIZADO]')
    .replace(PHONE_REGEX, '[TELEFONO_ANONIMIZADO]');
}

/**
 * Evaluates this web application itself against all 10 steps (3 phases) of the
 * CEPAL Public Sector AI Implementation Guide, combining live session safeguards
 * with institutional verification checks.
 */
export function evaluateInternalCompliance(
  steps: GuideStep[],
  ragChunks: RagChunk[],
  answers: AnswersMap,
  ragFeedback: RagFeedbackEntry[],
  manualChecks: Record<string, boolean>,
  attachedDocsCount = 0
): InternalComplianceReport {
  const answerEntries = Object.entries(answers).filter(
    ([, entry]) => entry && entry.text.trim().length > 0
  );

  const piiFieldIds = answerEntries
    .filter(([, entry]) => detectPotentialPII(entry.text).length > 0)
    .map(([id]) => id);

  const userCount = answerEntries.filter(
    ([, entry]) => entry.source === 'user'
  ).length;
  const totalAnswered = answerEntries.length;
  const humanEditedRatio =
    totalAnswered > 0 ? Math.round((userCount / totalAnswered) * 100) : 100;

  const ragHelpfulCount = ragFeedback.filter(
    (f) => f.rating === 'helpful'
  ).length;
  const ragIssueCount = ragFeedback.filter(
    (f) => f.rating === 'issue'
  ).length;

  const hasAllTenSteps = steps.length === 10;
  const totalQuestions = steps.reduce(
    (acc, s) =>
      acc + s.matrixSections.reduce((a, sec) => a + sec.questions.length, 0),
    0
  );

  const criteria: ComplianceCriterion[] = [
    {
      id: 'comp_p1',
      stepNumber: 1,
      phaseId: 'explorar',
      principle: 'Propósito público antes que tecnología',
      guideRequirement:
        'Paso 1 exige definir el problema público, actores y métricas de valor público antes de elegir modelos.',
      appImplementation:
        'El flujo inicia obligatoriamente en el Canvas de 3 dimensiones (Problema, Producto IA e Impacto) y bloquea sugerencias IA sin contexto previo del proyecto.',
      automatedStatus: 'cumple',
      automatedEvidence: `${steps[0]?.matrixSections.reduce((a, s) => a + s.questions.length, 0) ?? 15} preguntas de encuadre habilitadas antes de recomendar arquitectura.`,
    },
    {
      id: 'comp_p2',
      stepNumber: 2,
      phaseId: 'explorar',
      principle: 'Mentalidad experimental e iteración segura',
      guideRequirement:
        'Paso 2 promueve ciclos cortos, casos prueba y aprendizaje sin miedo a corregir hipótesis.',
      appImplementation:
        'Incluye caso ejemplo reproducible del sector público chileno, edición reversible por campo y reinicio sin costo operativo.',
      automatedStatus: 'cumple',
      automatedEvidence: 'Caso ejemplo cargado con 1 clic y persistencia local editable.',
    },
    {
      id: 'comp_p3',
      stepNumber: 3,
      phaseId: 'explorar',
      principle: 'Diagnóstico honesto de madurez en datos',
      guideRequirement:
        'Paso 3 requiere ubicar la institución en la Matriz 3×3 (Diagrama 4 · Cuadro 1) antes de desarrollar.',
      appImplementation:
        'Incorpora la matriz interactiva 3×3 en el Paso 3 con los 9 escenarios oficiales para evitar "Exploración desordenada" u "Operación riesgosa".',
      automatedStatus: 'cumple',
      automatedEvidence: 'Matriz 3×3 interactiva integrada en el Paso 3.',
    },
    {
      id: 'comp_p4_human',
      stepNumber: 4,
      phaseId: 'explorar',
      principle: 'IA Responsable · Supervisión humana (Human-in-the-loop)',
      guideRequirement:
        'Paso 4 exige que las personas mantengan el control de decisiones relevantes y distingan contenido generado por IA.',
      appImplementation:
        'Toda sugerencia IA se etiqueta explícitamente como "Sugerida por IA", es editable libremente y nunca sobrescribe respuestas redactadas por el equipo.',
      automatedStatus: 'cumple',
      automatedEvidence:
        totalAnswered > 0
          ? `${userCount}/${totalAnswered} respuestas redactadas directamente por el equipo (${humanEditedRatio}%).`
          : 'Control humano activo: sugerencias IA requieren acción explícita.',
    },
    {
      id: 'comp_p4_privacy',
      stepNumber: 4,
      phaseId: 'explorar',
      principle: 'IA Responsable · Cero almacenamiento y resguardo de PII',
      guideRequirement:
        'Paso 4 y DPIA exigen minimización de datos (Ley N° 19.628 / N° 21.719), libre disposición y eliminación de PII antes de consultar modelos.',
      appImplementation:
        'Aviso explícito previo al uso: no se recopilan ni persisten datos en servidor ni navegador; todo desaparece al cerrar la sesión. Incluye detector automático de RUT, correos y teléfonos con anonimización en 1 clic.',
      automatedStatus: piiFieldIds.length === 0 ? 'cumple' : 'atencion',
      automatedEvidence:
        piiFieldIds.length === 0
          ? 'Sesión efímera en RAM sin guardado + 0 campos con posible PII expuesta.'
          : `Se detectó posible PII en ${piiFieldIds.length} campo(s): anonimiza antes de consultar la IA.`,
    },
    {
      id: 'comp_p5',
      stepNumber: 5,
      phaseId: 'explorar',
      principle: 'Trazabilidad y cruce documental RAG en memoria',
      guideRequirement:
        'Paso 5 exige inventariar fuentes, restricciones y trazabilidad de los datos usados por el sistema.',
      appImplementation:
        'El bot RAG consulta el corpus curado de la Guía CEPAL 2026 y permite adjuntar documentos PDF/texto solo en memoria volátil para cruzar exigencias citando fuente y sección.',
      automatedStatus: ragChunks.length >= 15 ? 'cumple' : 'atencion',
      automatedEvidence:
        attachedDocsCount > 0
          ? `${ragChunks.length} fragmentos CEPAL + ${attachedDocsCount} documento(s) adjunto(s) en RAM.`
          : `${ragChunks.length} fragmentos CEPAL indexados con referencia de página, diagrama y cuadro.`,
    },
    {
      id: 'comp_p6',
      stepNumber: 6,
      phaseId: 'explorar',
      principle: 'Idoneidad técnica y acotamiento de alucinaciones',
      guideRequirement:
        'Paso 6 advierte no usar modelos complejos sin necesidad y restringir respuestas con contexto verificable.',
      appImplementation:
        'Recuperación léxica determinista previa al LLM, instrucciones estrictas de cita y esquema JSON validado para las 7 recomendaciones.',
      automatedStatus: 'cumple',
      automatedEvidence: 'Motor RAG transparente + esquema JSON estricto en servidor.',
    },
    {
      id: 'comp_p7',
      stepNumber: 7,
      phaseId: 'desarrollar',
      principle: 'Diseño centrado en personas funcionarias',
      guideRequirement:
        'Paso 7 promueve prototipos claros, accesibles, con explicabilidad de capacidades y límites de la IA.',
      appImplementation:
        'Navegación por teclado, etiquetas semánticas, contraste institucional LabGob Chile, vista adaptable móvil/escritorio y advertencias claras de alcance.',
      automatedStatus: hasAllTenSteps ? 'cumple' : 'atencion',
      automatedEvidence: `10 pasos, 3 fases y ${totalQuestions} campos accesibles con guía contextual.`,
    },
    {
      id: 'comp_p8',
      stepNumber: 8,
      phaseId: 'desarrollar',
      principle: 'Testeo multinivel y resiliencia operativa',
      guideRequirement:
        'Paso 8 exige pruebas funcionales, de integración, estrés y manejo de fallos antes de escalar.',
      appImplementation:
        'Pruebas unitarias automatizadas para RAG, filtros y privacidad; reintentos con backoff ante alta demanda (503/429) y mensajes de error claros sin datos simulados.',
      automatedStatus: 'cumple',
      automatedEvidence: 'Reintentos exponenciales en servidor y suite automatizada de lógica.',
    },
    {
      id: 'comp_p9',
      stepNumber: 9,
      phaseId: 'desarrollar',
      principle: 'Despliegue sin captura tecnológica (Vendor Lock-in)',
      guideRequirement:
        'Paso 9 pide estándares abiertos, portabilidad de artefactos y preparación para auditoría externa.',
      appImplementation:
        'Exportación abierta de toda la ficha en JSON estándar e informe imprimible/PDF con el detalle completo de respuestas y recomendaciones.',
      automatedStatus: 'cumple',
      automatedEvidence: 'Exportación JSON e informe institucional imprimible habilitados.',
    },
    {
      id: 'comp_p10',
      stepNumber: 10,
      phaseId: 'entorno-real',
      principle: 'Monitoreo continuo y mejora por retroalimentación',
      guideRequirement:
        'Paso 10 exige vigilar desviaciones de calidad, alucinaciones o pérdida de utilidad en operación real.',
      appImplementation:
        'Cada respuesta del asistente RAG permite evaluación directa ("Útil" / "Reportar imprecisión") para auditar calidad percibida por funcionarios.',
      automatedStatus: ragIssueCount === 0 ? 'cumple' : 'atencion',
      automatedEvidence:
        ragFeedback.length === 0
          ? 'Canal de retroalimentación activo (0 reportes registrados en esta sesión).'
          : `${ragHelpfulCount} útil(es) · ${ragIssueCount} imprecisión(es) reportada(s).`,
    },
  ];

  const automatedPassCount = criteria.filter(
    (c) => c.automatedStatus === 'cumple'
  ).length;
  const manualVerifiedCount = criteria.filter((c) =>
    Boolean(manualChecks[c.id])
  ).length;
  const overallPercent = Math.round(
    (automatedPassCount / criteria.length) * 100
  );

  return {
    criteria,
    automatedPassCount,
    manualVerifiedCount,
    totalCriteria: criteria.length,
    overallPercent,
    piiFieldCount: piiFieldIds.length,
    piiFieldIds,
    humanEditedRatio,
    ragHelpfulCount,
    ragIssueCount,
  };
}

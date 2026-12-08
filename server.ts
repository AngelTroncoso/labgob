import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  GUIDE_STEPS,
  RAG_CHUNKS,
  type AnswersMap,
} from './src/data/guideData.ts';
import {
  buildUserContextSummary,
  computeProgressMetrics,
} from './src/utils/rag.ts';
import {
  retrieveCombinedChunks,
  retrieveCustomChunks,
  type CustomRagChunk,
} from './src/utils/customRag.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_NAME = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY no está configurada en el entorno del servidor.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isTransientGeminiError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err);
  return (
    raw.includes('503') ||
    raw.includes('UNAVAILABLE') ||
    raw.includes('429') ||
    raw.includes('RESOURCE_EXHAUSTED') ||
    raw.includes('ECONNRESET') ||
    raw.includes('ETIMEDOUT') ||
    raw.includes('fetch failed')
  );
}

async function generateWithRetry(
  ai: GoogleGenAI,
  params: Parameters<GoogleGenAI['models']['generateContent']>[0],
  maxAttempts = 3
) {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await ai.models.generateContent(params);
    } catch (err) {
      lastError = err;
      if (attempt < maxAttempts && isTransientGeminiError(err)) {
        const delayMs = 800 * Math.pow(2, attempt - 1);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

function extractGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('GEMINI_API_KEY')) {
    return { status: 503, message: raw };
  }
  if (raw.includes('403') || raw.includes('PERMISSION_DENIED')) {
    return {
      status: 403,
      message:
        'Acceso denegado a la API de Gemini. Verifique la clave en Settings > Secrets.',
    };
  }
  if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message:
        'Límite de solicitudes alcanzado temporalmente. Intente nuevamente en unos segundos.',
    };
  }
  if (raw.includes('503') || raw.includes('UNAVAILABLE')) {
    return {
      status: 503,
      message:
        'El servicio de IA experimenta alta demanda temporalmente. Intente nuevamente en unos segundos.',
    };
  }
  return {
    status: 500,
    message:
      'No fue posible completar la consulta de IA en este momento. Intente nuevamente.',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/rag-chat', async (req, res) => {
    try {
      const {
        message,
        history = [],
        activeStepNumber,
        answers = {},
        customChunks = [],
      } = req.body as {
        message?: string;
        history?: Array<{ role: 'user' | 'assistant'; content: string }>;
        activeStepNumber?: number;
        answers?: AnswersMap;
        customChunks?: CustomRagChunk[];
      };

      if (!message || typeof message !== 'string' || !message.trim()) {
        return res
          .status(400)
          .json({ error: 'Debe ingresar una consulta para el asistente.' });
      }

      const safeCustomChunks = Array.isArray(customChunks)
        ? customChunks.slice(0, 60)
        : [];

      const combined = retrieveCombinedChunks(
        message,
        RAG_CHUNKS,
        safeCustomChunks,
        activeStepNumber,
        4,
        3
      );

      const guideContext = combined.guideChunks
        .map(
          (chunk, idx) =>
            `[Guía CEPAL ${idx + 1}: ${chunk.title} | ${chunk.pageRef}]\n${chunk.content}`
        )
        .join('\n\n');

      const customDocContext =
        combined.customChunks.length > 0
          ? combined.customChunks
              .map(
                (chunk, idx) =>
                  `[Documento Adjunto ${idx + 1}: ${chunk.docName} | ${chunk.pageRef}]\n${chunk.content}`
              )
              .join('\n\n')
          : '';

      const userProjectSummary = buildUserContextSummary(GUIDE_STEPS, answers);
      const activeStep = GUIDE_STEPS.find((s) => s.number === activeStepNumber);

      const conversationHistory = Array.isArray(history)
        ? history
            .slice(-6)
            .map(
              (h) =>
                `${h.role === 'user' ? 'Usuario' : 'Asistente'}: ${h.content}`
            )
            .join('\n')
        : '';

      const systemInstruction = [
        'Eres el asistente metodológico del Laboratorio de Gobierno del Estado de Chile para la implementación de proyectos de Inteligencia Artificial de valor público, basado estrictamente en la "Guía de implementación de proyectos de inteligencia artificial en el sector público" (CEPAL / Laboratorio de Transformación Digital / GIZ, 2026).',
        'Reglas de respuesta:',
        '1. Responde en español claro, preciso y práctico para equipos e iniciativas de libre disposición.',
        '2. Basa tus respuestas en los fragmentos recuperados de la Guía CEPAL (RAG) y, cuando el usuario haya adjuntado documentos de referencia, CRUZA explícitamente ambos textos identificando coincidencias, requisitos adicionales o brechas entre el documento adjunto y la Guía CEPAL.',
        '3. Cita explícitamente el paso, diagrama, cuadro o página de la Guía CEPAL y el nombre/sección del documento adjunto cuando respalden tu respuesta.',
        '4. Si el usuario ya ingresó información sobre su proyecto en las matrices, conéctala con la orientación metodológica sin inventar datos que el usuario no proporcionó.',
        '5. Mantén respuestas estructuradas, concretas y accionables (máximo 240 palabras salvo que se pida detalle).',
      ].join('\n');

      const prompt = [
        '### FRAGMENTOS RECUPERADOS DE LA GUÍA CEPAL (RAG):',
        guideContext,
        customDocContext
          ? `\n### FRAGMENTOS DE DOCUMENTOS ADJUNTOS POR EL USUARIO (CRUCE RAG):\n${customDocContext}`
          : '',
        activeStep
          ? `\n### PASO ACTUAL DEL USUARIO:\nPaso ${activeStep.number}: ${activeStep.title} (${activeStep.trl} · ${activeStep.sourceRef})`
          : '',
        userProjectSummary
          ? `\n### ANTECEDENTES DEL PROYECTO INGRESADOS POR EL USUARIO:\n${userProjectSummary}`
          : '\n### ANTECEDENTES DEL PROYECTO:\nEl usuario aún no ha completado respuestas en la matriz.',
        conversationHistory
          ? `\n### HISTORIAL RECIENTE:\n${conversationHistory}`
          : '',
        `\n### PREGUNTA ACTUAL DEL USUARIO:\n${message.trim()}`,
      ]
        .filter(Boolean)
        .join('\n');

      const ai = getGeminiClient();
      const response = await generateWithRetry(ai, {
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const answer = response.text?.trim();
      if (!answer) {
        return res.status(502).json({
          error: 'El modelo no devolvió contenido para esta consulta.',
        });
      }

      const citations = [
        ...combined.customChunks.map((chunk) => ({
          id: chunk.id,
          title: chunk.title,
          pageRef: chunk.pageRef,
          stepNumber: null,
        })),
        ...combined.guideChunks.map((chunk) => ({
          id: chunk.id,
          title: chunk.title,
          pageRef: chunk.pageRef,
          stepNumber: chunk.stepNumber ?? null,
        })),
      ];

      return res.json({
        answer,
        citations,
      });
    } catch (err) {
      const { status, message } = extractGeminiError(err);
      return res.status(status).json({ error: message });
    }
  });

  app.post('/api/suggest-answer', async (req, res) => {
    try {
      const {
        stepNumber,
        questionId,
        answers = {},
        customChunks = [],
      } = req.body as {
        stepNumber?: number;
        questionId?: string;
        answers?: AnswersMap;
        customChunks?: CustomRagChunk[];
      };

      const step = GUIDE_STEPS.find((s) => s.number === stepNumber);
      if (!step) {
        return res.status(400).json({ error: 'Paso no válido.' });
      }

      const targetSection = step.matrixSections.find((sec) =>
        sec.questions.some((q) => q.id === questionId)
      );
      const targetQuestion = targetSection?.questions.find(
        (q) => q.id === questionId
      );

      if (!targetSection || !targetQuestion) {
        return res.status(400).json({ error: 'Pregunta no encontrada.' });
      }

      const priorContext = buildUserContextSummary(
        GUIDE_STEPS,
        answers,
        questionId
      );
      const safeCustomChunks = Array.isArray(customChunks)
        ? customChunks.slice(0, 60)
        : [];

      if (!priorContext.trim() && safeCustomChunks.length === 0) {
        return res.status(400).json({
          error:
            'Responde primero al menos una pregunta previa (o adjunta un documento de referencia en el asistente RAG) para que la IA sugiera una respuesta coherente con tu proyecto.',
        });
      }

      const combined = retrieveCombinedChunks(
        `${step.title} ${targetQuestion.label} ${targetQuestion.prompt}`,
        RAG_CHUNKS,
        safeCustomChunks,
        step.number,
        3,
        2
      );

      const guideContext = combined.guideChunks
        .map((chunk) => `[${chunk.title} | ${chunk.pageRef}]: ${chunk.content}`)
        .join('\n\n');

      const customDocContext =
        combined.customChunks.length > 0
          ? combined.customChunks
              .map(
                (chunk) =>
                  `[Doc. adjunto: ${chunk.docName} | ${chunk.pageRef}]: ${chunk.content}`
              )
              .join('\n\n')
          : '';

      const systemInstruction = [
        'Eres un especialista senior en implementación de proyectos de IA en el sector público chileno (Laboratorio de Gobierno · Estado de Chile), siguiendo la Guía CEPAL 2026.',
        'Tu tarea es redactar una RESPUESTA SUGERIDA lista para ser editada dentro del campo de la matriz de preguntas.',
        'Reglas:',
        '1. Debe ser coherente y específica respecto a la información previamente ingresada por el usuario y/o sus documentos adjuntos.',
        '2. Debe aplicar rigurosamente los conceptos, métricas, artefactos o criterios técnicos/éticos de la Guía CEPAL para ese paso.',
        '3. Escribe directamente el texto sugerido de la respuesta en primera persona plural institucional (ej. "Definiremos...", "Se implementará..."), sin preámbulos como "Aquí tienes una sugerencia:" ni comillas externas.',
        '4. Extensión concisa y sustantiva: 2 a 4 oraciones concretas (entre 40 y 95 palabras).',
      ].join('\n');

      const prompt = [
        `### CONTEXTO DE LA GUÍA CEPAL:\n${guideContext}`,
        customDocContext
          ? `\n### DOCUMENTOS ADJUNTOS DEL PROYECTO:\n${customDocContext}`
          : '',
        priorContext.trim()
          ? `\n### INFORMACIÓN ANTERIORMENTE ENTREGADA POR EL USUARIO:\n${priorContext}`
          : '',
        `\n### CAMPO VACÍO A COMPLETAR:`,
        `Paso ${step.number}: ${step.title}`,
        `Sección: ${targetSection.title}`,
        `Campo (${targetQuestion.code}): ${targetQuestion.label}`,
        `Pregunta: ${targetQuestion.prompt}`,
        `Criterio guía: ${targetQuestion.hint}`,
        targetQuestion.quickOptions
          ? `Opciones de referencia en la guía: ${targetQuestion.quickOptions.join(', ')}`
          : '',
      ]
        .filter(Boolean)
        .join('\n');

      const ai = getGeminiClient();
      const response = await generateWithRetry(ai, {
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const suggestedText = response.text?.trim();
      if (!suggestedText) {
        return res
          .status(502)
          .json({ error: 'No se pudo generar una respuesta sugerida.' });
      }

      return res.json({ suggestedText });
    } catch (err) {
      const { status, message } = extractGeminiError(err);
      return res.status(status).json({ error: message });
    }
  });

  app.post('/api/recommendations', async (req, res) => {
    try {
      const { answers = {}, customChunks = [] } = req.body as {
        answers?: AnswersMap;
        customChunks?: CustomRagChunk[];
      };
      const progress = computeProgressMetrics(GUIDE_STEPS, answers);
      const projectSummary = buildUserContextSummary(GUIDE_STEPS, answers);

      if (progress.answeredCount === 0) {
        return res.status(400).json({
          error:
            'Completa al menos algunas respuestas en las matrices de los 10 pasos antes de generar las 7 recomendaciones personalizadas.',
        });
      }

      const gaps = GUIDE_STEPS.filter(
        (s) => (progress.byStep[s.number]?.answered ?? 0) === 0
      ).map((s) => `Paso ${s.number} (${s.shortTitle})`);

      const ragSummary = RAG_CHUNKS.map(
        (c) => `- ${c.title} (${c.pageRef}): ${c.content}`
      ).join('\n');

      const safeCustomChunks = Array.isArray(customChunks)
        ? customChunks.slice(0, 60)
        : [];
      const customHighlights =
        safeCustomChunks.length > 0
          ? retrieveCustomChunks(
              `${projectSummary} riesgos ética datos arquitectura normativa`,
              safeCustomChunks,
              4
            )
              .map((c) => `- [${c.docName} | ${c.pageRef}]: ${c.content}`)
              .join('\n')
          : '';

      const systemInstruction = [
        'Eres el Comité Técnico de IA del Laboratorio de Gobierno del Estado de Chile.',
        'Con base en la Guía CEPAL 2026, en la matriz respondida por el equipo y en los documentos adjuntos (si existen), entrega EXACTAMENTE 7 recomendaciones estratégicas, técnicas, éticas y operativas concretas para asegurar que este proyecto genere valor público real y llegue a producción de forma responsable.',
        'Cada recomendación debe conectar explícitamente con el proyecto descrito por el usuario, cruzar información con sus documentos adjuntos cuando corresponda, señalar las brechas detectadas si faltan pasos por responder, y citar la referencia exacta de la Guía CEPAL (Paso, Diagrama o Cuadro).',
      ].join('\n');

      const prompt = [
        `### RESUMEN DE AVANCE DEL PROYECTO:`,
        `Preguntas respondidas: ${progress.answeredCount} de ${progress.totalQuestions} (${progress.completionPercent}%).`,
        `Respondidas por usuario: ${progress.userAnsweredCount} · Sugeridas/validadas por IA: ${progress.aiSuggestedCount}.`,
        gaps.length > 0
          ? `Pasos sin respuestas aún: ${gaps.join(', ')}.`
          : 'Todos los pasos cuentan con al menos una respuesta.',
        `\n### RESPUESTAS INGRESADAS POR EL EQUIPO:\n${projectSummary}`,
        customHighlights
          ? `\n### EXTRACTOS DE DOCUMENTOS ADJUNTOS (CRUCE RAG):\n${customHighlights}`
          : '',
        `\n### MARCO DE REFERENCIA GUÍA CEPAL:\n${ragSummary}`,
      ]
        .filter(Boolean)
        .join('\n');

      const ai = getGeminiClient();
      const response = await generateWithRetry(ai, {
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                number: { type: Type.INTEGER },
                title: { type: Type.STRING },
                category: { type: Type.STRING },
                priority: { type: Type.STRING },
                rationale: { type: Type.STRING },
                actionStep: { type: Type.STRING },
                guideReference: { type: Type.STRING },
              },
              required: [
                'number',
                'title',
                'category',
                'priority',
                'rationale',
                'actionStep',
                'guideReference',
              ],
            },
          },
        },
      });

      const rawText = (response.text ?? '[]').trim();
      const parsed = JSON.parse(rawText);
      const recommendations = Array.isArray(parsed)
        ? parsed.slice(0, 7).map((rec, idx) => ({
            number: idx + 1,
            title: String(rec.title ?? `Recomendación ${idx + 1}`),
            category: String(rec.category ?? 'Gobernanza y Valor Público'),
            priority:
              rec.priority === 'Alta' ||
              rec.priority === 'Media' ||
              rec.priority === 'Estratégica'
                ? rec.priority
                : 'Alta',
            rationale: String(rec.rationale ?? ''),
            actionStep: String(rec.actionStep ?? ''),
            guideReference: String(rec.guideReference ?? 'Guía CEPAL 2026'),
          }))
        : [];

      if (recommendations.length !== 7) {
        return res.status(502).json({
          error:
            'El modelo no devolvió las 7 recomendaciones estructuradas esperadas. Intente nuevamente.',
        });
      }

      return res.json({ recommendations });
    } catch (err) {
      const { status, message } = extractGeminiError(err);
      return res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

import React, { useState, useRef, useEffect } from 'react';
import {
  BookOpen,
  Send,
  X,
  ArrowUpRight,
  ThumbsUp,
  Flag,
  ShieldAlert,
  Paperclip,
  FileText,
  Trash2,
  Plus,
} from 'lucide-react';
import type { AnswersMap, GuideStep } from '../data/guideData';
import {
  anonymizePII,
  detectPotentialPII,
  type RagFeedbackEntry,
} from '../utils/selfCompliance';
import {
  buildAttachedDocument,
  type AttachedDocument,
  type CustomRagChunk,
} from '../utils/customRag';
import { extractTextFromBrowserFile } from '../utils/extractFileText';

interface Citation {
  id: string;
  title: string;
  pageRef: string;
  stepNumber: number | null;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  citations?: Citation[];
}

interface RagAssistantPanelProps {
  activeStep: GuideStep;
  answers: AnswersMap;
  attachedDocs: AttachedDocument[];
  customChunks: CustomRagChunk[];
  onAddDocument: (doc: AttachedDocument) => void;
  onRemoveDocument: (docId: string) => void;
  onAnonymizeDocument: (docId: string) => void;
  onJumpToStep: (stepNumber: number) => void;
  ragFeedback: RagFeedbackEntry[];
  onRateMessage: (messageId: string, rating: 'helpful' | 'issue') => void;
  isDrawerOpen?: boolean;
  onCloseDrawer?: () => void;
}

export const RagAssistantPanel: React.FC<RagAssistantPanelProps> = ({
  activeStep,
  answers,
  attachedDocs,
  customChunks,
  onAddDocument,
  onRemoveDocument,
  onAnonymizeDocument,
  onJumpToStep,
  ragFeedback,
  onRateMessage,
  isDrawerOpen = false,
  onCloseDrawer,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Soy el asistente metodológico RAG basado en la Guía de Implementación de IA en el Sector Público (CEPAL / GIZ). Puedo responder dudas normativas, técnicas o de gobernanza y orientarte paso a paso según lo que ya ingresaste en tu matriz.',
      citations: [
        {
          id: 'intro-cepal',
          title: 'Ruta práctica de 3 fases y 10 pasos',
          pageRef: 'Págs. 6–15',
          stepNumber: null,
        },
      ],
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [docsOpen, setDocsOpen] = useState(false);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteTitle, setPasteTitle] = useState('');
  const [pasteBody, setPasteBody] = useState('');
  const [docLoading, setDocLoading] = useState(false);
  const [docError, setDocError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const messagesContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (messages.length > 1 || isLoading) {
      const container = messagesContainerRef.current;
      if (container) {
        container.scrollTop = container.scrollHeight;
      }
    }
  }, [messages, isLoading]);

  function renderFormattedContent(text: string) {
    const lines = text.split('\n');
    return lines.map((line, lineIdx) => {
      const parts = line.split(/(\*\*[^*]+\*\*)/g);
      return (
        <span key={lineIdx} className="block min-h-[1.25em]">
          {parts.map((part, partIdx) => {
            if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
              return (
                <strong key={partIdx} className="font-semibold text-slate-900">
                  {part.slice(2, -2)}
                </strong>
              );
            }
            return <React.Fragment key={partIdx}>{part}</React.Fragment>;
          })}
        </span>
      );
    });
  }

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;

    setError(null);
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/rag-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory
            .filter((m) => m.id !== 'welcome')
            .map((m) => ({ role: m.role, content: m.content })),
          activeStepNumber: activeStep.number,
          answers,
          customChunks,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'No se pudo obtener respuesta del bot.');
      }

      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: data.answer,
        citations: data.citations || [],
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Error inesperado al consultar el asistente RAG.'
      );
    } finally {
      setIsLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void sendMessage(input);
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setDocError(null);
    setDocLoading(true);
    try {
      const { text, sourceKind } = await extractTextFromBrowserFile(file);
      if (!text.trim()) {
        throw new Error(
          'No se encontró texto legible en el archivo (verifica que el PDF contenga texto seleccionable).'
        );
      }
      const doc = buildAttachedDocument(
        `doc_${Date.now()}`,
        file.name,
        sourceKind,
        text
      );
      onAddDocument(doc);
      setDocsOpen(true);
    } catch (err) {
      setDocError(
        err instanceof Error
          ? err.message
          : 'No fue posible procesar el documento en memoria.'
      );
    } finally {
      setDocLoading(false);
    }
  }

  function handleAddPastedText() {
    if (!pasteBody.trim()) return;
    setDocError(null);
    const doc = buildAttachedDocument(
      `doc_${Date.now()}`,
      pasteTitle.trim() || 'Extracto normativo / técnico',
      'pegado',
      pasteBody
    );
    onAddDocument(doc);
    setPasteTitle('');
    setPasteBody('');
    setPasteOpen(false);
    setDocsOpen(true);
  }

  const panelContent = (
    <div className="bg-white border border-slate-200 rounded-lg flex flex-col h-full max-h-[calc(100vh-8.5rem)] xl:sticky xl:top-20">
      {/* Header */}
      <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-sm font-semibold text-slate-900">
            Asistente RAG · Guía CEPAL
          </h2>
          <p className="text-xs text-slate-500">
            Contexto activo: Paso {activeStep.number} · {activeStep.shortTitle}
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setDocsOpen((prev) => !prev)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              attachedDocs.length > 0
                ? 'text-[#0F4C81] bg-[#0F4C81]/8 border-[#0F4C81]/30'
                : 'text-slate-700 bg-white border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Paperclip className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {attachedDocs.length > 0
                ? `Docs (${attachedDocs.length})`
                : 'Adjuntar RAG'}
            </span>
          </button>
          {onCloseDrawer && (
            <button
              type="button"
              onClick={onCloseDrawer}
              aria-label="Cerrar asistente RAG"
              className="xl:hidden p-2 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Custom Documents Cross-RAG Panel */}
      {(docsOpen || attachedDocs.length > 0) && (
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/80 space-y-2.5">
          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold text-slate-700">
              Documentos adjuntos para cruce RAG (solo en memoria)
            </div>
            <div className="flex items-center gap-3">
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.txt,.md,.csv,.json"
                onChange={(e) => void handleFileSelect(e)}
                className="sr-only"
                id="rag-doc-upload"
              />
              <button
                type="button"
                disabled={docLoading}
                onClick={() => fileInputRef.current?.click()}
                className="text-[11px] font-semibold text-[#0F4C81] hover:underline cursor-pointer disabled:opacity-50"
              >
                {docLoading ? 'Leyendo...' : '+ Subir PDF / TXT'}
              </button>
              <button
                type="button"
                onClick={() => setPasteOpen((prev) => !prev)}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <Plus className="w-3 h-3" aria-hidden="true" />
                <span>Pegar texto</span>
              </button>
            </div>
          </div>

          {docError && (
            <div className="text-[11px] text-red-700 bg-red-50 border border-red-200 rounded px-2.5 py-1.5">
              {docError}
            </div>
          )}

          {pasteOpen && (
            <div className="bg-white border border-slate-200 rounded-md p-2.5 space-y-2">
              <input
                type="text"
                value={pasteTitle}
                onChange={(e) => setPasteTitle(e.target.value)}
                placeholder="Título (ej. Resolución o Bases técnicas)"
                className="w-full text-xs border border-slate-200 rounded px-2.5 py-1.5 text-slate-900 focus:outline-none focus:border-[#0F4C81]"
              />
              <textarea
                rows={3}
                value={pasteBody}
                onChange={(e) => setPasteBody(e.target.value)}
                placeholder="Pega aquí artículos, requisitos o contexto institucional para cruzarlo con la Guía CEPAL..."
                className="w-full text-xs border border-slate-200 rounded px-2.5 py-1.5 text-slate-900 focus:outline-none focus:border-[#0F4C81]"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPasteOpen(false)}
                  className="text-[11px] text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={!pasteBody.trim()}
                  onClick={handleAddPastedText}
                  className="px-2.5 py-1 text-[11px] font-semibold text-white bg-[#0F4C81] hover:bg-[#0A3A63] disabled:bg-slate-300 rounded cursor-pointer"
                >
                  Agregar al cruce
                </button>
              </div>
            </div>
          )}

          {attachedDocs.length === 0 ? (
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Adjunta archivos PDF, TXT, MD, CSV o pega texto normativo para cruzar requisitos con la Guía CEPAL. Se procesan localmente y desaparecen al cerrar.
            </p>
          ) : (
            <ul className="space-y-1.5 max-h-32 overflow-y-auto">
              {attachedDocs.map((doc) => (
                <li
                  key={doc.id}
                  className="bg-white border border-slate-200 rounded px-2.5 py-1.5 text-[11px] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-slate-800 truncate flex items-center gap-1">
                      <FileText className="w-3 h-3 text-[#0F4C81] shrink-0" aria-hidden="true" />
                      <span className="truncate">{doc.name}</span>
                    </div>
                    <div className="text-[10px] text-slate-500 flex items-center gap-2">
                      <span>{doc.chunkCount} secciones</span>
                      {doc.piiCount > 0 && (
                        <button
                          type="button"
                          onClick={() => onAnonymizeDocument(doc.id)}
                          className="text-amber-800 font-semibold underline cursor-pointer"
                        >
                          {doc.piiCount} posible PII · Anonimizar
                        </button>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveDocument(doc.id)}
                    aria-label={`Quitar ${doc.name}`}
                    className="p-1 text-slate-400 hover:text-red-700 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Starter prompts for current step */}
      <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/70">
        <div className="text-[11px] font-medium text-slate-500 mb-2">
          Preguntas sugeridas para el Paso {activeStep.number}
        </div>
        <div className="flex flex-col gap-1.5">
          {attachedDocs.length > 0 && (
            <button
              type="button"
              disabled={isLoading}
              onClick={() =>
                void sendMessage(
                  `Cruza los documentos adjuntos con los criterios del Paso ${activeStep.number} (${activeStep.shortTitle}) de la Guía CEPAL e indica brechas o exigencias clave.`
                )
              }
              className="text-left text-xs font-medium text-[#0F4C81] bg-[#0F4C81]/6 border border-[#0F4C81]/30 hover:border-[#0F4C81] rounded-md px-2.5 py-1.5 transition-colors cursor-pointer disabled:opacity-50"
            >
              Cruzar documentos adjuntos con el Paso {activeStep.number}
            </button>
          )}
          {activeStep.suggestedPrompts.map((q) => (
            <button
              key={q}
              type="button"
              disabled={isLoading}
              onClick={() => void sendMessage(q)}
              className="text-left text-xs text-slate-700 hover:text-[#0F4C81] bg-white border border-slate-200 hover:border-[#0F4C81]/50 rounded-md px-2.5 py-1.5 transition-colors cursor-pointer disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Messages */}
      <div
        ref={messagesContainerRef}
        className="flex-1 overflow-y-auto px-4 py-4 space-y-4 min-h-[260px]"
        aria-live="polite"
      >
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${
              msg.role === 'user' ? 'items-end' : 'items-start'
            }`}
          >
            <div className="text-[11px] font-medium text-slate-500 mb-1">
              {msg.role === 'user' ? 'Tu consulta' : 'Asistente Guía IA'}
            </div>
            <div
              className={`rounded-lg px-3.5 py-2.5 text-sm leading-relaxed max-w-[95%] ${
                msg.role === 'user'
                  ? 'bg-[#0F4C81] text-white whitespace-pre-wrap'
                  : 'bg-slate-50 border border-slate-200 text-slate-800'
              }`}
            >
              {msg.role === 'assistant'
                ? renderFormattedContent(msg.content)
                : msg.content}
            </div>
            {msg.role === 'assistant' &&
              msg.citations &&
              msg.citations.length > 0 && (
                <div className="mt-2 flex flex-col gap-1 w-full">
                  <div className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
                    <BookOpen className="w-3 h-3" aria-hidden="true" />
                    <span>Fuentes recuperadas de la guía</span>
                  </div>
                  <div className="flex flex-col gap-1">
                    {msg.citations.slice(0, 3).map((cit) => (
                      <div
                        key={cit.id}
                        className="text-[11px] text-slate-600 flex items-center justify-between gap-2 bg-white border border-slate-200/80 rounded px-2 py-1"
                      >
                        <span className="truncate">
                          {cit.title} · <span className="text-slate-500">{cit.pageRef}</span>
                        </span>
                        {cit.stepNumber && (
                          <button
                            type="button"
                            onClick={() => onJumpToStep(cit.stepNumber!)}
                            className="shrink-0 text-[#0F4C81] hover:underline font-medium inline-flex items-center gap-0.5 cursor-pointer"
                          >
                            <span>Ir al Paso {cit.stepNumber}</span>
                            <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

            {msg.role === 'assistant' && msg.id !== 'welcome' && (
              <div className="mt-2 flex items-center gap-3 text-[11px] text-slate-500">
                <span>Control de calidad (Paso 10):</span>
                {(() => {
                  const currentRating = ragFeedback.find(
                    (f) => f.messageId === msg.id
                  )?.rating;
                  return (
                    <>
                      <button
                        type="button"
                        onClick={() => onRateMessage(msg.id, 'helpful')}
                        aria-pressed={currentRating === 'helpful'}
                        className={`inline-flex items-center gap-1 cursor-pointer transition-colors ${
                          currentRating === 'helpful'
                            ? 'text-emerald-700 font-semibold'
                            : 'hover:text-slate-800'
                        }`}
                      >
                        <ThumbsUp className="w-3 h-3" aria-hidden="true" />
                        <span>Útil</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onRateMessage(msg.id, 'issue')}
                        aria-pressed={currentRating === 'issue'}
                        className={`inline-flex items-center gap-1 cursor-pointer transition-colors ${
                          currentRating === 'issue'
                            ? 'text-amber-800 font-semibold'
                            : 'hover:text-amber-800'
                        }`}
                      >
                        <Flag className="w-3 h-3" aria-hidden="true" />
                        <span>Reportar imprecisión</span>
                      </button>
                    </>
                  );
                })()}
              </div>
            )}
          </div>
        ))}

        {isLoading && (
          <div className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5">
            Consultando fragmentos de la guía CEPAL y contexto de tu proyecto...
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2"
          >
            {error}
          </div>
        )}
      </div>

      {/* Input */}
      <form
        onSubmit={handleSubmit}
        className="p-3 border-t border-slate-200 bg-white rounded-b-lg"
      >
        {(() => {
          const inputPii = detectPotentialPII(input);
          if (inputPii.length === 0) return null;
          return (
            <div className="mb-2 flex items-center justify-between gap-2 bg-amber-50 border border-amber-200 text-amber-950 rounded px-2.5 py-1.5 text-[11px]">
              <span className="inline-flex items-center gap-1">
                <ShieldAlert className="w-3 h-3 text-amber-700 shrink-0" aria-hidden="true" />
                <span>Posible PII ({inputPii.map((p) => p.label).join(', ')}).</span>
              </span>
              <button
                type="button"
                onClick={() => setInput(anonymizePII(input))}
                className="font-semibold text-[#0F4C81] hover:underline cursor-pointer shrink-0"
              >
                Anonimizar
              </button>
            </div>
          );
        })()}
        <label htmlFor="rag-chat-input" className="sr-only">
          Escribe una pregunta sobre la guía CEPAL o tu proyecto
        </label>
        <div className="flex items-end gap-2">
          <textarea
            id="rag-chat-input"
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void sendMessage(input);
              }
            }}
            placeholder="Pregunta sobre pasos, riesgos, DPIA, RAG, prototipos..."
            className="flex-1 resize-none text-sm bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#0F4C81]"
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            aria-label="Enviar consulta al asistente RAG"
            className="px-3.5 py-2.5 bg-[#0F4C81] hover:bg-[#0A3A63] disabled:bg-slate-300 text-white rounded-md transition-colors cursor-pointer shrink-0"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </form>
    </div>
  );

  return (
    <>
      {/* Desktop persistent right rail */}
      <div className="hidden xl:block h-full">{panelContent}</div>

      {/* Mobile / Tablet overlay drawer */}
      {isDrawerOpen && (
        <div
          className="xl:hidden fixed inset-0 z-50 bg-slate-900/40 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Asistente RAG Guía CEPAL"
        >
          <div className="w-full max-w-md h-full p-3 bg-slate-100">
            {panelContent}
          </div>
        </div>
      )}
    </>
  );
};

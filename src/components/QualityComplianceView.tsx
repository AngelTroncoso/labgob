import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  Printer,
  FileDown,
  ShieldCheck,
} from 'lucide-react';
import {
  GUIDE_PHASES,
  GUIDE_STEPS,
  RAG_CHUNKS,
  type AnswersMap,
  type PhaseId,
} from '../data/guideData';
import {
  evaluateInternalCompliance,
  type RagFeedbackEntry,
} from '../utils/selfCompliance';
import { LabGobLogo } from './LabGobLogo';

interface QualityComplianceViewProps {
  answers: AnswersMap;
  attachedDocsCount: number;
  ragFeedback: RagFeedbackEntry[];
  manualChecks: Record<string, boolean>;
  onToggleManualCheck: (criterionId: string) => void;
  onBackToMatrix: (stepNumber?: number) => void;
}

const IMPROVEMENT_ROADMAP = [
  {
    code: 'M1',
    title: 'Soporte ampliado de documentos locales (DOCX, XLSX) en cruce RAG',
    detail:
      'Ampliar la lectura 100% en memoria del navegador para adjuntar planillas de datos, matrices previas o documentos Word sin subir archivos a servidores.',
    guideRef: 'Paso 5 (Mapeo de datos) y Paso 6 (RAG acotado)',
  },
  {
    code: 'M2',
    title: 'Borradores descargables de DPIA y Bases Técnicas sin registro',
    detail:
      'Transformar las respuestas del Paso 4 y Paso 9 en plantillas listas para descargar (Evaluación de Impacto en Protección de Datos y requisitos técnicos de contratación) manteniendo cero retención en línea.',
    guideRef: 'Paso 4 (DPIA) y Paso 9 (Escalamiento)',
  },
  {
    code: 'M3',
    title: 'Anonimizador avanzado de nombres propios y direcciones antes del LLM',
    detail:
      'Complementar el detector de RUT, correos y teléfonos con detección local de nombres y domicilios en textos largos o documentos adjuntos antes de cruzar información.',
    guideRef: 'Paso 4 (Privacidad por diseño · Ley N° 21.719)',
  },
  {
    code: 'M4',
    title: 'Validación externa de accesibilidad WCAG 2.1 AA y prueba en primera línea',
    detail:
      'Ejecutar sesiones de testeo de usabilidad (UAT) con equipos municipales, regionales y sociedad civil, verificando compatibilidad con lectores de pantalla y conexiones lentas.',
    guideRef: 'Paso 7 (Prototipo) y Paso 8 (UAT)',
  },
  {
    code: 'M5',
    title: 'Puertas de revisión colegiada descargables (Go/No-Go entre Fases I, II y III)',
    detail:
      'Generar actas de avance firmables offline al cerrar Exploración (TRL 1–3) y Desarrollo (TRL 4–6) para equipos que trabajan sin cuentas centralizadas.',
    guideRef: 'Checklist de Exploración (Pág. 7) y Paso 2',
  },
  {
    code: 'M6',
    title: 'Despliegue opcional en nube privada institucional (para organismos que requieran bitácora)',
    detail:
      'Mantener esta versión abierta y efímera para uso libre universal, ofreciendo una guía de despliegue autogestionado si una institución decide habilitar almacenamiento propio.',
    guideRef: 'Paso 9 (Portabilidad) y Paso 10 (Operación)',
  },
];

export const QualityComplianceView: React.FC<QualityComplianceViewProps> = ({
  answers,
  attachedDocsCount,
  ragFeedback,
  manualChecks,
  onToggleManualCheck,
  onBackToMatrix,
}) => {
  const [phaseFilter, setPhaseFilter] = useState<PhaseId | 'all'>('all');

  const report = evaluateInternalCompliance(
    GUIDE_STEPS,
    RAG_CHUNKS,
    answers,
    ragFeedback,
    manualChecks,
    attachedDocsCount
  );

  const visibleCriteria =
    phaseFilter === 'all'
      ? report.criteria
      : report.criteria.filter((c) => c.phaseId === phaseFilter);

  function handleExportAuditJson() {
    const payload = {
      institucion: 'Laboratorio de Gobierno · Estado de Chile',
      documento:
        'Acta de Autoevaluación Interna de Calidad Web e IA Responsable (Guía CEPAL 2026)',
      fecha: new Date().toISOString(),
      resumen: {
        controlesAutomaticosCumplidos: `${report.automatedPassCount}/${report.totalCriteria}`,
        porcentajeCumplimientoAutomatico: `${report.overallPercent}%`,
        criteriosVerificadosPorAuditor: `${report.manualVerifiedCount}/${report.totalCriteria}`,
        camposConPosiblePII: report.piiFieldCount,
        proporcionControlHumano: `${report.humanEditedRatio}%`,
        retroalimentacionRagUtil: report.ragHelpfulCount,
        reportesImprecisionRag: report.ragIssueCount,
      },
      criterios: report.criteria.map((c) => ({
        ...c,
        verificadoManualmente: Boolean(manualChecks[c.id]),
      })),
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'autoevaluacion-calidad-cepal-labgob.json';
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="max-w-5xl mx-auto flex flex-col gap-6">
      {/* Header Summary */}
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
            <button
              type="button"
              onClick={handleExportAuditJson}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Exportar acta JSON</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Imprimir acta / PDF</span>
            </button>
          </div>
        </div>

        <div className="pt-6">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F4C81] mb-2">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>Autoevaluación interna de la plataforma · 10 Pasos CEPAL</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900 mb-2">
            Cumplimiento de Calidad y Estándares de IA Pública en esta Web
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed max-w-3xl">
            Verificación transparente de cómo esta misma aplicación web cumple las exigencias técnicas, éticas, de privacidad y de control humano de la Guía CEPAL para equipos de instituciones públicas chilenas.
          </p>

          {/* 4 Live Governance Indicators */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-6">
            <div className="border border-slate-200 rounded-md p-4 bg-slate-50/50">
              <div className="text-xs text-slate-500">Controles automáticos</div>
              <div className="mt-1 font-mono text-xl font-bold tabular-nums text-[#0F4C81]">
                {report.automatedPassCount}/{report.totalCriteria}{' '}
                <span className="text-xs font-medium text-slate-500">
                  ({report.overallPercent}%)
                </span>
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                Reglas verificadas en ejecución
              </div>
            </div>

            <div className="border border-slate-200 rounded-md p-4 bg-slate-50/50">
              <div className="text-xs text-slate-500">Validación institucional</div>
              <div className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-900">
                {report.manualVerifiedCount}/{report.totalCriteria}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                Criterios visados manualmente
              </div>
            </div>

            <div className="border border-slate-200 rounded-md p-4 bg-slate-50/50">
              <div className="text-xs text-slate-500">
                Resguardo PII (Ley 21.719)
              </div>
              <div
                className={`mt-1 font-mono text-xl font-bold tabular-nums ${
                  report.piiFieldCount === 0
                    ? 'text-emerald-700'
                    : 'text-amber-700'
                }`}
              >
                {report.piiFieldCount === 0
                  ? '0 alertas'
                  : `${report.piiFieldCount} alerta(s)`}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                Detección local de RUT, correo y teléfono
              </div>
            </div>

            <div className="border border-slate-200 rounded-md p-4 bg-slate-50/50">
              <div className="text-xs text-slate-500">
                Calidad RAG (Paso 10)
              </div>
              <div className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-900">
                {report.ragHelpfulCount}{' '}
                <span className="text-xs font-normal text-slate-500">útiles</span>{' '}
                · {report.ragIssueCount}{' '}
                <span className="text-xs font-normal text-slate-500">alertas</span>
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                Control humano de respuestas
              </div>
            </div>
          </div>

          {report.piiFieldCount > 0 && (
            <div className="mt-4 bg-amber-50 border border-amber-200 text-amber-950 rounded-md px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-2">
              <span>
                Se detectaron posibles datos personales identificables en tus respuestas actuales. Anonimízalos antes de generar recomendaciones o consultar la IA.
              </span>
              <button
                type="button"
                onClick={() => onBackToMatrix(1)}
                className="font-semibold text-[#0F4C81] underline cursor-pointer"
              >
                Revisar en matrices
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Interactive 10-Step Self-Audit Matrix */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base sm:text-lg font-semibold text-slate-900">
              Matriz de Autoevaluación Interna (Pasos 1 al 10)
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Filtra por fase y marca cada control conforme tu equipo institucional lo comprueba en esta herramienta.
            </p>
          </div>

          <div
            className="flex flex-wrap items-center gap-1.5 no-print"
            role="group"
            aria-label="Filtrar criterios por fase"
          >
            <button
              type="button"
              onClick={() => setPhaseFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border cursor-pointer transition-colors ${
                phaseFilter === 'all'
                  ? 'bg-[#0F4C81] text-white border-[#0F4C81]'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              Todas ({report.criteria.length})
            </button>
            {GUIDE_PHASES.map((phase) => (
              <button
                key={phase.id}
                type="button"
                onClick={() => setPhaseFilter(phase.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md border cursor-pointer transition-colors ${
                  phaseFilter === phase.id
                    ? 'bg-[#0F4C81] text-white border-[#0F4C81]'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {phase.code}: {phase.title}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-slate-200">
          {visibleCriteria.map((item) => {
            const isVerified = Boolean(manualChecks[item.id]);
            const phase = GUIDE_PHASES.find((p) => p.id === item.phaseId);
            return (
              <div key={item.id} className="p-5 sm:p-6 flex flex-col gap-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-xs text-slate-500 mb-0.5">
                      <span className="font-semibold text-[#0F4C81]">
                        {phase?.code} · {phase?.title}
                      </span>{' '}
                      ·{' '}
                      <button
                        type="button"
                        onClick={() => onBackToMatrix(item.stepNumber)}
                        className="font-mono hover:underline text-slate-700 cursor-pointer"
                      >
                        Paso {String(item.stepNumber).padStart(2, '0')}
                      </button>
                    </div>
                    <h3 className="font-display text-sm sm:text-base font-semibold text-slate-900">
                      {item.principle}
                    </h3>
                  </div>

                  <div className="flex items-center gap-4 text-xs">
                    {item.automatedStatus === 'cumple' ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Cumple en ejecución</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Requiere atención</span>
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
                  <div className="bg-slate-50/70 border border-slate-200/80 rounded-md p-3.5">
                    <div className="text-[11px] font-semibold text-slate-500 mb-1">
                      Exigencia de la Guía CEPAL
                    </div>
                    <p className="text-slate-700 leading-relaxed">
                      {item.guideRequirement}
                    </p>
                  </div>
                  <div className="bg-slate-50/70 border border-slate-200/80 rounded-md p-3.5">
                    <div className="text-[11px] font-semibold text-[#0F4C81] mb-1">
                      Cómo lo implementa esta web
                    </div>
                    <p className="text-slate-700 leading-relaxed">
                      {item.appImplementation}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
                  <div className="text-slate-600">
                    <span className="font-semibold text-slate-800">
                      Evidencia observada:{' '}
                    </span>
                    <span>{item.automatedEvidence}</span>
                  </div>

                  <label className="inline-flex items-center gap-2 cursor-pointer select-none text-slate-800 font-medium no-print">
                    <input
                      type="checkbox"
                      checked={isVerified}
                      onChange={() => onToggleManualCheck(item.id)}
                      className="w-4 h-4 rounded border-slate-300 text-[#0F4C81] focus:ring-[#0F4C81] cursor-pointer"
                    />
                    <span>Validado por institución</span>
                  </label>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recommended Improvements Roadmap */}
      <div className="bg-white border border-slate-200 rounded-lg p-6">
        <h2 className="font-display text-base sm:text-lg font-semibold text-slate-900 mb-1">
          Recomendaciones de evolución para adopción estatal a gran escala
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 mb-5">
          Brechas recomendadas para llevar esta aplicación desde piloto departamental (Fase II) hacia plataforma corporativa transversal en el Estado (Fase III):
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {IMPROVEMENT_ROADMAP.map((rec) => (
            <div
              key={rec.code}
              className="border border-slate-200 rounded-md p-4 flex flex-col justify-between gap-2"
            >
              <div>
                <div className="flex items-baseline gap-2 mb-1">
                  <span className="font-mono text-xs font-bold text-[#0F4C81] tabular-nums">
                    {rec.code}.
                  </span>
                  <h3 className="font-display text-sm font-semibold text-slate-900">
                    {rec.title}
                  </h3>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {rec.detail}
                </p>
              </div>
              <div className="text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                Referencia: {rec.guideRef}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

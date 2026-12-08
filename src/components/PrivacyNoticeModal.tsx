import React from 'react';
import { ShieldCheck, Trash2, LockOpen, FileDown } from 'lucide-react';
import { LabGobLogo } from './LabGobLogo';

interface PrivacyNoticeModalProps {
  isOpen: boolean;
  onAccept: () => void;
}

export const PrivacyNoticeModal: React.FC<PrivacyNoticeModalProps> = ({
  isOpen,
  onAccept,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-lg max-w-xl w-full p-6 sm:p-8 shadow-xl">
        <div className="pb-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <LabGobLogo variant="institutional" />
        </div>

        <div className="pt-5 space-y-4">
          <h2
            id="privacy-modal-title"
            className="font-display text-lg sm:text-xl font-bold text-slate-900 leading-snug"
          >
            Uso libre y compromiso de cero almacenamiento de datos
          </h2>

          <p className="text-sm text-slate-600 leading-relaxed">
            Antes de comenzar a trabajar en tu proyecto, ten presente cómo resguardamos tu privacidad en esta plataforma:
          </p>

          <ul className="space-y-3 text-xs sm:text-sm text-slate-700">
            <li className="flex items-start gap-2.5">
              <LockOpen
                className="w-4 h-4 text-[#0F4C81] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>
                <strong className="font-semibold text-slate-900">
                  Libre disposición sin registro:
                </strong>{' '}
                No solicita cuentas, contraseñas ni ClaveÚnica; cualquier persona o equipo puede utilizarla libremente.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <ShieldCheck
                className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>
                <strong className="font-semibold text-slate-900">
                  No recopilamos ni almacenamos tus datos:
                </strong>{' '}
                Tus respuestas, los documentos que adjuntes para cruzar información en el RAG y las recomendaciones no se guardan en bases de datos ni en la memoria persistente del navegador.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <Trash2
                className="w-4 h-4 text-amber-700 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>
                <strong className="font-semibold text-slate-900">
                  Desaparecen al finalizar:
                </strong>{' '}
                Toda la información permanece solo en la memoria temporal de esta pestaña y se elimina automáticamente al cerrarla o recargarla (o al presionar «Finalizar y borrar sesión»).
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <FileDown
                className="w-4 h-4 text-slate-600 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>
                <strong className="font-semibold text-slate-900">
                  Respaldo bajo tu control:
                </strong>{' '}
                Si deseas conservar tu trabajo antes de salir, utiliza «Exportar ficha» (JSON) o «Imprimir / PDF». Evita ingresar datos personales sensibles (RUT, correos o teléfonos).
              </span>
            </li>
          </ul>

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onAccept}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0F4C81] hover:bg-[#0A3A63] rounded-md transition-colors cursor-pointer"
            >
              Entendido, comenzar sesión sin guardado
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { CopyButton } from '../../../components/ui/CopyButton';
import { Modal } from '../../../components/ui/Modal';
import type { KsefSuccessModalData } from '../useInvoiceActions';

interface KsefSuccessModalProps {
  data: KsefSuccessModalData;
  onClose: () => void;
}

export const KsefSuccessModal: React.FC<KsefSuccessModalProps> = ({
  data,
  onClose,
}) => {
  return (
    <Modal>
      <div className="px-6 py-4 bg-emerald-600 text-white flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <CheckCircle2 className="w-6 h-6 text-white shrink-0" />
          <div>
            <h3 className="font-bold text-base">
              Faktura {data.invoiceNumber} wysłana do KSeF!
            </h3>
            <p className="text-xs text-emerald-100">
              Środowisko: KSeF {data.environment}
            </p>
          </div>
        </div>
      </div>

      <div className="p-6 space-y-4">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
            Numer Identyfikacyjny KSeF (kliknij, aby skopiować)
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={data.ksefNumber}
              onClick={(e) => (e.target as HTMLInputElement).select()}
              className="flex-1 px-3.5 py-2.5 rounded-lg bg-slate-100 border-2 border-emerald-500 font-mono font-bold text-sm text-slate-900 select-all outline-none"
            />
            <CopyButton
              text={data.ksefNumber}
              label="Kopiuj numer"
              className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-lg shadow-sm transition flex items-center gap-1.5 shrink-0"
              iconClassName="w-4 h-4"
            />
          </div>
        </div>

        {data.invoiceReferenceNumber &&
          data.invoiceReferenceNumber !== data.ksefNumber && (
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Numer referencyjny dokumentu
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={data.invoiceReferenceNumber}
                  onClick={(e) => (e.target as HTMLInputElement).select()}
                  className="flex-1 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-300 font-mono text-xs text-slate-800 select-all outline-none"
                />
                <CopyButton text={data.invoiceReferenceNumber} />
              </div>
            </div>
          )}

        {data.sessionReferenceNumber && (
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Numer referencyjny sesji KSeF
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={data.sessionReferenceNumber}
                onClick={(e) => (e.target as HTMLInputElement).select()}
                className="flex-1 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-300 font-mono text-xs text-slate-800 select-all outline-none"
              />
              <CopyButton text={data.sessionReferenceNumber} />
            </div>
          </div>
        )}
      </div>

      <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end">
        <button
          type="button"
          onClick={onClose}
          className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm rounded-lg transition"
        >
          Zamknij okno
        </button>
      </div>
    </Modal>
  );
};

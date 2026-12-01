import React, { useState } from 'react';
import { Calendar, Send } from 'lucide-react';
import { getTodayIso } from '../../../../core/kernel/dates';
import type { InvoiceDocument, KsefEnvironment } from '../../../../shared/types';
import { Modal } from '../../../components/ui/Modal';

interface KsefDateCheckModalProps {
  invoice: InvoiceDocument;
  ksefEnvironment: KsefEnvironment;
  ksefLoading: boolean;
  onChangeIssueDate: (value: string) => void;
  onChangeSaleDate: (value: string) => void;
  onCancel: () => void;
  onConfirm: () => void;
}

export const KsefDateCheckModal: React.FC<KsefDateCheckModalProps> = ({
  invoice,
  ksefEnvironment,
  ksefLoading,
  onChangeIssueDate,
  onChangeSaleDate,
  onCancel,
  onConfirm,
}) => {
  const [datesConfirmed, setDatesConfirmed] = useState(false);
  const todayIso = getTodayIso();

  return (
    <Modal>
      <div className="px-6 py-4 bg-slate-900 text-white flex items-center gap-2.5">
        <Calendar className="w-5 h-5 text-amber-400 shrink-0" />
        <div>
          <h3 className="font-bold text-base">
            Sprawdź daty przed wysyłką do KSeF
          </h3>
          <p className="text-xs text-slate-300">
            Faktura nr {invoice.invoiceNumber} • Środowisko:{' '}
            {(ksefEnvironment || 'test').toUpperCase()}
          </p>
        </div>
      </div>

      <div className="p-6 space-y-4">
        <p className="text-xs text-slate-600 leading-relaxed">
          Wysłanie faktury do KSeF jest operacją nieodwracalną (po nadaniu numeru KSeF dokument można zmienić tylko fakturą korygującą). Zweryfikuj i potwierdź poprawność obu dat:
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Data wystawienia (P_1)
            </label>
            <input
              type="date"
              value={invoice.issueDate}
              onChange={(e) => {
                onChangeIssueDate(e.target.value);
                setDatesConfirmed(false);
              }}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-bold text-slate-900 focus:ring-2 focus:ring-indigo-500 outline-none"
            />
            {invoice.issueDate !== todayIso && (
              <div className="mt-2 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded p-2 space-y-1">
                <div>
                  Uwaga: Data wystawienia różni się od dzisiejszej daty ({todayIso}).
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onChangeIssueDate(todayIso);
                    setDatesConfirmed(false);
                  }}
                  className="font-bold text-indigo-700 underline hover:text-indigo-900"
                >
                  Ustaw dzisiejszą datę ({todayIso})
                </button>
              </div>
            )}
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Data sprzedaży (P_6)
            </label>
            <input
              type="date"
              value={invoice.saleDate}
              onChange={(e) => {
                onChangeSaleDate(e.target.value);
                setDatesConfirmed(false);
              }}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-bold text-slate-900 focus:ring-2 focus:ring-indigo-500 outline-none"
            />
            <div className="mt-2 text-[11px] text-slate-500">
              Data zakończenia wykonania usługi / dostawy.
            </div>
          </div>
        </div>

        <label className="flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={datesConfirmed}
            onChange={(e) => setDatesConfirmed(e.target.checked)}
            className="mt-0.5 w-4 h-4 rounded border-emerald-400 text-emerald-600 focus:ring-emerald-500"
          />
          <span className="text-xs font-semibold text-emerald-950">
            Sprawdziłem i potwierdzam, że{' '}
            <strong>Data wystawienia ({invoice.issueDate})</strong> oraz{' '}
            <strong>Data sprzedaży ({invoice.saleDate})</strong> są poprawne.
          </span>
        </label>
      </div>

      <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 font-semibold text-xs rounded-lg border border-slate-300 transition"
        >
          Anuluj
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={!datesConfirmed || ksefLoading}
          className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg shadow-sm transition flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Send className="w-3.5 h-3.5" />
          Potwierdzam daty – Wyślij do KSeF
        </button>
      </div>
    </Modal>
  );
};

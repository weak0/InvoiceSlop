import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileCode2,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { generateKsefFa3Xml } from '../../../../core/modules/invoicing/domain/ksefXmlGenerator';
import type {
  InvoiceDocument,
  InvoiceWorkflowStatus,
  KsefEnvironment,
} from '../../../../shared/types';
import { CopyButton } from '../../../components/ui/CopyButton';
import { SectionCard } from '../../../components/ui/SectionCard';
import type { KsefSuccessModalData } from '../useInvoiceActions';

interface InvoiceWorkflowBarProps {
  invoice: InvoiceDocument;
  ksefEnvironment: KsefEnvironment;
  ksefLoading: boolean;
  ksefLogs: string[];
  onSetWorkflowStatus: (status: InvoiceWorkflowStatus) => void;
  onExportPdfAndSendToAccounting: () => void;
  onInitiateSendToKsef: () => void;
  onExportKsefXml: () => void;
  onOpenKsefSuccessModal: (data: KsefSuccessModalData) => void;
}

export const InvoiceWorkflowBar: React.FC<InvoiceWorkflowBarProps> = ({
  invoice,
  ksefEnvironment,
  ksefLoading,
  ksefLogs,
  onSetWorkflowStatus,
  onExportPdfAndSendToAccounting,
  onInitiateSendToKsef,
  onExportKsefXml,
  onOpenKsefSuccessModal,
}) => {
  const [showXmlPreview, setShowXmlPreview] = useState(false);

  return (
    <SectionCard
      title="Obieg faktury: Księgowość i wysyłka do KSeF API v2 (FA(3))"
      icon={<ShieldCheck className="w-5 h-5 text-indigo-600" />}
      borderClassName="border-2 border-indigo-200"
      headerRight={
        <span className="text-xs font-mono bg-slate-100 text-slate-700 px-2.5 py-1 rounded-md border border-slate-200">
          Środowisko KSeF: <strong>{(ksefEnvironment || 'test').toUpperCase()}</strong>
        </span>
      }
    >
      {/* 4-Step Stepper */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 mb-4">
        <button
          type="button"
          onClick={() => onSetWorkflowStatus('draft')}
          className={`p-3 rounded-lg border text-left transition ${
            (invoice.workflowStatus || 'draft') === 'draft'
              ? 'bg-indigo-50 border-indigo-500 text-indigo-950 ring-1 ring-indigo-500'
              : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
          }`}
        >
          <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">
            Krok 1
          </div>
          <div className="font-bold text-xs mt-0.5">1. Szkic faktury</div>
          <div className="text-[11px] opacity-75 mt-0.5">
            Przygotowanie danych i PDF
          </div>
        </button>

        <button
          type="button"
          onClick={() => onSetWorkflowStatus('in_accounting_review')}
          className={`p-3 rounded-lg border text-left transition ${
            invoice.workflowStatus === 'in_accounting_review'
              ? 'bg-amber-50 border-amber-500 text-amber-950 ring-1 ring-amber-500'
              : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
          }`}
        >
          <div className="text-[10px] font-bold uppercase tracking-wider text-amber-600">
            Krok 2
          </div>
          <div className="font-bold text-xs mt-0.5">2. W Księgowości</div>
          <div className="text-[11px] opacity-75 mt-0.5">
            Wysłano PDF do weryfikacji
          </div>
        </button>

        <button
          type="button"
          onClick={() => onSetWorkflowStatus('approved_for_ksef')}
          className={`p-3 rounded-lg border text-left transition ${
            invoice.workflowStatus === 'approved_for_ksef'
              ? 'bg-emerald-50 border-emerald-500 text-emerald-950 ring-1 ring-emerald-500'
              : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
          }`}
        >
          <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">
            Krok 3
          </div>
          <div className="font-bold text-xs mt-0.5">3. Zaakceptowana</div>
          <div className="text-[11px] opacity-75 mt-0.5">
            Zatwierdzona do wysyłki KSeF
          </div>
        </button>

        <div
          className={`p-3 rounded-lg border text-left ${
            invoice.workflowStatus === 'sent_to_ksef'
              ? 'bg-emerald-100 border-emerald-600 text-emerald-950 ring-1 ring-emerald-600'
              : 'bg-slate-50 border-slate-200 text-slate-500'
          }`}
        >
          <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
            Krok 4
          </div>
          <div className="font-bold text-xs mt-0.5">4. Wysłana do KSeF</div>
          <div className="text-[11px] opacity-80 mt-0.5 truncate">
            {invoice.ksef?.ksefNumber
              ? `Nr: ${invoice.ksef.ksefNumber}`
              : 'Oczekuje na wysyłkę'}
          </div>
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-slate-100">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExportPdfAndSendToAccounting}
            className="px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-white font-semibold text-xs rounded-lg shadow-sm transition flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            1. Zapisz PDF i przekaż do księgowości
          </button>

          <ArrowRight className="w-4 h-4 text-slate-400 hidden sm:block" />

          <button
            type="button"
            onClick={() => onSetWorkflowStatus('approved_for_ksef')}
            className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-lg shadow-sm transition flex items-center gap-1.5"
          >
            <ClipboardCheck className="w-3.5 h-3.5" />
            2. Akceptacja księgowości (Odblokuj KSeF)
          </button>

          <ArrowRight className="w-4 h-4 text-slate-400 hidden sm:block" />

          <button
            type="button"
            onClick={onInitiateSendToKsef}
            disabled={
              ksefLoading ||
              (invoice.workflowStatus !== 'approved_for_ksef' &&
                invoice.workflowStatus !== 'sent_to_ksef')
            }
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg shadow-sm transition flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
            title={
              invoice.workflowStatus !== 'approved_for_ksef'
                ? 'Najpierw kliknij „Akceptacja księgowości”'
                : 'Wyślij zaszyfrowaną fakturę FA(3) do KSeF API v2'
            }
          >
            <Send className="w-3.5 h-3.5" />
            {ksefLoading ? 'Wysyłanie do KSeF v2...' : '3. Wyślij do KSeF v2'}
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowXmlPreview((v) => !v)}
            className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-lg border border-slate-300 transition flex items-center gap-1"
          >
            <FileCode2 className="w-3.5 h-3.5 text-indigo-600" />
            {showXmlPreview ? 'Ukryj XML FA(3)' : 'Podgląd XML FA(3)'}
          </button>
          <button
            type="button"
            onClick={onExportKsefXml}
            className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-lg border border-slate-300 transition flex items-center gap-1"
            title="Zapisz plik XML zgodny ze schemą KSeF FA(3) na dysk"
          >
            <Download className="w-3.5 h-3.5 text-emerald-600" />
            Pobierz XML
          </button>
        </div>
      </div>

      {/* KSeF Submission Result */}
      {invoice.ksef && (
        <div className="mt-3 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-1.5">
          <div className="font-bold flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>
                Potwierdzenie wysyłki do KSeF ({invoice.ksef.environment.toUpperCase()})
              </span>
            </div>
            {invoice.ksef.ksefNumber && (
              <button
                type="button"
                onClick={() =>
                  onOpenKsefSuccessModal({
                    ksefNumber: invoice.ksef?.ksefNumber || '',
                    invoiceReferenceNumber: invoice.ksef?.invoiceReferenceNumber,
                    sessionReferenceNumber: invoice.ksef?.sessionReferenceNumber,
                    environment: (invoice.ksef?.environment || 'test').toUpperCase(),
                    invoiceNumber: invoice.invoiceNumber,
                  })
                }
                className="text-[11px] font-semibold text-emerald-800 underline hover:text-emerald-950"
              >
                Pokaż okno z numerem KSeF
              </button>
            )}
          </div>
          {invoice.ksef.ksefNumber && (
            <div className="flex items-center gap-2">
              <span>Numer identyfikacyjny KSeF:</span>
              <strong className="font-mono bg-white px-2 py-0.5 rounded border border-emerald-300 select-all">
                {invoice.ksef.ksefNumber}
              </strong>
              <CopyButton
                text={invoice.ksef.ksefNumber}
                className="px-2 py-0.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded text-[11px] inline-flex items-center gap-1 transition"
                iconClassName="w-3 h-3"
              />
            </div>
          )}
          {invoice.ksef.sessionReferenceNumber && (
            <div>
              Sesja interaktywna:{' '}
              <span className="font-mono select-all">
                {invoice.ksef.sessionReferenceNumber}
              </span>
            </div>
          )}
          {invoice.ksef.statusDescription && (
            <div>Status: {invoice.ksef.statusDescription}</div>
          )}
        </div>
      )}

      {ksefLogs.length > 0 && (
        <div className="mt-3 p-3 rounded-lg bg-slate-900 text-slate-200 font-mono text-[11px] space-y-1 max-h-40 overflow-y-auto">
          {ksefLogs.map((log, i) => (
            <div key={i}>• {log}</div>
          ))}
        </div>
      )}

      {showXmlPreview && (
        <div className="mt-3">
          <div className="text-[11px] font-semibold text-slate-500 mb-1">
            Struktura logiczna KSeF FA(3) (`http://crd.gov.pl/wzor/2025/06/25/13775/`):
          </div>
          <pre className="p-3 rounded-lg bg-slate-900 text-emerald-300 font-mono text-[11px] overflow-x-auto max-h-64">
            {generateKsefFa3Xml(invoice)}
          </pre>
        </div>
      )}
    </SectionCard>
  );
};

import React from 'react';
import { Download, Sparkles } from 'lucide-react';
import { calculateInvoiceTotals } from '../../../core/modules/invoicing/domain/invoiceCalculations';
import type { BuyerData, InvoiceItem, InvoiceWorkflowStatus } from '../../../shared/types';
import { useAppStore } from '../../store/useAppStore';
import { BuyerSection } from './components/BuyerSection';
import { InvoiceItemsSection } from './components/InvoiceItemsSection';
import { InvoiceMetaSection } from './components/InvoiceMetaSection';
import { InvoicePreview } from './components/InvoicePreview';
import { InvoiceWorkflowBar } from './components/InvoiceWorkflowBar';
import { PaymentSummarySection } from './components/PaymentSummarySection';
import type { KsefSuccessModalData } from './useInvoiceActions';

interface InvoiceEditorViewProps {
  nipLoading: boolean;
  pdfLoading: boolean;
  ksefLoading: boolean;
  ksefLogs: string[];
  onIssueDateChange: (value: string) => void;
  onAddItem: () => void;
  onRemoveItem: (id: string) => void;
  onUpdateItem: (id: string, field: keyof InvoiceItem, value: string | number) => void;
  onFetchBuyerByNip: () => void;
  onSetWorkflowStatus: (status: InvoiceWorkflowStatus) => void;
  onExportPdf: () => void;
  onExportPdfAndSendToAccounting: () => void;
  onExportKsefXml: () => void;
  onInitiateSendToKsef: () => void;
  onOpenKsefSuccessModal: (data: KsefSuccessModalData) => void;
}

export const InvoiceEditorView: React.FC<InvoiceEditorViewProps> = ({
  nipLoading,
  pdfLoading,
  ksefLoading,
  ksefLogs,
  onIssueDateChange,
  onAddItem,
  onRemoveItem,
  onUpdateItem,
  onFetchBuyerByNip,
  onSetWorkflowStatus,
  onExportPdf,
  onExportPdfAndSendToAccounting,
  onExportKsefXml,
  onInitiateSendToKsef,
  onOpenKsefSuccessModal,
}) => {
  const invoice = useAppStore((s) => s.draftInvoice);
  const sellerSettings = useAppStore((s) => s.sellerSettings);
  const savedBuyers = useAppStore((s) => s.savedBuyers);
  const setDraftInvoice = useAppStore((s) => s.setDraftInvoice);
  const setActiveTab = useAppStore((s) => s.setActiveTab);

  const totals = calculateInvoiceTotals(invoice.items);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* LEFT COLUMN: INVOICE EDITOR */}
      <div className="xl:col-span-7 space-y-5">
        {!invoice.seller.name && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center justify-between text-xs text-amber-900">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                Nie uzupełniłeś jeszcze swoich danych firmy (NIP, nazwa, rachunek bankowy) w ustawieniach.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-lg shrink-0 transition"
            >
              Uzupełnij moje dane
            </button>
          </div>
        )}

        <InvoiceWorkflowBar
          invoice={invoice}
          ksefEnvironment={sellerSettings.ksefEnvironment}
          ksefLoading={ksefLoading}
          ksefLogs={ksefLogs}
          onSetWorkflowStatus={onSetWorkflowStatus}
          onExportPdfAndSendToAccounting={onExportPdfAndSendToAccounting}
          onInitiateSendToKsef={onInitiateSendToKsef}
          onExportKsefXml={onExportKsefXml}
          onOpenKsefSuccessModal={onOpenKsefSuccessModal}
        />

        <InvoiceMetaSection
          invoice={invoice}
          onChangeField={(field, value) =>
            setDraftInvoice((prev) => ({ ...prev, [field]: value }))
          }
          onChangeIssueDate={onIssueDateChange}
        />

        <BuyerSection
          buyer={invoice.buyer}
          savedBuyers={savedBuyers}
          nipLoading={nipLoading}
          onChangeBuyerField={(field: keyof BuyerData, value: string) =>
            setDraftInvoice((prev) => ({
              ...prev,
              buyer: { ...prev.buyer, [field]: value },
            }))
          }
          onSelectSavedBuyer={(buyer) =>
            setDraftInvoice((prev) => ({ ...prev, buyer }))
          }
          onFetchBuyerByNip={onFetchBuyerByNip}
        />

        <InvoiceItemsSection
          items={invoice.items}
          onAddItem={onAddItem}
          onRemoveItem={onRemoveItem}
          onUpdateItem={onUpdateItem}
        />

        <PaymentSummarySection
          paymentDueDate={invoice.paymentDueDate}
          bankAccount={invoice.bankAccount}
          totals={totals}
          onChangePaymentDueDate={(paymentDueDate) =>
            setDraftInvoice((prev) => ({ ...prev, paymentDueDate }))
          }
          onChangeBankAccount={(bankAccount) =>
            setDraftInvoice((prev) => ({ ...prev, bankAccount }))
          }
        />
      </div>

      {/* RIGHT COLUMN: LIVE A4 INVOICE PREVIEW */}
      <div className="xl:col-span-5 sticky top-20">
        <div className="flex items-center justify-between mb-2.5 px-1">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Podgląd wydruku PDF (A4 na żywo)
          </span>
          <button
            type="button"
            onClick={onExportPdf}
            disabled={pdfLoading}
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
          >
            <Download className="w-3.5 h-3.5" />
            Pobierz PDF
          </button>
        </div>
        <InvoicePreview invoice={invoice} />
      </div>
    </div>
  );
};

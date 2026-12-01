import React from 'react';
import { Copy, History } from 'lucide-react';
import { formatMoney } from '../../../core/kernel/format';
import { calculateInvoiceTotals } from '../../../core/modules/invoicing/domain/invoiceCalculations';
import type { InvoiceDocument } from '../../../shared/types';
import { useAppStore } from '../../store/useAppStore';
import { WorkflowStatusBadge } from './components/WorkflowStatusBadge';

interface InvoiceHistoryViewProps {
  onDuplicate?: (invoice: InvoiceDocument) => void;
}

export const InvoiceHistoryView: React.FC<InvoiceHistoryViewProps> = ({
  onDuplicate,
}) => {
  const savedInvoices = useAppStore((s) => s.savedInvoices);
  const loadInvoiceIntoDraft = useAppStore((s) => s.loadInvoiceIntoDraft);
  const duplicateInvoiceToDraft = useAppStore((s) => s.duplicateInvoiceToDraft);
  const deleteInvoice = useAppStore((s) => s.deleteInvoice);

  const handleDuplicate = (inv: InvoiceDocument) => {
    if (onDuplicate) {
      onDuplicate(inv);
    } else {
      duplicateInvoiceToDraft(inv);
    }
  };

  return (
    <div className="max-w-5xl mx-auto bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <History className="w-5 h-5 text-indigo-400" />
          <h2 className="font-bold text-base">Zapisane faktury</h2>
        </div>
      </div>

      {savedInvoices.length === 0 ? (
        <div className="p-12 text-center text-slate-500 text-sm">
          Brak zapisanych faktur. Wystaw fakturę i kliknij „Zapisz jako PDF”, aby zapisać ją w historii.
        </div>
      ) : (
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-left text-xs uppercase text-slate-500">
              <th className="py-3 px-4">Numer faktury</th>
              <th className="py-3 px-4">Nabywca</th>
              <th className="py-3 px-4">Status / KSeF</th>
              <th className="py-3 px-4">Data sprzedaży</th>
              <th className="py-3 px-4 text-right">Kwota brutto</th>
              <th className="py-3 px-4 text-right">Akcje</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {savedInvoices.map((inv) => {
              const invTotals = calculateInvoiceTotals(inv.items);
              return (
                <tr key={inv.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-bold text-slate-900">
                    {inv.invoiceNumber}
                  </td>
                  <td className="py-3 px-4">
                    <div>{inv.buyer.name || '—'}</div>
                    <div className="text-[11px] font-mono text-slate-500">
                      NIP: {inv.buyer.nip || '—'}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <WorkflowStatusBadge
                      status={inv.workflowStatus}
                      ksefNumber={inv.ksef?.ksefNumber}
                    />
                  </td>
                  <td className="py-3 px-4">{inv.saleDate}</td>
                  <td className="py-3 px-4 text-right font-bold">
                    {formatMoney(invTotals.totalGross)} PLN
                  </td>
                  <td className="py-3 px-4 text-right space-x-1.5">
                    <button
                      type="button"
                      onClick={() => handleDuplicate(inv)}
                      className="px-3 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold rounded text-xs inline-flex items-center gap-1"
                      title="Utwórz nową fakturę na nowy miesiąc na bazie tej faktury"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Powiel
                    </button>
                    <button
                      type="button"
                      onClick={() => loadInvoiceIntoDraft(inv)}
                      className="px-3 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold rounded text-xs"
                    >
                      Wczytaj do edycji
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteInvoice(inv.id)}
                      className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold rounded text-xs"
                    >
                      Usuń
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
};

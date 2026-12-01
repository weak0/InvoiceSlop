import React from 'react';
import { Download, Eye, Trash2 } from 'lucide-react';
import { formatMoney } from '../../../../core/kernel/format';
import type { KsefCostInvoiceItem } from '../../../../shared/types';

interface KsefCostsTableProps {
  costInvoices: KsefCostInvoiceItem[];
  downloadingKsefNo: string | null;
  onPreviewXml: (item: KsefCostInvoiceItem) => void;
  onSaveXml: (item: KsefCostInvoiceItem) => void;
  onRemoveItem: (ksefNumber: string) => void;
}

export const KsefCostsTable: React.FC<KsefCostsTableProps> = ({
  costInvoices,
  downloadingKsefNo,
  onPreviewXml,
  onSaveXml,
  onRemoveItem,
}) => {
  if (costInvoices.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-12 text-center text-slate-500 text-sm">
          Brak pobranych faktur kosztowych. Wybierz zakres dat powyżej i kliknij{' '}
          <strong>„Pobierz moje faktury kosztowe z KSeF”</strong>.
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr className="bg-slate-50 border-b border-slate-200 text-left text-xs uppercase text-slate-500">
            <th className="py-3 px-4">Numer KSeF / Nr faktury</th>
            <th className="py-3 px-4">Sprzedawca (Wystawca kosztu)</th>
            <th className="py-3 px-4">Data wystawienia</th>
            <th className="py-3 px-4 text-right">Netto</th>
            <th className="py-3 px-4 text-right">VAT</th>
            <th className="py-3 px-4 text-right">Brutto</th>
            <th className="py-3 px-4 text-right">Akcje (XML z KSeF)</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {costInvoices.map((inv) => {
            const isBusy = downloadingKsefNo === inv.ksefNumber;
            return (
              <tr key={inv.ksefNumber} className="hover:bg-slate-50">
                <td className="py-3 px-4">
                  <div className="font-bold text-slate-900">{inv.invoiceNumber}</div>
                  <div className="text-[11px] font-mono text-emerald-700">
                    {inv.ksefNumber}
                  </div>
                </td>
                <td className="py-3 px-4">
                  <div className="font-medium text-slate-900">{inv.sellerName}</div>
                  <div className="text-[11px] font-mono text-slate-500">
                    NIP: {inv.sellerNip || '—'}
                  </div>
                </td>
                <td className="py-3 px-4">{inv.issueDate || '—'}</td>
                <td className="py-3 px-4 text-right">
                  {formatMoney(inv.netAmount)} {inv.currency}
                </td>
                <td className="py-3 px-4 text-right">
                  {formatMoney(inv.vatAmount)} {inv.currency}
                </td>
                <td className="py-3 px-4 text-right font-bold text-slate-900">
                  {formatMoney(inv.grossAmount)} {inv.currency}
                </td>
                <td className="py-3 px-4 text-right space-x-1.5">
                  <button
                    type="button"
                    onClick={() => onPreviewXml(inv)}
                    disabled={isBusy}
                    className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold rounded text-xs inline-flex items-center gap-1 disabled:opacity-50"
                    title="Pobierz pełną treść faktury z KSeF i pokaż podgląd XML"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    {isBusy ? 'Pobieranie...' : 'Podgląd XML'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSaveXml(inv)}
                    disabled={isBusy}
                    className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold rounded text-xs inline-flex items-center gap-1 disabled:opacity-50"
                    title="Pobierz z KSeF i zapisz plik XML na dysku"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Zapisz XML
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveItem(inv.ksefNumber)}
                    className="p-1 text-rose-600 hover:bg-rose-50 rounded inline-flex items-center"
                    title="Usuń z listy lokalnej"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

import React from 'react';
import { formatBankAccount, formatMoney } from '../../../../core/kernel/format';
import { calculateInvoiceTotals } from '../../../../core/modules/invoicing/domain/invoiceCalculations';
import type { InvoiceDocument } from '../../../../shared/types';

interface InvoicePreviewProps {
  invoice: InvoiceDocument;
}

export const InvoicePreview: React.FC<InvoicePreviewProps> = ({ invoice }) => {
  const totals = calculateInvoiceTotals(invoice.items);

  return (
    <div className="bg-white shadow-lg border border-slate-200 rounded-lg p-7 text-slate-900 text-xs leading-relaxed">
      {/* Header */}
      <div className="flex justify-between items-start border-b-2 border-slate-800 pb-4 mb-5">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            FAKTURA VAT
          </h1>
          <p className="text-sm font-semibold text-slate-700 mt-0.5">
            Nr {invoice.invoiceNumber || '—'}
          </p>
          {invoice.ksef?.ksefNumber && (
            <p className="text-[11px] font-mono font-bold text-emerald-700 mt-1 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded inline-block">
              Nr KSeF: {invoice.ksef.ksefNumber}
            </p>
          )}
        </div>
        <div className="text-right space-y-1 text-xs">
          <div>
            <span className="text-slate-500 mr-2">Miejsce wystawienia:</span>
            <span className="font-semibold text-slate-900">
              {invoice.placeOfIssue || '—'}
            </span>
          </div>
          <div>
            <span className="text-slate-500 mr-2">Data wystawienia:</span>
            <span className="font-semibold text-slate-900">
              {invoice.issueDate || '—'}
            </span>
          </div>
          <div>
            <span className="text-slate-500 mr-2">Data sprzedaży:</span>
            <span className="font-semibold text-slate-900">
              {invoice.saleDate || '—'}
            </span>
          </div>
        </div>
      </div>

      {/* Sprzedawca / Nabywca */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="bg-slate-50 border border-slate-300 rounded-md p-3.5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-1 mb-2">
            Sprzedawca
          </div>
          <div className="font-bold text-sm text-slate-900 mb-0.5">
            {invoice.seller.name || 'Brak nazwy sprzedawcy (uzupełnij w Ustawieniach)'}
          </div>
          <div className="text-slate-700">{invoice.seller.address}</div>
          <div className="text-slate-700">
            {[invoice.seller.postalCode, invoice.seller.city].filter(Boolean).join(' ')}
          </div>
          <div className="font-bold text-slate-900 mt-1.5">
            NIP: {invoice.seller.nip || '—'}
          </div>
        </div>

        <div className="bg-slate-50 border border-slate-300 rounded-md p-3.5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-1 mb-2">
            Nabywca
          </div>
          <div className="font-bold text-sm text-slate-900 mb-0.5">
            {invoice.buyer.name || '—'}
          </div>
          <div className="text-slate-700">{invoice.buyer.address}</div>
          <div className="text-slate-700">
            {[invoice.buyer.postalCode, invoice.buyer.city].filter(Boolean).join(' ')}
          </div>
          <div className="font-bold text-slate-900 mt-1.5">
            NIP: {invoice.buyer.nip || '—'}
          </div>
        </div>
      </div>

      {/* Tabela pozycji */}
      <div className="overflow-x-auto mb-6">
        <table className="w-full border-collapse text-[11px]">
          <thead>
            <tr className="bg-slate-800 text-white">
              <th className="border border-slate-800 px-2 py-2 text-center w-8">Lp.</th>
              <th className="border border-slate-800 px-2.5 py-2 text-left">
                Nazwa usługi
              </th>
              <th className="border border-slate-800 px-2 py-2 text-right w-16">
                Ilość
              </th>
              <th className="border border-slate-800 px-2 py-2 text-center w-14">
                J.m.
              </th>
              <th className="border border-slate-800 px-2 py-2 text-right w-24">
                Cena netto
              </th>
              <th className="border border-slate-800 px-2 py-2 text-right w-24">
                Wartość netto
              </th>
              <th className="border border-slate-800 px-2 py-2 text-center w-14">
                VAT
              </th>
              <th className="border border-slate-800 px-2 py-2 text-right w-20">
                Wartość VAT
              </th>
              <th className="border border-slate-800 px-2 py-2 text-right w-24">
                Wartość brutto
              </th>
            </tr>
          </thead>
          <tbody>
            {totals.items.map((item, idx) => (
              <tr
                key={item.id}
                className={idx % 2 === 1 ? 'bg-slate-50' : 'bg-white'}
              >
                <td className="border border-slate-300 px-2 py-2 text-center">
                  {idx + 1}
                </td>
                <td className="border border-slate-300 px-2.5 py-2 font-medium">
                  {item.name || '—'}
                </td>
                <td className="border border-slate-300 px-2 py-2 text-right">
                  {formatMoney(item.hours)}
                </td>
                <td className="border border-slate-300 px-2 py-2 text-center">
                  {item.unit || 'godz.'}
                </td>
                <td className="border border-slate-300 px-2 py-2 text-right">
                  {formatMoney(item.netPricePerHour)} zł
                </td>
                <td className="border border-slate-300 px-2 py-2 text-right">
                  {formatMoney(item.netValue)} zł
                </td>
                <td className="border border-slate-300 px-2 py-2 text-center">
                  {item.vatRate}%
                </td>
                <td className="border border-slate-300 px-2 py-2 text-right">
                  {formatMoney(item.vatValue)} zł
                </td>
                <td className="border border-slate-300 px-2 py-2 text-right font-semibold">
                  {formatMoney(item.grossValue)} zł
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-slate-100 font-bold text-slate-900">
              <td
                colSpan={5}
                className="border border-slate-400 px-2.5 py-2 text-right"
              >
                RAZEM:
              </td>
              <td className="border border-slate-400 px-2 py-2 text-right">
                {formatMoney(totals.totalNet)} zł
              </td>
              <td className="border border-slate-400 px-2 py-2 text-center">23%</td>
              <td className="border border-slate-400 px-2 py-2 text-right">
                {formatMoney(totals.totalVat)} zł
              </td>
              <td className="border border-slate-400 px-2 py-2 text-right">
                {formatMoney(totals.totalGross)} zł
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Podsumowanie i Płatność */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="border border-slate-300 rounded-md p-3.5 bg-white">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-1 mb-2">
            Szczegóły płatności
          </div>
          <div className="space-y-1 text-xs">
            <div>
              <span className="text-slate-500">Forma płatności: </span>
              <span className="font-semibold text-slate-900">
                {invoice.paymentMethod || 'Przelew bankowy'}
              </span>
            </div>
            <div>
              <span className="text-slate-500">Termin płatności (data przelewu): </span>
              <span className="font-bold text-slate-900">
                {invoice.paymentDueDate || '—'}
              </span>
            </div>
            {invoice.bankName && (
              <div>
                <span className="text-slate-500">Bank: </span>
                <span className="font-semibold text-slate-900">
                  {invoice.bankName}
                </span>
              </div>
            )}
            <div className="pt-1">
              <div className="text-[10px] text-slate-500 mb-1">
                Numer rachunku bankowego do przelewu:
              </div>
              <div className="bg-slate-50 border border-slate-300 rounded px-2.5 py-1.5 font-mono font-bold text-xs text-slate-900 tracking-wide">
                {formatBankAccount(invoice.bankAccount) || '—'}
              </div>
            </div>
          </div>
        </div>

        <div className="border-2 border-slate-900 rounded-md p-4 bg-slate-50 flex flex-col justify-center">
          <div className="flex justify-between items-baseline">
            <span className="text-xs font-bold uppercase text-slate-700">
              Razem do zapłaty (brutto):
            </span>
            <span className="text-xl font-extrabold text-slate-900">
              {formatMoney(totals.totalGross)} PLN
            </span>
          </div>
          <div className="border-t border-slate-300 my-2.5"></div>
          <div className="text-[10px] font-bold uppercase text-slate-500">
            Słownie do zapłaty:
          </div>
          <div className="text-xs font-semibold italic text-slate-800 mt-0.5">
            {totals.amountInWords}
          </div>
        </div>
      </div>

      {invoice.notes && (
        <div className="bg-slate-50 border border-slate-200 rounded p-2.5 mb-6 text-xs">
          <span className="font-bold">Uwagi: </span>
          <span>{invoice.notes}</span>
        </div>
      )}

      {/* Podpisy */}
      <div className="grid grid-cols-2 gap-10 mt-10 pt-4">
        <div className="border-t border-dashed border-slate-400 pt-2 text-center text-[10px] text-slate-500">
          Podpis osoby upoważnionej do wystawienia faktury
        </div>
        <div className="border-t border-dashed border-slate-400 pt-2 text-center text-[10px] text-slate-500">
          Podpis osoby upoważnionej do odbioru faktury
        </div>
      </div>
    </div>
  );
};

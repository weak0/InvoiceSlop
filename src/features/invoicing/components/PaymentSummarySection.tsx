import React from 'react';
import { Landmark } from 'lucide-react';
import { formatMoney } from '../../../../core/kernel/format';
import type { InvoiceTotals } from '../../../../shared/types';
import { SectionCard } from '../../../components/ui/SectionCard';

interface PaymentSummarySectionProps {
  paymentDueDate: string;
  bankAccount: string;
  totals: InvoiceTotals;
  onChangePaymentDueDate: (value: string) => void;
  onChangeBankAccount: (value: string) => void;
}

export const PaymentSummarySection: React.FC<PaymentSummarySectionProps> = ({
  paymentDueDate,
  bankAccount,
  totals,
  onChangePaymentDueDate,
  onChangeBankAccount,
}) => {
  return (
    <SectionCard
      title="4. Płatność, rachunek bankowy i podsumowanie kwoty"
      icon={<Landmark className="w-4 h-4 text-indigo-600" />}
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Termin płatności (data przelewu)
          </label>
          <input
            type="date"
            value={paymentDueDate}
            onChange={(e) => onChangePaymentDueDate(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-semibold focus:ring-2 focus:ring-indigo-500 outline-none"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Twój numer rachunku bankowego do przelewu
          </label>
          <input
            type="text"
            value={bankAccount}
            onChange={(e) => onChangeBankAccount(e.target.value)}
            placeholder="00 0000 0000 0000 0000 0000 0000"
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono focus:ring-2 focus:ring-indigo-500 outline-none"
          />
        </div>
      </div>

      <div className="bg-slate-900 text-white rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
            Słownie do zapłaty:
          </div>
          <div className="text-sm font-semibold italic text-indigo-200 mt-0.5">
            {totals.amountInWords}
          </div>
        </div>
        <div className="text-right shrink-0">
          <div className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
            Razem do zapłaty (Brutto):
          </div>
          <div className="text-2xl font-extrabold text-emerald-400">
            {formatMoney(totals.totalGross)} PLN
          </div>
        </div>
      </div>
    </SectionCard>
  );
};

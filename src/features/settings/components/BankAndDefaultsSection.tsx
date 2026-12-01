import React from 'react';
import { Landmark } from 'lucide-react';
import type { SellerSettings } from '../../../../shared/types';

interface BankAndDefaultsSectionProps {
  form: SellerSettings;
  onChange: <K extends keyof SellerSettings>(field: K, value: SellerSettings[K]) => void;
}

export const BankAndDefaultsSection: React.FC<BankAndDefaultsSectionProps> = ({
  form,
  onChange,
}) => {
  return (
    <div className="pt-3 border-t border-slate-200">
      <div className="flex items-center gap-2 mb-3 text-slate-800 font-semibold text-sm">
        <Landmark className="w-4 h-4 text-indigo-600" />
        <span>Domyślny rachunek bankowy i miejsce wystawienia</span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-2">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
            Numer rachunku bankowego (26 cyfr / IBAN)
          </label>
          <input
            type="text"
            value={form.bankAccount}
            onChange={(e) => onChange('bankAccount', e.target.value)}
            placeholder="00 0000 0000 0000 0000 0000 0000"
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
            Nazwa banku (opcjonalnie)
          </label>
          <input
            type="text"
            value={form.bankName}
            onChange={(e) => onChange('bankName', e.target.value)}
            placeholder="np. mBank / ING"
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
          />
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
            Domyślne miejsce wystawienia faktur
          </label>
          <input
            type="text"
            value={form.defaultPlace}
            onChange={(e) => onChange('defaultPlace', e.target.value)}
            placeholder="np. Katowice"
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
            Domyślna stawka netto za godzinę (PLN/h)
          </label>
          <input
            type="number"
            step="0.01"
            min="0"
            value={form.defaultHourlyRate ?? 150}
            onChange={(e) =>
              onChange('defaultHourlyRate', parseFloat(e.target.value) || 0)
            }
            placeholder="np. 150"
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-semibold focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
          />
        </div>
      </div>
    </div>
  );
};

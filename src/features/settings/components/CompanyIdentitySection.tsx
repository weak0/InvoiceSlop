import React from 'react';
import { Search } from 'lucide-react';
import type { SellerSettings } from '../../../../shared/types';

interface CompanyIdentitySectionProps {
  form: SellerSettings;
  lookingUp: boolean;
  onChange: <K extends keyof SellerSettings>(field: K, value: SellerSettings[K]) => void;
  onFetchOwnCompany: () => void;
}

export const CompanyIdentitySection: React.FC<CompanyIdentitySectionProps> = ({
  form,
  lookingUp,
  onChange,
  onFetchOwnCompany,
}) => {
  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
        <div className="md:col-span-2">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
            Twój NIP
          </label>
          <input
            type="text"
            value={form.nip}
            onChange={(e) => onChange('nip', e.target.value)}
            placeholder="np. 5252674798"
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
          />
        </div>
        <div>
          <button
            type="button"
            onClick={onFetchOwnCompany}
            disabled={lookingUp}
            className="w-full py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 font-medium text-sm rounded-lg border border-slate-300 transition flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Search className="w-4 h-4 text-indigo-600" />
            {lookingUp ? 'Pobieranie...' : 'Pobierz moje dane z GUS/MF'}
          </button>
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
          Pełna nazwa firmy
        </label>
        <input
          type="text"
          value={form.name}
          onChange={(e) => onChange('name', e.target.value)}
          placeholder="np. IT Solutions Jan Kowalski"
          className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="md:col-span-2">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
            Ulica i numer
          </label>
          <input
            type="text"
            value={form.address}
            onChange={(e) => onChange('address', e.target.value)}
            placeholder="np. ul. Marszałkowska 10/5"
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
            Kod pocztowy
          </label>
          <input
            type="text"
            value={form.postalCode}
            onChange={(e) => onChange('postalCode', e.target.value)}
            placeholder="00-001"
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
            Miejscowość
          </label>
          <input
            type="text"
            value={form.city}
            onChange={(e) => onChange('city', e.target.value)}
            placeholder="Katowice"
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
          />
        </div>
      </div>
    </>
  );
};

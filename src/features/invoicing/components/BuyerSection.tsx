import React from 'react';
import { Search, UserCheck } from 'lucide-react';
import type { BuyerData } from '../../../../shared/types';
import { SectionCard } from '../../../components/ui/SectionCard';

interface BuyerSectionProps {
  buyer: BuyerData;
  savedBuyers: BuyerData[];
  nipLoading: boolean;
  onChangeBuyerField: (field: keyof BuyerData, value: string) => void;
  onSelectSavedBuyer: (buyer: BuyerData) => void;
  onFetchBuyerByNip: () => void;
}

export const BuyerSection: React.FC<BuyerSectionProps> = ({
  buyer,
  savedBuyers,
  nipLoading,
  onChangeBuyerField,
  onSelectSavedBuyer,
  onFetchBuyerByNip,
}) => {
  return (
    <SectionCard
      title="2. Dane Nabywcy (pobieranie po NIP z GUS / MF)"
      icon={<UserCheck className="w-4 h-4 text-indigo-600" />}
      headerRight={
        savedBuyers.length > 0 ? (
          <select
            onChange={(e) => {
              const found = savedBuyers.find((b) => b.nip === e.target.value);
              if (found) {
                onSelectSavedBuyer({ ...found });
              }
            }}
            defaultValue=""
            className="text-xs border border-slate-300 rounded-md px-2.5 py-1 bg-slate-50 text-slate-700"
          >
            <option value="" disabled>
              Wybierz z ostatnich kontrahentów...
            </option>
            {savedBuyers.map((b) => (
              <option key={b.nip} value={b.nip}>
                {b.name} (NIP: {b.nip})
              </option>
            ))}
          </select>
        ) : undefined
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end mb-4">
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            NIP Nabywcy
          </label>
          <input
            type="text"
            value={buyer.nip}
            onChange={(e) => onChangeBuyerField('nip', e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                onFetchBuyerByNip();
              }
            }}
            placeholder="Wpisz 10-cyfrowy NIP (np. 5261040828)"
            className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono focus:ring-2 focus:ring-indigo-500 outline-none"
          />
        </div>
        <div>
          <button
            type="button"
            onClick={onFetchBuyerByNip}
            disabled={nipLoading}
            className="w-full py-2 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm rounded-lg shadow-sm transition flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Search className="w-4 h-4" />
            {nipLoading ? 'Pobieranie...' : 'Pobierz z GUS / MF'}
          </button>
        </div>
      </div>

      <div className="space-y-3">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Nazwa firmy Nabywcy
          </label>
          <input
            type="text"
            value={buyer.name}
            onChange={(e) => onChangeBuyerField('name', e.target.value)}
            placeholder="Pełna nazwa firmy nabywcy"
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Ulica i numer
            </label>
            <input
              type="text"
              value={buyer.address}
              onChange={(e) => onChangeBuyerField('address', e.target.value)}
              placeholder="ul. Przykładowa 12/3"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Kod pocztowy
            </label>
            <input
              type="text"
              value={buyer.postalCode}
              onChange={(e) => onChangeBuyerField('postalCode', e.target.value)}
              placeholder="00-001"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Miejscowość
            </label>
            <input
              type="text"
              value={buyer.city}
              onChange={(e) => onChangeBuyerField('city', e.target.value)}
              placeholder="Warszawa"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>
        </div>
      </div>
    </SectionCard>
  );
};

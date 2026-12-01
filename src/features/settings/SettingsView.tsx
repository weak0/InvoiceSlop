import React, { useEffect, useState } from 'react';
import { Building2, Save } from 'lucide-react';
import type { SellerSettings } from '../../../shared/types';
import { StatusBanner } from '../../components/ui/StatusBanner';
import { platformApi } from '../../platform/api';
import { type BannerMessage, useAppStore } from '../../store/useAppStore';
import { BankAndDefaultsSection } from './components/BankAndDefaultsSection';
import { CompanyIdentitySection } from './components/CompanyIdentitySection';
import { GusConfigSection } from './components/GusConfigSection';
import { KsefConfigSection } from './components/KsefConfigSection';

export const SettingsView: React.FC = () => {
  const settings = useAppStore((s) => s.sellerSettings);
  const saveSellerSettings = useAppStore((s) => s.saveSellerSettings);

  const [form, setForm] = useState<SellerSettings>(settings);
  const [lookingUp, setLookingUp] = useState(false);
  const [statusMessage, setStatusMessage] = useState<BannerMessage | null>(null);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleChange = <K extends keyof SellerSettings>(
    field: K,
    value: SellerSettings[K]
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleFetchOwnCompany = async () => {
    setStatusMessage(null);
    setLookingUp(true);
    try {
      const res = await platformApi.lookupNip(form.nip);
      if (res.ok && res.data) {
        const fetched = res.data;
        setForm((prev) => ({
          ...prev,
          name: fetched.name || prev.name,
          nip: fetched.nip || prev.nip,
          address: fetched.address || prev.address,
          postalCode: fetched.postalCode || prev.postalCode,
          city: fetched.city || prev.city,
          defaultPlace: fetched.city || prev.defaultPlace,
          bankAccount: prev.bankAccount || fetched.bankAccount || '',
        }));
        setStatusMessage({
          type: 'success',
          text: `Pobrano dane firmy z rejestru (${fetched.source}).`,
        });
      } else {
        setStatusMessage({
          type: 'error',
          text: res.error || 'Nie udało się pobrać danych po NIP.',
        });
      }
    } finally {
      setLookingUp(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveSellerSettings(form);
    setStatusMessage({
      type: 'success',
      text: 'Ustawienia Twojej firmy zostały zapisane i zastosowane na fakturze.',
    });
  };

  return (
    <div className="max-w-3xl mx-auto">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden"
      >
        <div className="px-6 py-5 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Building2 className="w-6 h-6 text-indigo-400" />
            <div>
              <h2 className="text-lg font-bold">Dane Twojej Firmy (Sprzedawca)</h2>
              <p className="text-xs text-slate-300">
                Te dane będą automatycznie wstawiane jako Sprzedawca oraz domyślny rachunek bankowy na każdej fakturze
              </p>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {statusMessage && (
            <StatusBanner
              banner={statusMessage}
              className="p-3.5 rounded-lg border flex items-center justify-between text-sm"
            />
          )}

          <CompanyIdentitySection
            form={form}
            lookingUp={lookingUp}
            onChange={handleChange}
            onFetchOwnCompany={handleFetchOwnCompany}
          />
          <BankAndDefaultsSection form={form} onChange={handleChange} />
          <GusConfigSection form={form} onChange={handleChange} />
          <KsefConfigSection form={form} onChange={handleChange} />
        </div>

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            type="submit"
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm rounded-lg shadow-sm transition flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            Zapisz ustawienia firmy
          </button>
        </div>
      </form>
    </div>
  );
};

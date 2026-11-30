import React, { useState } from 'react';
import { SellerSettings } from '../types';
import { Building2, KeyRound, Save, Search, CheckCircle2, AlertCircle, Landmark, ShieldCheck } from 'lucide-react';

interface SettingsModalProps {
  settings: SellerSettings;
  onSave: (newSettings: SellerSettings) => Promise<void>;
  onLookupNip: (nip: string) => Promise<{
    ok: boolean;
    data?: any;
    error?: string;
  }>;
}

export const SettingsView: React.FC<SettingsModalProps> = ({
  settings,
  onSave,
  onLookupNip,
}) => {
  const [form, setForm] = useState<SellerSettings>(settings);
  const [lookingUp, setLookingUp] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const handleChange = (field: keyof SellerSettings, value: string | boolean | number) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleFetchOwnCompany = async () => {
    setStatusMessage(null);
    setLookingUp(true);
    try {
      const res = await onLookupNip(form.nip);
      if (res.ok && res.data) {
        setForm((prev) => ({
          ...prev,
          name: res.data.name || prev.name,
          nip: res.data.nip || prev.nip,
          address: res.data.address || prev.address,
          postalCode: res.data.postalCode || prev.postalCode,
          city: res.data.city || prev.city,
          defaultPlace: res.data.city || prev.defaultPlace,
          bankAccount: prev.bankAccount || res.data.bankAccount || '',
        }));
        setStatusMessage({
          type: 'success',
          text: `Pobrano dane firmy z rejestru (${res.data.source}).`,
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
    await onSave(form);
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
            <div
              className={`p-3.5 rounded-lg border flex items-center gap-2.5 text-sm ${
                statusMessage.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              {statusMessage.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              )}
              <span>{statusMessage.text}</span>
            </div>
          )}

          {/* NIP + Auto-fetch */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Twój NIP
              </label>
              <input
                type="text"
                value={form.nip}
                onChange={(e) => handleChange('nip', e.target.value)}
                placeholder="np. 5252674798"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
              />
            </div>
            <div>
              <button
                type="button"
                onClick={handleFetchOwnCompany}
                disabled={lookingUp}
                className="w-full py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 font-medium text-sm rounded-lg border border-slate-300 transition flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Search className="w-4 h-4 text-indigo-600" />
                {lookingUp ? 'Pobieranie...' : 'Pobierz moje dane z GUS/MF'}
              </button>
            </div>
          </div>

          {/* Company Name */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Pełna nazwa firmy
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => handleChange('name', e.target.value)}
              placeholder="np. IT Solutions Jan Kowalski"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
            />
          </div>

          {/* Address */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Ulica i numer
              </label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => handleChange('address', e.target.value)}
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
                onChange={(e) => handleChange('postalCode', e.target.value)}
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
                onChange={(e) => handleChange('city', e.target.value)}
                placeholder="Katowice"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
              />
            </div>
          </div>

          {/* Bank Account & Default Place */}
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
                  onChange={(e) => handleChange('bankAccount', e.target.value)}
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
                  onChange={(e) => handleChange('bankName', e.target.value)}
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
                  onChange={(e) => handleChange('defaultPlace', e.target.value)}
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
                    handleChange('defaultHourlyRate', parseFloat(e.target.value) || 0)
                  }
                  placeholder="np. 150"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-semibold focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                />
              </div>
            </div>
          </div>

          {/* GUS API Configuration */}
          <div className="pt-4 border-t border-slate-200">
            <div className="flex items-center gap-2 mb-2 text-slate-800 font-semibold text-sm">
              <KeyRound className="w-4 h-4 text-indigo-600" />
              <span>Konfiguracja pobierania danych po NIP (Biała Lista MF + GUS BIR1)</span>
            </div>
            <p className="text-xs text-slate-500 mb-3">
              Domyślnie aplikacja pobiera dane z <strong>Białej Listy Podatników VAT (MF)</strong>, co działa od razu bez żadnego klucza API. Jeśli posiadasz własny produkcyjny klucz użytkownika <strong>GUS BIR1</strong>, możesz go wpisać poniżej.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                  Klucz użytkownika GUS BIR1 (opcjonalny)
                </label>
                <input
                  type="password"
                  value={form.gusApiKey}
                  onChange={(e) => handleChange('gusApiKey', e.target.value)}
                  placeholder="Zostaw puste, aby korzystać z API MF bez klucza"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
              <div className="pt-4">
                <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.useGusTestEnv}
                    onChange={(e) => handleChange('useGusTestEnv', e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>Użyj środowiska testowego GUS BIR1 jako fallback</span>
                </label>
              </div>
            </div>
          </div>

          {/* KSeF API v2 Configuration */}
          <div className="pt-4 border-t border-slate-200">
            <div className="flex items-center gap-2 mb-2 text-slate-800 font-semibold text-sm">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Integracja z KSeF API v2 (Krajowy System e-Faktur – FA(3))</span>
            </div>
            <p className="text-xs text-slate-500 mb-3">
              Wpisz swój <strong>Token KSeF</strong> wygenerowany w Aplikacji Podatnika KSeF / MCU (z uprawnieniem do wystawiania faktur <code>InvoiceWrite</code>). Aplikacja automatycznie pobiera certyfikat klucza publicznego MF, szyfruje token algorytmem <code>RSA-OAEP (SHA-256)</code>, otwiera sesję interaktywną i wysyła zaszyfrowaną fakturę <code>FA(3)</code>.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                  Środowisko KSeF v2
                </label>
                <select
                  value={form.ksefEnvironment || 'test'}
                  onChange={(e) => handleChange('ksefEnvironment', e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                >
                  <option value="test">TEST (api-test.ksef.mf.gov.pl)</option>
                  <option value="demo">DEMO (api-demo.ksef.mf.gov.pl)</option>
                  <option value="prod">PRODUKCJA (api.ksef.mf.gov.pl)</option>
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                  Token autoryzacyjny KSeF
                </label>
                <input
                  type="password"
                  value={form.ksefToken || ''}
                  onChange={(e) => handleChange('ksefToken', e.target.value)}
                  placeholder="Wklej wygenerowany Token KSeF dla Twojego NIP"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
            </div>
          </div>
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

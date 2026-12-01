import React from 'react';
import { ShieldCheck } from 'lucide-react';
import type { KsefEnvironment, SellerSettings } from '../../../../shared/types';

interface KsefConfigSectionProps {
  form: SellerSettings;
  onChange: <K extends keyof SellerSettings>(field: K, value: SellerSettings[K]) => void;
}

export const KsefConfigSection: React.FC<KsefConfigSectionProps> = ({
  form,
  onChange,
}) => {
  return (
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
            onChange={(e) =>
              onChange('ksefEnvironment', e.target.value as KsefEnvironment)
            }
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
            onChange={(e) => onChange('ksefToken', e.target.value)}
            placeholder="Wklej wygenerowany Token KSeF dla Twojego NIP"
            className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono focus:ring-2 focus:ring-indigo-500 outline-none"
          />
        </div>
      </div>
    </div>
  );
};

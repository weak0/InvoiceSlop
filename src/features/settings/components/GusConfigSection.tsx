import React from 'react';
import { KeyRound } from 'lucide-react';
import type { SellerSettings } from '../../../../shared/types';

interface GusConfigSectionProps {
  form: SellerSettings;
  onChange: <K extends keyof SellerSettings>(field: K, value: SellerSettings[K]) => void;
}

export const GusConfigSection: React.FC<GusConfigSectionProps> = ({
  form,
  onChange,
}) => {
  return (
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
            onChange={(e) => onChange('gusApiKey', e.target.value)}
            placeholder="Zostaw puste, aby korzystać z API MF bez klucza"
            className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
          />
        </div>
        <div className="pt-4">
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={form.useGusTestEnv}
              onChange={(e) => onChange('useGusTestEnv', e.target.checked)}
              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span>Użyj środowiska testowego GUS BIR1 jako fallback</span>
          </label>
        </div>
      </div>
    </div>
  );
};

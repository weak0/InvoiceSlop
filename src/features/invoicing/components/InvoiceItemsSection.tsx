import React from 'react';
import { FileText, Plus, Trash2 } from 'lucide-react';
import { formatMoney } from '../../../../core/kernel/format';
import { calculateItem } from '../../../../core/modules/invoicing/domain/invoiceCalculations';
import { INVOICE_UNITS } from '../../../../shared/defaults';
import type { InvoiceItem } from '../../../../shared/types';
import { SectionCard } from '../../../components/ui/SectionCard';

interface InvoiceItemsSectionProps {
  items: InvoiceItem[];
  onAddItem: () => void;
  onRemoveItem: (id: string) => void;
  onUpdateItem: (id: string, field: keyof InvoiceItem, value: string | number) => void;
}

export const InvoiceItemsSection: React.FC<InvoiceItemsSectionProps> = ({
  items,
  onAddItem,
  onRemoveItem,
  onUpdateItem,
}) => {
  return (
    <SectionCard
      title="3. Pozycje faktury (rozliczenie godzinowe • VAT 23%)"
      icon={<FileText className="w-4 h-4 text-indigo-600" />}
      headerRight={
        <button
          type="button"
          onClick={onAddItem}
          className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold text-xs rounded-lg border border-indigo-200 transition flex items-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" />
          Dodaj pozycję
        </button>
      }
    >
      <datalist id="invoice-units-list">
        {INVOICE_UNITS.map((unit) => (
          <option key={unit} value={unit} />
        ))}
      </datalist>

      <div className="space-y-3">
        {items.map((item, idx) => {
          const calc = calculateItem(item);
          return (
            <div
              key={item.id}
              className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-3"
            >
              <div className="flex items-center gap-3">
                <span className="w-7 h-7 rounded-full bg-slate-800 text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {idx + 1}
                </span>
                <div className="flex-1">
                  <label className="block text-[11px] font-semibold text-slate-500 mb-0.5">
                    Nazwa usługi
                  </label>
                  <input
                    type="text"
                    value={item.name}
                    onChange={(e) => onUpdateItem(item.id, 'name', e.target.value)}
                    placeholder="np. Usługi programistyczne B2B"
                    className="w-full px-3 py-1.5 rounded border border-slate-300 bg-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                {items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.id)}
                    className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg transition mt-4"
                    title="Usuń pozycję"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-7 gap-2.5 pt-1">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-0.5">
                    Ilość
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={item.hours}
                    onChange={(e) =>
                      onUpdateItem(item.id, 'hours', parseFloat(e.target.value) || 0)
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-slate-300 bg-white text-sm text-right font-medium focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-0.5">
                    Jednostka (J.m.)
                  </label>
                  <input
                    type="text"
                    list="invoice-units-list"
                    value={item.unit ?? 'godz.'}
                    onChange={(e) => onUpdateItem(item.id, 'unit', e.target.value)}
                    placeholder="godz."
                    className="w-full px-2.5 py-1.5 rounded border border-slate-300 bg-white text-sm text-center font-medium focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-0.5">
                    Cena jedn. netto
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={item.netPricePerHour}
                    onChange={(e) =>
                      onUpdateItem(
                        item.id,
                        'netPricePerHour',
                        parseFloat(e.target.value) || 0
                      )
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-slate-300 bg-white text-sm text-right font-medium focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-0.5">
                    Wartość netto
                  </label>
                  <div className="px-2.5 py-1.5 rounded bg-slate-100 border border-slate-200 text-xs text-right font-semibold text-slate-700">
                    {formatMoney(calc.netValue)} zł
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-0.5">
                    Stawka VAT
                  </label>
                  <div className="px-2.5 py-1.5 rounded bg-slate-100 border border-slate-200 text-xs text-center font-bold text-slate-700">
                    {calc.vatRate}%
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-0.5">
                    Wartość VAT
                  </label>
                  <div className="px-2.5 py-1.5 rounded bg-slate-100 border border-slate-200 text-xs text-right font-semibold text-slate-700">
                    {formatMoney(calc.vatValue)} zł
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-0.5">
                    Wartość brutto
                  </label>
                  <div className="px-2.5 py-1.5 rounded bg-indigo-50 border border-indigo-200 text-xs text-right font-bold text-indigo-950">
                    {formatMoney(calc.grossValue)} zł
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </SectionCard>
  );
};

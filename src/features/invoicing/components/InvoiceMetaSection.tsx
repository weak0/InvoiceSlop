import React from 'react';
import { Calendar } from 'lucide-react';
import type { InvoiceDocument } from '../../../../shared/types';
import { SectionCard } from '../../../components/ui/SectionCard';

interface InvoiceMetaSectionProps {
  invoice: InvoiceDocument;
  onChangeField: (
    field: 'invoiceNumber' | 'placeOfIssue' | 'saleDate',
    value: string
  ) => void;
  onChangeIssueDate: (value: string) => void;
}

export const InvoiceMetaSection: React.FC<InvoiceMetaSectionProps> = ({
  invoice,
  onChangeField,
  onChangeIssueDate,
}) => {
  return (
    <SectionCard
      title="1. Numer faktury, daty i miejsce wystawienia"
      icon={<Calendar className="w-4 h-4 text-indigo-600" />}
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Numer faktury
          </label>
          <input
            type="text"
            value={invoice.invoiceNumber}
            onChange={(e) => onChangeField('invoiceNumber', e.target.value)}
            placeholder="1/11/2026"
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-semibold focus:ring-2 focus:ring-indigo-500 outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Miejsce wystawienia
          </label>
          <input
            type="text"
            value={invoice.placeOfIssue}
            onChange={(e) => onChangeField('placeOfIssue', e.target.value)}
            placeholder="np. Katowice"
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Data wystawienia
          </label>
          <input
            type="date"
            value={invoice.issueDate}
            onChange={(e) => onChangeIssueDate(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Data sprzedaży
          </label>
          <input
            type="date"
            value={invoice.saleDate}
            onChange={(e) => onChangeField('saleDate', e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
          />
        </div>
      </div>
    </SectionCard>
  );
};

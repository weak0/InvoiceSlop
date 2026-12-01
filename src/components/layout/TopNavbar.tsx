import React from 'react';
import {
  Download,
  FilePlus2,
  FileText,
  History,
  Inbox,
  Settings,
} from 'lucide-react';
import type { AppTab } from '../../store/useAppStore';

interface TopNavbarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  savedInvoicesCount: number;
  receivedCostInvoicesCount: number;
  pdfLoading: boolean;
  onNewInvoice: () => void;
  onExportPdf: () => void;
}

export const TopNavbar: React.FC<TopNavbarProps> = ({
  activeTab,
  onSelectTab,
  savedInvoicesCount,
  receivedCostInvoicesCount,
  pdfLoading,
  onNewInvoice,
  onExportPdf,
}) => {
  const navBtnClass = (tab: AppTab) =>
    `px-4 py-2 rounded-lg text-sm font-medium transition flex items-center gap-2 ${
      activeTab === tab
        ? 'bg-indigo-600 text-white shadow-sm'
        : 'text-slate-300 hover:text-white hover:bg-slate-800'
    }`;

  return (
    <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-30 shadow-sm">
      <div className="max-w-[1600px] mx-auto px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-indigo-600 flex items-center justify-center shadow-inner">
            <FileText className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="font-bold text-base tracking-tight">InvoiceSlop</span>
            <span className="ml-2 text-xs bg-slate-800 text-indigo-300 px-2 py-0.5 rounded-full border border-slate-700">
              Faktury VAT 23% • PDF • GUS/MF
            </span>
          </div>
        </div>

        <nav className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onSelectTab('invoice')}
            className={navBtnClass('invoice')}
          >
            <FileText className="w-4 h-4" />
            Wystaw fakturę
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('costs')}
            className={navBtnClass('costs')}
          >
            <Inbox className="w-4 h-4 text-emerald-400" />
            Odebrane z KSeF / Koszty ({receivedCostInvoicesCount})
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('history')}
            className={navBtnClass('history')}
          >
            <History className="w-4 h-4" />
            Historia ({savedInvoicesCount})
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('settings')}
            className={navBtnClass('settings')}
          >
            <Settings className="w-4 h-4" />
            Moje dane (Ustawienia)
          </button>
        </nav>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onNewInvoice}
            className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition flex items-center gap-1.5"
            title="Utwórz nową czystą fakturę"
          >
            <FilePlus2 className="w-4 h-4 text-indigo-400" />
            Nowa faktura
          </button>
          <button
            type="button"
            onClick={onExportPdf}
            disabled={pdfLoading}
            className="px-4 py-2 rounded-lg text-sm font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm transition flex items-center gap-2 disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            {pdfLoading ? 'Generowanie PDF...' : 'Zapisz jako PDF'}
          </button>
        </div>
      </div>
    </header>
  );
};

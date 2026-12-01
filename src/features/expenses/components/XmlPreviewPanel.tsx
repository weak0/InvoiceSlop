import React from 'react';
import { FileCode2 } from 'lucide-react';
import type { KsefCostInvoiceItem } from '../../../../shared/types';

interface XmlPreviewPanelProps {
  item: KsefCostInvoiceItem;
  onClose: () => void;
}

export const XmlPreviewPanel: React.FC<XmlPreviewPanelProps> = ({
  item,
  onClose,
}) => {
  return (
    <div className="bg-slate-900 text-white rounded-xl shadow-lg border border-slate-700 p-5">
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-700">
        <div className="flex items-center gap-2 text-sm font-bold text-emerald-400">
          <FileCode2 className="w-5 h-5" />
          <span>
            Podgląd XML faktury kosztowej: {item.invoiceNumber} (KSeF: {item.ksefNumber})
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-xs font-semibold rounded"
        >
          Zamknij podgląd
        </button>
      </div>
      <pre className="font-mono text-xs text-emerald-300 overflow-x-auto max-h-96">
        {item.xmlContent}
      </pre>
    </div>
  );
};

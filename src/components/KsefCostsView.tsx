import React, { useState } from 'react';
import { KsefCostInvoiceItem, SellerSettings } from '../types';
import { formatMoney } from '../utils/invoiceCalculations';
import {
  Inbox,
  RefreshCw,
  Download,
  FileCode2,
  Calendar,
  AlertCircle,
  CheckCircle2,
  Eye,
  Trash2,
} from 'lucide-react';

interface KsefCostsViewProps {
  sellerSettings: SellerSettings;
  costInvoices: KsefCostInvoiceItem[];
  onUpdateCostInvoices: (next: KsefCostInvoiceItem[]) => Promise<void>;
  onOpenSettings: () => void;
}

function getFirstDayOfCurrentMonth(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}-01`;
}

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export const KsefCostsView: React.FC<KsefCostsViewProps> = ({
  sellerSettings,
  costInvoices,
  onUpdateCostInvoices,
  onOpenSettings,
}) => {
  const [dateFrom, setDateFrom] = useState<string>(getFirstDayOfCurrentMonth);
  const [dateTo, setDateTo] = useState<string>(getTodayIso);
  const [loading, setLoading] = useState(false);
  const [downloadingKsefNo, setDownloadingKsefNo] = useState<string | null>(null);
  const [previewXmlItem, setPreviewXmlItem] = useState<KsefCostInvoiceItem | null>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const [statusMsg, setStatusMsg] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const handleFetchFromKsef = async () => {
    setStatusMsg(null);
    setLogs([]);

    if (!sellerSettings.nip?.trim()) {
      setStatusMsg({
        type: 'error',
        text: 'Brak Twojego numeru NIP. Uzupełnij swój NIP w zakładce „Moje dane (Ustawienia)”.',
      });
      return;
    }

    if (!sellerSettings.ksefToken?.trim()) {
      setStatusMsg({
        type: 'error',
        text: 'Brak Tokena KSeF! Wklej swój Token KSeF w zakładce „Moje dane (Ustawienia)”.',
      });
      return;
    }

    if (!window.electronAPI) {
      setStatusMsg({
        type: 'error',
        text: 'Pobieranie faktur z KSeF API v2 wymaga uruchomienia w aplikacji desktopowej Electron.',
      });
      return;
    }

    setLoading(true);
    try {
      const res = await window.electronAPI.fetchKsefCosts({
        nip: sellerSettings.nip,
        ksefToken: sellerSettings.ksefToken,
        environment: sellerSettings.ksefEnvironment || 'test',
        dateFrom,
        dateTo,
        subjectType: 'Subject2', // Subject2 = Podmiot2 (Nabywca - faktury kosztowe wystawione na Twój NIP)
      });

      if (res.logs) {
        setLogs(res.logs);
      }

      if (res.ok && res.invoices) {
        // Merge newly fetched invoices with existing saved ones by ksefNumber
        const existingMap = new Map<string, KsefCostInvoiceItem>();
        for (const inv of costInvoices) {
          existingMap.set(inv.ksefNumber, inv);
        }
        for (const incoming of res.invoices) {
          const prev = existingMap.get(incoming.ksefNumber);
          existingMap.set(incoming.ksefNumber, {
            ...incoming,
            xmlContent: prev?.xmlContent || incoming.xmlContent,
          });
        }
        const merged = Array.from(existingMap.values()).sort((a, b) =>
          (b.issueDate || '').localeCompare(a.issueDate || '')
        );
        await onUpdateCostInvoices(merged);

        setStatusMsg({
          type: 'success',
          text: `Pobrano z KSeF (${(
            sellerSettings.ksefEnvironment || 'test'
          ).toUpperCase()}) ${res.invoices.length} faktur kosztowych wystawionych na Twój NIP.`,
        });
      } else {
        setStatusMsg({
          type: 'error',
          text: res.error || 'Nie udało się pobrać faktur kosztowych z KSeF.',
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadXml = async (item: KsefCostInvoiceItem, saveToDisk: boolean) => {
    setStatusMsg(null);
    let xml = item.xmlContent;

    if (!xml) {
      if (!window.electronAPI) return;
      setDownloadingKsefNo(item.ksefNumber);
      try {
        const res = await window.electronAPI.downloadKsefInvoiceXml({
          nip: sellerSettings.nip,
          ksefToken: sellerSettings.ksefToken,
          environment: sellerSettings.ksefEnvironment || 'test',
          ksefNumber: item.ksefNumber,
        });
        if (!res.ok || !res.xml) {
          setStatusMsg({
            type: 'error',
            text: res.error || `Nie udało się pobrać XML faktury ${item.ksefNumber}.`,
          });
          return;
        }
        xml = res.xml;

        // Cache XML content in local store
        const updatedList = costInvoices.map((inv) =>
          inv.ksefNumber === item.ksefNumber ? { ...inv, xmlContent: xml } : inv
        );
        await onUpdateCostInvoices(updatedList);
      } finally {
        setDownloadingKsefNo(null);
      }
    }

    if (!xml) return;

    if (saveToDisk && window.electronAPI) {
      const safeFile = `Koszt_KSeF_${item.ksefNumber.replace(/[^a-zA-Z0-9_-]/g, '_')}.xml`;
      await window.electronAPI.exportKsefXml({
        xml,
        defaultFileName: safeFile,
      });
    } else {
      setPreviewXmlItem({ ...item, xmlContent: xml });
    }
  };

  const totalNet = costInvoices.reduce((s, i) => s + (i.netAmount || 0), 0);
  const totalVat = costInvoices.reduce((s, i) => s + (i.vatAmount || 0), 0);
  const totalGross = costInvoices.reduce((s, i) => s + (i.grossAmount || 0), 0);

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Header & Filter Bar */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Inbox className="w-6 h-6 text-emerald-400" />
            <div>
              <h2 className="font-bold text-base">
                Odebrane z KSeF – Faktury Kosztowe (Podmiot2 / Nabywca)
              </h2>
              <p className="text-xs text-slate-300">
                Pobieraj faktury zakupowe wystawione na Twój NIP ({sellerSettings.nip || 'brak NIP'}) bezpośrednio z KSeF API v2
              </p>
            </div>
          </div>

          <span className="text-xs font-mono bg-slate-800 text-emerald-300 px-3 py-1 rounded-full border border-slate-700">
            Środowisko: {(sellerSettings.ksefEnvironment || 'test').toUpperCase()}
          </span>
        </div>

        <div className="p-5 space-y-4">
          {(!sellerSettings.ksefToken || !sellerSettings.nip) && (
            <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-between text-xs text-amber-900">
              <span>
                Aby pobierać faktury kosztowe z KSeF, uzupełnij swój <strong>NIP</strong> oraz <strong>Token KSeF</strong> (z uprawnieniem do przeglądania faktur <code>InvoiceRead</code>) w Ustawieniach.
              </span>
              <button
                onClick={onOpenSettings}
                className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-lg shrink-0"
              >
                Przejdź do Ustawień
              </button>
            </div>
          )}

          {statusMsg && (
            <div
              className={`p-3.5 rounded-lg border flex items-center gap-2.5 text-sm ${
                statusMsg.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
            >
              {statusMsg.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{statusMsg.text}</span>
            </div>
          )}

          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                  Data od (włącznie)
                </label>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                  Data do (włącznie)
                </label>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>

              <button
                type="button"
                onClick={handleFetchFromKsef}
                disabled={loading}
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm rounded-lg shadow-sm transition flex items-center gap-2 disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                {loading
                  ? 'Łączenie z KSeF i pobieranie...'
                  : 'Pobierz moje faktury kosztowe z KSeF'}
              </button>
            </div>

            {/* Totals Summary Cards */}
            <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 text-xs">
              <div>
                <span className="text-slate-500">Liczba faktur:</span>{' '}
                <strong className="text-slate-900">{costInvoices.length}</strong>
              </div>
              <div className="h-4 w-px bg-slate-300" />
              <div>
                <span className="text-slate-500">Suma Netto:</span>{' '}
                <strong className="text-slate-900">{formatMoney(totalNet)} PLN</strong>
              </div>
              <div className="h-4 w-px bg-slate-300" />
              <div>
                <span className="text-slate-500">VAT:</span>{' '}
                <strong className="text-slate-900">{formatMoney(totalVat)} PLN</strong>
              </div>
              <div className="h-4 w-px bg-slate-300" />
              <div>
                <span className="text-slate-500">Suma Brutto:</span>{' '}
                <strong className="text-emerald-700 text-sm">
                  {formatMoney(totalGross)} PLN
                </strong>
              </div>
            </div>
          </div>

          {logs.length > 0 && (
            <div className="p-3 rounded-lg bg-slate-900 text-slate-200 font-mono text-[11px] space-y-1 max-h-36 overflow-y-auto">
              {logs.map((l, idx) => (
                <div key={idx}>• {l}</div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* XML Preview Modal / Box */}
      {previewXmlItem && (
        <div className="bg-slate-900 text-white rounded-xl shadow-lg border border-slate-700 p-5">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-700">
            <div className="flex items-center gap-2 text-sm font-bold text-emerald-400">
              <FileCode2 className="w-5 h-5" />
              <span>
                Podgląd XML faktury kosztowej: {previewXmlItem.invoiceNumber} (KSeF:{' '}
                {previewXmlItem.ksefNumber})
              </span>
            </div>
            <button
              onClick={() => setPreviewXmlItem(null)}
              className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-xs font-semibold rounded"
            >
              Zamknij podgląd
            </button>
          </div>
          <pre className="font-mono text-xs text-emerald-300 overflow-x-auto max-h-96">
            {previewXmlItem.xmlContent}
          </pre>
        </div>
      )}

      {/* Table of Received Cost Invoices */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        {costInvoices.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-sm">
            Brak pobranych faktur kosztowych. Wybierz zakres dat powyżej i kliknij{' '}
            <strong>„Pobierz moje faktury kosztowe z KSeF”</strong>.
          </div>
        ) : (
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-left text-xs uppercase text-slate-500">
                <th className="py-3 px-4">Numer KSeF / Nr faktury</th>
                <th className="py-3 px-4">Sprzedawca (Wystawca kosztu)</th>
                <th className="py-3 px-4">Data wystawienia</th>
                <th className="py-3 px-4 text-right">Netto</th>
                <th className="py-3 px-4 text-right">VAT</th>
                <th className="py-3 px-4 text-right">Brutto</th>
                <th className="py-3 px-4 text-right">Akcje (XML z KSeF)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {costInvoices.map((inv) => {
                const isBusy = downloadingKsefNo === inv.ksefNumber;
                return (
                  <tr key={inv.ksefNumber} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">
                        {inv.invoiceNumber}
                      </div>
                      <div className="text-[11px] font-mono text-emerald-700">
                        {inv.ksefNumber}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">
                        {inv.sellerName}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500">
                        NIP: {inv.sellerNip || '—'}
                      </div>
                    </td>
                    <td className="py-3 px-4">{inv.issueDate || '—'}</td>
                    <td className="py-3 px-4 text-right">
                      {formatMoney(inv.netAmount)} {inv.currency}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {formatMoney(inv.vatAmount)} {inv.currency}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-slate-900">
                      {formatMoney(inv.grossAmount)} {inv.currency}
                    </td>
                    <td className="py-3 px-4 text-right space-x-1.5">
                      <button
                        onClick={() => handleDownloadXml(inv, false)}
                        disabled={isBusy}
                        className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold rounded text-xs inline-flex items-center gap-1 disabled:opacity-50"
                        title="Pobierz pełną treść faktury z KSeF i pokaż podgląd XML"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        {isBusy ? 'Pobieranie...' : 'Podgląd XML'}
                      </button>
                      <button
                        onClick={() => handleDownloadXml(inv, true)}
                        disabled={isBusy}
                        className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold rounded text-xs inline-flex items-center gap-1 disabled:opacity-50"
                        title="Pobierz z KSeF i zapisz plik XML na dysku"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Zapisz XML
                      </button>
                      <button
                        onClick={() =>
                          onUpdateCostInvoices(
                            costInvoices.filter((x) => x.ksefNumber !== inv.ksefNumber)
                          )
                        }
                        className="p-1 text-rose-600 hover:bg-rose-50 rounded inline-flex items-center"
                        title="Usuń z listy lokalnej"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { Calendar, Inbox, RefreshCw } from 'lucide-react';
import { getFirstDayOfCurrentMonth, getTodayIso } from '../../../core/kernel/dates';
import { formatMoney } from '../../../core/kernel/format';
import type { KsefCostInvoiceItem } from '../../../shared/types';
import { StatusBanner } from '../../components/ui/StatusBanner';
import { platformApi } from '../../platform/api';
import { type BannerMessage, useAppStore } from '../../store/useAppStore';
import { KsefCostsTable } from './components/KsefCostsTable';
import { XmlPreviewPanel } from './components/XmlPreviewPanel';

export const KsefCostsView: React.FC = () => {
  const sellerSettings = useAppStore((s) => s.sellerSettings);
  const costInvoices = useAppStore((s) => s.receivedCostInvoices);
  const updateCostInvoices = useAppStore((s) => s.updateCostInvoices);
  const setActiveTab = useAppStore((s) => s.setActiveTab);

  const [dateFrom, setDateFrom] = useState<string>(getFirstDayOfCurrentMonth);
  const [dateTo, setDateTo] = useState<string>(getTodayIso);
  const [loading, setLoading] = useState(false);
  const [downloadingKsefNo, setDownloadingKsefNo] = useState<string | null>(null);
  const [previewXmlItem, setPreviewXmlItem] = useState<KsefCostInvoiceItem | null>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const [statusMsg, setStatusMsg] = useState<BannerMessage | null>(null);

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

    setLoading(true);
    try {
      const res = await platformApi.fetchKsefCosts({
        nip: sellerSettings.nip,
        ksefToken: sellerSettings.ksefToken,
        environment: sellerSettings.ksefEnvironment || 'test',
        dateFrom,
        dateTo,
        subjectType: 'Subject2',
      });

      if (res.logs) {
        setLogs(res.logs);
      }

      if (res.ok && res.invoices) {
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
        await updateCostInvoices(merged);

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
      setDownloadingKsefNo(item.ksefNumber);
      try {
        const res = await platformApi.downloadKsefInvoiceXml({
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

        const updatedList = costInvoices.map((inv) =>
          inv.ksefNumber === item.ksefNumber ? { ...inv, xmlContent: xml } : inv
        );
        await updateCostInvoices(updatedList);
      } finally {
        setDownloadingKsefNo(null);
      }
    }

    if (!xml) return;

    if (saveToDisk) {
      const safeFile = `Koszt_KSeF_${item.ksefNumber.replace(/[^a-zA-Z0-9_-]/g, '_')}.xml`;
      await platformApi.exportKsefXml({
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
                type="button"
                onClick={() => setActiveTab('settings')}
                className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-lg shrink-0"
              >
                Przejdź do Ustawień
              </button>
            </div>
          )}

          {statusMsg && (
            <StatusBanner
              banner={statusMsg}
              className="p-3.5 rounded-lg border flex items-center justify-between text-sm"
            />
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

      {previewXmlItem && (
        <XmlPreviewPanel
          item={previewXmlItem}
          onClose={() => setPreviewXmlItem(null)}
        />
      )}

      <KsefCostsTable
        costInvoices={costInvoices}
        downloadingKsefNo={downloadingKsefNo}
        onPreviewXml={(inv) => handleDownloadXml(inv, false)}
        onSaveXml={(inv) => handleDownloadXml(inv, true)}
        onRemoveItem={(ksefNo) =>
          updateCostInvoices(costInvoices.filter((x) => x.ksefNumber !== ksefNo))
        }
      />
    </div>
  );
};

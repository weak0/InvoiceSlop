import React, { useEffect, useState } from 'react';
import {
  BuyerData,
  InvoiceDocument,
  InvoiceItem,
  InvoiceWorkflowStatus,
  KsefCostInvoiceItem,
  SellerSettings,
} from './types';
import {
  calculateInvoiceTotals,
  calculateItem,
  formatMoney,
  generateInvoicePdfHtml,
} from './utils/invoiceCalculations';
import { generateKsefFa3Xml } from './utils/ksefXmlGenerator';
import { InvoicePreview } from './components/InvoicePreview';
import { SettingsView } from './components/SettingsView';
import { KsefCostsView } from './components/KsefCostsView';
import {
  FileText,
  Settings,
  Plus,
  Trash2,
  Download,
  Search,
  History,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  FilePlus2,
  Landmark,
  Calendar,
  UserCheck,
  Send,
  ShieldCheck,
  FileCode2,
  ClipboardCheck,
  ArrowRight,
  Inbox,
  Copy,
} from 'lucide-react';

const DEFAULT_SELLER_SETTINGS: SellerSettings = {
  name: '',
  nip: '',
  address: '',
  postalCode: '',
  city: '',
  bankAccount: '',
  bankName: '',
  defaultPlace: 'Katowice',
  defaultHourlyRate: 150,
  gusApiKey: '',
  useGusTestEnv: false,
  ksefEnvironment: 'test',
  ksefToken: '',
};

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function getDueDateIso(daysToAdd = 14): string {
  const d = new Date();
  d.setDate(d.getDate() + daysToAdd);
  return d.toISOString().slice(0, 10);
}

function getMonthYearFromIssueDate(issueDateIso: string): { month: string; year: string } {
  const match = (issueDateIso || '').match(/^(\d{4})-(\d{2})/);
  if (match) {
    return { year: match[1], month: match[2] };
  }
  const now = new Date();
  return {
    month: String(now.getMonth() + 1).padStart(2, '0'),
    year: String(now.getFullYear()),
  };
}

function generateDefaultInvoiceNumber(issueDateIso: string, existingCount = 0): string {
  const { month, year } = getMonthYearFromIssueDate(issueDateIso);
  const lp = existingCount + 1;
  return `${lp}/${month}/${year}`;
}

function generateDefaultServiceName(issueDateIso: string): string {
  const { month, year } = getMonthYearFromIssueDate(issueDateIso);
  return `Usług z zakresu produkcji oprogramowania ${month}/${year}`;
}

function createInitialInvoice(
  seller: SellerSettings,
  existingCount = 0
): InvoiceDocument {
  const todayIso = getTodayIso();
  return {
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    invoiceNumber: generateDefaultInvoiceNumber(todayIso, existingCount),
    issueDate: todayIso,
    saleDate: todayIso,
    placeOfIssue: seller.defaultPlace || seller.city || 'Katowice',
    paymentDueDate: getDueDateIso(14),
    paymentMethod: 'Przelew bankowy',
    bankAccount: seller.bankAccount || '',
    bankName: seller.bankName || '',
    seller: {
      name: seller.name,
      nip: seller.nip,
      address: seller.address,
      postalCode: seller.postalCode,
      city: seller.city,
    },
    buyer: {
      name: '',
      nip: '',
      address: '',
      postalCode: '',
      city: '',
    },
    items: [
      {
        id: '1',
        name: generateDefaultServiceName(todayIso),
        hours: 160,
        unit: 'godz.',
        netPricePerHour: seller.defaultHourlyRate ?? 150,
        vatRate: 23,
      },
    ],
    notes: '',
    createdAt: new Date().toISOString(),
    workflowStatus: 'draft',
  };
}

export function App() {
  const [activeTab, setActiveTab] = useState<'invoice' | 'costs' | 'settings' | 'history'>('invoice');
  const [sellerSettings, setSellerSettings] = useState<SellerSettings>(DEFAULT_SELLER_SETTINGS);
  const [savedInvoices, setSavedInvoices] = useState<InvoiceDocument[]>([]);
  const [savedBuyers, setSavedBuyers] = useState<BuyerData[]>([]);
  const [receivedCostInvoices, setReceivedCostInvoices] = useState<KsefCostInvoiceItem[]>([]);
  const [invoice, setInvoice] = useState<InvoiceDocument>(() =>
    createInitialInvoice(DEFAULT_SELLER_SETTINGS, 0)
  );

  const [nipLoading, setNipLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [ksefLoading, setKsefLoading] = useState(false);
  const [ksefLogs, setKsefLogs] = useState<string[]>([]);
  const [showXmlPreview, setShowXmlPreview] = useState(false);
  const [showKsefDateCheckModal, setShowKsefDateCheckModal] = useState(false);
  const [datesConfirmedForKsef, setDatesConfirmedForKsef] = useState(false);
  const [ksefSuccessModal, setKsefSuccessModal] = useState<{
    ksefNumber: string;
    invoiceReferenceNumber?: string;
    sessionReferenceNumber?: string;
    environment: string;
    invoiceNumber: string;
  } | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [banner, setBanner] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);

  const handleCopyText = async (text: string, fieldName: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(fieldName);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {}
  };

  // Load persisted data on startup
  useEffect(() => {
    async function init() {
      if (window.electronAPI) {
        const store = await window.electronAPI.loadStore();
        const loadedSeller = store.sellerSettings || DEFAULT_SELLER_SETTINGS;
        const loadedInvoices = store.savedInvoices || [];
        const loadedBuyers = store.savedBuyers || [];

        setSellerSettings(loadedSeller);
        setSavedInvoices(loadedInvoices);
        setSavedBuyers(loadedBuyers);
        setReceivedCostInvoices(store.receivedCostInvoices || []);
        setInvoice(createInitialInvoice(loadedSeller, loadedInvoices.length));
      } else {
        // Fallback to localStorage if opened in browser dev mode
        try {
          const raw = localStorage.getItem('invoiceslop_store');
          if (raw) {
            const parsed = JSON.parse(raw);
            const loadedSeller = { ...DEFAULT_SELLER_SETTINGS, ...(parsed.sellerSettings || {}) };
            const loadedInvoices = parsed.savedInvoices || [];
            setSellerSettings(loadedSeller);
            setSavedInvoices(loadedInvoices);
            setSavedBuyers(parsed.savedBuyers || []);
            setReceivedCostInvoices(parsed.receivedCostInvoices || []);
            setInvoice(createInitialInvoice(loadedSeller, loadedInvoices.length));
          }
        } catch {}
      }
    }
    init();
  }, []);

  const persistStore = async (updates: {
    sellerSettings?: SellerSettings;
    savedInvoices?: InvoiceDocument[];
    savedBuyers?: BuyerData[];
    receivedCostInvoices?: KsefCostInvoiceItem[];
  }) => {
    const nextSeller = updates.sellerSettings ?? sellerSettings;
    const nextInvoices = updates.savedInvoices ?? savedInvoices;
    const nextBuyers = updates.savedBuyers ?? savedBuyers;
    const nextCosts = updates.receivedCostInvoices ?? receivedCostInvoices;

    if (window.electronAPI) {
      await window.electronAPI.saveStore({
        sellerSettings: nextSeller,
        savedInvoices: nextInvoices,
        savedBuyers: nextBuyers,
        receivedCostInvoices: nextCosts,
      });
    } else {
      localStorage.setItem(
        'invoiceslop_store',
        JSON.stringify({
          sellerSettings: nextSeller,
          savedInvoices: nextInvoices,
          savedBuyers: nextBuyers,
          receivedCostInvoices: nextCosts,
        })
      );
    }
  };

  // Lookup NIP helper (works both via Electron IPC and direct fetch fallback)
  const handleLookupNip = async (nipInput: string) => {
    const cleanNip = (nipInput || '').replace(/[^0-9]/g, '');
    if (cleanNip.length !== 10) {
      return {
        ok: false,
        error: 'Numer NIP musi składać się z dokładnie 10 cyfr.',
      };
    }

    if (window.electronAPI) {
      return await window.electronAPI.lookupNip(cleanNip);
    }

    // Browser fallback using MF White List public API
    try {
      const today = new Date().toISOString().slice(0, 10);
      const res = await fetch(
        `https://wl-api.mf.gov.pl/api/search/nip/${cleanNip}?date=${today}`
      );
      if (!res.ok) {
        throw new Error(`Błąd odpowiedzi serwera (${res.status})`);
      }
      const data = await res.json();
      const subject = data?.result?.subject;
      if (!subject) {
        return {
          ok: false,
          error: 'Nie znaleziono podmiotu dla podanego NIP.',
        };
      }
      const rawAddr: string = subject.workingAddress || subject.residenceAddress || '';
      const zipMatch = rawAddr.match(/(\d{2}-\d{3})\s+([^,]+)/);
      const postalCode = zipMatch ? zipMatch[1] : '';
      const city = zipMatch ? zipMatch[2].trim() : '';
      const address = zipMatch
        ? rawAddr.replace(zipMatch[0], '').replace(/^[\s,]+|[\s,]+$/g, '')
        : rawAddr;

      return {
        ok: true,
        data: {
          source: 'Biała Lista MF / GUS',
          name: subject.name || '',
          nip: cleanNip,
          address,
          postalCode,
          city,
        },
      };
    } catch (err: any) {
      return {
        ok: false,
        error: err?.message || 'Błąd połączenia z bazą GUS / MF.',
      };
    }
  };

  const handleFetchBuyerByNip = async () => {
    setBanner(null);
    setNipLoading(true);
    try {
      const res = await handleLookupNip(invoice.buyer.nip);
      if (res.ok && res.data) {
        const fetchedBuyer: BuyerData = {
          name: res.data.name || '',
          nip: res.data.nip || invoice.buyer.nip,
          address: res.data.address || '',
          postalCode: res.data.postalCode || '',
          city: res.data.city || '',
        };
        setInvoice((prev) => ({
          ...prev,
          buyer: fetchedBuyer,
        }));

        // Save buyer to quick list if not already saved
        const filteredBuyers = savedBuyers.filter((b) => b.nip !== fetchedBuyer.nip);
        const updatedBuyers = [fetchedBuyer, ...filteredBuyers].slice(0, 20);
        setSavedBuyers(updatedBuyers);
        await persistStore({ savedBuyers: updatedBuyers });

        setBanner({
          type: 'success',
          text: `Pobrano dane nabywcy: ${fetchedBuyer.name} (${res.data.source})`,
        });
      } else {
        setBanner({
          type: 'error',
          text: res.error || 'Nie znaleziono danych dla podanego numeru NIP.',
        });
      }
    } finally {
      setNipLoading(false);
    }
  };

  const handleSaveSellerSettings = async (newSettings: SellerSettings) => {
    const prevDefaultRate = sellerSettings.defaultHourlyRate ?? 150;
    setSellerSettings(newSettings);
    await persistStore({ sellerSettings: newSettings });

    // Apply seller settings to current invoice draft
    setInvoice((prev) => ({
      ...prev,
      placeOfIssue: newSettings.defaultPlace || prev.placeOfIssue || newSettings.city,
      bankAccount: newSettings.bankAccount || prev.bankAccount,
      bankName: newSettings.bankName || prev.bankName,
      seller: {
        name: newSettings.name,
        nip: newSettings.nip,
        address: newSettings.address,
        postalCode: newSettings.postalCode,
        city: newSettings.city,
      },
      items: prev.items.map((item) =>
        item.netPricePerHour === prevDefaultRate && newSettings.defaultHourlyRate
          ? { ...item, netPricePerHour: newSettings.defaultHourlyRate }
          : item
      ),
    }));
  };

  const handleAddItem = () => {
    const newItem: InvoiceItem = {
      id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()),
      name: generateDefaultServiceName(invoice.issueDate),
      hours: 1,
      unit: 'godz.',
      netPricePerHour: sellerSettings.defaultHourlyRate ?? 150,
      vatRate: 23,
    };
    setInvoice((prev) => ({
      ...prev,
      items: [...prev.items, newItem],
    }));
  };

  const handleDuplicateInvoice = (sourceInv: InvoiceDocument) => {
    const todayIso = getTodayIso();
    const { month, year } = getMonthYearFromIssueDate(todayIso);
    const newNumber = generateDefaultInvoiceNumber(todayIso, savedInvoices.length);

    const duplicatedItems: InvoiceItem[] = sourceInv.items.map((item, idx) => ({
      ...item,
      id: crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}_${idx}_${Math.random()}`,
      // Automatically update MM/YYYY in service name to the current issue date's month/year
      name: item.name.replace(
        /(Usług z zakresu produkcji oprogramowania)\s+\d{2}\/\d{4}/i,
        `$1 ${month}/${year}`
      ),
    }));

    const duplicatedInvoice: InvoiceDocument = {
      ...sourceInv,
      id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
      invoiceNumber: newNumber,
      issueDate: todayIso,
      saleDate: todayIso,
      paymentDueDate: getDueDateIso(14),
      placeOfIssue:
        sourceInv.placeOfIssue ||
        sellerSettings.defaultPlace ||
        sellerSettings.city ||
        'Katowice',
      bankAccount: sellerSettings.bankAccount || sourceInv.bankAccount,
      bankName: sellerSettings.bankName || sourceInv.bankName,
      seller: {
        name: sellerSettings.name || sourceInv.seller.name,
        nip: sellerSettings.nip || sourceInv.seller.nip,
        address: sellerSettings.address || sourceInv.seller.address,
        postalCode: sellerSettings.postalCode || sourceInv.seller.postalCode,
        city: sellerSettings.city || sourceInv.seller.city,
      },
      buyer: { ...sourceInv.buyer },
      items: duplicatedItems,
      createdAt: new Date().toISOString(),
      workflowStatus: 'draft',
      accountingApprovedAt: undefined,
      ksef: undefined,
    };

    setInvoice(duplicatedInvoice);
    setKsefLogs([]);
    setActiveTab('invoice');
    setBanner({
      type: 'info',
      text: `Powielono fakturę ${sourceInv.invoiceNumber} jako nowy szkic (${newNumber}). Możesz teraz zmienić ilość godzin lub stawkę.`,
    });
  };

  const handleIssueDateChange = (newIssueDate: string) => {
    const { month, year } = getMonthYearFromIssueDate(newIssueDate);
    setInvoice((prev) => {
      // Update invoiceNumber if it matches lp/MM/YYYY format
      const updatedNumber = prev.invoiceNumber.replace(
        /^(\d+)\/\d{2}\/\d{4}$/,
        `$1/${month}/${year}`
      );
      // Update items whose name ends with MM/YYYY from the previous issue date
      const updatedItems = prev.items.map((item) => ({
        ...item,
        name: item.name.replace(
          /(Usług z zakresu produkcji oprogramowania)\s+\d{2}\/\d{4}/i,
          `$1 ${month}/${year}`
        ),
      }));
      return {
        ...prev,
        issueDate: newIssueDate,
        invoiceNumber: updatedNumber,
        items: updatedItems,
      };
    });
  };

  const handleRemoveItem = (id: string) => {
    setInvoice((prev) => {
      if (prev.items.length <= 1) return prev;
      return {
        ...prev,
        items: prev.items.filter((i) => i.id !== id),
      };
    });
  };

  const handleUpdateItem = (
    id: string,
    field: keyof InvoiceItem,
    value: string | number
  ) => {
    setInvoice((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === id ? { ...item, [field]: value } : item
      ),
    }));
  };

  const handleNewInvoice = () => {
    setBanner(null);
    setKsefLogs([]);
    setInvoice(createInitialInvoice(sellerSettings, savedInvoices.length));
  };

  const saveInvoiceToHistory = async (invToSave: InvoiceDocument) => {
    const existingIdx = savedInvoices.findIndex((i) => i.id === invToSave.id);
    let updatedInvoices: InvoiceDocument[];
    if (existingIdx >= 0) {
      updatedInvoices = [...savedInvoices];
      updatedInvoices[existingIdx] = invToSave;
    } else {
      updatedInvoices = [invToSave, ...savedInvoices];
    }
    setSavedInvoices(updatedInvoices);
    await persistStore({ savedInvoices: updatedInvoices });
  };

  const handleSetWorkflowStatus = async (nextStatus: InvoiceWorkflowStatus) => {
    const updated: InvoiceDocument = {
      ...invoice,
      workflowStatus: nextStatus,
      accountingApprovedAt:
        nextStatus === 'approved_for_ksef'
          ? new Date().toISOString()
          : invoice.accountingApprovedAt,
    };
    setInvoice(updated);
    await saveInvoiceToHistory(updated);

    if (nextStatus === 'in_accounting_review') {
      setBanner({
        type: 'info',
        text: 'Faktura oznaczona jako „Przekazana do księgowości”. Po weryfikacji kliknij „Zaakceptuj po księgowości (odblokuj KSeF)”.',
      });
    } else if (nextStatus === 'approved_for_ksef') {
      setBanner({
        type: 'success',
        text: 'Faktura zaakceptowana przez księgowość! Możesz ją teraz wysłać do KSeF v2.',
      });
    }
  };

  const handleExportKsefXml = async () => {
    const xml = generateKsefFa3Xml(invoice);
    const safeFileName = `Faktura_KSeF_FA3_${invoice.invoiceNumber.replace(
      /[^a-zA-Z0-9_-]/g,
      '_'
    )}.xml`;

    if (window.electronAPI) {
      const res = await window.electronAPI.exportKsefXml({
        xml,
        defaultFileName: safeFileName,
      });
      if (res.ok && res.filePath) {
        setBanner({
          type: 'success',
          text: `Zapisano plik XML zgodny z KSeF FA(3): ${res.filePath}`,
        });
      }
    } else {
      const blob = new Blob([xml], { type: 'application/xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = safeFileName;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const handleInitiateSendToKsef = () => {
    setBanner(null);
    if (
      invoice.workflowStatus !== 'approved_for_ksef' &&
      invoice.workflowStatus !== 'sent_to_ksef'
    ) {
      setBanner({
        type: 'error',
        text: 'Najpierw zatwierdź akceptację księgowości w kroku 2 przed wysyłką do KSeF.',
      });
      return;
    }

    if (!sellerSettings.ksefToken?.trim()) {
      setBanner({
        type: 'error',
        text: 'Brak Tokena KSeF! Przejdź do zakładki „Moje dane (Ustawienia)” i wklej swój Token KSeF.',
      });
      return;
    }

    setDatesConfirmedForKsef(false);
    setShowKsefDateCheckModal(true);
  };

  const handleSendToKsef = async () => {
    setShowKsefDateCheckModal(false);
    setBanner(null);
    setKsefLogs([]);

    if (invoice.workflowStatus !== 'approved_for_ksef' && invoice.workflowStatus !== 'sent_to_ksef') {
      setBanner({
        type: 'error',
        text: 'Najpierw zatwierdź akceptację księgowości w kroku 3 przed wysyłką do KSeF.',
      });
      return;
    }

    if (!sellerSettings.ksefToken?.trim()) {
      setBanner({
        type: 'error',
        text: 'Brak Tokena KSeF! Przejdź do zakładki „Moje dane (Ustawienia)” i wklej swój Token KSeF.',
      });
      return;
    }

    setKsefLoading(true);
    try {
      const xml = generateKsefFa3Xml(invoice);
      if (!window.electronAPI) {
        setBanner({
          type: 'error',
          text: 'Bezpośrednia wysyłka szyfrowana do KSeF API v2 wymaga uruchomienia w aplikacji desktopowej Electron.',
        });
        return;
      }

      const res = await window.electronAPI.sendToKsef({
        xml,
        nip: invoice.seller.nip || sellerSettings.nip,
        ksefToken: sellerSettings.ksefToken,
        environment: sellerSettings.ksefEnvironment || 'test',
      });

      if (res.logs) {
        setKsefLogs(res.logs);
      }

      if (res.ok) {
        const assignedId = res.ksefNumber || res.invoiceReferenceNumber || '';
        const updated: InvoiceDocument = {
          ...invoice,
          workflowStatus: 'sent_to_ksef',
          ksef: {
            environment: sellerSettings.ksefEnvironment || 'test',
            sessionReferenceNumber: res.sessionReferenceNumber,
            invoiceReferenceNumber: res.invoiceReferenceNumber,
            ksefNumber: assignedId,
            sentAt: new Date().toISOString(),
            statusDescription: res.statusDescription,
          },
        };
        setInvoice(updated);
        await saveInvoiceToHistory(updated);
        setKsefSuccessModal({
          ksefNumber: assignedId,
          invoiceReferenceNumber: res.invoiceReferenceNumber,
          sessionReferenceNumber: res.sessionReferenceNumber,
          environment: (sellerSettings.ksefEnvironment || 'test').toUpperCase(),
          invoiceNumber: invoice.invoiceNumber,
        });
        setBanner({
          type: 'success',
          text: res.ksefNumber
            ? `Faktura wysłana do KSeF! Nadany numer KSeF: ${res.ksefNumber}`
            : `Faktura wysłana do KSeF! Numer referencyjny: ${res.invoiceReferenceNumber}`,
        });
      } else {
        setBanner({
          type: 'error',
          text: res.error || 'Błąd podczas wysyłki faktury do KSeF API v2.',
        });
      }
    } finally {
      setKsefLoading(false);
    }
  };

  const handleExportPdf = async () => {
    setBanner(null);
    setPdfLoading(true);
    try {
      const html = generateInvoicePdfHtml(invoice);
      const safeFileName =
        `Faktura_${invoice.invoiceNumber.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;

      // Save invoice to history
      const existingIdx = savedInvoices.findIndex((i) => i.id === invoice.id);
      let updatedInvoices: InvoiceDocument[];
      if (existingIdx >= 0) {
        updatedInvoices = [...savedInvoices];
        updatedInvoices[existingIdx] = invoice;
      } else {
        updatedInvoices = [invoice, ...savedInvoices];
      }
      setSavedInvoices(updatedInvoices);
      await persistStore({ savedInvoices: updatedInvoices });

      if (window.electronAPI) {
        const res = await window.electronAPI.exportPdf({
          html,
          defaultFileName: safeFileName,
        });
        if (res.ok && res.filePath) {
          setBanner({
            type: 'success',
            text: `Faktura została zapisana jako plik PDF: ${res.filePath}`,
          });
        } else if (!res.canceled && res.error) {
          setBanner({
            type: 'error',
            text: res.error,
          });
        }
      } else {
        // Fallback print dialog when running in a normal browser
        const printWin = window.open('', '_blank');
        if (printWin) {
          printWin.document.write(html);
          printWin.document.close();
          printWin.focus();
          printWin.print();
        }
      }
    } finally {
      setPdfLoading(false);
    }
  };

  const totals = calculateInvoiceTotals(invoice.items);

  return (
    <div className="min-h-screen flex flex-col bg-slate-100">
      {/* Top Navigation Bar */}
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
              onClick={() => setActiveTab('invoice')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition flex items-center gap-2 ${
                activeTab === 'invoice'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <FileText className="w-4 h-4" />
              Wystaw fakturę
            </button>

            <button
              onClick={() => setActiveTab('costs')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition flex items-center gap-2 ${
                activeTab === 'costs'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Inbox className="w-4 h-4 text-emerald-400" />
              Odebrane z KSeF / Koszty ({receivedCostInvoices.length})
            </button>

            <button
              onClick={() => setActiveTab('history')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition flex items-center gap-2 ${
                activeTab === 'history'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <History className="w-4 h-4" />
              Historia ({savedInvoices.length})
            </button>

            <button
              onClick={() => setActiveTab('settings')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition flex items-center gap-2 ${
                activeTab === 'settings'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Settings className="w-4 h-4" />
              Moje dane (Ustawienia)
            </button>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              onClick={handleNewInvoice}
              className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition flex items-center gap-1.5"
              title="Utwórz nową czystą fakturę"
            >
              <FilePlus2 className="w-4 h-4 text-indigo-400" />
              Nowa faktura
            </button>
            <button
              onClick={handleExportPdf}
              disabled={pdfLoading}
              className="px-4 py-2 rounded-lg text-sm font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm transition flex items-center gap-2 disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              {pdfLoading ? 'Generowanie PDF...' : 'Zapisz jako PDF'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1600px] w-full mx-auto px-6 py-6">
        {banner && (
          <div
            className={`mb-5 p-3.5 rounded-xl border flex items-center justify-between text-sm shadow-sm ${
              banner.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : banner.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-900'
                : 'bg-indigo-50 border-indigo-200 text-indigo-900'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {banner.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
              )}
              <span className="font-medium">{banner.text}</span>
            </div>
            <button
              onClick={() => setBanner(null)}
              className="text-xs font-semibold underline opacity-75 hover:opacity-100"
            >
              Zamknij
            </button>
          </div>
        )}

        {activeTab === 'settings' && (
          <SettingsView
            settings={sellerSettings}
            onSave={handleSaveSellerSettings}
            onLookupNip={handleLookupNip}
          />
        )}

        {activeTab === 'costs' && (
          <KsefCostsView
            sellerSettings={sellerSettings}
            costInvoices={receivedCostInvoices}
            onUpdateCostInvoices={async (next) => {
              setReceivedCostInvoices(next);
              await persistStore({ receivedCostInvoices: next });
            }}
            onOpenSettings={() => setActiveTab('settings')}
          />
        )}

        {activeTab === 'history' && (
          <div className="max-w-5xl mx-auto bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <History className="w-5 h-5 text-indigo-400" />
                <h2 className="font-bold text-base">Zapisane faktury</h2>
              </div>
            </div>
            {savedInvoices.length === 0 ? (
              <div className="p-12 text-center text-slate-500 text-sm">
                Brak zapisanych faktur. Wystaw fakturę i kliknij „Zapisz jako PDF”, aby zapisać ją w historii.
              </div>
            ) : (
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-left text-xs uppercase text-slate-500">
                    <th className="py-3 px-4">Numer faktury</th>
                    <th className="py-3 px-4">Nabywca</th>
                    <th className="py-3 px-4">Status / KSeF</th>
                    <th className="py-3 px-4">Data sprzedaży</th>
                    <th className="py-3 px-4 text-right">Kwota brutto</th>
                    <th className="py-3 px-4 text-right">Akcje</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {savedInvoices.map((inv) => {
                    const invTotals = calculateInvoiceTotals(inv.items);
                    const status = inv.workflowStatus || 'draft';
                    return (
                      <tr key={inv.id} className="hover:bg-slate-50">
                        <td className="py-3 px-4 font-bold text-slate-900">
                          {inv.invoiceNumber}
                        </td>
                        <td className="py-3 px-4">
                          <div>{inv.buyer.name || '—'}</div>
                          <div className="text-[11px] font-mono text-slate-500">
                            NIP: {inv.buyer.nip || '—'}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          {status === 'sent_to_ksef' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                              Wysłano do KSeF ({inv.ksef?.ksefNumber || 'OK'})
                            </span>
                          )}
                          {status === 'approved_for_ksef' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-800">
                              Zaakceptowana (gotowa do KSeF)
                            </span>
                          )}
                          {status === 'in_accounting_review' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                              W księgowości
                            </span>
                          )}
                          {status === 'draft' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                              Szkic
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4">{inv.saleDate}</td>
                        <td className="py-3 px-4 text-right font-bold">
                          {formatMoney(invTotals.totalGross)} PLN
                        </td>
                        <td className="py-3 px-4 text-right space-x-1.5">
                          <button
                            onClick={() => handleDuplicateInvoice(inv)}
                            className="px-3 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold rounded text-xs inline-flex items-center gap-1"
                            title="Utwórz nową fakturę na nowy miesiąc na bazie tej faktury"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            Powiel
                          </button>
                          <button
                            onClick={() => {
                              setInvoice(inv);
                              setActiveTab('invoice');
                            }}
                            className="px-3 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold rounded text-xs"
                          >
                            Wczytaj do edycji
                          </button>
                          <button
                            onClick={async () => {
                              const next = savedInvoices.filter((x) => x.id !== inv.id);
                              setSavedInvoices(next);
                              await persistStore({ savedInvoices: next });
                            }}
                            className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold rounded text-xs"
                          >
                            Usuń
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}

        {activeTab === 'invoice' && (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* LEFT COLUMN: INVOICE EDITOR */}
            <div className="xl:col-span-7 space-y-5">
              {/* Prompt if seller settings are empty */}
              {!invoice.seller.name && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center justify-between text-xs text-amber-900">
                  <div className="flex items-center gap-2.5">
                    <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      Nie uzupełniłeś jeszcze swoich danych firmy (NIP, nazwa, rachunek bankowy) w ustawieniach.
                    </span>
                  </div>
                  <button
                    onClick={() => setActiveTab('settings')}
                    className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-lg shrink-0 transition"
                  >
                    Uzupełnij moje dane
                  </button>
                </div>
              )}

              {/* OBIEG DOKUMENTU: SZKIC -> KSIĘGOWOŚĆ -> AKCEPTACJA -> WYSYŁKA KSeF v2 */}
              <section className="bg-white rounded-xl shadow-sm border-2 border-indigo-200 p-5">
                <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <ShieldCheck className="w-5 h-5 text-indigo-600" />
                    <span>Obieg faktury: Księgowość i wysyłka do KSeF API v2 (FA(3))</span>
                  </div>
                  <span className="text-xs font-mono bg-slate-100 text-slate-700 px-2.5 py-1 rounded-md border border-slate-200">
                    Środowisko KSeF: <strong>{(sellerSettings.ksefEnvironment || 'test').toUpperCase()}</strong>
                  </span>
                </div>

                {/* 4-Step Stepper */}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 mb-4">
                  {/* Step 1 */}
                  <button
                    type="button"
                    onClick={() => handleSetWorkflowStatus('draft')}
                    className={`p-3 rounded-lg border text-left transition ${
                      (invoice.workflowStatus || 'draft') === 'draft'
                        ? 'bg-indigo-50 border-indigo-500 text-indigo-950 ring-1 ring-indigo-500'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">
                      Krok 1
                    </div>
                    <div className="font-bold text-xs mt-0.5">1. Szkic faktury</div>
                    <div className="text-[11px] opacity-75 mt-0.5">
                      Przygotowanie danych i PDF
                    </div>
                  </button>

                  {/* Step 2 */}
                  <button
                    type="button"
                    onClick={() => handleSetWorkflowStatus('in_accounting_review')}
                    className={`p-3 rounded-lg border text-left transition ${
                      invoice.workflowStatus === 'in_accounting_review'
                        ? 'bg-amber-50 border-amber-500 text-amber-950 ring-1 ring-amber-500'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <div className="text-[10px] font-bold uppercase tracking-wider text-amber-600">
                      Krok 2
                    </div>
                    <div className="font-bold text-xs mt-0.5">2. W Księgowości</div>
                    <div className="text-[11px] opacity-75 mt-0.5">
                      Wysłano PDF do weryfikacji
                    </div>
                  </button>

                  {/* Step 3 */}
                  <button
                    type="button"
                    onClick={() => handleSetWorkflowStatus('approved_for_ksef')}
                    className={`p-3 rounded-lg border text-left transition ${
                      invoice.workflowStatus === 'approved_for_ksef'
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-950 ring-1 ring-emerald-500'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">
                      Krok 3
                    </div>
                    <div className="font-bold text-xs mt-0.5">3. Zaakceptowana</div>
                    <div className="text-[11px] opacity-75 mt-0.5">
                      Zatwierdzona do wysyłki KSeF
                    </div>
                  </button>

                  {/* Step 4 */}
                  <div
                    className={`p-3 rounded-lg border text-left ${
                      invoice.workflowStatus === 'sent_to_ksef'
                        ? 'bg-emerald-100 border-emerald-600 text-emerald-950 ring-1 ring-emerald-600'
                        : 'bg-slate-50 border-slate-200 text-slate-500'
                    }`}
                  >
                    <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                      Krok 4
                    </div>
                    <div className="font-bold text-xs mt-0.5">4. Wysłana do KSeF</div>
                    <div className="text-[11px] opacity-80 mt-0.5 truncate">
                      {invoice.ksef?.ksefNumber
                        ? `Nr: ${invoice.ksef.ksefNumber}`
                        : 'Oczekuje na wysyłkę'}
                    </div>
                  </div>
                </div>

                {/* Action buttons matching current workflow stage */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-slate-100">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await handleExportPdf();
                        await handleSetWorkflowStatus('in_accounting_review');
                      }}
                      className="px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-white font-semibold text-xs rounded-lg shadow-sm transition flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      1. Zapisz PDF i przekaż do księgowości
                    </button>

                    <ArrowRight className="w-4 h-4 text-slate-400 hidden sm:block" />

                    <button
                      type="button"
                      onClick={() => handleSetWorkflowStatus('approved_for_ksef')}
                      className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-lg shadow-sm transition flex items-center gap-1.5"
                    >
                      <ClipboardCheck className="w-3.5 h-3.5" />
                      2. Akceptacja księgowości (Odblokuj KSeF)
                    </button>

                    <ArrowRight className="w-4 h-4 text-slate-400 hidden sm:block" />

                    <button
                      type="button"
                      onClick={handleInitiateSendToKsef}
                      disabled={
                        ksefLoading ||
                        (invoice.workflowStatus !== 'approved_for_ksef' &&
                          invoice.workflowStatus !== 'sent_to_ksef')
                      }
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg shadow-sm transition flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
                      title={
                        invoice.workflowStatus !== 'approved_for_ksef'
                          ? 'Najpierw kliknij „Akceptacja księgowości”'
                          : 'Wyślij zaszyfrowaną fakturę FA(3) do KSeF API v2'
                      }
                    >
                      <Send className="w-3.5 h-3.5" />
                      {ksefLoading ? 'Wysyłanie do KSeF v2...' : '3. Wyślij do KSeF v2'}
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowXmlPreview((v) => !v)}
                      className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-lg border border-slate-300 transition flex items-center gap-1"
                    >
                      <FileCode2 className="w-3.5 h-3.5 text-indigo-600" />
                      {showXmlPreview ? 'Ukryj XML FA(3)' : 'Podgląd XML FA(3)'}
                    </button>
                    <button
                      type="button"
                      onClick={handleExportKsefXml}
                      className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-lg border border-slate-300 transition flex items-center gap-1"
                      title="Zapisz plik XML zgodny ze schemą KSeF FA(3) na dysk"
                    >
                      <Download className="w-3.5 h-3.5 text-emerald-600" />
                      Pobierz XML
                    </button>
                  </div>
                </div>

                {/* KSeF Submission Result / Logs */}
                {invoice.ksef && (
                  <div className="mt-3 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-1.5">
                    <div className="font-bold flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>
                          Potwierdzenie wysyłki do KSeF ({invoice.ksef.environment.toUpperCase()})
                        </span>
                      </div>
                      {invoice.ksef.ksefNumber && (
                        <button
                          type="button"
                          onClick={() =>
                            setKsefSuccessModal({
                              ksefNumber: invoice.ksef?.ksefNumber || '',
                              invoiceReferenceNumber: invoice.ksef?.invoiceReferenceNumber,
                              sessionReferenceNumber: invoice.ksef?.sessionReferenceNumber,
                              environment: (invoice.ksef?.environment || 'test').toUpperCase(),
                              invoiceNumber: invoice.invoiceNumber,
                            })
                          }
                          className="text-[11px] font-semibold text-emerald-800 underline hover:text-emerald-950"
                        >
                          Pokaż okno z numerem KSeF
                        </button>
                      )}
                    </div>
                    {invoice.ksef.ksefNumber && (
                      <div className="flex items-center gap-2">
                        <span>Numer identyfikacyjny KSeF:</span>
                        <strong className="font-mono bg-white px-2 py-0.5 rounded border border-emerald-300 select-all">
                          {invoice.ksef.ksefNumber}
                        </strong>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyText(invoice.ksef?.ksefNumber || '', 'inline-ksef')
                          }
                          className="px-2 py-0.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded text-[11px] inline-flex items-center gap-1 transition"
                        >
                          <Copy className="w-3 h-3" />
                          {copiedField === 'inline-ksef' ? 'Skopiowano!' : 'Kopiuj'}
                        </button>
                      </div>
                    )}
                    {invoice.ksef.sessionReferenceNumber && (
                      <div>
                        Sesja interaktywna:{' '}
                        <span className="font-mono select-all">
                          {invoice.ksef.sessionReferenceNumber}
                        </span>
                      </div>
                    )}
                    {invoice.ksef.statusDescription && (
                      <div>Status: {invoice.ksef.statusDescription}</div>
                    )}
                  </div>
                )}

                {ksefLogs.length > 0 && (
                  <div className="mt-3 p-3 rounded-lg bg-slate-900 text-slate-200 font-mono text-[11px] space-y-1 max-h-40 overflow-y-auto">
                    {ksefLogs.map((log, i) => (
                      <div key={i}>• {log}</div>
                    ))}
                  </div>
                )}

                {showXmlPreview && (
                  <div className="mt-3">
                    <div className="text-[11px] font-semibold text-slate-500 mb-1">
                      Struktura logiczna KSeF FA(3) (`http://crd.gov.pl/wzor/2025/06/25/13775/`):
                    </div>
                    <pre className="p-3 rounded-lg bg-slate-900 text-emerald-300 font-mono text-[11px] overflow-x-auto max-h-64">
                      {generateKsefFa3Xml(invoice)}
                    </pre>
                  </div>
                )}
              </section>

              {/* 1. Dane podstawowe faktury */}
              <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-800 pb-3 mb-4 border-b border-slate-100">
                  <Calendar className="w-4 h-4 text-indigo-600" />
                  <span>1. Numer faktury, daty i miejsce wystawienia</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Numer faktury
                    </label>
                    <input
                      type="text"
                      value={invoice.invoiceNumber}
                      onChange={(e) =>
                        setInvoice((p) => ({ ...p, invoiceNumber: e.target.value }))
                      }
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
                      onChange={(e) =>
                        setInvoice((p) => ({ ...p, placeOfIssue: e.target.value }))
                      }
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
                      onChange={(e) => handleIssueDateChange(e.target.value)}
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
                      onChange={(e) =>
                        setInvoice((p) => ({ ...p, saleDate: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>
                </div>
              </section>

              {/* 2. Nabywca + pobieranie z GUS / MF po NIP */}
              <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
                <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
                    <UserCheck className="w-4 h-4 text-indigo-600" />
                    <span>2. Dane Nabywcy (pobieranie po NIP z GUS / MF)</span>
                  </div>

                  {savedBuyers.length > 0 && (
                    <select
                      onChange={(e) => {
                        const found = savedBuyers.find((b) => b.nip === e.target.value);
                        if (found) {
                          setInvoice((p) => ({ ...p, buyer: { ...found } }));
                        }
                      }}
                      defaultValue=""
                      className="text-xs border border-slate-300 rounded-md px-2.5 py-1 bg-slate-50 text-slate-700"
                    >
                      <option value="" disabled>
                        Wybierz z ostatnich kontrahentów...
                      </option>
                      {savedBuyers.map((b) => (
                        <option key={b.nip} value={b.nip}>
                          {b.name} (NIP: {b.nip})
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end mb-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      NIP Nabywcy
                    </label>
                    <input
                      type="text"
                      value={invoice.buyer.nip}
                      onChange={(e) =>
                        setInvoice((p) => ({
                          ...p,
                          buyer: { ...p.buyer, nip: e.target.value },
                        }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleFetchBuyerByNip();
                        }
                      }}
                      placeholder="Wpisz 10-cyfrowy NIP (np. 5261040828)"
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>
                  <div>
                    <button
                      type="button"
                      onClick={handleFetchBuyerByNip}
                      disabled={nipLoading}
                      className="w-full py-2 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm rounded-lg shadow-sm transition flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      <Search className="w-4 h-4" />
                      {nipLoading ? 'Pobieranie...' : 'Pobierz z GUS / MF'}
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Nazwa firmy Nabywcy
                    </label>
                    <input
                      type="text"
                      value={invoice.buyer.name}
                      onChange={(e) =>
                        setInvoice((p) => ({
                          ...p,
                          buyer: { ...p.buyer, name: e.target.value },
                        }))
                      }
                      placeholder="Pełna nazwa firmy nabywcy"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Ulica i numer
                      </label>
                      <input
                        type="text"
                        value={invoice.buyer.address}
                        onChange={(e) =>
                          setInvoice((p) => ({
                            ...p,
                            buyer: { ...p.buyer, address: e.target.value },
                          }))
                        }
                        placeholder="ul. Przykładowa 12/3"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Kod pocztowy
                      </label>
                      <input
                        type="text"
                        value={invoice.buyer.postalCode}
                        onChange={(e) =>
                          setInvoice((p) => ({
                            ...p,
                            buyer: { ...p.buyer, postalCode: e.target.value },
                          }))
                        }
                        placeholder="00-001"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Miejscowość
                      </label>
                      <input
                        type="text"
                        value={invoice.buyer.city}
                        onChange={(e) =>
                          setInvoice((p) => ({
                            ...p,
                            buyer: { ...p.buyer, city: e.target.value },
                          }))
                        }
                        placeholder="Warszawa"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                      />
                    </div>
                  </div>
                </div>
              </section>

              {/* 3. Tabela usług (Lp., Nazwa usługi, Ilość w h, Cena netto 1h, Wartość netto, VAT 23%, Wartość VAT, Wartość brutto) */}
              <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
                <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
                    <FileText className="w-4 h-4 text-indigo-600" />
                    <span>3. Pozycje faktury (rozliczenie godzinowe • VAT 23%)</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold text-xs rounded-lg border border-indigo-200 transition flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Dodaj pozycję
                  </button>
                </div>

                <div className="space-y-3">
                  {invoice.items.map((item, idx) => {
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
                              onChange={(e) =>
                                handleUpdateItem(item.id, 'name', e.target.value)
                              }
                              placeholder="np. Usługi programistyczne B2B"
                              className="w-full px-3 py-1.5 rounded border border-slate-300 bg-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                            />
                          </div>
                          {invoice.items.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveItem(item.id)}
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
                                handleUpdateItem(
                                  item.id,
                                  'hours',
                                  parseFloat(e.target.value) || 0
                                )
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
                              onChange={(e) =>
                                handleUpdateItem(item.id, 'unit', e.target.value)
                              }
                              placeholder="godz."
                              className="w-full px-2.5 py-1.5 rounded border border-slate-300 bg-white text-sm text-center font-medium focus:ring-2 focus:ring-indigo-500 outline-none"
                            />
                            <datalist id="invoice-units-list">
                              <option value="godz." />
                              <option value="h" />
                              <option value="szt." />
                              <option value="usł." />
                              <option value="mies." />
                              <option value="dni" />
                              <option value="kpl." />
                            </datalist>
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
                                handleUpdateItem(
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
              </section>

              {/* 4. Płatność, termin przelewu, rachunek bankowy i Razem do zapłaty */}
              <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-800 pb-3 mb-4 border-b border-slate-100">
                  <Landmark className="w-4 h-4 text-indigo-600" />
                  <span>4. Płatność, rachunek bankowy i podsumowanie kwoty</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Termin płatności (data przelewu)
                    </label>
                    <input
                      type="date"
                      value={invoice.paymentDueDate}
                      onChange={(e) =>
                        setInvoice((p) => ({ ...p, paymentDueDate: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-semibold focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Twój numer rachunku bankowego do przelewu
                    </label>
                    <input
                      type="text"
                      value={invoice.bankAccount}
                      onChange={(e) =>
                        setInvoice((p) => ({ ...p, bankAccount: e.target.value }))
                      }
                      placeholder="00 0000 0000 0000 0000 0000 0000"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>
                </div>

                <div className="bg-slate-900 text-white rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
                      Słownie do zapłaty:
                    </div>
                    <div className="text-sm font-semibold italic text-indigo-200 mt-0.5">
                      {totals.amountInWords}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
                      Razem do zapłaty (Brutto):
                    </div>
                    <div className="text-2xl font-extrabold text-emerald-400">
                      {formatMoney(totals.totalGross)} PLN
                    </div>
                  </div>
                </div>
              </section>
            </div>

            {/* RIGHT COLUMN: LIVE A4 INVOICE PREVIEW */}
            <div className="xl:col-span-5 sticky top-20">
              <div className="flex items-center justify-between mb-2.5 px-1">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Podgląd wydruku PDF (A4 na żywo)
                </span>
                <button
                  onClick={handleExportPdf}
                  disabled={pdfLoading}
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  Pobierz PDF
                </button>
              </div>
              <InvoicePreview invoice={invoice} />
            </div>
          </div>
        )}
      </main>

      {/* Modal weryfikacji daty wystawienia i daty sprzedaży przed wysyłką do KSeF */}
      {showKsefDateCheckModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center gap-2.5">
              <Calendar className="w-5 h-5 text-amber-400 shrink-0" />
              <div>
                <h3 className="font-bold text-base">
                  Sprawdź daty przed wysyłką do KSeF
                </h3>
                <p className="text-xs text-slate-300">
                  Faktura nr {invoice.invoiceNumber} • Środowisko:{' '}
                  {(sellerSettings.ksefEnvironment || 'test').toUpperCase()}
                </p>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed">
                Wysłanie faktury do KSeF jest operacją nieodwracalną (po nadaniu numeru KSeF dokument można zmienić tylko fakturą korygującą). Zweryfikuj i potwierdź poprawność obu dat:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Data wystawienia (P_1)
                  </label>
                  <input
                    type="date"
                    value={invoice.issueDate}
                    onChange={(e) => {
                      handleIssueDateChange(e.target.value);
                      setDatesConfirmedForKsef(false);
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-bold text-slate-900 focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                  {invoice.issueDate !== getTodayIso() && (
                    <div className="mt-2 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded p-2 space-y-1">
                      <div>
                        Uwaga: Data wystawienia różni się od dzisiejszej daty ({getTodayIso()}).
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          handleIssueDateChange(getTodayIso());
                          setDatesConfirmedForKsef(false);
                        }}
                        className="font-bold text-indigo-700 underline hover:text-indigo-900"
                      >
                        Ustaw dzisiejszą datę ({getTodayIso()})
                      </button>
                    </div>
                  )}
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Data sprzedaży (P_6)
                  </label>
                  <input
                    type="date"
                    value={invoice.saleDate}
                    onChange={(e) => {
                      setInvoice((p) => ({ ...p, saleDate: e.target.value }));
                      setDatesConfirmedForKsef(false);
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-bold text-slate-900 focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                  <div className="mt-2 text-[11px] text-slate-500">
                    Data zakończenia wykonania usługi / dostawy.
                  </div>
                </div>
              </div>

              <label className="flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={datesConfirmedForKsef}
                  onChange={(e) => setDatesConfirmedForKsef(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-emerald-400 text-emerald-600 focus:ring-emerald-500"
                />
                <span className="text-xs font-semibold text-emerald-950">
                  Sprawdziłem i potwierdzam, że <strong>Data wystawienia ({invoice.issueDate})</strong> oraz <strong>Data sprzedaży ({invoice.saleDate})</strong> są poprawne.
                </span>
              </label>
            </div>

            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowKsefDateCheckModal(false)}
                className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 font-semibold text-xs rounded-lg border border-slate-300 transition"
              >
                Anuluj
              </button>
              <button
                type="button"
                onClick={handleSendToKsef}
                disabled={!datesConfirmedForKsef || ksefLoading}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg shadow-sm transition flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Send className="w-3.5 h-3.5" />
                Potwierdzam daty – Wyślij do KSeF
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal z numerem identyfikacyjnym KSeF do łatwego skopiowania */}
      {ksefSuccessModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden">
            <div className="px-6 py-4 bg-emerald-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-6 h-6 text-white shrink-0" />
                <div>
                  <h3 className="font-bold text-base">
                    Faktura {ksefSuccessModal.invoiceNumber} wysłana do KSeF!
                  </h3>
                  <p className="text-xs text-emerald-100">
                    Środowisko: KSeF {ksefSuccessModal.environment}
                  </p>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Numer Identyfikacyjny KSeF (kliknij, aby skopiować)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={ksefSuccessModal.ksefNumber}
                    onClick={(e) => (e.target as HTMLInputElement).select()}
                    className="flex-1 px-3.5 py-2.5 rounded-lg bg-slate-100 border-2 border-emerald-500 font-mono font-bold text-sm text-slate-900 select-all outline-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyText(ksefSuccessModal.ksefNumber, 'modal-ksef')
                    }
                    className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-lg shadow-sm transition flex items-center gap-1.5 shrink-0"
                  >
                    <Copy className="w-4 h-4" />
                    {copiedField === 'modal-ksef' ? 'Skopiowano!' : 'Kopiuj numer'}
                  </button>
                </div>
              </div>

              {ksefSuccessModal.invoiceReferenceNumber &&
                ksefSuccessModal.invoiceReferenceNumber !==
                  ksefSuccessModal.ksefNumber && (
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                      Numer referencyjny dokumentu
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        value={ksefSuccessModal.invoiceReferenceNumber}
                        onClick={(e) => (e.target as HTMLInputElement).select()}
                        className="flex-1 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-300 font-mono text-xs text-slate-800 select-all outline-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyText(
                            ksefSuccessModal.invoiceReferenceNumber || '',
                            'modal-ref'
                          )
                        }
                        className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 font-semibold text-xs rounded-lg transition flex items-center gap-1"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        {copiedField === 'modal-ref' ? 'Skopiowano!' : 'Kopiuj'}
                      </button>
                    </div>
                  </div>
                )}

              {ksefSuccessModal.sessionReferenceNumber && (
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Numer referencyjny sesji KSeF
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={ksefSuccessModal.sessionReferenceNumber}
                      onClick={(e) => (e.target as HTMLInputElement).select()}
                      className="flex-1 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-300 font-mono text-xs text-slate-800 select-all outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyText(
                          ksefSuccessModal.sessionReferenceNumber || '',
                          'modal-session'
                        )
                      }
                      className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 font-semibold text-xs rounded-lg transition flex items-center gap-1"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      {copiedField === 'modal-session' ? 'Skopiowano!' : 'Kopiuj'}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setKsefSuccessModal(null)}
                className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm rounded-lg transition"
              >
                Zamknij okno
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;

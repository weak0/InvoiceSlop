import { getTodayIso } from '../../core/kernel/dates';
import { formatNip } from '../../core/kernel/format';
import { parsePolishAddress } from '../../core/modules/contractors/domain/addressParser';
import { DEFAULT_APP_STORE, DEFAULT_SELLER_SETTINGS } from '../../shared/defaults';
import type { ElectronAPI } from '../../shared/ipc';
import type { AppDataStore, PartialAppDataStore } from '../../shared/types';

const STORAGE_KEY = 'invoiceslop_store';

function readLocalStore(): AppDataStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        ...DEFAULT_APP_STORE,
        sellerSettings: { ...DEFAULT_SELLER_SETTINGS },
        savedInvoices: [],
        savedBuyers: [],
        receivedCostInvoices: [],
      };
    }
    const parsed = JSON.parse(raw);
    return {
      sellerSettings: {
        ...DEFAULT_SELLER_SETTINGS,
        ...(parsed.sellerSettings || {}),
      },
      savedInvoices: Array.isArray(parsed.savedInvoices) ? parsed.savedInvoices : [],
      savedBuyers: Array.isArray(parsed.savedBuyers) ? parsed.savedBuyers : [],
      receivedCostInvoices: Array.isArray(parsed.receivedCostInvoices)
        ? parsed.receivedCostInvoices
        : [],
    };
  } catch {
    return {
      ...DEFAULT_APP_STORE,
      sellerSettings: { ...DEFAULT_SELLER_SETTINGS },
      savedInvoices: [],
      savedBuyers: [],
      receivedCostInvoices: [],
    };
  }
}

export function createWebAdapter(): ElectronAPI {
  return {
    async loadStore(): Promise<AppDataStore> {
      return readLocalStore();
    },

    async saveStore(data: PartialAppDataStore): Promise<AppDataStore> {
      const current = readLocalStore();
      const updated: AppDataStore = {
        sellerSettings: data.sellerSettings
          ? { ...current.sellerSettings, ...data.sellerSettings }
          : current.sellerSettings,
        savedInvoices:
          data.savedInvoices !== undefined ? data.savedInvoices : current.savedInvoices,
        savedBuyers:
          data.savedBuyers !== undefined ? data.savedBuyers : current.savedBuyers,
        receivedCostInvoices:
          data.receivedCostInvoices !== undefined
            ? data.receivedCostInvoices
            : current.receivedCostInvoices,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    },

    async lookupNip(nipInput: string) {
      const cleanNip = formatNip(nipInput);
      if (cleanNip.length !== 10) {
        return {
          ok: false,
          error: 'Numer NIP musi składać się z dokładnie 10 cyfr.',
        };
      }

      try {
        const today = getTodayIso();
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
        const parsed = parsePolishAddress(rawAddr);
        return {
          ok: true,
          data: {
            source: 'Biała Lista MF / GUS',
            name: subject.name || '',
            nip: cleanNip,
            address: parsed.address,
            postalCode: parsed.postalCode,
            city: parsed.city,
          },
        };
      } catch (err: unknown) {
        return {
          ok: false,
          error:
            err instanceof Error
              ? err.message
              : 'Błąd połączenia z bazą GUS / MF.',
        };
      }
    },

    async exportPdf(payload) {
      const printWin = window.open('', '_blank');
      if (printWin) {
        printWin.document.write(payload.html);
        printWin.document.close();
        printWin.focus();
        printWin.print();
      }
      return { ok: true };
    },

    async exportKsefXml(payload) {
      const blob = new Blob([payload.xml], { type: 'application/xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = payload.defaultFileName;
      a.click();
      URL.revokeObjectURL(url);
      return { ok: true };
    },

    async sendToKsef() {
      return {
        ok: false,
        error:
          'Bezpośrednia wysyłka szyfrowana do KSeF API v2 wymaga uruchomienia w aplikacji desktopowej Electron.',
      };
    },

    async fetchKsefCosts() {
      return {
        ok: false,
        error:
          'Pobieranie faktur z KSeF API v2 wymaga uruchomienia w aplikacji desktopowej Electron.',
      };
    },

    async downloadKsefInvoiceXml() {
      return {
        ok: false,
        error:
          'Pobieranie XML faktury z KSeF API v2 wymaga uruchomienia w aplikacji desktopowej Electron.',
      };
    },
  };
}

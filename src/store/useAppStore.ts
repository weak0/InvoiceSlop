import { create } from 'zustand';
import {
  applySellerSettingsToDraft,
  createInitialInvoice,
  duplicateInvoice,
} from '../../core/modules/invoicing/domain/invoiceFactory';
import { DEFAULT_SELLER_SETTINGS } from '../../shared/defaults';
import type {
  BuyerData,
  InvoiceDocument,
  KsefCostInvoiceItem,
  SellerSettings,
} from '../../shared/types';
import { platformApi } from '../platform/api';

export type AppTab = 'invoice' | 'costs' | 'settings' | 'history';

export interface BannerMessage {
  type: 'success' | 'error' | 'info';
  text: string;
}

export interface AppStoreState {
  activeTab: AppTab;
  initialized: boolean;
  sellerSettings: SellerSettings;
  savedInvoices: InvoiceDocument[];
  savedBuyers: BuyerData[];
  receivedCostInvoices: KsefCostInvoiceItem[];
  draftInvoice: InvoiceDocument;
  banner: BannerMessage | null;

  setActiveTab: (tab: AppTab) => void;
  setBanner: (banner: BannerMessage | null) => void;
  clearBanner: () => void;

  initialize: () => Promise<void>;
  setDraftInvoice: (
    updater: InvoiceDocument | ((prev: InvoiceDocument) => InvoiceDocument)
  ) => void;
  resetDraftInvoice: () => void;
  loadInvoiceIntoDraft: (invoice: InvoiceDocument) => void;
  duplicateInvoiceToDraft: (sourceInv: InvoiceDocument) => InvoiceDocument;

  saveSellerSettings: (newSettings: SellerSettings) => Promise<void>;
  upsertInvoice: (invToSave: InvoiceDocument) => Promise<InvoiceDocument[]>;
  deleteInvoice: (invoiceId: string) => Promise<void>;
  saveBuyer: (buyer: BuyerData) => Promise<void>;
  updateCostInvoices: (next: KsefCostInvoiceItem[]) => Promise<void>;
}

export const useAppStore = create<AppStoreState>((set, get) => ({
  activeTab: 'invoice',
  initialized: false,
  sellerSettings: { ...DEFAULT_SELLER_SETTINGS },
  savedInvoices: [],
  savedBuyers: [],
  receivedCostInvoices: [],
  draftInvoice: createInitialInvoice(DEFAULT_SELLER_SETTINGS, 0),
  banner: null,

  setActiveTab: (activeTab) => set({ activeTab }),
  setBanner: (banner) => set({ banner }),
  clearBanner: () => set({ banner: null }),

  initialize: async () => {
    const store = await platformApi.loadStore();
    const loadedSeller = store.sellerSettings || { ...DEFAULT_SELLER_SETTINGS };
    const loadedInvoices = store.savedInvoices || [];
    const loadedBuyers = store.savedBuyers || [];
    const loadedCosts = store.receivedCostInvoices || [];

    set({
      sellerSettings: loadedSeller,
      savedInvoices: loadedInvoices,
      savedBuyers: loadedBuyers,
      receivedCostInvoices: loadedCosts,
      draftInvoice: createInitialInvoice(loadedSeller, loadedInvoices.length),
      initialized: true,
    });
  },

  setDraftInvoice: (updater) =>
    set((state) => ({
      draftInvoice:
        typeof updater === 'function' ? updater(state.draftInvoice) : updater,
    })),

  resetDraftInvoice: () => {
    const { sellerSettings, savedInvoices } = get();
    set({
      banner: null,
      draftInvoice: createInitialInvoice(sellerSettings, savedInvoices.length),
    });
  },

  loadInvoiceIntoDraft: (invoice) =>
    set({
      draftInvoice: invoice,
      activeTab: 'invoice',
    }),

  duplicateInvoiceToDraft: (sourceInv) => {
    const { sellerSettings, savedInvoices } = get();
    const duplicated = duplicateInvoice(sourceInv, sellerSettings, savedInvoices.length);
    set({
      draftInvoice: duplicated,
      activeTab: 'invoice',
      banner: {
        type: 'info',
        text: `Powielono fakturę ${sourceInv.invoiceNumber} jako nowy szkic (${duplicated.invoiceNumber}). Możesz teraz zmienić ilość godzin lub stawkę.`,
      },
    });
    return duplicated;
  },

  saveSellerSettings: async (newSettings) => {
    const prevDefaultRate = get().sellerSettings.defaultHourlyRate ?? 150;
    set((state) => ({
      sellerSettings: newSettings,
      draftInvoice: applySellerSettingsToDraft(
        state.draftInvoice,
        newSettings,
        prevDefaultRate
      ),
    }));
    await platformApi.saveStore({ sellerSettings: newSettings });
  },

  upsertInvoice: async (invToSave) => {
    const current = get().savedInvoices;
    const existingIdx = current.findIndex((i) => i.id === invToSave.id);
    let updatedInvoices: InvoiceDocument[];
    if (existingIdx >= 0) {
      updatedInvoices = [...current];
      updatedInvoices[existingIdx] = invToSave;
    } else {
      updatedInvoices = [invToSave, ...current];
    }
    set({ savedInvoices: updatedInvoices });
    await platformApi.saveStore({ savedInvoices: updatedInvoices });
    return updatedInvoices;
  },

  deleteInvoice: async (invoiceId) => {
    const next = get().savedInvoices.filter((x) => x.id !== invoiceId);
    set({ savedInvoices: next });
    await platformApi.saveStore({ savedInvoices: next });
  },

  saveBuyer: async (buyer) => {
    const filteredBuyers = get().savedBuyers.filter((b) => b.nip !== buyer.nip);
    const updatedBuyers = [buyer, ...filteredBuyers].slice(0, 20);
    set({ savedBuyers: updatedBuyers });
    await platformApi.saveStore({ savedBuyers: updatedBuyers });
  },

  updateCostInvoices: async (next) => {
    set({ receivedCostInvoices: next });
    await platformApi.saveStore({ receivedCostInvoices: next });
  },
}));

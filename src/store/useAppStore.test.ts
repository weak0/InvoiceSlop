import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_APP_STORE, DEFAULT_SELLER_SETTINGS } from '../../shared/defaults';
import type { InvoiceDocument } from '../../shared/types';
import { setPlatformApiForTesting, type PlatformApi } from '../platform/api';
import { useAppStore } from './useAppStore';

function createMockPlatformApi(): PlatformApi {
  return {
    loadStore: vi.fn().mockResolvedValue({
      ...DEFAULT_APP_STORE,
      sellerSettings: {
        ...DEFAULT_SELLER_SETTINGS,
        name: 'Loaded Studio',
        nip: '5252674798',
        defaultHourlyRate: 200,
      },
    }),
    saveStore: vi.fn().mockResolvedValue(DEFAULT_APP_STORE),
    lookupNip: vi.fn(),
    exportPdf: vi.fn(),
    exportKsefXml: vi.fn(),
    sendToKsef: vi.fn(),
    fetchKsefCosts: vi.fn(),
    downloadKsefInvoiceXml: vi.fn(),
  };
}

describe('useAppStore', () => {
  let mockApi: PlatformApi;

  beforeEach(() => {
    mockApi = createMockPlatformApi();
    setPlatformApiForTesting(mockApi);
    useAppStore.setState({
      activeTab: 'invoice',
      initialized: false,
      sellerSettings: { ...DEFAULT_SELLER_SETTINGS },
      savedInvoices: [],
      savedBuyers: [],
      receivedCostInvoices: [],
      banner: null,
    });
  });

  afterEach(() => {
    setPlatformApiForTesting(null);
  });

  it('initializes store from platformApi and seeds draft invoice from seller settings', async () => {
    await useAppStore.getState().initialize();
    const state = useAppStore.getState();

    expect(state.initialized).toBe(true);
    expect(state.sellerSettings.name).toBe('Loaded Studio');
    expect(state.draftInvoice.seller.name).toBe('Loaded Studio');
    expect(state.draftInvoice.items[0].netPricePerHour).toBe(200);
  });

  it('handles back-to-back upserts atomically without stale-state overwrites', async () => {
    await useAppStore.getState().initialize();
    const draft = useAppStore.getState().draftInvoice;

    const firstSave: InvoiceDocument = { ...draft, workflowStatus: 'draft' };
    const secondSave: InvoiceDocument = { ...draft, workflowStatus: 'in_accounting_review' };

    await useAppStore.getState().upsertInvoice(firstSave);
    await useAppStore.getState().upsertInvoice(secondSave);

    const saved = useAppStore.getState().savedInvoices;
    expect(saved).toHaveLength(1);
    expect(saved[0].workflowStatus).toBe('in_accounting_review');
    expect(mockApi.saveStore).toHaveBeenCalledTimes(2);
  });

  it('deduplicates saved buyers by NIP and caps list at 20 items', async () => {
    for (let i = 0; i < 22; i++) {
      await useAppStore.getState().saveBuyer({
        name: `Buyer ${i}`,
        nip: String(1000000000 + i),
        address: 'ul. Test 1',
        postalCode: '00-001',
        city: 'Warszawa',
      });
    }
    expect(useAppStore.getState().savedBuyers).toHaveLength(20);
    expect(useAppStore.getState().savedBuyers[0].name).toBe('Buyer 21');
  });
});

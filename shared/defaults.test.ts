import { describe, expect, it } from 'vitest';
import { DEFAULT_APP_STORE, DEFAULT_SELLER_SETTINGS, INVOICE_UNITS } from './defaults';
import { IPC_CHANNELS } from './ipc';

describe('shared contract', () => {
  it('provides consistent default seller settings and app store', () => {
    expect(DEFAULT_SELLER_SETTINGS.defaultPlace).toBe('Katowice');
    expect(DEFAULT_SELLER_SETTINGS.defaultHourlyRate).toBe(150);
    expect(DEFAULT_SELLER_SETTINGS.ksefEnvironment).toBe('test');
    expect(DEFAULT_APP_STORE.sellerSettings).toEqual(DEFAULT_SELLER_SETTINGS);
    expect(DEFAULT_APP_STORE.savedInvoices).toEqual([]);
    expect(DEFAULT_APP_STORE.savedBuyers).toEqual([]);
    expect(DEFAULT_APP_STORE.receivedCostInvoices).toEqual([]);
    expect(INVOICE_UNITS).toContain('godz.');
  });

  it('defines unique IPC channel names', () => {
    const values = Object.values(IPC_CHANNELS);
    expect(new Set(values).size).toBe(values.length);
    expect(IPC_CHANNELS.STORE_LOAD).toBe('store:load');
    expect(IPC_CHANNELS.KSEF_SEND).toBe('ksef:send');
  });
});

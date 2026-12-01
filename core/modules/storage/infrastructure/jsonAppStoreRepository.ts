import * as fs from 'fs';
import * as path from 'path';
import { DEFAULT_APP_STORE } from '../../../../shared/defaults';
import type { AppDataStore, PartialAppDataStore } from '../../../../shared/types';
import type { AppStoreRepository } from '../application/appStoreRepository';

export class JsonAppStoreRepository implements AppStoreRepository {
  constructor(private readonly getStoreFilePath: () => string) {}

  read(): AppDataStore {
    try {
      const filePath = this.getStoreFilePath();
      if (!fs.existsSync(filePath)) {
        return {
          ...DEFAULT_APP_STORE,
          sellerSettings: { ...DEFAULT_APP_STORE.sellerSettings },
          savedInvoices: [],
          savedBuyers: [],
          receivedCostInvoices: [],
        };
      }
      const raw = fs.readFileSync(filePath, 'utf-8');
      const parsed = JSON.parse(raw);
      return {
        sellerSettings: {
          ...DEFAULT_APP_STORE.sellerSettings,
          ...(parsed.sellerSettings || {}),
        },
        savedInvoices: Array.isArray(parsed.savedInvoices) ? parsed.savedInvoices : [],
        savedBuyers: Array.isArray(parsed.savedBuyers) ? parsed.savedBuyers : [],
        receivedCostInvoices: Array.isArray(parsed.receivedCostInvoices)
          ? parsed.receivedCostInvoices
          : [],
      };
    } catch (err) {
      console.error('Failed to read store:', err);
      return {
        ...DEFAULT_APP_STORE,
        sellerSettings: { ...DEFAULT_APP_STORE.sellerSettings },
        savedInvoices: [],
        savedBuyers: [],
        receivedCostInvoices: [],
      };
    }
  }

  write(data: PartialAppDataStore): AppDataStore {
    const current = this.read();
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
    const filePath = this.getStoreFilePath();
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(updated, null, 2), 'utf-8');
    return updated;
  }
}

import type { ElectronAPI } from '../../shared/ipc';
import { createElectronAdapter } from './electronAdapter';
import { createWebAdapter } from './webAdapter';

export type PlatformApi = ElectronAPI;

let customAdapter: PlatformApi | null = null;
const webFallback = createWebAdapter();

export function setPlatformApiForTesting(adapter: PlatformApi | null) {
  customAdapter = adapter;
}

function resolveAdapter(): PlatformApi {
  if (customAdapter) {
    return customAdapter;
  }
  if (typeof window !== 'undefined' && window.electronAPI) {
    return createElectronAdapter(window.electronAPI);
  }
  return webFallback;
}

export const platformApi: PlatformApi = {
  loadStore: () => resolveAdapter().loadStore(),
  saveStore: (data) => resolveAdapter().saveStore(data),
  lookupNip: (nip) => resolveAdapter().lookupNip(nip),
  exportPdf: (payload) => resolveAdapter().exportPdf(payload),
  exportKsefXml: (payload) => resolveAdapter().exportKsefXml(payload),
  sendToKsef: (payload) => resolveAdapter().sendToKsef(payload),
  fetchKsefCosts: (payload) => resolveAdapter().fetchKsefCosts(payload),
  downloadKsefInvoiceXml: (payload) => resolveAdapter().downloadKsefInvoiceXml(payload),
};

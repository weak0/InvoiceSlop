import type { ElectronAPI } from '../../shared/ipc';

export function createElectronAdapter(api: ElectronAPI): ElectronAPI {
  return {
    loadStore: () => api.loadStore(),
    saveStore: (data) => api.saveStore(data),
    lookupNip: (nip) => api.lookupNip(nip),
    exportPdf: (payload) => api.exportPdf(payload),
    exportKsefXml: (payload) => api.exportKsefXml(payload),
    sendToKsef: (payload) => api.sendToKsef(payload),
    fetchKsefCosts: (payload) => api.fetchKsefCosts(payload),
    downloadKsefInvoiceXml: (payload) => api.downloadKsefInvoiceXml(payload),
  };
}

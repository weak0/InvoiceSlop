import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  loadStore: () => ipcRenderer.invoke('store:load'),
  saveStore: (data: any) => ipcRenderer.invoke('store:save', data),
  lookupNip: (nip: string) => ipcRenderer.invoke('nip:lookup', nip),
  exportPdf: (payload: { html: string; defaultFileName: string }) =>
    ipcRenderer.invoke('pdf:export', payload),
  exportKsefXml: (payload: { xml: string; defaultFileName: string }) =>
    ipcRenderer.invoke('ksef:export-xml', payload),
  sendToKsef: (payload: {
    xml: string;
    nip: string;
    ksefToken: string;
    environment: 'test' | 'demo' | 'prod';
  }) => ipcRenderer.invoke('ksef:send', payload),
  fetchKsefCosts: (payload: {
    nip: string;
    ksefToken: string;
    environment: 'test' | 'demo' | 'prod';
    dateFrom: string;
    dateTo: string;
    subjectType?: 'Subject2' | 'Subject1';
  }) => ipcRenderer.invoke('ksef:fetch-costs', payload),
  downloadKsefInvoiceXml: (payload: {
    nip: string;
    ksefToken: string;
    environment: 'test' | 'demo' | 'prod';
    ksefNumber: string;
  }) => ipcRenderer.invoke('ksef:download-xml', payload),
});

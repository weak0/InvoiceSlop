import { contextBridge, ipcRenderer } from 'electron';
import {
  ElectronAPI,
  IPC_CHANNELS,
  KsefDownloadXmlPayload,
  KsefExportXmlPayload,
  KsefFetchCostsPayload,
  KsefSendPayload,
  PdfExportPayload,
} from '../shared/ipc';
import type { PartialAppDataStore } from '../shared/types';

const electronAPI: ElectronAPI = {
  loadStore: () => ipcRenderer.invoke(IPC_CHANNELS.STORE_LOAD),
  saveStore: (data: PartialAppDataStore) =>
    ipcRenderer.invoke(IPC_CHANNELS.STORE_SAVE, data),
  lookupNip: (nip: string) => ipcRenderer.invoke(IPC_CHANNELS.NIP_LOOKUP, nip),
  exportPdf: (payload: PdfExportPayload) =>
    ipcRenderer.invoke(IPC_CHANNELS.PDF_EXPORT, payload),
  exportKsefXml: (payload: KsefExportXmlPayload) =>
    ipcRenderer.invoke(IPC_CHANNELS.KSEF_EXPORT_XML, payload),
  sendToKsef: (payload: KsefSendPayload) =>
    ipcRenderer.invoke(IPC_CHANNELS.KSEF_SEND, payload),
  fetchKsefCosts: (payload: KsefFetchCostsPayload) =>
    ipcRenderer.invoke(IPC_CHANNELS.KSEF_FETCH_COSTS, payload),
  downloadKsefInvoiceXml: (payload: KsefDownloadXmlPayload) =>
    ipcRenderer.invoke(IPC_CHANNELS.KSEF_DOWNLOAD_XML, payload),
};

contextBridge.exposeInMainWorld('electronAPI', electronAPI);

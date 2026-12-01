import type {
  AppDataStore,
  FileExportResult,
  KsefDownloadXmlResult,
  KsefEnvironment,
  KsefQueryCostsResult,
  KsefSendResult,
  NipLookupResponse,
  PartialAppDataStore,
} from './types';

export const IPC_CHANNELS = {
  STORE_LOAD: 'store:load',
  STORE_SAVE: 'store:save',
  NIP_LOOKUP: 'nip:lookup',
  PDF_EXPORT: 'pdf:export',
  KSEF_EXPORT_XML: 'ksef:export-xml',
  KSEF_SEND: 'ksef:send',
  KSEF_FETCH_COSTS: 'ksef:fetch-costs',
  KSEF_DOWNLOAD_XML: 'ksef:download-xml',
} as const;

export interface PdfExportPayload {
  html: string;
  defaultFileName: string;
}

export interface KsefExportXmlPayload {
  xml: string;
  defaultFileName: string;
}

export interface KsefSendPayload {
  xml: string;
  nip: string;
  ksefToken: string;
  environment: KsefEnvironment;
}

export interface KsefFetchCostsPayload {
  nip: string;
  ksefToken: string;
  environment: KsefEnvironment;
  dateFrom: string;
  dateTo: string;
  subjectType?: 'Subject2' | 'Subject1';
}

export interface KsefDownloadXmlPayload {
  nip: string;
  ksefToken: string;
  environment: KsefEnvironment;
  ksefNumber: string;
}

export interface ElectronAPI {
  loadStore: () => Promise<AppDataStore>;
  saveStore: (data: PartialAppDataStore) => Promise<AppDataStore>;
  lookupNip: (nip: string) => Promise<NipLookupResponse>;
  exportPdf: (payload: PdfExportPayload) => Promise<FileExportResult>;
  exportKsefXml: (payload: KsefExportXmlPayload) => Promise<FileExportResult>;
  sendToKsef: (payload: KsefSendPayload) => Promise<KsefSendResult>;
  fetchKsefCosts: (payload: KsefFetchCostsPayload) => Promise<KsefQueryCostsResult>;
  downloadKsefInvoiceXml: (payload: KsefDownloadXmlPayload) => Promise<KsefDownloadXmlResult>;
}

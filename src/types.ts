export type KsefEnvironment = 'test' | 'demo' | 'prod';

export type InvoiceWorkflowStatus =
  | 'draft'                // 1. Szkic faktury
  | 'in_accounting_review' // 2. Przekazano do księgowości (oczekuje na akceptację)
  | 'approved_for_ksef'    // 3. Zaakceptowano przez księgowość (gotowa do wysyłki do KSeF)
  | 'sent_to_ksef';        // 4. Wysłano do KSeF (posiada numer KSeF / referencyjny)

export interface SellerSettings {
  name: string;
  nip: string;
  address: string;
  postalCode: string;
  city: string;
  bankAccount: string;
  bankName: string;
  defaultPlace: string;
  defaultHourlyRate: number;
  gusApiKey: string;
  useGusTestEnv: boolean;
  // KSeF API v2 Configuration
  ksefEnvironment: KsefEnvironment;
  ksefToken: string;
}

export interface BuyerData {
  name: string;
  nip: string;
  address: string;
  postalCode: string;
  city: string;
}

export interface InvoiceItem {
  id: string;
  name: string;
  hours: number;
  unit?: string; // e.g. 'godz.', 'szt.', 'usł.', 'mies.', 'dni'
  netPricePerHour: number;
  vatRate: number; // Default 23
}

export interface CalculatedInvoiceItem extends InvoiceItem {
  netValue: number;
  vatValue: number;
  grossValue: number;
}

export interface KsefSubmissionMetadata {
  environment: KsefEnvironment;
  sessionReferenceNumber?: string;
  invoiceReferenceNumber?: string;
  ksefNumber?: string;
  sentAt?: string;
  statusDescription?: string;
}

export interface InvoiceDocument {
  id: string;
  invoiceNumber: string;
  issueDate: string;
  saleDate: string;
  placeOfIssue: string;
  paymentDueDate: string;
  paymentMethod: string;
  bankAccount: string;
  bankName: string;
  seller: {
    name: string;
    nip: string;
    address: string;
    postalCode: string;
    city: string;
  };
  buyer: BuyerData;
  items: InvoiceItem[];
  notes: string;
  createdAt: string;
  // Workflow & KSeF fields
  workflowStatus?: InvoiceWorkflowStatus;
  accountingApprovedAt?: string;
  accountingNotes?: string;
  ksef?: KsefSubmissionMetadata;
}

export interface NipLookupResult {
  source: string;
  name: string;
  nip: string;
  regon?: string;
  address: string;
  postalCode: string;
  city: string;
  bankAccount?: string;
  statusVat?: string;
}

export interface KsefSendResult {
  ok: boolean;
  sessionReferenceNumber?: string;
  invoiceReferenceNumber?: string;
  ksefNumber?: string;
  statusDescription?: string;
  logs?: string[];
  error?: string;
}

export interface KsefCostInvoiceItem {
  ksefNumber: string;
  invoiceNumber: string;
  issueDate: string;
  permanentStorageDate: string;
  sellerNip: string;
  sellerName: string;
  buyerNip: string;
  buyerName: string;
  netAmount: number;
  vatAmount: number;
  grossAmount: number;
  currency: string;
  xmlContent?: string;
}

export interface KsefQueryCostsResult {
  ok: boolean;
  invoices?: KsefCostInvoiceItem[];
  isTruncated?: boolean;
  logs?: string[];
  error?: string;
}

declare global {
  interface Window {
    electronAPI?: {
      loadStore: () => Promise<{
        sellerSettings: SellerSettings;
        savedInvoices: InvoiceDocument[];
        savedBuyers: BuyerData[];
        receivedCostInvoices?: KsefCostInvoiceItem[];
      }>;
      saveStore: (data: {
        sellerSettings?: SellerSettings;
        savedInvoices?: InvoiceDocument[];
        savedBuyers?: BuyerData[];
        receivedCostInvoices?: KsefCostInvoiceItem[];
      }) => Promise<any>;
      lookupNip: (nip: string) => Promise<{
        ok: boolean;
        data?: NipLookupResult;
        error?: string;
      }>;
      exportPdf: (payload: { html: string; defaultFileName: string }) => Promise<{
        ok: boolean;
        filePath?: string;
        canceled?: boolean;
        error?: string;
      }>;
      exportKsefXml: (payload: { xml: string; defaultFileName: string }) => Promise<{
        ok: boolean;
        filePath?: string;
        canceled?: boolean;
        error?: string;
      }>;
      sendToKsef: (payload: {
        xml: string;
        nip: string;
        ksefToken: string;
        environment: KsefEnvironment;
      }) => Promise<KsefSendResult>;
      fetchKsefCosts: (payload: {
        nip: string;
        ksefToken: string;
        environment: KsefEnvironment;
        dateFrom: string;
        dateTo: string;
        subjectType?: 'Subject2' | 'Subject1';
      }) => Promise<KsefQueryCostsResult>;
      downloadKsefInvoiceXml: (payload: {
        nip: string;
        ksefToken: string;
        environment: KsefEnvironment;
        ksefNumber: string;
      }) => Promise<{
        ok: boolean;
        xml?: string;
        error?: string;
      }>;
    };
  }
}

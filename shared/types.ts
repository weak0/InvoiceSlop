export type KsefEnvironment = 'test' | 'demo' | 'prod';

export type InvoiceWorkflowStatus =
  | 'draft'                // 1. Szkic faktury
  | 'in_accounting_review' // 2. Przekazano do księgowości (oczekuje na akceptację)
  | 'approved_for_ksef'    // 3. Zaakceptowano przez księgowość (gotowa do wysyłki do KSeF)
  | 'sent_to_ksef';        // 4. Wysłano do KSeF (posiada numer KSeF / referencyjny)

export interface SellerIdentity {
  name: string;
  nip: string;
  address: string;
  postalCode: string;
  city: string;
}

export interface SellerSettings extends SellerIdentity {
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
  unit: string;
  netValue: number;
  vatValue: number;
  grossValue: number;
}

export interface InvoiceTotals {
  items: CalculatedInvoiceItem[];
  totalNet: number;
  totalVat: number;
  totalGross: number;
  totalHours: number;
  amountInWords: string;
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
  seller: SellerIdentity;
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

export interface NipLookupResponse {
  ok: boolean;
  data?: NipLookupResult;
  error?: string;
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

export interface KsefDownloadXmlResult {
  ok: boolean;
  xml?: string;
  error?: string;
}

export interface FileExportResult {
  ok: boolean;
  filePath?: string;
  canceled?: boolean;
  error?: string;
}

export interface AppDataStore {
  sellerSettings: SellerSettings;
  savedInvoices: InvoiceDocument[];
  savedBuyers: BuyerData[];
  receivedCostInvoices: KsefCostInvoiceItem[];
}

export type PartialAppDataStore = Partial<AppDataStore>;

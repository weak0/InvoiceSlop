import type { AppDataStore, SellerSettings } from './types';

export const DEFAULT_SELLER_SETTINGS: SellerSettings = {
  name: '',
  nip: '',
  address: '',
  postalCode: '',
  city: '',
  bankAccount: '',
  bankName: '',
  defaultPlace: 'Katowice',
  defaultHourlyRate: 150,
  gusApiKey: '',
  useGusTestEnv: false,
  ksefEnvironment: 'test',
  ksefToken: '',
};

export const DEFAULT_APP_STORE: AppDataStore = {
  sellerSettings: { ...DEFAULT_SELLER_SETTINGS },
  savedInvoices: [],
  savedBuyers: [],
  receivedCostInvoices: [],
};

export const INVOICE_UNITS = [
  'godz.',
  'h',
  'szt.',
  'usł.',
  'mies.',
  'dni',
  'kpl.',
] as const;

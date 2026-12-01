import type {
  InvoiceDocument,
  InvoiceItem,
  InvoiceWorkflowStatus,
  SellerSettings,
} from '../../../../shared/types';
import {
  getDueDateIso,
  getMonthYearFromIssueDate,
  getTodayIso,
} from '../../../kernel/dates';

const DEFAULT_SERVICE_NAME_PREFIX = 'Usług z zakresu produkcji oprogramowania';
const DEFAULT_SERVICE_NAME_REGEX =
  /(Usług z zakresu produkcji oprogramowania)\s+\d{2}\/\d{4}/i;

function createId(fallbackSuffix = ''): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}${fallbackSuffix ? `_${fallbackSuffix}` : ''}`;
}

export function generateDefaultInvoiceNumber(
  issueDateIso: string,
  existingCount = 0,
  now: Date = new Date()
): string {
  const { month, year } = getMonthYearFromIssueDate(issueDateIso, now);
  const lp = existingCount + 1;
  return `${lp}/${month}/${year}`;
}

export function generateDefaultServiceName(
  issueDateIso: string,
  now: Date = new Date()
): string {
  const { month, year } = getMonthYearFromIssueDate(issueDateIso, now);
  return `${DEFAULT_SERVICE_NAME_PREFIX} ${month}/${year}`;
}

export function createInitialInvoice(
  seller: SellerSettings,
  existingCount = 0,
  now: Date = new Date()
): InvoiceDocument {
  const todayIso = getTodayIso(now);
  return {
    id: createId(),
    invoiceNumber: generateDefaultInvoiceNumber(todayIso, existingCount, now),
    issueDate: todayIso,
    saleDate: todayIso,
    placeOfIssue: seller.defaultPlace || seller.city || 'Katowice',
    paymentDueDate: getDueDateIso(14, now),
    paymentMethod: 'Przelew bankowy',
    bankAccount: seller.bankAccount || '',
    bankName: seller.bankName || '',
    seller: {
      name: seller.name,
      nip: seller.nip,
      address: seller.address,
      postalCode: seller.postalCode,
      city: seller.city,
    },
    buyer: {
      name: '',
      nip: '',
      address: '',
      postalCode: '',
      city: '',
    },
    items: [
      {
        id: '1',
        name: generateDefaultServiceName(todayIso, now),
        hours: 160,
        unit: 'godz.',
        netPricePerHour: seller.defaultHourlyRate ?? 150,
        vatRate: 23,
      },
    ],
    notes: '',
    createdAt: now.toISOString(),
    workflowStatus: 'draft',
  };
}

export function createInvoiceItem(
  issueDateIso: string,
  defaultHourlyRate = 150,
  now: Date = new Date()
): InvoiceItem {
  return {
    id: createId(String(Math.random())),
    name: generateDefaultServiceName(issueDateIso, now),
    hours: 1,
    unit: 'godz.',
    netPricePerHour: defaultHourlyRate,
    vatRate: 23,
  };
}

export function duplicateInvoice(
  sourceInv: InvoiceDocument,
  sellerSettings: SellerSettings,
  existingCount: number,
  now: Date = new Date()
): InvoiceDocument {
  const todayIso = getTodayIso(now);
  const { month, year } = getMonthYearFromIssueDate(todayIso, now);
  const newNumber = generateDefaultInvoiceNumber(todayIso, existingCount, now);

  const duplicatedItems: InvoiceItem[] = sourceInv.items.map((item, idx) => ({
    ...item,
    id: createId(`${idx}_${Math.random()}`),
    name: item.name.replace(DEFAULT_SERVICE_NAME_REGEX, `$1 ${month}/${year}`),
  }));

  return {
    ...sourceInv,
    id: createId(),
    invoiceNumber: newNumber,
    issueDate: todayIso,
    saleDate: todayIso,
    paymentDueDate: getDueDateIso(14, now),
    placeOfIssue:
      sourceInv.placeOfIssue ||
      sellerSettings.defaultPlace ||
      sellerSettings.city ||
      'Katowice',
    bankAccount: sellerSettings.bankAccount || sourceInv.bankAccount,
    bankName: sellerSettings.bankName || sourceInv.bankName,
    seller: {
      name: sellerSettings.name || sourceInv.seller.name,
      nip: sellerSettings.nip || sourceInv.seller.nip,
      address: sellerSettings.address || sourceInv.seller.address,
      postalCode: sellerSettings.postalCode || sourceInv.seller.postalCode,
      city: sellerSettings.city || sourceInv.seller.city,
    },
    buyer: { ...sourceInv.buyer },
    items: duplicatedItems,
    createdAt: now.toISOString(),
    workflowStatus: 'draft',
    accountingApprovedAt: undefined,
    ksef: undefined,
  };
}

export function applyIssueDateChange(
  invoice: InvoiceDocument,
  newIssueDate: string,
  now: Date = new Date()
): InvoiceDocument {
  const { month, year } = getMonthYearFromIssueDate(newIssueDate, now);
  const updatedNumber = invoice.invoiceNumber.replace(
    /^(\d+)\/\d{2}\/\d{4}$/,
    `$1/${month}/${year}`
  );
  const updatedItems = invoice.items.map((item) => ({
    ...item,
    name: item.name.replace(DEFAULT_SERVICE_NAME_REGEX, `$1 ${month}/${year}`),
  }));

  return {
    ...invoice,
    issueDate: newIssueDate,
    invoiceNumber: updatedNumber,
    items: updatedItems,
  };
}

export function applySellerSettingsToDraft(
  invoice: InvoiceDocument,
  newSettings: SellerSettings,
  prevDefaultRate = 150
): InvoiceDocument {
  return {
    ...invoice,
    placeOfIssue: newSettings.defaultPlace || invoice.placeOfIssue || newSettings.city,
    bankAccount: newSettings.bankAccount || invoice.bankAccount,
    bankName: newSettings.bankName || invoice.bankName,
    seller: {
      name: newSettings.name,
      nip: newSettings.nip,
      address: newSettings.address,
      postalCode: newSettings.postalCode,
      city: newSettings.city,
    },
    items: invoice.items.map((item) =>
      item.netPricePerHour === prevDefaultRate && newSettings.defaultHourlyRate
        ? { ...item, netPricePerHour: newSettings.defaultHourlyRate }
        : item
    ),
  };
}

export function transitionWorkflowStatus(
  invoice: InvoiceDocument,
  nextStatus: InvoiceWorkflowStatus,
  now: Date = new Date()
): InvoiceDocument {
  return {
    ...invoice,
    workflowStatus: nextStatus,
    accountingApprovedAt:
      nextStatus === 'approved_for_ksef'
        ? now.toISOString()
        : invoice.accountingApprovedAt,
  };
}

export function canSendInvoiceToKsef(
  invoice: InvoiceDocument,
  sellerSettings: SellerSettings
): { ok: true } | { ok: false; error: string } {
  if (
    invoice.workflowStatus !== 'approved_for_ksef' &&
    invoice.workflowStatus !== 'sent_to_ksef'
  ) {
    return {
      ok: false,
      error:
        'Najpierw zatwierdź akceptację księgowości w kroku 2 przed wysyłką do KSeF.',
    };
  }

  if (!sellerSettings.ksefToken?.trim()) {
    return {
      ok: false,
      error:
        'Brak Tokena KSeF! Przejdź do zakładki „Moje dane (Ustawienia)” i wklej swój Token KSeF.',
    };
  }

  return { ok: true };
}

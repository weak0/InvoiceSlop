import type {
  CalculatedInvoiceItem,
  InvoiceItem,
  InvoiceTotals,
} from '../../../../shared/types';
import { roundCurrency } from '../../../kernel/format';
import { amountToPolishWords } from '../../../kernel/polishWords';

export function calculateItem(item: InvoiceItem): CalculatedInvoiceItem {
  const hours = Number.isFinite(item.hours) ? Math.max(0, item.hours) : 0;
  const netPricePerHour = Number.isFinite(item.netPricePerHour)
    ? Math.max(0, item.netPricePerHour)
    : 0;
  const vatRate = Number.isFinite(item.vatRate) ? item.vatRate : 23;
  const unit = item.unit || 'godz.';

  const netValue = roundCurrency(hours * netPricePerHour);
  const vatValue = roundCurrency(netValue * (vatRate / 100));
  const grossValue = roundCurrency(netValue + vatValue);

  return {
    ...item,
    hours,
    unit,
    netPricePerHour,
    vatRate,
    netValue,
    vatValue,
    grossValue,
  };
}

export function calculateInvoiceTotals(items: InvoiceItem[]): InvoiceTotals {
  const calculatedItems = items.map(calculateItem);
  const totalNet = roundCurrency(calculatedItems.reduce((sum, i) => sum + i.netValue, 0));
  const totalVat = roundCurrency(calculatedItems.reduce((sum, i) => sum + i.vatValue, 0));
  const totalGross = roundCurrency(calculatedItems.reduce((sum, i) => sum + i.grossValue, 0));
  const totalHours = roundCurrency(calculatedItems.reduce((sum, i) => sum + i.hours, 0));

  return {
    items: calculatedItems,
    totalNet,
    totalVat,
    totalGross,
    totalHours,
    amountInWords: amountToPolishWords(totalGross),
  };
}

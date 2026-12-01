import { describe, expect, it } from 'vitest';
import type { InvoiceItem } from '../../../../shared/types';
import { calculateInvoiceTotals, calculateItem } from './invoiceCalculations';

describe('invoice calculations', () => {
  it('calculates a standard item with 23% VAT', () => {
    const item: InvoiceItem = {
      id: '1',
      name: 'Dev',
      hours: 160,
      netPricePerHour: 150,
      vatRate: 23,
    };
    const calc = calculateItem(item);
    expect(calc.unit).toBe('godz.');
    expect(calc.netValue).toBe(24000);
    expect(calc.vatValue).toBe(5520);
    expect(calc.grossValue).toBe(29520);
  });

  it('clamps negative/non-finite inputs and respects custom unit and vatRate', () => {
    const calc = calculateItem({
      id: '2',
      name: 'Bad',
      hours: -5,
      unit: 'szt.',
      netPricePerHour: Number.NaN,
      vatRate: 8,
    });
    expect(calc.hours).toBe(0);
    expect(calc.netPricePerHour).toBe(0);
    expect(calc.unit).toBe('szt.');
    expect(calc.vatRate).toBe(8);
    expect(calc.grossValue).toBe(0);
  });

  it('calculates totals and Polish amount in words across multiple items', () => {
    const totals = calculateInvoiceTotals([
      { id: '1', name: 'A', hours: 10, unit: 'godz.', netPricePerHour: 100.33, vatRate: 23 },
      { id: '2', name: 'B', hours: 2.5, unit: 'godz.', netPricePerHour: 200, vatRate: 23 },
    ]);
    expect(totals.totalHours).toBe(12.5);
    expect(totals.totalNet).toBe(1503.3);
    expect(totals.totalVat).toBe(345.76);
    expect(totals.totalGross).toBe(1849.06);
    expect(totals.amountInWords).toBe('jeden tysiąc osiemset czterdzieści dziewięć PLN 06/100');
  });
});

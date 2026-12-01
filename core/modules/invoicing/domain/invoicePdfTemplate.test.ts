import { describe, expect, it } from 'vitest';
import type { InvoiceDocument } from '../../../../shared/types';
import { generateInvoicePdfHtml } from './invoicePdfTemplate';

const SAMPLE_INVOICE: InvoiceDocument = {
  id: 'inv-1',
  invoiceNumber: '1/11/2026',
  issueDate: '2026-11-30',
  saleDate: '2026-11-30',
  placeOfIssue: 'Katowice',
  paymentDueDate: '2026-12-14',
  paymentMethod: 'Przelew bankowy',
  bankAccount: '12345678901234567890123456',
  bankName: 'mBank',
  seller: {
    name: 'Dev Studio <Jan> & Co.',
    nip: '525-267-47-98',
    address: 'ul. Prosta 1',
    postalCode: '40-001',
    city: 'Katowice',
  },
  buyer: {
    name: 'Client Sp. z o.o.',
    nip: '5261040828',
    address: 'ul. Główna 10/2',
    postalCode: '00-001',
    city: 'Warszawa',
  },
  items: [
    {
      id: '1',
      name: 'Usług z zakresu produkcji oprogramowania 11/2026',
      hours: 160,
      unit: 'godz.',
      netPricePerHour: 150,
      vatRate: 23,
    },
  ],
  notes: 'Proszę o terminową wpłatę.',
  createdAt: '2026-11-30T10:00:00.000Z',
  workflowStatus: 'sent_to_ksef',
  ksef: {
    environment: 'test',
    ksefNumber: '5252674798-20261130-ABC123-01',
  },
};

describe('generateInvoicePdfHtml', () => {
  it('renders complete escaped HTML with KSeF number, formatted IBAN, notes, and totals', () => {
    const html = generateInvoicePdfHtml(SAMPLE_INVOICE);
    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain('Nr 1/11/2026');
    expect(html).toContain('Nr KSeF: 5252674798-20261130-ABC123-01');
    expect(html).toContain('Dev Studio &lt;Jan&gt; &amp; Co.');
    expect(html).toContain('12 3456 7890 1234 5678 9012 3456');
    expect(html).toContain('mBank');
    expect(html).toContain('Proszę o terminową wpłatę.');
    expect(html).toContain('dwadzieścia dziewięć tysięcy pięćset dwadzieścia PLN 00/100');
  });

  it('omits optional sections when absent', () => {
    const minimal: InvoiceDocument = {
      ...SAMPLE_INVOICE,
      bankName: '',
      notes: '',
      ksef: undefined,
    };
    const html = generateInvoicePdfHtml(minimal);
    expect(html).not.toContain('Nr KSeF:');
    expect(html).not.toContain('Bank:');
    expect(html).not.toContain('Uwagi:');
  });
});

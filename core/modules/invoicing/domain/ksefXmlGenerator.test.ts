import { describe, expect, it } from 'vitest';
import type { InvoiceDocument } from '../../../../shared/types';
import { generateKsefFa3Xml } from './ksefXmlGenerator';

const SAMPLE_INVOICE: InvoiceDocument = {
  id: 'inv-xml-1',
  invoiceNumber: '3/11/2026',
  issueDate: '2026-11-30',
  saleDate: '2026-11-30',
  placeOfIssue: 'Katowice',
  paymentDueDate: '2026-12-14',
  paymentMethod: 'Przelew bankowy',
  bankAccount: '12 3456 7890 1234 5678 9012 3456',
  bankName: 'ING Bank',
  seller: {
    name: 'ACME & Partners',
    nip: '525-267-47-98',
    address: 'ul. Testowa 1',
    postalCode: '40-001',
    city: 'Katowice',
  },
  buyer: {
    name: 'Client <One>',
    nip: '526-104-08-28',
    address: 'ul. Prosta 5',
    postalCode: '00-001',
    city: 'Warszawa',
  },
  items: [
    {
      id: '1',
      name: 'Usługi IT & Konsulting',
      hours: 100,
      unit: 'godz.',
      netPricePerHour: 150,
      vatRate: 23,
    },
  ],
  notes: '',
  createdAt: '2026-11-30T10:00:00.000Z',
};

describe('generateKsefFa3Xml', () => {
  it('generates valid KSeF FA(3) XML with normalized NIPs, escaped fields, totals, and bank account', () => {
    const xml = generateKsefFa3Xml(SAMPLE_INVOICE);

    expect(xml).toContain('xmlns="http://crd.gov.pl/wzor/2025/06/25/13775/"');
    expect(xml).toContain('<KodFormularza kodSystemowy="FA (3)" wersjaSchemy="1-0E">FA</KodFormularza>');
    expect(xml).toContain('<NIP>5252674798</NIP>');
    expect(xml).toContain('<Nazwa>ACME &amp; Partners</Nazwa>');
    expect(xml).toContain('<NIP>5261040828</NIP>');
    expect(xml).toContain('<Nazwa>Client &lt;One&gt;</Nazwa>');
    expect(xml).toContain('<P_1>2026-11-30</P_1>');
    expect(xml).toContain('<P_1M>Katowice</P_1M>');
    expect(xml).toContain('<P_2>3/11/2026</P_2>');
    expect(xml).toContain('<P_6>2026-11-30</P_6>');
    expect(xml).toContain('<P_13_1>15000.00</P_13_1>');
    expect(xml).toContain('<P_14_1>3450.00</P_14_1>');
    expect(xml).toContain('<P_15>18450.00</P_15>');
    expect(xml).toContain('<P_7>Usługi IT &amp; Konsulting</P_7>');
    expect(xml).toContain('<P_8A>godz.</P_8A>');
    expect(xml).toContain('<P_8B>100.00</P_8B>');
    expect(xml).toContain('<P_9A>150.00</P_9A>');
    expect(xml).toContain('<P_11>15000.00</P_11>');
    expect(xml).toContain('<P_12>23</P_12>');
    expect(xml).toContain('<Termin>2026-12-14</Termin>');
    expect(xml).toContain('<NrRB>12345678901234567890123456</NrRB>');
    expect(xml).toContain('<NazwaBanku>ING Bank</NazwaBanku>');
  });

  it('uses fallback placeholders for empty seller/buyer fields and omits optional tags', () => {
    const sparse: InvoiceDocument = {
      ...SAMPLE_INVOICE,
      placeOfIssue: '',
      paymentDueDate: '',
      bankAccount: '',
      bankName: '',
      seller: { name: '', nip: '', address: '', postalCode: '', city: '' },
      buyer: { name: '', nip: '', address: '', postalCode: '', city: '' },
    };
    const xml = generateKsefFa3Xml(sparse);
    expect(xml).toContain('<NIP>0000000000</NIP>');
    expect(xml).toContain('<AdresL1>Brak ulicy</AdresL1>');
    expect(xml).toContain('<AdresL2>00-000 Polska</AdresL2>');
    expect(xml).not.toContain('<P_1M>');
    expect(xml).not.toContain('<TerminPlatnosci>');
    expect(xml).not.toContain('<RachunekBankowy>');
  });
});

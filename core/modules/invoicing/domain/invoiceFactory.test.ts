import { describe, expect, it } from 'vitest';
import { DEFAULT_SELLER_SETTINGS } from '../../../../shared/defaults';
import type { SellerSettings } from '../../../../shared/types';
import {
  applyIssueDateChange,
  applySellerSettingsToDraft,
  canSendInvoiceToKsef,
  createInitialInvoice,
  duplicateInvoice,
  generateDefaultInvoiceNumber,
  generateDefaultServiceName,
  transitionWorkflowStatus,
} from './invoiceFactory';

const SELLER: SellerSettings = {
  ...DEFAULT_SELLER_SETTINGS,
  name: 'Dev Jan Kowalski',
  nip: '5252674798',
  address: 'ul. Prosta 1',
  postalCode: '40-001',
  city: 'Katowice',
  bankAccount: '12345678901234567890123456',
  bankName: 'mBank',
  defaultPlace: 'Katowice',
  defaultHourlyRate: 180,
  ksefToken: 'secret-token',
};

describe('invoiceFactory', () => {
  const fixedNow = new Date('2026-11-30T10:00:00.000Z');

  it('generates default invoice number and service name from issue date', () => {
    expect(generateDefaultInvoiceNumber('2026-11-30', 0, fixedNow)).toBe('1/11/2026');
    expect(generateDefaultInvoiceNumber('2026-11-30', 4, fixedNow)).toBe('5/11/2026');
    expect(generateDefaultServiceName('2026-11-30', fixedNow)).toBe(
      'Usług z zakresu produkcji oprogramowania 11/2026'
    );
  });

  it('creates an initial draft invoice using seller defaults', () => {
    const draft = createInitialInvoice(SELLER, 2, fixedNow);
    expect(draft.invoiceNumber).toBe('3/11/2026');
    expect(draft.issueDate).toBe('2026-11-30');
    expect(draft.saleDate).toBe('2026-11-30');
    expect(draft.paymentDueDate).toBe('2026-12-14');
    expect(draft.placeOfIssue).toBe('Katowice');
    expect(draft.seller.nip).toBe('5252674798');
    expect(draft.items).toHaveLength(1);
    expect(draft.items[0].hours).toBe(160);
    expect(draft.items[0].netPricePerHour).toBe(180);
    expect(draft.workflowStatus).toBe('draft');
  });

  it('updates invoice number and default service name when issue date changes', () => {
    const draft = createInitialInvoice(SELLER, 0, fixedNow);
    const updated = applyIssueDateChange(draft, '2026-12-05', fixedNow);

    expect(updated.issueDate).toBe('2026-12-05');
    expect(updated.invoiceNumber).toBe('1/12/2026');
    expect(updated.items[0].name).toBe(
      'Usług z zakresu produkcji oprogramowania 12/2026'
    );
  });

  it('duplicates an invoice as a clean draft for the new month', () => {
    const original = {
      ...createInitialInvoice(SELLER, 0, fixedNow),
      workflowStatus: 'sent_to_ksef' as const,
      accountingApprovedAt: '2026-11-30T11:00:00.000Z',
      ksef: { environment: 'test' as const, ksefNumber: 'KSEF-123' },
      buyer: {
        name: 'ACME',
        nip: '5261040828',
        address: 'ul. Główna 2',
        postalCode: '00-001',
        city: 'Warszawa',
      },
    };
    const nextMonth = new Date('2026-12-31T10:00:00.000Z');
    const copy = duplicateInvoice(original, SELLER, 3, nextMonth);

    expect(copy.id).not.toBe(original.id);
    expect(copy.invoiceNumber).toBe('4/12/2026');
    expect(copy.issueDate).toBe('2026-12-31');
    expect(copy.workflowStatus).toBe('draft');
    expect(copy.accountingApprovedAt).toBeUndefined();
    expect(copy.ksef).toBeUndefined();
    expect(copy.buyer.name).toBe('ACME');
    expect(copy.items[0].name).toBe(
      'Usług z zakresu produkcji oprogramowania 12/2026'
    );
  });

  it('applies seller settings updates and syncs default hourly rate on matching items', () => {
    const draft = createInitialInvoice(SELLER, 0, fixedNow);
    const updated = applySellerSettingsToDraft(
      draft,
      { ...SELLER, name: 'Nowa Nazwa', defaultHourlyRate: 200 },
      180
    );

    expect(updated.seller.name).toBe('Nowa Nazwa');
    expect(updated.items[0].netPricePerHour).toBe(200);
  });

  it('validates KSeF workflow preconditions and transitions', () => {
    const draft = createInitialInvoice(SELLER, 0, fixedNow);
    expect(canSendInvoiceToKsef(draft, SELLER).ok).toBe(false);

    const approved = transitionWorkflowStatus(draft, 'approved_for_ksef', fixedNow);
    expect(approved.workflowStatus).toBe('approved_for_ksef');
    expect(approved.accountingApprovedAt).toBe(fixedNow.toISOString());
    expect(canSendInvoiceToKsef(approved, SELLER)).toEqual({ ok: true });
    expect(canSendInvoiceToKsef(approved, { ...SELLER, ksefToken: '' }).ok).toBe(false);
  });
});

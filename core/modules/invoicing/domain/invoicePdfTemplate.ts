import type { InvoiceDocument } from '../../../../shared/types';
import {
  escapeHtml,
  formatBankAccount,
  formatMoney,
} from '../../../kernel/format';
import { calculateInvoiceTotals } from './invoiceCalculations';

export function generateInvoicePdfHtml(invoice: InvoiceDocument): string {
  const totals = calculateInvoiceTotals(invoice.items);

  const rowsHtml = totals.items
    .map(
      (item, idx) => `
      <tr>
        <td class="text-center">${idx + 1}</td>
        <td>${escapeHtml(item.name || '—')}</td>
        <td class="text-right">${formatMoney(item.hours)}</td>
        <td class="text-center">${escapeHtml(item.unit || 'godz.')}</td>
        <td class="text-right">${formatMoney(item.netPricePerHour)} zł</td>
        <td class="text-right">${formatMoney(item.netValue)} zł</td>
        <td class="text-center">${item.vatRate}%</td>
        <td class="text-right">${formatMoney(item.vatValue)} zł</td>
        <td class="text-right font-semibold">${formatMoney(item.grossValue)} zł</td>
      </tr>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="UTF-8" />
  <title>Faktura ${escapeHtml(invoice.invoiceNumber)}</title>
  <style>
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      font-family: 'Segoe UI', Arial, Helvetica, sans-serif;
      color: #0f172a;
      font-size: 12px;
      line-height: 1.45;
      padding: 20px 24px;
      background: #ffffff;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #1e293b;
      padding-bottom: 16px;
      margin-bottom: 22px;
    }
    .invoice-title {
      font-size: 24px;
      font-weight: 700;
      color: #0f172a;
      letter-spacing: -0.3px;
    }
    .invoice-number {
      font-size: 15px;
      font-weight: 600;
      color: #334155;
      margin-top: 4px;
    }
    .meta-box {
      text-align: right;
      font-size: 12px;
    }
    .meta-row {
      margin-bottom: 3px;
    }
    .meta-label {
      color: #64748b;
      display: inline-block;
      min-width: 135px;
    }
    .meta-value {
      font-weight: 600;
      color: #0f172a;
    }
    .parties {
      display: flex;
      justify-content: space-between;
      gap: 24px;
      margin-bottom: 26px;
    }
    .party-card {
      flex: 1;
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      padding: 14px 16px;
    }
    .party-header {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.8px;
      color: #475569;
      font-weight: 700;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 6px;
      margin-bottom: 8px;
    }
    .party-name {
      font-size: 14px;
      font-weight: 700;
      color: #0f172a;
      margin-bottom: 4px;
    }
    .party-line {
      color: #334155;
      margin-bottom: 2px;
    }
    .party-nip {
      margin-top: 6px;
      font-weight: 700;
      color: #0f172a;
    }
    table.items-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 22px;
    }
    table.items-table th {
      background: #1e293b;
      color: #ffffff;
      font-weight: 600;
      font-size: 11px;
      padding: 8px 8px;
      border: 1px solid #1e293b;
      text-align: left;
    }
    table.items-table td {
      padding: 8px 8px;
      border: 1px solid #cbd5e1;
      font-size: 11.5px;
      vertical-align: middle;
    }
    table.items-table tbody tr:nth-child(even) {
      background: #f8fafc;
    }
    table.items-table tfoot td {
      background: #f1f5f9;
      font-weight: 700;
      border: 1px solid #94a3b8;
      padding: 9px 8px;
    }
    .text-center {
      text-align: center !important;
    }
    .text-right {
      text-align: right !important;
    }
    .font-semibold {
      font-weight: 600;
    }
    .summary-section {
      display: flex;
      justify-content: space-between;
      align-items: stretch;
      gap: 24px;
      margin-bottom: 26px;
    }
    .payment-details-box {
      flex: 1.15;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      padding: 14px 16px;
      background: #ffffff;
    }
    .payment-title {
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.7px;
      color: #475569;
      margin-bottom: 8px;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 5px;
    }
    .payment-row {
      margin-bottom: 6px;
      font-size: 12px;
    }
    .payment-label {
      color: #64748b;
    }
    .payment-value {
      font-weight: 700;
      color: #0f172a;
    }
    .bank-account-box {
      margin-top: 8px;
      padding: 8px 10px;
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 4px;
      font-family: 'Consolas', 'Courier New', monospace;
      font-size: 13px;
      font-weight: 700;
      letter-spacing: 0.4px;
      color: #0f172a;
    }
    .total-pay-box {
      flex: 1;
      border: 2px solid #0f172a;
      border-radius: 6px;
      padding: 14px 16px;
      background: #f8fafc;
      display: flex;
      flex-direction: column;
      justify-content: center;
    }
    .total-pay-table {
      width: 100%;
      border-collapse: collapse;
    }
    .total-pay-table td {
      padding: 5px 0;
      vertical-align: top;
    }
    .total-main-label {
      font-size: 13px;
      font-weight: 700;
      text-transform: uppercase;
      color: #334155;
    }
    .total-main-amount {
      font-size: 20px;
      font-weight: 800;
      color: #0f172a;
      text-align: right;
    }
    .words-divider {
      border-top: 1px solid #cbd5e1;
      margin: 8px 0;
    }
    .words-label {
      font-size: 11px;
      font-weight: 600;
      color: #64748b;
      text-transform: uppercase;
      margin-bottom: 2px;
    }
    .words-value {
      font-size: 12px;
      font-weight: 600;
      color: #1e293b;
      font-style: italic;
    }
    .notes-box {
      border: 1px solid #e2e8f0;
      background: #f8fafc;
      border-radius: 6px;
      padding: 10px 14px;
      margin-bottom: 28px;
      font-size: 11.5px;
    }
    .signatures {
      display: flex;
      justify-content: space-between;
      gap: 48px;
      margin-top: 50px;
      padding-top: 10px;
    }
    .signature-slot {
      flex: 1;
      text-align: center;
    }
    .signature-line {
      border-top: 1px dashed #94a3b8;
      padding-top: 8px;
      font-size: 11px;
      color: #64748b;
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="invoice-title">FAKTURA VAT</div>
      <div class="invoice-number">Nr ${escapeHtml(invoice.invoiceNumber)}</div>
      ${
        invoice.ksef?.ksefNumber
          ? `<div style="margin-top: 5px; font-size: 11px; font-weight: 700; color: #047857; font-family: Consolas, monospace;">Nr KSeF: ${escapeHtml(
              invoice.ksef.ksefNumber
            )}</div>`
          : ''
      }
    </div>
    <div class="meta-box">
      <div class="meta-row">
        <span class="meta-label">Miejsce wystawienia:</span>
        <span class="meta-value">${escapeHtml(invoice.placeOfIssue || '—')}</span>
      </div>
      <div class="meta-row">
        <span class="meta-label">Data wystawienia:</span>
        <span class="meta-value">${escapeHtml(invoice.issueDate || '—')}</span>
      </div>
      <div class="meta-row">
        <span class="meta-label">Data sprzedaży:</span>
        <span class="meta-value">${escapeHtml(invoice.saleDate || '—')}</span>
      </div>
    </div>
  </div>

  <div class="parties">
    <div class="party-card">
      <div class="party-header">Sprzedawca</div>
      <div class="party-name">${escapeHtml(invoice.seller.name || '—')}</div>
      <div class="party-line">${escapeHtml(invoice.seller.address)}</div>
      <div class="party-line">${escapeHtml(`${invoice.seller.postalCode} ${invoice.seller.city}`.trim())}</div>
      <div class="party-nip">NIP: ${escapeHtml(invoice.seller.nip || '—')}</div>
    </div>

    <div class="party-card">
      <div class="party-header">Nabywca</div>
      <div class="party-name">${escapeHtml(invoice.buyer.name || '—')}</div>
      <div class="party-line">${escapeHtml(invoice.buyer.address)}</div>
      <div class="party-line">${escapeHtml(`${invoice.buyer.postalCode} ${invoice.buyer.city}`.trim())}</div>
      <div class="party-nip">NIP: ${escapeHtml(invoice.buyer.nip || '—')}</div>
    </div>
  </div>

  <table class="items-table">
    <thead>
      <tr>
        <th class="text-center" style="width: 34px;">Lp.</th>
        <th>Nazwa usługi</th>
        <th class="text-right" style="width: 68px;">Ilość</th>
        <th class="text-center" style="width: 54px;">J.m.</th>
        <th class="text-right" style="width: 98px;">Cena netto</th>
        <th class="text-right" style="width: 98px;">Wartość netto</th>
        <th class="text-center" style="width: 62px;">VAT</th>
        <th class="text-right" style="width: 92px;">Wartość VAT</th>
        <th class="text-right" style="width: 104px;">Wartość brutto</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
    <tfoot>
      <tr>
        <td colspan="5" class="text-right">RAZEM:</td>
        <td class="text-right">${formatMoney(totals.totalNet)} zł</td>
        <td class="text-center">23%</td>
        <td class="text-right">${formatMoney(totals.totalVat)} zł</td>
        <td class="text-right">${formatMoney(totals.totalGross)} zł</td>
      </tr>
    </tfoot>
  </table>

  <div class="summary-section">
    <div class="payment-details-box">
      <div class="payment-title">Szczegóły płatności</div>
      <div class="payment-row">
        <span class="payment-label">Forma płatności: </span>
        <span class="payment-value">${escapeHtml(invoice.paymentMethod || 'Przelew bankowy')}</span>
      </div>
      <div class="payment-row">
        <span class="payment-label">Termin płatności (data przelewu): </span>
        <span class="payment-value">${escapeHtml(invoice.paymentDueDate || '—')}</span>
      </div>
      ${
        invoice.bankName
          ? `<div class="payment-row">
              <span class="payment-label">Bank: </span>
              <span class="payment-value">${escapeHtml(invoice.bankName)}</span>
            </div>`
          : ''
      }
      <div class="payment-label" style="font-size: 11px; margin-top: 6px;">Numer rachunku bankowego do przelewu:</div>
      <div class="bank-account-box">${escapeHtml(formatBankAccount(invoice.bankAccount) || '—')}</div>
    </div>

    <div class="total-pay-box">
      <table class="total-pay-table">
        <tr>
          <td class="total-main-label">Razem do zapłaty (brutto):</td>
          <td class="total-main-amount">${formatMoney(totals.totalGross)} PLN</td>
        </tr>
      </table>
      <div class="words-divider"></div>
      <div class="words-label">Słownie do zapłaty:</div>
      <div class="words-value">${escapeHtml(totals.amountInWords)}</div>
    </div>
  </div>

  ${
    invoice.notes
      ? `<div class="notes-box">
          <strong>Uwagi:</strong> ${escapeHtml(invoice.notes)}
        </div>`
      : ''
  }

  <div class="signatures">
    <div class="signature-slot">
      <div class="signature-line">Podpis osoby upoważnionej do wystawienia faktury</div>
    </div>
    <div class="signature-slot">
      <div class="signature-line">Podpis osoby upoważnionej do odbioru faktury</div>
    </div>
  </div>
</body>
</html>`;
}

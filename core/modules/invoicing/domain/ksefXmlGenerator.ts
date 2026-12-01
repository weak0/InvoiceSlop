import type { InvoiceDocument } from '../../../../shared/types';
import { escapeHtml, formatNip } from '../../../kernel/format';
import { calculateInvoiceTotals } from './invoiceCalculations';

function formatXmlDecimal(num: number): string {
  return (Math.round((num + Number.EPSILON) * 100) / 100).toFixed(2);
}

/**
 * Generates an e-Invoice XML compliant with the Polish Ministry of Finance
 * KSeF FA(3) schema (http://crd.gov.pl/wzor/2025/06/25/13775/, version 1-0E).
 */
export function generateKsefFa3Xml(invoice: InvoiceDocument): string {
  const totals = calculateInvoiceTotals(invoice.items);
  const nowIso = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');

  const sellerNip = formatNip(invoice.seller.nip) || '0000000000';
  const buyerNip = formatNip(invoice.buyer.nip) || '0000000000';

  const sellerAddrL1 = escapeHtml(invoice.seller.address || 'Brak ulicy');
  const sellerAddrL2 = escapeHtml(
    `${invoice.seller.postalCode} ${invoice.seller.city}`.trim() || '00-000 Polska'
  );

  const buyerAddrL1 = escapeHtml(invoice.buyer.address || 'Brak ulicy');
  const buyerAddrL2 = escapeHtml(
    `${invoice.buyer.postalCode} ${invoice.buyer.city}`.trim() || '00-000 Polska'
  );

  const cleanBankAccount = (invoice.bankAccount || '').replace(/\s+/g, '');

  const wierszeXml = totals.items
    .map(
      (item, index) => `    <FaWiersz>
      <NrWierszaFa>${index + 1}</NrWierszaFa>
      <P_7>${escapeHtml(item.name || 'Usługa')}</P_7>
      <P_8A>${escapeHtml(item.unit || 'godz.')}</P_8A>
      <P_8B>${formatXmlDecimal(item.hours)}</P_8B>
      <P_9A>${formatXmlDecimal(item.netPricePerHour)}</P_9A>
      <P_11>${formatXmlDecimal(item.netValue)}</P_11>
      <P_12>${item.vatRate}</P_12>
    </FaWiersz>`
    )
    .join('\n');

  const platnoscXml = `    <Platnosc>
      ${
        invoice.paymentDueDate
          ? `<TerminPlatnosci>
        <Termin>${escapeHtml(invoice.paymentDueDate)}</Termin>
      </TerminPlatnosci>`
          : ''
      }
      <FormaPlatnosci>6</FormaPlatnosci>
      ${
        cleanBankAccount
          ? `<RachunekBankowy>
        <NrRB>${escapeHtml(cleanBankAccount)}</NrRB>
        ${invoice.bankName ? `<NazwaBanku>${escapeHtml(invoice.bankName)}</NazwaBanku>` : ''}
      </RachunekBankowy>`
          : ''
      }
    </Platnosc>`;

  return `<?xml version="1.0" encoding="UTF-8"?>
<Faktura xmlns="http://crd.gov.pl/wzor/2025/06/25/13775/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <Naglowek>
    <KodFormularza kodSystemowy="FA (3)" wersjaSchemy="1-0E">FA</KodFormularza>
    <WariantFormularza>3</WariantFormularza>
    <DataWytworzeniaFa>${nowIso}</DataWytworzeniaFa>
    <SystemInfo>InvoiceSlop Desktop</SystemInfo>
  </Naglowek>
  <Podmiot1>
    <DaneIdentyfikacyjne>
      <NIP>${escapeHtml(sellerNip)}</NIP>
      <Nazwa>${escapeHtml(invoice.seller.name || 'Sprzedawca')}</Nazwa>
    </DaneIdentyfikacyjne>
    <Adres>
      <KodKraju>PL</KodKraju>
      <AdresL1>${sellerAddrL1}</AdresL1>
      <AdresL2>${sellerAddrL2}</AdresL2>
    </Adres>
  </Podmiot1>
  <Podmiot2>
    <DaneIdentyfikacyjne>
      <NIP>${escapeHtml(buyerNip)}</NIP>
      <Nazwa>${escapeHtml(invoice.buyer.name || 'Nabywca')}</Nazwa>
    </DaneIdentyfikacyjne>
    <Adres>
      <KodKraju>PL</KodKraju>
      <AdresL1>${buyerAddrL1}</AdresL1>
      <AdresL2>${buyerAddrL2}</AdresL2>
    </Adres>
    <JST>2</JST>
    <GV>2</GV>
  </Podmiot2>
  <Fa>
    <KodWaluty>PLN</KodWaluty>
    <P_1>${escapeHtml(invoice.issueDate)}</P_1>
    ${invoice.placeOfIssue ? `<P_1M>${escapeHtml(invoice.placeOfIssue)}</P_1M>` : ''}
    <P_2>${escapeHtml(invoice.invoiceNumber)}</P_2>
    <P_6>${escapeHtml(invoice.saleDate)}</P_6>
    <P_13_1>${formatXmlDecimal(totals.totalNet)}</P_13_1>
    <P_14_1>${formatXmlDecimal(totals.totalVat)}</P_14_1>
    <P_15>${formatXmlDecimal(totals.totalGross)}</P_15>
    <Adnotacje>
      <P_16>2</P_16>
      <P_17>2</P_17>
      <P_18>2</P_18>
      <P_18A>2</P_18A>
      <Zwolnienie>
        <P_19N>1</P_19N>
      </Zwolnienie>
      <NoweSrodkiTransportu>
        <P_22N>1</P_22N>
      </NoweSrodkiTransportu>
      <P_23>2</P_23>
      <PMarzy>
        <P_PMarzyN>1</P_PMarzyN>
      </PMarzy>
    </Adnotacje>
    <RodzajFaktury>VAT</RodzajFaktury>
${wierszeXml}
${platnoscXml}
  </Fa>
</Faktura>`;
}

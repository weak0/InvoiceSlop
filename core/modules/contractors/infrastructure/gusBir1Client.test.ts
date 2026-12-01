import { describe, expect, it, vi } from 'vitest';
import { decodeHtmlEntities, extractXmlTag, lookupGusBir1 } from './gusBir1Client';

describe('gusBir1Client', () => {
  it('extracts XML tags and decodes HTML entities', () => {
    const xml = '<Root><Nazwa>ACME &amp; Co.</Nazwa></Root>';
    expect(extractXmlTag(xml, 'Nazwa')).toBe('ACME & Co.');
    expect(decodeHtmlEntities('&lt;Nazwa&gt;Test&lt;/Nazwa&gt;&#xD;')).toBe('<Nazwa>Test</Nazwa>');
  });

  it('logs in, searches subject, parses fields, and logs out', async () => {
    const mockFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response('<ZalogujResult>sid-123</ZalogujResult>', { status: 200 })
      )
      .mockResolvedValueOnce(
        new Response(
          `<DaneSzukajPodmiotyResult>&lt;root&gt;&lt;dane&gt;&lt;Nazwa&gt;Test Firma&lt;/Nazwa&gt;&lt;Ulica&gt;ul. Prosta&lt;/Ulica&gt;&lt;NrNieruchomosci&gt;10&lt;/NrNieruchomosci&gt;&lt;NrLokalu&gt;2&lt;/NrLokalu&gt;&lt;KodPocztowy&gt;40-001&lt;/KodPocztowy&gt;&lt;Miejscowosc&gt;Katowice&lt;/Miejscowosc&gt;&lt;Regon&gt;123456789&lt;/Regon&gt;&lt;/dane&gt;&lt;/root&gt;</DaneSzukajPodmiotyResult>`,
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(new Response('<WylogujResult>true</WylogujResult>', { status: 200 }));

    const result = await lookupGusBir1('5252674798', 'my-key', false, mockFetch);

    expect(result).toEqual({
      source: 'GUS BIR1',
      name: 'Test Firma',
      nip: '5252674798',
      regon: '123456789',
      address: 'ul. Prosta 10/2',
      postalCode: '40-001',
      city: 'Katowice',
      bankAccount: '',
    });
    expect(mockFetch).toHaveBeenCalledTimes(3);
  });
});

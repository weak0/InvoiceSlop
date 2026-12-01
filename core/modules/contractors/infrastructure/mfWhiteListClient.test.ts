import { describe, expect, it, vi } from 'vitest';
import { lookupMfWhiteList } from './mfWhiteListClient';

describe('mfWhiteListClient', () => {
  it('parses MF White List response into NipLookupResult', async () => {
    const mockFetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          result: {
            subject: {
              name: 'MF Firma Sp. z o.o.',
              regon: '987654321',
              workingAddress: 'ul. Główna 12, 00-001 Warszawa',
              accountNumbers: ['12345678901234567890123456'],
              statusVat: 'Czynny',
            },
          },
        }),
        { status: 200 }
      )
    );

    const res = await lookupMfWhiteList(
      '5261040828',
      mockFetch,
      new Date('2026-11-30T10:00:00.000Z')
    );

    expect(mockFetch).toHaveBeenCalledWith(
      'https://wl-api.mf.gov.pl/api/search/nip/5261040828?date=2026-11-30',
      { headers: { Accept: 'application/json' } }
    );
    expect(res).toEqual({
      source: 'Biała Lista MF / GUS',
      name: 'MF Firma Sp. z o.o.',
      nip: '5261040828',
      regon: '987654321',
      address: 'ul. Główna 12',
      postalCode: '00-001',
      city: 'Warszawa',
      bankAccount: '12345678901234567890123456',
      statusVat: 'Czynny',
    });
  });

  it('throws API error message on non-OK HTTP status', async () => {
    const mockFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        new Response(JSON.stringify({ message: 'Nieprawidłowy NIP' }), { status: 400 })
      );

    await expect(lookupMfWhiteList('1234567890', mockFetch)).rejects.toThrow('Nieprawidłowy NIP');
  });
});

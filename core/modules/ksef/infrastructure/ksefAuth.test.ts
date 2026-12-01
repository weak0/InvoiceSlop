import { describe, expect, it, vi } from 'vitest';
import { authenticateWithKsefTokenV2, fetchJsonOrThrow } from './ksefAuth';

describe('ksefAuth', () => {
  it('formats KSeF exceptionDetailList on HTTP error', async () => {
    const mockFetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          exception: {
            exceptionDetailList: [
              { exceptionCode: 21100, exceptionDescription: 'Nieprawidłowy token' },
            ],
          },
        }),
        { status: 401 }
      )
    );

    await expect(
      fetchJsonOrThrow('https://example.test/auth', { method: 'POST' }, 'TestStep', mockFetch)
    ).rejects.toThrow('[TestStep] Błąd KSeF API (401): 21100: Nieprawidłowy token');
  });

  it('validates NIP length and token before calling KSeF API', async () => {
    const mockFetch = vi.fn<typeof fetch>();
    await expect(
      authenticateWithKsefTokenV2(
        { nip: '123', ksefToken: 'abc', environment: 'test' },
        mockFetch
      )
    ).rejects.toThrow('10 cyfr');

    await expect(
      authenticateWithKsefTokenV2(
        { nip: '5252674798', ksefToken: '   ', environment: 'test' },
        mockFetch
      )
    ).rejects.toThrow('Brak Tokena KSeF');

    expect(mockFetch).not.toHaveBeenCalled();
  });
});

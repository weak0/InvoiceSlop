import { describe, expect, it } from 'vitest';
import { parsePolishAddress } from './addressParser';

describe('parsePolishAddress', () => {
  it('parses street-first address format', () => {
    expect(parsePolishAddress('UL. MARSZAŁKOWSKA 10/5, 00-001 WARSZAWA')).toEqual({
      address: 'UL. MARSZAŁKOWSKA 10/5',
      postalCode: '00-001',
      city: 'WARSZAWA',
    });
  });

  it('parses zip-first address format with newlines', () => {
    expect(parsePolishAddress('40-001 Katowice\nul. Prosta 1')).toEqual({
      address: 'ul. Prosta 1',
      postalCode: '40-001',
      city: 'Katowice',
    });
  });

  it('falls back gracefully when no postal code is present', () => {
    expect(parsePolishAddress('ul. Bez Kodu 7')).toEqual({
      address: 'ul. Bez Kodu 7',
      postalCode: '',
      city: '',
    });
  });
});

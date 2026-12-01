import { describe, expect, it, vi } from 'vitest';
import type { NipLookupResult } from '../../../../shared/types';
import { lookupContractorByNip } from './lookupContractorByNip';

const SAMPLE_RESULT: NipLookupResult = {
  source: 'Biała Lista MF / GUS',
  name: 'ACME',
  nip: '5261040828',
  address: 'ul. Prosta 1',
  postalCode: '00-001',
  city: 'Warszawa',
};

describe('lookupContractorByNip', () => {
  it('rejects NIPs that do not have 10 digits', async () => {
    const res = await lookupContractorByNip(
      '123',
      { gusApiKey: '', useGusTestEnv: false },
      { lookupGus: vi.fn(), lookupMf: vi.fn() }
    );
    expect(res.ok).toBe(false);
    expect(res.error).toContain('10 cyfr');
  });

  it('uses MF White List directly when no GUS key is configured', async () => {
    const lookupGus = vi.fn();
    const lookupMf = vi.fn().mockResolvedValue(SAMPLE_RESULT);

    const res = await lookupContractorByNip(
      '526-104-08-28',
      { gusApiKey: '', useGusTestEnv: false },
      { lookupGus, lookupMf }
    );

    expect(res).toEqual({ ok: true, data: SAMPLE_RESULT });
    expect(lookupGus).not.toHaveBeenCalled();
    expect(lookupMf).toHaveBeenCalledWith('5261040828');
  });

  it('falls back to MF when GUS fails and to GUS test when MF fails and useGusTestEnv=true', async () => {
    const lookupGus = vi
      .fn()
      .mockRejectedValueOnce(new Error('GUS prod down'))
      .mockResolvedValueOnce({ ...SAMPLE_RESULT, source: 'GUS BIR1 (Środowisko testowe)' });
    const lookupMf = vi.fn().mockRejectedValue(new Error('MF down'));

    const res = await lookupContractorByNip(
      '5261040828',
      { gusApiKey: 'custom-key', useGusTestEnv: true },
      { lookupGus, lookupMf }
    );

    expect(res.ok).toBe(true);
    expect(res.data?.source).toBe('GUS BIR1 (Środowisko testowe)');
    expect(lookupGus).toHaveBeenCalledTimes(2);
    expect(lookupMf).toHaveBeenCalledTimes(1);
  });
});

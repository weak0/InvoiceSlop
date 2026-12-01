import type { NipLookupResponse, NipLookupResult } from '../../../../shared/types';
import { formatNip } from '../../../kernel/format';

export interface NipLookupConfig {
  gusApiKey: string;
  useGusTestEnv: boolean;
}

export interface NipLookupGateways {
  lookupGus: (cleanNip: string, apiKey: string, isTestEnv: boolean) => Promise<NipLookupResult>;
  lookupMf: (cleanNip: string) => Promise<NipLookupResult>;
}

export async function lookupContractorByNip(
  nipInput: string,
  config: NipLookupConfig,
  gateways: NipLookupGateways
): Promise<NipLookupResponse> {
  const cleanNip = formatNip(nipInput);
  if (cleanNip.length !== 10) {
    return {
      ok: false,
      error: 'Numer NIP musi składać się z dokładnie 10 cyfr.',
    };
  }

  // 1. If user configured a custom GUS BIR1 API key, try GUS BIR1 first
  if (config.gusApiKey?.trim()) {
    try {
      const gusResult = await gateways.lookupGus(cleanNip, config.gusApiKey.trim(), false);
      return { ok: true, data: gusResult };
    } catch (gusErr: unknown) {
      console.warn(
        'GUS BIR1 lookup failed, falling back to MF White List:',
        gusErr instanceof Error ? gusErr.message : gusErr
      );
    }
  }

  // 2. Primary automatic lookup via MF White List API (no API key required)
  try {
    const mfResult = await gateways.lookupMf(cleanNip);
    return { ok: true, data: mfResult };
  } catch (mfErr: unknown) {
    const mfMessage = mfErr instanceof Error ? mfErr.message : String(mfErr);

    // 3. Fallback to GUS BIR1 test environment if enabled
    if (config.useGusTestEnv) {
      try {
        const gusTestResult = await gateways.lookupGus(
          cleanNip,
          'abcde12345abcde12345',
          true
        );
        return { ok: true, data: gusTestResult };
      } catch (gusTestErr: unknown) {
        const gusMessage = gusTestErr instanceof Error ? gusTestErr.message : String(gusTestErr);
        return {
          ok: false,
          error: `Nie udało się pobrać danych z MF (${mfMessage}) ani z GUS (${gusMessage}).`,
        };
      }
    }

    return {
      ok: false,
      error: mfMessage || 'Nie udało się pobrać danych dla podanego NIP.',
    };
  }
}

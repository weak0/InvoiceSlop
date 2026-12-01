import type { NipLookupResult } from '../../../../shared/types';
import { getTodayIso } from '../../../kernel/dates';
import { parsePolishAddress } from '../domain/addressParser';

export async function lookupMfWhiteList(
  cleanNip: string,
  fetchFn: typeof fetch = fetch,
  now: Date = new Date()
): Promise<NipLookupResult> {
  const today = getTodayIso(now);
  const url = `https://wl-api.mf.gov.pl/api/search/nip/${cleanNip}?date=${today}`;
  const response = await fetchFn(url, {
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    let errMsg = `Błąd API MF (${response.status})`;
    try {
      const errJson = (await response.json()) as { message?: string };
      if (errJson?.message) errMsg = errJson.message;
    } catch {}
    throw new Error(errMsg);
  }

  const data = (await response.json()) as {
    result?: {
      subject?: {
        name?: string;
        regon?: string;
        workingAddress?: string;
        residenceAddress?: string;
        accountNumbers?: string[];
        statusVat?: string;
      };
    };
  };

  const subject = data?.result?.subject;
  if (!subject) {
    throw new Error('Nie znaleziono firmy o podanym NIP w wykazie Ministerstwa Finansów.');
  }

  const rawAddress = subject.workingAddress || subject.residenceAddress || '';
  const parsedAddr = parsePolishAddress(rawAddress);
  const firstAccount =
    Array.isArray(subject.accountNumbers) && subject.accountNumbers.length > 0
      ? subject.accountNumbers[0]
      : '';

  return {
    source: 'Biała Lista MF / GUS',
    name: subject.name || '',
    nip: cleanNip,
    regon: subject.regon || '',
    address: parsedAddr.address,
    postalCode: parsedAddr.postalCode,
    city: parsedAddr.city,
    bankAccount: firstAccount,
    statusVat: subject.statusVat || '',
  };
}

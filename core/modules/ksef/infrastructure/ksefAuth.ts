import type * as crypto from 'crypto';
import type { KsefEnvironment } from '../../../../shared/types';
import { formatNip } from '../../../kernel/format';
import { encryptRsaOaepSha256, extractPublicKeyFromCert } from './ksefCrypto';

export const KSEF_BASE_URLS: Record<KsefEnvironment, string> = {
  test: 'https://api-test.ksef.mf.gov.pl/api/v2',
  demo: 'https://api-demo.ksef.mf.gov.pl/api/v2',
  prod: 'https://api.ksef.mf.gov.pl/api/v2',
};

export interface PublicKeyCertItem {
  certificate: string;
  usage: string[];
  validFrom?: string;
  validTo?: string;
  publicKeyId?: string;
  keyId?: string;
}

export interface KsefAuthContext {
  accessToken: string;
  baseUrl: string;
  symmetricCertItem: PublicKeyCertItem;
  symmetricPublicKey: crypto.KeyObject;
  logs: string[];
}

export async function fetchJsonOrThrow(
  url: string,
  options: RequestInit,
  stepName: string,
  fetchFn: typeof fetch = fetch
) {
  const res = await fetchFn(url, options);
  const text = await res.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = { rawText: text };
  }

  if (!res.ok) {
    const detail =
      json?.exception?.exceptionDetailList
        ?.map((d: any) => `${d.exceptionCode || ''}: ${d.exceptionDescription || ''}`)
        .join('; ') ||
      json?.detail ||
      json?.message ||
      json?.title ||
      json?.rawText ||
      `HTTP ${res.status}`;
    throw new Error(`[${stepName}] Błąd KSeF API (${res.status}): ${detail}`);
  }
  return json;
}

/**
 * Shared KSeF v2 authentication helper using a KSeF Token.
 */
export async function authenticateWithKsefTokenV2(
  params: {
    nip: string;
    ksefToken: string;
    environment: KsefEnvironment;
  },
  fetchFn: typeof fetch = fetch
): Promise<KsefAuthContext> {
  const logs: string[] = [];
  const baseUrl = KSEF_BASE_URLS[params.environment] || KSEF_BASE_URLS.test;
  const cleanNip = formatNip(params.nip);
  const cleanToken = (params.ksefToken || '').trim();

  if (cleanNip.length !== 10) {
    throw new Error('Twój NIP musi mieć dokładnie 10 cyfr.');
  }
  if (!cleanToken) {
    throw new Error(
      'Brak Tokena KSeF. Wpisz swój wygenerowany Token KSeF w zakładce „Moje dane (Ustawienia)”.'
    );
  }

  // 1. Fetch MF public key certificates
  logs.push(
    `1. Pobieranie certyfikatów kluczy publicznych MF (${baseUrl}/security/public-key-certificates)...`
  );
  const certsResponse = await fetchJsonOrThrow(
    `${baseUrl}/security/public-key-certificates`,
    {
      method: 'GET',
      headers: { Accept: 'application/json' },
    },
    'Pobieranie kluczy publicznych',
    fetchFn
  );

  const certList: PublicKeyCertItem[] = Array.isArray(certsResponse)
    ? certsResponse
    : certsResponse?.certificates || certsResponse?.items || [];

  const tokenCertItem =
    certList.find((c) => Array.isArray(c.usage) && c.usage.includes('KsefTokenEncryption')) ||
    certList[0];
  const symmetricCertItem =
    certList.find((c) => Array.isArray(c.usage) && c.usage.includes('SymmetricKeyEncryption')) ||
    tokenCertItem;

  if (!tokenCertItem?.certificate) {
    throw new Error(
      'Nie udało się odczytać certyfikatu klucza publicznego KSeF (KsefTokenEncryption).'
    );
  }

  const tokenPublicKey = extractPublicKeyFromCert(tokenCertItem.certificate);
  const symmetricPublicKey = extractPublicKeyFromCert(symmetricCertItem.certificate);

  // 2. Request Auth Challenge
  logs.push('2. Pobieranie wyzwania autoryzacyjnego (POST /auth/challenge)...');
  const challengeData = await fetchJsonOrThrow(
    `${baseUrl}/auth/challenge`,
    {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
    },
    'Auth Challenge',
    fetchFn
  );

  const challenge: string = challengeData.challenge;
  const rawTimestamp = challengeData.timestampMs ?? challengeData.timestamp;
  const timestampMs =
    typeof rawTimestamp === 'number'
      ? rawTimestamp
      : /^\d+$/.test(String(rawTimestamp))
      ? Number(rawTimestamp)
      : new Date(String(rawTimestamp)).getTime();

  if (!challenge || !Number.isFinite(timestampMs)) {
    throw new Error('Nieprawidłowa odpowiedź z /auth/challenge (brak challenge lub timestamp).');
  }

  // 3. Encrypt "ksefToken|timestampMs" with RSA-OAEP (SHA-256)
  logs.push(
    '3. Szyfrowanie Tokena KSeF algorytmem RSA-OAEP (SHA-256) i uwierzytelnianie (POST /auth/ksef-token)...'
  );
  const tokenPlaintext = Buffer.from(`${cleanToken}|${timestampMs}`, 'utf-8');
  const encryptedToken = encryptRsaOaepSha256(tokenPlaintext, tokenPublicKey);

  const authTokenPayload: Record<string, unknown> = {
    challenge,
    contextIdentifier: {
      type: 'Nip',
      value: cleanNip,
    },
    encryptedToken,
  };

  if (tokenCertItem.publicKeyId || tokenCertItem.keyId) {
    authTokenPayload.publicKeyId = tokenCertItem.publicKeyId || tokenCertItem.keyId;
  }

  const authInitRes = await fetchJsonOrThrow(
    `${baseUrl}/auth/ksef-token`,
    {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(authTokenPayload),
    },
    'Uwierzytelnianie Tokenem KSeF',
    fetchFn
  );

  const authRefNumber: string = authInitRes.referenceNumber;
  const authenticationToken: string =
    authInitRes.authenticationToken?.token || authInitRes.authenticationToken;

  if (!authenticationToken) {
    throw new Error('Nie otrzymano authenticationToken z endpointu /auth/ksef-token.');
  }

  // 4. Poll Auth Status until ready (status code 200)
  logs.push(`4. Weryfikacja statusu uwierzytelnienia (GET /auth/${authRefNumber})...`);
  for (let attempt = 0; attempt < 8; attempt++) {
    const authStatusRes = await fetchJsonOrThrow(
      `${baseUrl}/auth/${encodeURIComponent(authRefNumber)}`,
      {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${authenticationToken}`,
        },
      },
      'Status uwierzytelnienia',
      fetchFn
    );

    const statusCode = authStatusRes?.status?.code ?? authStatusRes?.processingCode;
    if (statusCode === 200) {
      break;
    }
    if (statusCode && statusCode >= 400) {
      throw new Error(
        `Uwierzytelnianie odrzucone przez KSeF (${statusCode}): ${
          authStatusRes?.status?.description || 'Błąd autoryzacji'
        }`
      );
    }
    await new Promise((r) => setTimeout(r, 800));
  }

  // 5. Redeem authenticationToken for JWT accessToken
  logs.push('5. Pobranie właściwego tokena sesyjnego JWT (POST /auth/token/redeem)...');
  const redeemRes = await fetchJsonOrThrow(
    `${baseUrl}/auth/token/redeem`,
    {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${authenticationToken}`,
      },
    },
    'Pobranie accessToken (Redeem)',
    fetchFn
  );

  const accessToken: string =
    redeemRes.accessToken?.token || redeemRes.accessToken || authenticationToken;

  return {
    accessToken,
    baseUrl,
    symmetricCertItem,
    symmetricPublicKey,
    logs,
  };
}

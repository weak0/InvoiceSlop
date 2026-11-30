import * as crypto from 'crypto';

export type KsefEnv = 'test' | 'demo' | 'prod';

const KSEF_BASE_URLS: Record<KsefEnv, string> = {
  test: 'https://api-test.ksef.mf.gov.pl/api/v2',
  demo: 'https://api-demo.ksef.mf.gov.pl/api/v2',
  prod: 'https://api.ksef.mf.gov.pl/api/v2',
};

interface PublicKeyCertItem {
  certificate: string; // Base64 DER X.509 certificate
  usage: string[];     // e.g. ["KsefTokenEncryption"], ["SymmetricKeyEncryption"]
  validFrom?: string;
  validTo?: string;
  publicKeyId?: string;
  keyId?: string;
}

function derBase64ToPemCert(base64Der: string): string {
  const clean = base64Der.replace(/\s+/g, '');
  const lines = clean.match(/.{1,64}/g) || [clean];
  return `-----BEGIN CERTIFICATE-----\n${lines.join('\n')}\n-----END CERTIFICATE-----`;
}

function extractPublicKeyFromCert(base64DerOrPem: string): crypto.KeyObject {
  const pem = base64DerOrPem.includes('BEGIN CERTIFICATE')
    ? base64DerOrPem
    : derBase64ToPemCert(base64DerOrPem);
  const x509 = new crypto.X509Certificate(pem);
  return x509.publicKey;
}

function encryptRsaOaepSha256(data: Buffer, publicKey: crypto.KeyObject): string {
  const encrypted = crypto.publicEncrypt(
    {
      key: publicKey,
      padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
      oaepHash: 'sha256',
    },
    data
  );
  return encrypted.toString('base64');
}

function sha256Base64(data: Buffer): string {
  return crypto.createHash('sha256').update(data).digest('base64');
}

async function fetchJsonOrThrow(url: string, options: RequestInit, stepName: string) {
  const res = await fetch(url, options);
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
 * Returns { accessToken, baseUrl, symmetricCertItem, symmetricPublicKey, logs }.
 */
export async function authenticateWithKsefTokenV2(params: {
  nip: string;
  ksefToken: string;
  environment: KsefEnv;
}) {
  const logs: string[] = [];
  const baseUrl = KSEF_BASE_URLS[params.environment] || KSEF_BASE_URLS.test;
  const cleanNip = (params.nip || '').replace(/[^0-9]/g, '');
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
  logs.push(`1. Pobieranie certyfikatów kluczy publicznych MF (${baseUrl}/security/public-key-certificates)...`);
  const certsResponse = await fetchJsonOrThrow(
    `${baseUrl}/security/public-key-certificates`,
    {
      method: 'GET',
      headers: { Accept: 'application/json' },
    },
    'Pobieranie kluczy publicznych'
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
    throw new Error('Nie udało się odczytać certyfikatu klucza publicznego KSeF (KsefTokenEncryption).');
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
    'Auth Challenge'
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
  logs.push('3. Szyfrowanie Tokena KSeF algorytmem RSA-OAEP (SHA-256) i uwierzytelnianie (POST /auth/ksef-token)...');
  const tokenPlaintext = Buffer.from(`${cleanToken}|${timestampMs}`, 'utf-8');
  const encryptedToken = encryptRsaOaepSha256(tokenPlaintext, tokenPublicKey);

  const authTokenPayload: Record<string, any> = {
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
    'Uwierzytelnianie Tokenem KSeF'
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
      'Status uwierzytelnienia'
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
    'Pobranie accessToken (Redeem)'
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

/**
 * Sends a structured FA(3) XML invoice via an interactive online session.
 */
export async function sendInvoiceToKsefV2(params: {
  xml: string;
  nip: string;
  ksefToken: string;
  environment: KsefEnv;
}) {
  const auth = await authenticateWithKsefTokenV2({
    nip: params.nip,
    ksefToken: params.ksefToken,
    environment: params.environment,
  });

  const { accessToken, baseUrl, symmetricCertItem, symmetricPublicKey, logs } = auth;

  // STEP 6: Open Online Interactive Session (AES-256-CBC key encrypted with RSA-OAEP)
  logs.push('6. Otwieranie sesji interaktywnej dla schematu FA (3) (POST /sessions/online)...');
  const aesKey = crypto.randomBytes(32); // 256-bit key
  const aesIv = crypto.randomBytes(16);  // 128-bit IV
  const encryptedSymmetricKey = encryptRsaOaepSha256(aesKey, symmetricPublicKey);

  const openSessionPayload: Record<string, any> = {
    formCode: {
      systemCode: 'FA (3)',
      schemaVersion: '1-0E',
      value: 'FA',
    },
    encryption: {
      encryptedSymmetricKey,
      initializationVector: aesIv.toString('base64'),
    },
  };

  if (symmetricCertItem.publicKeyId || symmetricCertItem.keyId) {
    openSessionPayload.encryption.publicKeyId =
      symmetricCertItem.publicKeyId || symmetricCertItem.keyId;
  }

  const sessionRes = await fetchJsonOrThrow(
    `${baseUrl}/sessions/online`,
    {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(openSessionPayload),
    },
    'Otwarcie sesji interaktywnej'
  );

  const sessionReferenceNumber: string = sessionRes.referenceNumber;
  if (!sessionReferenceNumber) {
    throw new Error('Nie otrzymano numeru referencyjnego sesji z /sessions/online.');
  }

  // STEP 7: Encrypt FA(3) XML with AES-256-CBC and send invoice
  logs.push(
    `7. Szyfrowanie faktury FA(3) XML (AES-256-CBC) i wysyłka (POST /sessions/online/${sessionReferenceNumber}/invoices)...`
  );
  const plainXmlBuffer = Buffer.from(params.xml, 'utf-8');
  const cipher = crypto.createCipheriv('aes-256-cbc', aesKey, aesIv);
  const encryptedXmlBuffer = Buffer.concat([cipher.update(plainXmlBuffer), cipher.final()]);

  const sendInvoicePayload = {
    invoiceHash: sha256Base64(plainXmlBuffer),
    invoiceSize: plainXmlBuffer.byteLength,
    encryptedInvoiceHash: sha256Base64(encryptedXmlBuffer),
    encryptedInvoiceSize: encryptedXmlBuffer.byteLength,
    encryptedInvoiceContent: encryptedXmlBuffer.toString('base64'),
    offlineMode: false,
  };

  const invoiceSendRes = await fetchJsonOrThrow(
    `${baseUrl}/sessions/online/${encodeURIComponent(sessionReferenceNumber)}/invoices`,
    {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(sendInvoicePayload),
    },
    'Wysyłka faktury do KSeF'
  );

  const invoiceReferenceNumber: string = invoiceSendRes.referenceNumber;

  // STEP 8: Check invoice status to retrieve assigned KSeF Number
  let ksefNumber = '';
  let statusDescription = 'Faktura przyjęta do przetwarzania w KSeF';

  if (invoiceReferenceNumber) {
    logs.push(`8. Sprawdzanie nadanego numeru KSeF dla faktury (${invoiceReferenceNumber})...`);
    for (let i = 0; i < 5; i++) {
      await new Promise((r) => setTimeout(r, 900));
      try {
        const invStatus = await fetchJsonOrThrow(
          `${baseUrl}/sessions/${encodeURIComponent(sessionReferenceNumber)}/invoices/${encodeURIComponent(
            invoiceReferenceNumber
          )}`,
          {
            method: 'GET',
            headers: {
              Accept: 'application/json',
              Authorization: `Bearer ${accessToken}`,
            },
          },
          'Status faktury w KSeF'
        );
        if (invStatus?.ksefNumber) {
          ksefNumber = invStatus.ksefNumber;
          statusDescription = invStatus?.status?.description || 'Nadano numer KSeF';
          break;
        }
        if (invStatus?.status?.description) {
          statusDescription = invStatus.status.description;
        }
      } catch {
        // Ignore transient status polling error
      }
    }
  }

  // Close online session gracefully
  try {
    await fetch(
      `${baseUrl}/sessions/online/${encodeURIComponent(sessionReferenceNumber)}/close`,
      {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );
    logs.push('9. Sesja interaktywna KSeF została zamknięta.');
  } catch {}

  return {
    sessionReferenceNumber,
    invoiceReferenceNumber,
    ksefNumber,
    statusDescription,
    logs,
  };
}

/**
 * Fetches cost/purchase invoices (where user is Subject2 / Buyer) from KSeF API v2.
 * Uses POST /api/v2/invoices/query/metadata.
 */
export async function queryKsefCostInvoicesV2(params: {
  nip: string;
  ksefToken: string;
  environment: KsefEnv;
  dateFrom: string; // YYYY-MM-DD
  dateTo: string;   // YYYY-MM-DD
  subjectType?: 'Subject2' | 'Subject1';
}) {
  const auth = await authenticateWithKsefTokenV2({
    nip: params.nip,
    ksefToken: params.ksefToken,
    environment: params.environment,
  });

  const { accessToken, baseUrl, logs } = auth;
  const subjectType = params.subjectType || 'Subject2';

  const fromIso = `${params.dateFrom}T00:00:00.000Z`;
  const toIso = `${params.dateTo}T23:59:59.999Z`;

  logs.push(
    `6. Pobieranie listy faktur (${subjectType === 'Subject2' ? 'Koszty / Zakupy' : 'Sprzedaż'}) za okres ${params.dateFrom} – ${params.dateTo} (POST /invoices/query/metadata)...`
  );

  // KSeF v2 accepts filters directly or wrapped in filters/queryCriteria depending on minor revision;
  // try standard v2 body with pageOffset/pageSize query params
  const queryUrl = `${baseUrl}/invoices/query/metadata?pageOffset=0&pageSize=100`;
  const requestBody = {
    subjectType,
    dateRange: {
      dateType: 'PermanentStorage',
      type: 'PermanentStorage',
      from: fromIso,
      to: toIso,
    },
  };

  let queryRes: any;
  try {
    queryRes = await fetchJsonOrThrow(
      queryUrl,
      {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
          'X-Error-Format': 'problem-details',
        },
        body: JSON.stringify(requestBody),
      },
      'Pobieranie metadanych faktur'
    );
  } catch (firstErr: any) {
    // Fallback wrapper format `{ filters: ... }` if endpoint expects wrapped filters
    queryRes = await fetchJsonOrThrow(
      queryUrl,
      {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          filters: requestBody,
          queryCriteria: requestBody,
          pageOffset: 0,
          pageSize: 100,
        }),
      },
      'Pobieranie metadanych faktur'
    );
  }

  const rawList: any[] = Array.isArray(queryRes?.invoices)
    ? queryRes.invoices
    : Array.isArray(queryRes?.invoiceMetadataList)
    ? queryRes.invoiceMetadataList
    : Array.isArray(queryRes?.items)
    ? queryRes.items
    : [];

  const invoices = rawList.map((item: any) => ({
    ksefNumber: item.ksefNumber || item.ksefReferenceNumber || '',
    invoiceNumber:
      item.invoiceNumber ||
      item.invoiceReferenceNumber ||
      item.sellerInvoiceNumber ||
      '—',
    issueDate: (item.issueDate || item.invoicingDate || '').slice(0, 10),
    permanentStorageDate:
      item.permanentStorageDate || item.acquisitionTimestamp || item.invoicingDate || '',
    sellerNip:
      item.seller?.nip ||
      item.subjectBy?.identifier?.value ||
      item.subject1?.nip ||
      '',
    sellerName:
      item.seller?.name ||
      item.subjectBy?.name ||
      item.subject1?.name ||
      'Nieznany sprzedawca',
    buyerNip:
      item.buyer?.nip ||
      item.subjectTo?.identifier?.value ||
      item.subject2?.nip ||
      params.nip,
    buyerName:
      item.buyer?.name ||
      item.subjectTo?.name ||
      item.subject2?.name ||
      '',
    netAmount: Number(item.netAmount ?? item.netValue ?? 0),
    vatAmount: Number(item.vatAmount ?? item.vatValue ?? 0),
    grossAmount: Number(item.grossAmount ?? item.grossValue ?? 0),
    currency: item.currency || 'PLN',
  }));

  logs.push(`7. Pobrano ${invoices.length} faktur z KSeF.`);

  return {
    invoices,
    isTruncated: Boolean(queryRes?.isTruncated),
    logs,
  };
}

/**
 * Downloads the full FA(3) XML of a specific invoice by its KSeF number.
 * Uses GET /api/v2/invoices/ksef/{ksefNumber}.
 */
export async function downloadKsefInvoiceXmlV2(params: {
  nip: string;
  ksefToken: string;
  environment: KsefEnv;
  ksefNumber: string;
}): Promise<string> {
  const auth = await authenticateWithKsefTokenV2({
    nip: params.nip,
    ksefToken: params.ksefToken,
    environment: params.environment,
  });

  const { accessToken, baseUrl } = auth;
  const url = `${baseUrl}/invoices/ksef/${encodeURIComponent(params.ksefNumber)}`;

  const res = await fetch(url, {
    method: 'GET',
    headers: {
      Accept: 'application/xml, text/xml, application/json',
      Authorization: `Bearer ${accessToken}`,
    },
  });

  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Nie udało się pobrać XML faktury ${params.ksefNumber} (HTTP ${res.status}): ${text}`);
  }
  return text;
}

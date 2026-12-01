import * as crypto from 'crypto';
import type { KsefCostInvoiceItem, KsefEnvironment } from '../../../../shared/types';
import { authenticateWithKsefTokenV2, fetchJsonOrThrow } from './ksefAuth';
import {
  encryptAes256Cbc,
  encryptRsaOaepSha256,
  sha256Base64,
} from './ksefCrypto';

/**
 * Sends a structured FA(3) XML invoice via an interactive online session.
 */
export async function sendInvoiceToKsefV2(params: {
  xml: string;
  nip: string;
  ksefToken: string;
  environment: KsefEnvironment;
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
  const aesIv = crypto.randomBytes(16); // 128-bit IV
  const encryptedSymmetricKey = encryptRsaOaepSha256(aesKey, symmetricPublicKey);

  const openSessionPayload: {
    formCode: { systemCode: string; schemaVersion: string; value: string };
    encryption: {
      encryptedSymmetricKey: string;
      initializationVector: string;
      publicKeyId?: string;
    };
  } = {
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
  const encryptedXmlBuffer = encryptAes256Cbc(plainXmlBuffer, aesKey, aesIv);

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
  environment: KsefEnvironment;
  dateFrom: string; // YYYY-MM-DD
  dateTo: string; // YYYY-MM-DD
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
  } catch {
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

  const invoices: KsefCostInvoiceItem[] = rawList.map((item: any) => ({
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
  environment: KsefEnvironment;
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
    throw new Error(
      `Nie udało się pobrać XML faktury ${params.ksefNumber} (HTTP ${res.status}): ${text}`
    );
  }
  return text;
}

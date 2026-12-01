import type { NipLookupResult } from '../../../../shared/types';

export function extractXmlTag(xml: string, tag: string): string {
  const regex = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const match = xml.match(regex);
  if (!match) return '';
  return match[1]
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

export function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#xD;/g, '')
    .replace(/&amp;/g, '&');
}

export async function lookupGusBir1(
  cleanNip: string,
  apiKey: string,
  isTestEnv: boolean,
  fetchFn: typeof fetch = fetch
): Promise<NipLookupResult> {
  const endpoint = isTestEnv
    ? 'https://wyszukiwarkaregontest.stat.gov.pl/wsBIR/UslugaBIRzewnPubl.svc'
    : 'https://wyszukiwarkaregon.stat.gov.pl/wsBIR/UslugaBIRzewnPubl.svc';

  const keyToUse = apiKey.trim() || 'abcde12345abcde12345';

  // 1. Zaloguj
  const loginSoap = `<soap:Envelope xmlns:soap="http://www.w3.org/2003/05/soap-envelope" xmlns:ns="http://CIS/BIR/PUBL/2014/07">
    <soap:Header xmlns:wsa="http://www.w3.org/2005/08/addressing">
      <wsa:To>${endpoint}</wsa:To>
      <wsa:Action>http://CIS/BIR/PUBL/2014/07/IUslugaBIRzewnPubl/Zaloguj</wsa:Action>
    </soap:Header>
    <soap:Body>
      <ns:Zaloguj>
        <ns:pKluczUzytkownika>${keyToUse}</ns:pKluczUzytkownika>
      </ns:Zaloguj>
    </soap:Body>
  </soap:Envelope>`;

  const loginRes = await fetchFn(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/soap+xml; charset=utf-8' },
    body: loginSoap,
  });

  const loginText = await loginRes.text();
  const sid = extractXmlTag(loginText, 'ZalogujResult');
  if (!sid) {
    throw new Error('Nie udało się zalogować do GUS BIR1 (sprawdź klucz API).');
  }

  try {
    // 2. DaneSzukajPodmioty
    const searchSoap = `<soap:Envelope xmlns:soap="http://www.w3.org/2003/05/soap-envelope" xmlns:ns="http://CIS/BIR/PUBL/2014/07" xmlns:dat="http://CIS/BIR/PUBL/2014/07/DataContract">
      <soap:Header xmlns:wsa="http://www.w3.org/2005/08/addressing">
        <wsa:To>${endpoint}</wsa:To>
        <wsa:Action>http://CIS/BIR/PUBL/2014/07/IUslugaBIRzewnPubl/DaneSzukajPodmioty</wsa:Action>
      </soap:Header>
      <soap:Body>
        <ns:DaneSzukajPodmioty>
          <ns:pParametryWyszukiwania>
            <dat:Nip>${cleanNip}</dat:Nip>
          </ns:pParametryWyszukiwania>
        </ns:DaneSzukajPodmioty>
      </soap:Body>
    </soap:Envelope>`;

    const searchRes = await fetchFn(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/soap+xml; charset=utf-8',
        sid,
      },
      body: searchSoap,
    });

    const searchText = await searchRes.text();
    const rawResult = extractXmlTag(searchText, 'DaneSzukajPodmiotyResult');
    const decodedXml = decodeHtmlEntities(rawResult);

    const nazwa = extractXmlTag(decodedXml, 'Nazwa');
    if (!nazwa) {
      throw new Error('Nie znaleziono podmiotu w bazie GUS.');
    }

    const ulica = extractXmlTag(decodedXml, 'Ulica');
    const nrNieruchomosci = extractXmlTag(decodedXml, 'NrNieruchomosci');
    const nrLokalu = extractXmlTag(decodedXml, 'NrLokalu');
    const kodPocztowy = extractXmlTag(decodedXml, 'KodPocztowy');
    const miejscowosc = extractXmlTag(decodedXml, 'Miejscowosc');
    const regon = extractXmlTag(decodedXml, 'Regon');

    const buildingPart = nrLokalu ? `${nrNieruchomosci}/${nrLokalu}` : nrNieruchomosci;
    const streetLine = ulica
      ? `${ulica} ${buildingPart}`.trim()
      : `${miejscowosc} ${buildingPart}`.trim();

    return {
      source: isTestEnv ? 'GUS BIR1 (Środowisko testowe)' : 'GUS BIR1',
      name: nazwa,
      nip: cleanNip,
      regon,
      address: streetLine,
      postalCode: kodPocztowy,
      city: miejscowosc,
      bankAccount: '',
    };
  } finally {
    // 3. Wyloguj
    const logoutSoap = `<soap:Envelope xmlns:soap="http://www.w3.org/2003/05/soap-envelope" xmlns:ns="http://CIS/BIR/PUBL/2014/07">
      <soap:Header xmlns:wsa="http://www.w3.org/2005/08/addressing">
        <wsa:To>${endpoint}</wsa:To>
        <wsa:Action>http://CIS/BIR/PUBL/2014/07/IUslugaBIRzewnPubl/Wyloguj</wsa:Action>
      </soap:Header>
      <soap:Body>
        <ns:Wyloguj>
          <ns:pIdentyfikatorSesji>${sid}</ns:pIdentyfikatorSesji>
        </ns:Wyloguj>
      </soap:Body>
    </soap:Envelope>`;
    fetchFn(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/soap+xml; charset=utf-8', sid },
      body: logoutSoap,
    }).catch(() => {});
  }
}

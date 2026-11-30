import { app, BrowserWindow, ipcMain, dialog, shell } from 'electron';
import * as path from 'path';
import * as fs from 'fs';
import {
  sendInvoiceToKsefV2,
  queryKsefCostInvoicesV2,
  downloadKsefInvoiceXmlV2,
  KsefEnv,
} from './ksefClient';

let mainWindow: BrowserWindow | null = null;

interface AppDataStore {
  sellerSettings: {
    name: string;
    nip: string;
    address: string;
    postalCode: string;
    city: string;
    bankAccount: string;
    bankName: string;
    defaultPlace: string;
    defaultHourlyRate: number;
    gusApiKey: string;
    useGusTestEnv: boolean;
    ksefEnvironment: KsefEnv;
    ksefToken: string;
  };
  savedInvoices: any[];
  savedBuyers: any[];
  receivedCostInvoices: any[];
}

const DEFAULT_STORE: AppDataStore = {
  sellerSettings: {
    name: '',
    nip: '',
    address: '',
    postalCode: '',
    city: '',
    bankAccount: '',
    bankName: '',
    defaultPlace: 'Katowice',
    defaultHourlyRate: 150,
    gusApiKey: '',
    useGusTestEnv: false,
    ksefEnvironment: 'test',
    ksefToken: '',
  },
  savedInvoices: [],
  savedBuyers: [],
  receivedCostInvoices: [],
};

// Support running multiple isolated instances via --profile=<name> (e.g. --profile=nabywca)
const profileArg = process.argv.find((arg) => arg.startsWith('--profile='));
const activeProfile = profileArg ? profileArg.split('=')[1]?.trim() : '';

if (activeProfile) {
  const customUserData = path.join(app.getPath('appData'), `invoiceslop-${activeProfile}`);
  app.setPath('userData', customUserData);
}

function getStorePath(): string {
  const userDataPath = app.getPath('userData');
  return path.join(userDataPath, 'invoiceslop-data.json');
}

function readStore(): AppDataStore {
  try {
    const filePath = getStorePath();
    if (!fs.existsSync(filePath)) {
      return DEFAULT_STORE;
    }
    const raw = fs.readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(raw);
    return {
      sellerSettings: { ...DEFAULT_STORE.sellerSettings, ...(parsed.sellerSettings || {}) },
      savedInvoices: Array.isArray(parsed.savedInvoices) ? parsed.savedInvoices : [],
      savedBuyers: Array.isArray(parsed.savedBuyers) ? parsed.savedBuyers : [],
      receivedCostInvoices: Array.isArray(parsed.receivedCostInvoices)
        ? parsed.receivedCostInvoices
        : [],
    };
  } catch (err) {
    console.error('Failed to read store:', err);
    return DEFAULT_STORE;
  }
}

function writeStore(data: Partial<AppDataStore>): AppDataStore {
  const current = readStore();
  const updated: AppDataStore = {
    sellerSettings: data.sellerSettings ? { ...current.sellerSettings, ...data.sellerSettings } : current.sellerSettings,
    savedInvoices: data.savedInvoices !== undefined ? data.savedInvoices : current.savedInvoices,
    savedBuyers: data.savedBuyers !== undefined ? data.savedBuyers : current.savedBuyers,
    receivedCostInvoices:
      data.receivedCostInvoices !== undefined
        ? data.receivedCostInvoices
        : current.receivedCostInvoices,
  };
  const filePath = getStorePath();
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(updated, null, 2), 'utf-8');
  return updated;
}

// Helper to extract XML tag value from SOAP/GUS response
function extractXmlTag(xml: string, tag: string): string {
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

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#xD;/g, '')
    .replace(/&amp;/g, '&');
}

async function lookupGusBir1(cleanNip: string, apiKey: string, isTestEnv: boolean) {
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

  const loginRes = await fetch(endpoint, {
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

    const searchRes = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/soap+xml; charset=utf-8',
        'sid': sid,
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
    const streetLine = ulica ? `${ulica} ${buildingPart}`.trim() : `${miejscowosc} ${buildingPart}`.trim();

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
    fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/soap+xml; charset=utf-8', sid },
      body: logoutSoap,
    }).catch(() => {});
  }
}

function parsePolishAddress(rawAddress: string): { address: string; postalCode: string; city: string } {
  const cleaned = rawAddress.replace(/\r?\n/g, ', ').trim();
  // Match pattern like "UL. MARSZAŁKOWSKA 10/5, 00-001 WARSZAWA" or "00-001 Warszawa, ul. Prosta 1"
  const zipMatch = cleaned.match(/(\d{2}-\d{3})\s+([^,]+)/);
  if (zipMatch) {
    const postalCode = zipMatch[1].trim();
    const city = zipMatch[2].trim();
    const streetPart = cleaned
      .replace(zipMatch[0], '')
      .replace(/^[\s,]+|[\s,]+$/g, '')
      .trim();
    return {
      address: streetPart || cleaned,
      postalCode,
      city,
    };
  }
  return {
    address: cleaned,
    postalCode: '',
    city: '',
  };
}

async function lookupMfWhiteList(cleanNip: string) {
  const today = new Date().toISOString().slice(0, 10);
  const url = `https://wl-api.mf.gov.pl/api/search/nip/${cleanNip}?date=${today}`;
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    let errMsg = `Błąd API MF (${response.status})`;
    try {
      const errJson = await response.json();
      if (errJson?.message) errMsg = errJson.message;
    } catch {}
    throw new Error(errMsg);
  }

  const data = await response.json();
  const subject = data?.result?.subject;
  if (!subject) {
    throw new Error('Nie znaleziono firmy o podanym NIP w wykazie Ministerstwa Finansów.');
  }

  const rawAddress = subject.workingAddress || subject.residenceAddress || '';
  const parsedAddr = parsePolishAddress(rawAddress);
  const firstAccount = Array.isArray(subject.accountNumbers) && subject.accountNumbers.length > 0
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

function createWindow() {
  const windowTitle = activeProfile
    ? `InvoiceSlop [${activeProfile.toUpperCase()}] – Wystawianie Faktur VAT`
    : 'InvoiceSlop – Wystawianie Faktur VAT';

  mainWindow = new BrowserWindow({
    width: 1400,
    height: 920,
    minWidth: 1024,
    minHeight: 700,
    title: windowTitle,
    backgroundColor: '#f1f5f9',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.on('page-title-updated', (e) => {
    if (activeProfile) {
      e.preventDefault();
      mainWindow?.setTitle(windowTitle);
    }
  });

  mainWindow.setMenuBarVisibility(false);

  const isDev = !app.isPackaged && process.env.NODE_ENV !== 'production';
  if (isDev && process.argv.includes('--dev-server') || process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL || 'http://localhost:5173');
  } else {
    // Check if localhost:5173 is requested or dist/index.html exists
    const distIndex = path.join(__dirname, '../dist/index.html');
    if (fs.existsSync(distIndex)) {
      mainWindow.loadFile(distIndex);
    } else {
      mainWindow.loadURL('http://localhost:5173');
    }
  }
}

app.whenReady().then(() => {
  // IPC: Load persisted store
  ipcMain.handle('store:load', async () => {
    return readStore();
  });

  // IPC: Save persisted store
  ipcMain.handle('store:save', async (_event, partialData: Partial<AppDataStore>) => {
    return writeStore(partialData);
  });

  // IPC: Lookup company by NIP
  ipcMain.handle('nip:lookup', async (_event, nipInput: string) => {
    const cleanNip = (nipInput || '').replace(/[^0-9]/g, '');
    if (cleanNip.length !== 10) {
      return {
        ok: false,
        error: 'Numer NIP musi składać się z dokładnie 10 cyfr.',
      };
    }

    const store = readStore();
    const { gusApiKey, useGusTestEnv } = store.sellerSettings;

    // 1. If user configured a custom GUS BIR1 API key (or explicitly enabled GUS test env), try GUS BIR1 first
    if (gusApiKey?.trim()) {
      try {
        const gusResult = await lookupGusBir1(cleanNip, gusApiKey.trim(), false);
        return { ok: true, data: gusResult };
      } catch (gusErr: any) {
        console.warn('GUS BIR1 lookup failed, falling back to MF White List:', gusErr?.message);
      }
    }

    // 2. Primary automatic lookup via MF White List API (no API key required)
    try {
      const mfResult = await lookupMfWhiteList(cleanNip);
      return { ok: true, data: mfResult };
    } catch (mfErr: any) {
      // 3. Fallback to GUS BIR1 test environment if enabled or if MF failed
      if (useGusTestEnv) {
        try {
          const gusTestResult = await lookupGusBir1(cleanNip, 'abcde12345abcde12345', true);
          return { ok: true, data: gusTestResult };
        } catch (gusTestErr: any) {
          return {
            ok: false,
            error: `Nie udało się pobrać danych z MF (${mfErr?.message}) ani z GUS (${gusTestErr?.message}).`,
          };
        }
      }

      return {
        ok: false,
        error: mfErr?.message || 'Nie udało się pobrać danych dla podanego NIP.',
      };
    }
  });

  // IPC: Export Invoice to PDF
  ipcMain.handle('pdf:export', async (_event, payload: { html: string; defaultFileName: string }) => {
    if (!mainWindow) {
      return { ok: false, error: 'Brak aktywnego okna aplikacji.' };
    }

    const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
      title: 'Zapisz fakturę jako PDF',
      defaultPath: payload.defaultFileName || 'Faktura.pdf',
      filters: [{ name: 'Dokument PDF', extensions: ['pdf'] }],
    });

    if (canceled || !filePath) {
      return { ok: false, canceled: true };
    }

    const printWindow = new BrowserWindow({
      show: false,
      width: 794,
      height: 1123,
      webPreferences: {
        contextIsolation: true,
      },
    });

    try {
      const dataUrl = 'data:text/html;charset=utf-8,' + encodeURIComponent(payload.html);
      await printWindow.loadURL(dataUrl);
      // Wait briefly for fonts/layout to settle
      await new Promise((r) => setTimeout(r, 250));

      const pdfBuffer = await printWindow.webContents.printToPDF({
        printBackground: true,
        pageSize: 'A4',
        margins: {
          top: 0.4,
          bottom: 0.4,
          left: 0.4,
          right: 0.4,
        },
      });

      fs.writeFileSync(filePath, pdfBuffer);
      shell.showItemInFolder(filePath);
      return { ok: true, filePath };
    } catch (err: any) {
      console.error('PDF generation failed:', err);
      return {
        ok: false,
        error: err?.message || 'Wystąpił błąd podczas generowania pliku PDF.',
      };
    } finally {
      printWindow.destroy();
    }
  });

  // IPC: Export KSeF FA(3) XML to disk
  ipcMain.handle('ksef:export-xml', async (_event, payload: { xml: string; defaultFileName: string }) => {
    if (!mainWindow) {
      return { ok: false, error: 'Brak aktywnego okna aplikacji.' };
    }

    const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
      title: 'Zapisz e-Fakturę KSeF FA(3) jako XML',
      defaultPath: payload.defaultFileName || 'Faktura_KSeF_FA3.xml',
      filters: [{ name: 'Faktura ustrukturyzowana KSeF XML', extensions: ['xml'] }],
    });

    if (canceled || !filePath) {
      return { ok: false, canceled: true };
    }

    try {
      fs.writeFileSync(filePath, payload.xml, 'utf-8');
      shell.showItemInFolder(filePath);
      return { ok: true, filePath };
    } catch (err: any) {
      return {
        ok: false,
        error: err?.message || 'Błąd podczas zapisu pliku XML.',
      };
    }
  });

  // IPC: Authenticate & Send Invoice to KSeF v2 API
  ipcMain.handle(
    'ksef:send',
    async (
      _event,
      payload: {
        xml: string;
        nip: string;
        ksefToken: string;
        environment: KsefEnv;
      }
    ) => {
      try {
        const result = await sendInvoiceToKsefV2(payload);
        return {
          ok: true,
          ...result,
        };
      } catch (err: any) {
        console.error('KSeF v2 error:', err);
        return {
          ok: false,
          error: err?.message || 'Nie udało się wysłać faktury do KSeF.',
        };
      }
    }
  );

  // IPC: Query Cost / Purchase Invoices (Subject2) from KSeF v2
  ipcMain.handle(
    'ksef:fetch-costs',
    async (
      _event,
      payload: {
        nip: string;
        ksefToken: string;
        environment: KsefEnv;
        dateFrom: string;
        dateTo: string;
        subjectType?: 'Subject2' | 'Subject1';
      }
    ) => {
      try {
        const result = await queryKsefCostInvoicesV2(payload);
        return {
          ok: true,
          ...result,
        };
      } catch (err: any) {
        console.error('KSeF v2 fetch costs error:', err);
        return {
          ok: false,
          error: err?.message || 'Nie udało się pobrać faktur kosztowych z KSeF.',
        };
      }
    }
  );

  // IPC: Download single invoice XML from KSeF v2 by ksefNumber
  ipcMain.handle(
    'ksef:download-xml',
    async (
      _event,
      payload: {
        nip: string;
        ksefToken: string;
        environment: KsefEnv;
        ksefNumber: string;
      }
    ) => {
      try {
        const xml = await downloadKsefInvoiceXmlV2(payload);
        return {
          ok: true,
          xml,
        };
      } catch (err: any) {
        console.error('KSeF v2 download XML error:', err);
        return {
          ok: false,
          error: err?.message || 'Nie udało się pobrać pliku XML faktury z KSeF.',
        };
      }
    }
  );

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

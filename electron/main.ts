import { app, BrowserWindow } from 'electron';
import * as fs from 'fs';
import * as path from 'path';
import { JsonAppStoreRepository } from '../core/modules/storage/infrastructure/jsonAppStoreRepository';
import { registerIpcHandlers } from './ipc';

let mainWindow: BrowserWindow | null = null;

// Support running multiple isolated instances via --profile=<name> (e.g. --profile=nabywca)
const profileArg = process.argv.find((arg) => arg.startsWith('--profile='));
const activeProfile = profileArg ? profileArg.split('=')[1]?.trim() : '';

if (activeProfile) {
  const customUserData = path.join(app.getPath('appData'), `invoiceslop-${activeProfile}`);
  app.setPath('userData', customUserData);
}

const storeRepo = new JsonAppStoreRepository(() =>
  path.join(app.getPath('userData'), 'invoiceslop-data.json')
);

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
  if ((isDev && process.argv.includes('--dev-server')) || process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL || 'http://localhost:5173');
  } else {
    const distIndex = path.join(__dirname, '../dist/index.html');
    if (fs.existsSync(distIndex)) {
      mainWindow.loadFile(distIndex);
    } else {
      mainWindow.loadURL('http://localhost:5173');
    }
  }
}

app.whenReady().then(() => {
  registerIpcHandlers({
    storeRepo,
    getMainWindow: () => mainWindow,
  });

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

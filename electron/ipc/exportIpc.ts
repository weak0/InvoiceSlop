import { BrowserWindow, ipcMain } from 'electron';
import {
  IPC_CHANNELS,
  type KsefExportXmlPayload,
  type PdfExportPayload,
} from '../../shared/ipc';
import { exportInvoicePdf } from '../services/pdfExportService';
import { exportKsefXmlFile } from '../services/xmlFileExportService';

export function registerExportIpc(getMainWindow: () => BrowserWindow | null) {
  ipcMain.handle(
    IPC_CHANNELS.PDF_EXPORT,
    async (_event, payload: PdfExportPayload) => {
      return exportInvoicePdf(getMainWindow(), payload);
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.KSEF_EXPORT_XML,
    async (_event, payload: KsefExportXmlPayload) => {
      return exportKsefXmlFile(getMainWindow(), payload);
    }
  );
}

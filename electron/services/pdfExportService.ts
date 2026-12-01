import { BrowserWindow, dialog, shell } from 'electron';
import * as fs from 'fs';
import type { PdfExportPayload } from '../../shared/ipc';
import type { FileExportResult } from '../../shared/types';

export async function exportInvoicePdf(
  parentWindow: BrowserWindow | null,
  payload: PdfExportPayload
): Promise<FileExportResult> {
  if (!parentWindow) {
    return { ok: false, error: 'Brak aktywnego okna aplikacji.' };
  }

  const { canceled, filePath } = await dialog.showSaveDialog(parentWindow, {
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
  } catch (err: unknown) {
    console.error('PDF generation failed:', err);
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : 'Wystąpił błąd podczas generowania pliku PDF.',
    };
  } finally {
    printWindow.destroy();
  }
}

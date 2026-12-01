import { BrowserWindow, dialog, shell } from 'electron';
import * as fs from 'fs';
import type { KsefExportXmlPayload } from '../../shared/ipc';
import type { FileExportResult } from '../../shared/types';

export async function exportKsefXmlFile(
  parentWindow: BrowserWindow | null,
  payload: KsefExportXmlPayload
): Promise<FileExportResult> {
  if (!parentWindow) {
    return { ok: false, error: 'Brak aktywnego okna aplikacji.' };
  }

  const { canceled, filePath } = await dialog.showSaveDialog(parentWindow, {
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
  } catch (err: unknown) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Błąd podczas zapisu pliku XML.',
    };
  }
}

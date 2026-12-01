import { ipcMain } from 'electron';
import {
  downloadKsefInvoiceXmlV2,
  queryKsefCostInvoicesV2,
  sendInvoiceToKsefV2,
} from '../../core/modules/ksef/infrastructure/ksefClient';
import {
  IPC_CHANNELS,
  type KsefDownloadXmlPayload,
  type KsefFetchCostsPayload,
  type KsefSendPayload,
} from '../../shared/ipc';

export function registerKsefIpc() {
  ipcMain.handle(IPC_CHANNELS.KSEF_SEND, async (_event, payload: KsefSendPayload) => {
    try {
      const result = await sendInvoiceToKsefV2(payload);
      return { ok: true, ...result };
    } catch (err: unknown) {
      console.error('KSeF v2 error:', err);
      return {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'Nie udało się wysłać faktury do KSeF.',
      };
    }
  });

  ipcMain.handle(
    IPC_CHANNELS.KSEF_FETCH_COSTS,
    async (_event, payload: KsefFetchCostsPayload) => {
      try {
        const result = await queryKsefCostInvoicesV2(payload);
        return { ok: true, ...result };
      } catch (err: unknown) {
        console.error('KSeF v2 fetch costs error:', err);
        return {
          ok: false,
          error:
            err instanceof Error
              ? err.message
              : 'Nie udało się pobrać faktur kosztowych z KSeF.',
        };
      }
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.KSEF_DOWNLOAD_XML,
    async (_event, payload: KsefDownloadXmlPayload) => {
      try {
        const xml = await downloadKsefInvoiceXmlV2(payload);
        return { ok: true, xml };
      } catch (err: unknown) {
        console.error('KSeF v2 download XML error:', err);
        return {
          ok: false,
          error:
            err instanceof Error
              ? err.message
              : 'Nie udało się pobrać pliku XML faktury z KSeF.',
        };
      }
    }
  );
}

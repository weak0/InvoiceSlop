import { ipcMain } from 'electron';
import { lookupContractorByNip } from '../../core/modules/contractors/application/lookupContractorByNip';
import { lookupGusBir1 } from '../../core/modules/contractors/infrastructure/gusBir1Client';
import { lookupMfWhiteList } from '../../core/modules/contractors/infrastructure/mfWhiteListClient';
import type { AppStoreRepository } from '../../core/modules/storage/application/appStoreRepository';
import { IPC_CHANNELS } from '../../shared/ipc';

export function registerNipIpc(storeRepo: AppStoreRepository) {
  ipcMain.handle(IPC_CHANNELS.NIP_LOOKUP, async (_event, nipInput: string) => {
    const { gusApiKey, useGusTestEnv } = storeRepo.read().sellerSettings;
    return lookupContractorByNip(
      nipInput,
      { gusApiKey, useGusTestEnv },
      {
        lookupGus: (cleanNip, apiKey, isTestEnv) =>
          lookupGusBir1(cleanNip, apiKey, isTestEnv),
        lookupMf: (cleanNip) => lookupMfWhiteList(cleanNip),
      }
    );
  });
}

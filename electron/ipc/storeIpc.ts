import { ipcMain } from 'electron';
import type { AppStoreRepository } from '../../core/modules/storage/application/appStoreRepository';
import { IPC_CHANNELS } from '../../shared/ipc';
import type { PartialAppDataStore } from '../../shared/types';

export function registerStoreIpc(storeRepo: AppStoreRepository) {
  ipcMain.handle(IPC_CHANNELS.STORE_LOAD, async () => {
    return storeRepo.read();
  });

  ipcMain.handle(
    IPC_CHANNELS.STORE_SAVE,
    async (_event, partialData: PartialAppDataStore) => {
      return storeRepo.write(partialData);
    }
  );
}

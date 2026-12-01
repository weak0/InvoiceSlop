import type { BrowserWindow } from 'electron';
import type { AppStoreRepository } from '../../core/modules/storage/application/appStoreRepository';
import { registerExportIpc } from './exportIpc';
import { registerKsefIpc } from './ksefIpc';
import { registerNipIpc } from './nipIpc';
import { registerStoreIpc } from './storeIpc';

export interface IpcDependencies {
  storeRepo: AppStoreRepository;
  getMainWindow: () => BrowserWindow | null;
}

export function registerIpcHandlers(deps: IpcDependencies) {
  registerStoreIpc(deps.storeRepo);
  registerNipIpc(deps.storeRepo);
  registerExportIpc(deps.getMainWindow);
  registerKsefIpc();
}

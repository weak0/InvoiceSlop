import type { AppDataStore, PartialAppDataStore } from '../../../../shared/types';

export interface AppStoreRepository {
  read(): AppDataStore;
  write(data: PartialAppDataStore): AppDataStore;
}

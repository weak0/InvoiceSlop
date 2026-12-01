import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { DEFAULT_SELLER_SETTINGS } from '../../../../shared/defaults';
import { JsonAppStoreRepository } from './jsonAppStoreRepository';

describe('JsonAppStoreRepository', () => {
  const tempDirs: string[] = [];

  afterEach(() => {
    for (const dir of tempDirs.splice(0)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  function createTempRepo() {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'invoiceslop-store-'));
    tempDirs.push(dir);
    const filePath = path.join(dir, 'invoiceslop-data.json');
    return { repo: new JsonAppStoreRepository(() => filePath), filePath };
  }

  it('returns defaults when file does not exist yet', () => {
    const { repo } = createTempRepo();
    const loaded = repo.read();
    expect(loaded.sellerSettings).toEqual(DEFAULT_SELLER_SETTINGS);
    expect(loaded.savedInvoices).toEqual([]);
  });

  it('merges partial writes while preserving existing collections', () => {
    const { repo } = createTempRepo();
    repo.write({
      sellerSettings: { ...DEFAULT_SELLER_SETTINGS, name: 'My Company', nip: '5252674798' },
      savedBuyers: [
        { name: 'Buyer A', nip: '5261040828', address: 'ul. A 1', postalCode: '00-001', city: 'Warszawa' },
      ],
    });

    const afterSecondWrite = repo.write({
      sellerSettings: { ...DEFAULT_SELLER_SETTINGS, name: 'My Company', nip: '5252674798', city: 'Katowice' },
    });

    expect(afterSecondWrite.sellerSettings.city).toBe('Katowice');
    expect(afterSecondWrite.savedBuyers).toHaveLength(1);
    expect(repo.read().savedBuyers[0].name).toBe('Buyer A');
  });
});

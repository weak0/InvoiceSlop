import * as crypto from 'crypto';
import { describe, expect, it } from 'vitest';
import {
  derBase64ToPemCert,
  encryptAes256Cbc,
  encryptRsaOaepSha256,
  sha256Base64,
} from './ksefCrypto';

describe('ksefCrypto', () => {
  it('wraps base64 DER into PEM certificate with 64-char lines', () => {
    const sample = 'A'.repeat(130);
    const pem = derBase64ToPemCert(sample);
    const lines = pem.split('\n');
    expect(lines[0]).toBe('-----BEGIN CERTIFICATE-----');
    expect(lines[1]).toHaveLength(64);
    expect(lines[2]).toHaveLength(64);
    expect(lines[3]).toHaveLength(2);
    expect(lines[4]).toBe('-----END CERTIFICATE-----');
  });

  it('computes SHA-256 base64 digest deterministically', () => {
    expect(sha256Base64(Buffer.from('hello', 'utf-8'))).toBe(
      'LPJNul+wow4m6DsqxbninhsWHlwfp0JecwQzYpOLmCQ='
    );
  });

  it('encrypts with AES-256-CBC and can be decrypted back to original plaintext', () => {
    const key = crypto.randomBytes(32);
    const iv = crypto.randomBytes(16);
    const plaintext = Buffer.from('<Faktura>Test</Faktura>', 'utf-8');

    const encrypted = encryptAes256Cbc(plaintext, key, iv);
    const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);

    expect(decrypted.toString('utf-8')).toBe('<Faktura>Test</Faktura>');
  });

  it('encrypts with RSA-OAEP SHA-256 and can be decrypted with matching private key', () => {
    const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
      modulusLength: 2048,
    });
    const secret = Buffer.from('token|1700000000000', 'utf-8');
    const encryptedB64 = encryptRsaOaepSha256(secret, publicKey);

    const decrypted = crypto.privateDecrypt(
      {
        key: privateKey,
        padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
        oaepHash: 'sha256',
      },
      Buffer.from(encryptedB64, 'base64')
    );
    expect(decrypted.toString('utf-8')).toBe('token|1700000000000');
  });
});

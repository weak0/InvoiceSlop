import * as crypto from 'crypto';

export function derBase64ToPemCert(base64Der: string): string {
  const clean = base64Der.replace(/\s+/g, '');
  const lines = clean.match(/.{1,64}/g) || [clean];
  return `-----BEGIN CERTIFICATE-----\n${lines.join('\n')}\n-----END CERTIFICATE-----`;
}

export function extractPublicKeyFromCert(base64DerOrPem: string): crypto.KeyObject {
  const pem = base64DerOrPem.includes('BEGIN CERTIFICATE')
    ? base64DerOrPem
    : derBase64ToPemCert(base64DerOrPem);
  const x509 = new crypto.X509Certificate(pem);
  return x509.publicKey;
}

export function encryptRsaOaepSha256(data: Buffer, publicKey: crypto.KeyObject): string {
  const encrypted = crypto.publicEncrypt(
    {
      key: publicKey,
      padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
      oaepHash: 'sha256',
    },
    data
  );
  return encrypted.toString('base64');
}

export function encryptAes256Cbc(plainBuffer: Buffer, aesKey: Buffer, aesIv: Buffer): Buffer {
  const cipher = crypto.createCipheriv('aes-256-cbc', aesKey, aesIv);
  return Buffer.concat([cipher.update(plainBuffer), cipher.final()]);
}

export function sha256Base64(data: Buffer): string {
  return crypto.createHash('sha256').update(data).digest('base64');
}

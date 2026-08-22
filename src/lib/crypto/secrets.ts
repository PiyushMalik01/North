/**
 * Envelope encryption for secrets that have to live in the database
 * (provider API keys, OAuth access/refresh tokens).
 *
 * AES-256-GCM with a random IV per value. The key comes from
 * `SECRETS_ENCRYPTION_KEY` — 32 bytes, base64 or hex encoded.
 * Generate one with:  node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
 *
 * Stored form: `v1.<iv-b64>.<tag-b64>.<ciphertext-b64>`. The version prefix lets
 * us rotate the algorithm later, and lets `decrypt()` recognise (and pass
 * through) plaintext written before encryption existed.
 */

import crypto from 'node:crypto';

const PREFIX = 'v1';
const ALGO = 'aes-256-gcm';
const IV_BYTES = 12;

let cachedKey: Buffer | null = null;

function decodeKey(raw: string): Buffer {
  const trimmed = raw.trim();
  const buf = /^[0-9a-fA-F]{64}$/.test(trimmed)
    ? Buffer.from(trimmed, 'hex')
    : Buffer.from(trimmed, 'base64');
  if (buf.length !== 32) {
    throw new Error(
      'SECRETS_ENCRYPTION_KEY must decode to exactly 32 bytes (base64 or hex).'
    );
  }
  return buf;
}

/** Whether encryption is configured. Callers use this to fail loudly at write time. */
export function isEncryptionConfigured(): boolean {
  return !!process.env.SECRETS_ENCRYPTION_KEY?.trim();
}

function key(): Buffer {
  if (cachedKey) return cachedKey;
  const raw = process.env.SECRETS_ENCRYPTION_KEY;
  if (!raw?.trim()) {
    throw new Error(
      'SECRETS_ENCRYPTION_KEY is not set. Provider credentials cannot be stored without it.'
    );
  }
  cachedKey = decodeKey(raw);
  return cachedKey;
}

export function encrypt(plaintext: string): string {
  const iv = crypto.randomBytes(IV_BYTES);
  const cipher = crypto.createCipheriv(ALGO, key(), iv);
  const enc = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [PREFIX, iv.toString('base64'), tag.toString('base64'), enc.toString('base64')].join('.');
}

/**
 * Decrypt a stored value.
 *
 * Values without the `v1.` prefix are legacy plaintext (written before this
 * module existed) and are returned as-is so an existing deployment keeps
 * working; they are re-encrypted the next time they are written.
 * A value that *is* encrypted but cannot be decrypted returns null rather than
 * throwing, so one bad row cannot take the whole AI subsystem down.
 */
export function decrypt(stored: string | null): string | null {
  if (!stored) return null;
  if (!stored.startsWith(`${PREFIX}.`)) return stored;

  const [, ivB64, tagB64, dataB64] = stored.split('.');
  if (!ivB64 || !tagB64 || !dataB64) return null;

  try {
    const decipher = crypto.createDecipheriv(ALGO, key(), Buffer.from(ivB64, 'base64'));
    decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
    return Buffer.concat([
      decipher.update(Buffer.from(dataB64, 'base64')),
      decipher.final(),
    ]).toString('utf8');
  } catch (err) {
    console.error('[secrets] failed to decrypt a stored credential', err);
    return null;
  }
}

/** True when the stored value is already in encrypted form. */
export function isEncrypted(stored: string | null): boolean {
  return !!stored?.startsWith(`${PREFIX}.`);
}

/** Test seam — forget the cached key so a changed env var is picked up. */
export function resetKeyCache(): void {
  cachedKey = null;
}

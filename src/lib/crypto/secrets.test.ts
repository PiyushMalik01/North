import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import crypto from 'node:crypto';
import { decrypt, encrypt, isEncrypted, isEncryptionConfigured, resetKeyCache } from './secrets';

const KEY = crypto.randomBytes(32).toString('base64');

describe('secrets', () => {
  beforeEach(() => {
    process.env.SECRETS_ENCRYPTION_KEY = KEY;
    resetKeyCache();
  });

  afterEach(() => {
    delete process.env.SECRETS_ENCRYPTION_KEY;
    resetKeyCache();
  });

  it('round-trips a value', () => {
    const secret = 'sk-proj-abc123DEF456ghi789';
    expect(decrypt(encrypt(secret))).toBe(secret);
  });

  it('never stores the plaintext', () => {
    const cipher = encrypt('sk-proj-abc123DEF456ghi789');
    expect(cipher).not.toContain('sk-proj');
    expect(isEncrypted(cipher)).toBe(true);
  });

  it('produces a different ciphertext each time, so equal keys are not linkable', () => {
    expect(encrypt('same')).not.toBe(encrypt('same'));
  });

  it('passes through legacy plaintext that predates encryption', () => {
    expect(decrypt('sk-legacy-plaintext')).toBe('sk-legacy-plaintext');
    expect(isEncrypted('sk-legacy-plaintext')).toBe(false);
  });

  it('handles null', () => {
    expect(decrypt(null)).toBeNull();
    expect(isEncrypted(null)).toBe(false);
  });

  it('returns null rather than throwing when a row cannot be decrypted', () => {
    const cipher = encrypt('secret');
    // Rotate the key without re-encrypting: the old row is now unreadable.
    process.env.SECRETS_ENCRYPTION_KEY = crypto.randomBytes(32).toString('base64');
    resetKeyCache();
    expect(decrypt(cipher)).toBeNull();
  });

  it('rejects a malformed ciphertext', () => {
    expect(decrypt('v1.not.valid.data')).toBeNull();
    expect(decrypt('v1.only-one-part')).toBeNull();
  });

  it('refuses a key that is not 32 bytes', () => {
    process.env.SECRETS_ENCRYPTION_KEY = 'too-short';
    resetKeyCache();
    expect(() => encrypt('x')).toThrow(/32 bytes/);
  });

  it('accepts a hex key as well as base64', () => {
    process.env.SECRETS_ENCRYPTION_KEY = crypto.randomBytes(32).toString('hex');
    resetKeyCache();
    expect(decrypt(encrypt('hello'))).toBe('hello');
  });

  it('reports whether encryption is configured', () => {
    expect(isEncryptionConfigured()).toBe(true);
    delete process.env.SECRETS_ENCRYPTION_KEY;
    expect(isEncryptionConfigured()).toBe(false);
  });

  it('throws a clear error when asked to encrypt with no key set', () => {
    delete process.env.SECRETS_ENCRYPTION_KEY;
    resetKeyCache();
    expect(() => encrypt('x')).toThrow(/SECRETS_ENCRYPTION_KEY/);
  });
});

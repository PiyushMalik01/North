import { createPrivateKey, generateKeyPairSync, randomBytes, type KeyObject } from 'node:crypto';
import { prisma } from '@/lib/prisma';
import { decrypt, encrypt, isEncryptionConfigured } from '@/lib/crypto/secrets';
import { siteUrl } from '@/lib/site-url';
import { publicKeyFromPem } from './proof';

/** The issuer profile every credential names; its JSON lists the keys. */
export const issuerUrl = () => `${siteUrl()}/api/credentials/issuer`;
export const methodId = (keyId: string) => `${issuerUrl()}#${keyId}`;

export interface SigningKey {
  id: string;
  privateKey: KeyObject;
}

/**
 * The current signing key, made on first use. The private half never leaves
 * the server and is stored encrypted, so issuing needs `SECRETS_ENCRYPTION_KEY`.
 * Two first uses at once both try to insert; the loser reads the winner's key.
 */
export async function activeKey(): Promise<SigningKey | null> {
  if (!isEncryptionConfigured()) return null;
  const found = await prisma.issuerKey.findFirst({
    where: { retiredAt: null },
    orderBy: { createdAt: 'asc' },
  });
  if (found) return { id: found.id, privateKey: createPrivateKey(decrypt(found.privateKeyEnc)!) };
  const { privateKey, publicKey } = generateKeyPairSync('ed25519');
  const id = `key-${randomBytes(6).toString('hex')}`;
  await prisma.issuerKey.create({
    data: {
      id,
      publicKeyPem: publicKey.export({ type: 'spki', format: 'pem' }).toString(),
      privateKeyEnc: encrypt(privateKey.export({ type: 'pkcs8', format: 'pem' }).toString()),
    },
  });
  return activeKey();
}

export async function publicKey(keyId: string): Promise<KeyObject | null> {
  const k = await prisma.issuerKey.findUnique({
    where: { id: keyId },
    select: { publicKeyPem: true },
  });
  return k ? publicKeyFromPem(k.publicKeyPem) : null;
}
